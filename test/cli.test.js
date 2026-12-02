'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const cli = path.resolve(__dirname, '../bin/cli.js');
const roleCount = fs.readdirSync(path.resolve(__dirname, '../roles')).filter((x) => x.endsWith('.md')).length;
function sandbox(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'abhishreeteams-test-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const cwd = path.join(temp, 'repo'),
    home = path.join(temp, 'home');
  fs.mkdirSync(cwd);
  fs.mkdirSync(home);
  return { cwd, home };
}
function run(args, ctx) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd: ctx.cwd,
    env: { ...process.env, HOME: ctx.home, USERPROFILE: ctx.home },
    encoding: 'utf8',
  });
}
function success(result) {
  assert.equal(result.status, 0, result.stderr);
}

test('portable installation preserves existing AGENTS.md and installs every role', (t) => {
  const ctx = sandbox(t),
    agents = path.join(ctx.cwd, 'AGENTS.md');
  fs.writeFileSync(agents, '# Custom rules\nNever delete customer data.\n');
  success(run(['--agents'], ctx));
  const installed = fs.readFileSync(agents, 'utf8');
  assert.match(installed, /Never delete customer data/);
  assert.match(installed, /<!-- abhishreeteams:begin -->/);
  assert.match(installed, /\.abhishreeteams\/roles\//);
  assert.equal(fs.readdirSync(path.join(ctx.cwd, '.abhishreeteams/roles')).length, roleCount);
  success(run(['--agents'], ctx));
  assert.equal(fs.readFileSync(agents, 'utf8'), installed, 'repeat install must be idempotent');
  success(run(['--agents', '--doctor'], ctx));
  success(run(['--agents', '--uninstall'], ctx));
  assert.equal(fs.readFileSync(agents, 'utf8'), '# Custom rules\nNever delete customer data.\n');
  assert.equal(fs.existsSync(path.join(ctx.cwd, '.abhishreeteams/roles/project-manager.md')), false);
});

test('portable install will not overwrite edited managed sections', (t) => {
  const ctx = sandbox(t);
  success(run(['--agents'], ctx));
  const agents = path.join(ctx.cwd, 'AGENTS.md');
  fs.appendFileSync(agents, '# Custom trailer\n');
  success(run(['--agents'], ctx)); // unrelated project edits remain allowed
  const text = fs.readFileSync(agents, 'utf8');
  fs.writeFileSync(agents, text.replace('Select FAST', 'Select SLOW'));
  const result = run(['--agents'], ctx);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Refusing to replace changed section/);
  assert.notEqual(run(['--agents', '--uninstall'], ctx).status, 0);
});

test('existing conflicting role file fails preflight without creating AGENTS.md', (t) => {
  const ctx = sandbox(t),
    dir = path.join(ctx.cwd, '.abhishreeteams/roles');
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, 'researcher.md');
  fs.writeFileSync(target, 'Custom role\n');
  const result = run(['--agents'], ctx);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Refusing to overwrite/);
  assert.equal(fs.existsSync(path.join(ctx.cwd, 'AGENTS.md')), false);
  assert.equal(fs.readFileSync(target, 'utf8'), 'Custom role\n');
});

test('dry run never writes files, and diagnostics fail on missing installation', (t) => {
  const ctx = sandbox(t);
  success(run(['--agents', '--dry-run'], ctx));
  assert.equal(fs.existsSync(path.join(ctx.cwd, 'AGENTS.md')), false);
  assert.notEqual(run(['--agents', '--doctor'], ctx).status, 0);
  const invalid = run(['--unknown'], ctx);
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Unknown argument/);
});

test('default Gemini installation includes protocols, role files and diagnostics', (t) => {
  const ctx = sandbox(t);
  success(run([], ctx));
  const base = path.join(ctx.home, '.gemini/config/skills/abhishreeteams');
  assert.ok(fs.existsSync(path.join(base, 'SKILL.md')));
  assert.ok(fs.existsSync(path.join(base, 'protocols/takeover.md')));
  assert.equal(fs.readdirSync(path.join(base, 'roles')).length, roleCount);
  success(run(['--doctor'], ctx));
  success(run(['--uninstall'], ctx));
  assert.equal(fs.existsSync(path.join(base, 'SKILL.md')), false);
});

test('Claude, Codex and Copilot adapters install without replacing custom files', (t) => {
  for (const host of ['claude', 'codex', 'copilot']) {
    const ctx = sandbox(t);
    success(run(['--host', host], ctx));
    success(run(['--host', host, '--doctor'], ctx));
    const dir = path.join(
      ctx.home,
      host === 'copilot' ? '.copilot/agents' : host === 'codex' ? '.codex/agents' : '.claude/agents',
    );
    assert.ok(fs.readdirSync(dir).length >= 5);
    success(run(['--host', host, '--uninstall'], ctx));
  }
});

test('refuses to touch symbolic-link AGENTS.md', (t) => {
  const ctx = sandbox(t),
    target = path.join(ctx.cwd, 'real.txt');
  fs.writeFileSync(target, 'Safe\n');
  try {
    fs.symlinkSync(target, path.join(ctx.cwd, 'AGENTS.md'));
  } catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code))
      return t.skip('Windows symlink permission unavailable');
    throw error;
  }
  const result = run(['--agents'], ctx);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /symbolic link/);
  assert.equal(fs.readFileSync(target, 'utf8'), 'Safe\n');
});

test('CRLF and no-final-newline project instructions round trip exactly', (t) => {
  for (const original of [
    '# Rules\r\nKeep all data.\r\n\r\n',
    '# Rules\r\nKeep all data.',
    '\n  # Rules  \n\n',
  ]) {
    const ctx = sandbox(t),
      dest = path.join(ctx.cwd, 'AGENTS.md');
    fs.writeFileSync(dest, original);
    success(run(['--agents'], ctx));
    const installed = fs.readFileSync(dest, 'utf8');
    assert.ok(installed.startsWith(original));
    if (original.includes('\r\n')) assert.equal(installed.replace(/\r\n/g, '').includes('\n'), false);
    success(run(['--agents', '--doctor'], ctx));
    success(run(['--agents', '--uninstall'], ctx));
    assert.equal(fs.readFileSync(dest, 'utf8'), original);
  }
});

test('malformed, reversed, duplicate and nested markers are refused', (t) => {
  const begin = '<!-- abhishreeteams:begin -->',
    end = '<!-- abhishreeteams:end -->';
  for (const original of [
    begin,
    end,
    end + '\n' + begin,
    begin + '\n' + begin + '\n' + end + '\n' + end,
    begin + '\n' + end + '\n' + begin + '\n' + end,
  ]) {
    const ctx = sandbox(t),
      dest = path.join(ctx.cwd, 'AGENTS.md');
    fs.writeFileSync(dest, original);
    for (const action of [[], ['--doctor'], ['--uninstall']]) {
      const result = run(['--agents', ...action], ctx);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /Malformed managed section/);
      assert.equal(fs.readFileSync(dest, 'utf8'), original);
    }
    assert.equal(fs.existsSync(path.join(ctx.cwd, '.abhishreeteams')), false);
  }
});

test('invalid host values cannot escape the intended directories', (t) => {
  const ctx = sandbox(t);
  for (const args of [
    ['--host', '../outside'],
    ['--host', 'portable'],
    ['--host'],
    ['--host', 'gemini', '--host', 'claude'],
    ['--host', 'C:\\outside'],
  ]) {
    assert.notEqual(run(args, ctx).status, 0);
  }
  assert.deepEqual(fs.readdirSync(ctx.home), []);
  assert.deepEqual(fs.readdirSync(ctx.cwd), []);
});

test('refuses symlink ancestor and dangling symlink', (t) => {
  const ctx = sandbox(t),
    target = path.join(ctx.home, 'external');
  fs.mkdirSync(target);
  const link = path.join(ctx.cwd, '.abhishreeteams');
  try {
    fs.symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
  } catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code))
      return t.skip('Windows symlink permission unavailable');
    throw error;
  }
  assert.notEqual(run(['--agents'], ctx).status, 0);
  assert.deepEqual(fs.readdirSync(target), []);
  assert.equal(fs.existsSync(path.join(ctx.cwd, 'AGENTS.md')), false);
  fs.unlinkSync(link);
  try {
    fs.symlinkSync(path.join(ctx.cwd, 'missing'), path.join(ctx.cwd, 'AGENTS.md'), 'file');
  } catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code))
      return t.skip('Windows file symlink permission unavailable');
    throw error;
  }
  assert.notEqual(run(['--agents'], ctx).status, 0);
  assert.equal(fs.existsSync(path.join(ctx.cwd, 'missing')), false);
});

test('unexpected write failure is reported and retry completes installation', (t) => {
  const ctx = sandbox(t),
    dest = path.join(ctx.cwd, 'AGENTS.md'),
    preload = path.join(ctx.home, 'fault.cjs');
  const original = '# Existing instructions\n';
  fs.writeFileSync(dest, original);
  fs.writeFileSync(
    preload,
    "const fs=require('node:fs');const write=fs.writeFileSync;let count=0;fs.writeFileSync=function(p,...args){if(String(p).includes('roles') && ++count===2){write.call(this,p,'truncated');throw Error('injected write failure');}return write.call(this,p,...args);};",
  );
  const result = spawnSync(process.execPath, ['--require', preload, cli, '--agents'], {
    cwd: ctx.cwd,
    env: { ...process.env, HOME: ctx.home, USERPROFILE: ctx.home },
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /injected write failure.*operation incomplete/);
  assert.ok(fs.readFileSync(dest, 'utf8').startsWith(original));
  success(run(['--agents'], ctx));
  success(run(['--agents', '--doctor'], ctx));
  success(run(['--agents', '--uninstall'], ctx));
  assert.equal(fs.readFileSync(dest, 'utf8'), original);
});

test('v1.0.1 default and portable installations can be upgraded with backups', (t) => {
  const ctx = sandbox(t);
  const fixture = path.join(__dirname, 'fixtures/v1.0.1');
  const base = path.join(ctx.home, '.gemini/config/skills/abhishreeteams');
  fs.mkdirSync(base, { recursive: true });
  const old = fs.readFileSync(path.join(fixture, 'SKILL.md'));
  fs.writeFileSync(path.join(base, 'SKILL.md'), old);
  assert.notEqual(run([], ctx).status, 0);
  success(run(['--upgrade', '--dry-run'], ctx));
  assert.deepEqual(fs.readFileSync(path.join(base, 'SKILL.md')), old);
  success(run(['--upgrade'], ctx));
  success(run(['--doctor'], ctx));
  const backup = fs.readdirSync(base).find((f) => f.startsWith('SKILL.md.abhishreeteams-backup-'));
  assert.deepEqual(fs.readFileSync(path.join(base, backup)), old);
  const agents = path.join(ctx.cwd, 'AGENTS.md'),
    oldAgents = fs.readFileSync(path.join(fixture, 'AGENTS.md'));
  fs.writeFileSync(agents, oldAgents);
  success(run(['--agents', '--upgrade'], ctx));
  const installed = fs.readFileSync(agents, 'utf8');
  assert.match(installed, /abhishreeteams:version=1.1.0;sha256=/);
  assert.doesNotMatch(installed, /# AbhishreeLabs Team Instructions/);
  assert.deepEqual(
    fs.readFileSync(
      path.join(
        ctx.cwd,
        fs.readdirSync(ctx.cwd).find((f) => f.startsWith('AGENTS.md.abhishreeteams-backup-')),
      ),
    ),
    oldAgents,
  );
  success(run(['--agents', '--doctor'], ctx));
  assert.ok(fs.existsSync(path.join(ctx.cwd, '.abhishreeteams/protocols/takeover.md')));
});

test('manifest permits pristine old content but refuses subsequent user edits', (t) => {
  const ctx = sandbox(t);
  success(run(['--agents'], ctx));
  const dest = path.join(ctx.cwd, '.abhishreeteams/roles/researcher.md');
  const manifestPath = path.join(ctx.cwd, '.abhishreeteams/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const old = 'Previous release content\n';
  const digest = require('node:crypto').createHash('sha256').update(old).digest('hex');
  fs.writeFileSync(dest, old);
  manifest.files['.abhishreeteams/roles/researcher.md'] = { version: '1.0.9', sha256: digest };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  success(run(['--agents', '--upgrade'], ctx));
  success(run(['--agents', '--doctor'], ctx));
  fs.appendFileSync(dest, 'User edit\n');
  const edited = fs.readFileSync(dest);
  assert.notEqual(run(['--agents', '--upgrade'], ctx).status, 0);
  assert.deepEqual(fs.readFileSync(dest), edited);
});

test('invalid UTF-8 instructions are refused without byte changes', (t) => {
  const ctx = sandbox(t),
    dest = path.join(ctx.cwd, 'AGENTS.md');
  const original = Buffer.from([0x23, 0x20, 0xff, 0x0a]);
  fs.writeFileSync(dest, original);
  assert.match(run(['--agents'], ctx).stderr, /Invalid UTF-8/);
  assert.deepEqual(fs.readFileSync(dest), original);
});

test('documented markers inside Markdown fences do not conflict', (t) => {
  const ctx = sandbox(t),
    dest = path.join(ctx.cwd, 'AGENTS.md');
  const original = [
    '# Examples',
    '~~~html',
    '<!-- abhishreeteams:begin -->',
    '<!-- abhishreeteams:end -->',
    '~~~',
    '',
  ].join('\n');
  fs.writeFileSync(dest, original);
  success(run(['--agents'], ctx));
  success(run(['--agents', '--doctor'], ctx));
  success(run(['--agents', '--uninstall'], ctx));
  assert.equal(fs.readFileSync(dest, 'utf8'), original);
});

test('symlink above trusted home or cwd is accepted', (t) => {
  const ctx = sandbox(t),
    link = path.join(ctx.cwd, 'alias');
  try {
    fs.symlinkSync(ctx.home, link, process.platform === 'win32' ? 'junction' : 'dir');
  } catch (error) {
    if (process.platform === 'win32' && ['EPERM', 'EACCES'].includes(error.code))
      return t.skip('Symlink permission unavailable');
    throw error;
  }
  success(run([], { ...ctx, home: link }));
  assert.ok(fs.existsSync(path.join(ctx.home, '.gemini/config/skills/abhishreeteams/SKILL.md')));
  success(run(['--agents'], { ...ctx, cwd: link }));
  assert.ok(fs.existsSync(path.join(ctx.home, 'AGENTS.md')));
});

test('exclusive copy fallback installs when hard links are unsupported', (t) => {
  const ctx = sandbox(t),
    preload = path.join(ctx.home, 'no-links.cjs');
  fs.writeFileSync(
    preload,
    "const fs=require('node:fs');fs.linkSync=()=>{const e=Error('unsupported');e.code='ENOTSUP';throw e;};",
  );
  const result = spawnSync(process.execPath, ['--require', preload, cli, '--agents'], {
    cwd: ctx.cwd,
    env: { ...process.env, HOME: ctx.home, USERPROFILE: ctx.home },
    encoding: 'utf8',
  });
  success(result);
  assert.match(result.stderr, /non-atomic exclusive copy/);
  success(run(['--agents', '--doctor'], ctx));
});

test('embedded marker verifies previous release even when manifest is absent', (t) => {
  const ctx = sandbox(t),
    dest = path.join(ctx.cwd, 'AGENTS.md');
  const body = 'Prior version instructions';
  const digest = require('node:crypto').createHash('sha256').update(body).digest('hex');
  const previous = [
    '# Project rules',
    '',
    '<!-- abhishreeteams:begin -->',
    '<!-- abhishreeteams:version=1.0.9;sha256=' + digest + ' -->',
    body,
    '<!-- abhishreeteams:end -->',
    '',
  ].join('\n');
  fs.writeFileSync(dest, previous);
  success(run(['--agents', '--upgrade'], ctx));
  success(run(['--agents', '--doctor'], ctx));
  assert.match(fs.readFileSync(dest, 'utf8'), /^# Project rules/);
  const bad = sandbox(t),
    badDest = path.join(bad.cwd, 'AGENTS.md');
  fs.writeFileSync(badDest, previous.replace(body, 'User-modified instructions'));
  assert.notEqual(run(['--agents', '--upgrade'], bad).status, 0);
  assert.equal(fs.readFileSync(badDest, 'utf8'), previous.replace(body, 'User-modified instructions'));
});

test('portable instructions round trip a pre-existing empty file', (t) => {
  const ctx = sandbox(t);
  const dest = path.join(ctx.cwd, 'AGENTS.md');
  fs.writeFileSync(dest, '');
  success(run(['--agents'], ctx));
  success(run(['--agents', '--uninstall'], ctx));
  assert.equal(fs.readFileSync(dest, 'utf8'), '');
});

test('portable block keeps its own LF style when surrounding instructions use CRLF', (t) => {
  const ctx = sandbox(t);
  const dest = path.join(ctx.cwd, 'AGENTS.md');
  success(run(['--agents'], ctx));
  const block = fs.readFileSync(dest, 'utf8');
  const before = '# Project rules\r\n';
  const after = '# Trailer\r\n';
  fs.writeFileSync(dest, before + '\n' + block + after);
  success(run(['--agents', '--doctor'], ctx));
  success(run(['--agents', '--uninstall'], ctx));
  assert.equal(fs.readFileSync(dest, 'utf8'), before + after);
});

test('normalized marker hashes allow CRLF upgrades without a manifest', (t) => {
  const ctx = sandbox(t);
  const dest = path.join(ctx.cwd, 'AGENTS.md');
  const { createHash } = require('node:crypto');
  const body = 'Prior instructions\nSecond line';
  const digest = createHash('sha256').update(body).digest('hex');
  const previous = [
    '# Project rules',
    '',
    '<!-- abhishreeteams:begin -->',
    '<!-- abhishreeteams:version=1.0.9;sha256=' + digest + ' -->',
    body.replace(/\n/g, '\r\n'),
    '<!-- abhishreeteams:end -->',
    '',
  ].join('\r\n');
  fs.writeFileSync(dest, previous);
  success(run(['--agents', '--upgrade'], ctx));
  success(run(['--agents', '--doctor'], ctx));
  const backup = fs.readdirSync(ctx.cwd).find((file) => file.startsWith('AGENTS.md.abhishreeteams-backup-'));
  assert.equal(fs.readFileSync(path.join(ctx.cwd, backup), 'utf8'), previous);
  const installed = fs.readFileSync(dest, 'utf8');
  const managedBody = installed.split('\r\n').slice(4, -2).join('\n');
  const expected = createHash('sha256').update(managedBody).digest('hex');
  assert.match(installed, new RegExp('sha256=' + expected + ' -->'));
});

test('newer marker or manifest blocks even explicit upgrades before writing', (t) => {
  for (const evidence of ['marker', 'manifest']) {
    const ctx = sandbox(t);
    const dest = path.join(ctx.cwd, 'AGENTS.md');
    const manifestPath = path.join(ctx.cwd, '.abhishreeteams/manifest.json');
    success(run(['--agents'], ctx));
    if (evidence === 'marker') {
      fs.writeFileSync(dest, fs.readFileSync(dest, 'utf8').replace('version=1.1.0;', 'version=1.2.0;'));
      fs.unlinkSync(manifestPath);
    } else {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      manifest.files['.abhishreeteams/roles/researcher.md'].version = '1.2.0';
      fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    }
    const before = fs.readFileSync(dest);
    const files = fs.readdirSync(ctx.cwd);
    const result = run(['--agents', '--upgrade'], ctx);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refusing downgrade from 1\.2\.0 to 1\.1\.0/);
    assert.deepEqual(fs.readFileSync(dest), before);
    assert.deepEqual(fs.readdirSync(ctx.cwd), files);
  }
});

test('corrupt manifest entries cannot authorize uninstall', (t) => {
  const ctx = sandbox(t);
  success(run(['--agents'], ctx));
  const dest = path.join(ctx.cwd, '.abhishreeteams/roles/researcher.md');
  const manifestPath = path.join(ctx.cwd, '.abhishreeteams/manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const userContent = 'User content';
  fs.writeFileSync(dest, userContent);
  manifest.files['.abhishreeteams/roles/researcher.md'] = {
    version: 'bogus',
    sha256: require('node:crypto').createHash('sha256').update(userContent).digest('hex'),
  };
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.match(run(['--agents', '--uninstall'], ctx).stderr, /Invalid installer manifest entry/);
  assert.equal(fs.readFileSync(dest, 'utf8'), userContent);
});

test(
  'portable upgrades preserve file permissions and keep backups private',
  { skip: process.platform === 'win32' },
  (t) => {
    const ctx = sandbox(t);
    const dest = path.join(ctx.cwd, 'AGENTS.md');
    fs.copyFileSync(path.join(__dirname, 'fixtures/v1.0.1/AGENTS.md'), dest);
    fs.chmodSync(dest, 0o664);
    success(run(['--agents', '--upgrade'], ctx));
    const backup = fs
      .readdirSync(ctx.cwd)
      .find((file) => file.startsWith('AGENTS.md.abhishreeteams-backup-'));
    assert.equal(fs.statSync(dest).mode & 0o777, 0o664);
    assert.equal(fs.statSync(path.join(ctx.cwd, backup)).mode & 0o077, 0);
  },
);
