'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const pkg = require('../package.json');
function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.error?.message || result.stderr || result.stdout);
  return result.stdout;
}
function npm(args, cwd) {
  // npm exposes its JS entry point when invoked via npm run/test.
  assert.ok(process.env.npm_execpath, 'Run via npm test');
  return run(process.execPath, [process.env.npm_execpath, ...args], cwd);
}

test('packed npm artifact contains runtime files and installs without source tree', (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'abhishreeteams-pack-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const [packed] = JSON.parse(npm(['pack', '--json', '--ignore-scripts', '--pack-destination', temp], root));
  const paths = new Set(packed.files.map((file) => file.path));
  for (const file of [
    'package.json',
    'bin/cli.js',
    'bin/legacy-hashes.json',
    'SKILL.md',
    'optional-specialists.md',
    'protocols/takeover.md',
    'protocols/efficiency.md',
    'roles/project-manager.md',
    'adapters/portable/AGENTS.md',
  ])
    assert.ok(paths.has(file), 'Missing packed file: ' + file);
  for (const dir of ['roles', 'protocols', 'adapters']) {
    function check(directory) {
      for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
        const relative = directory + '/' + entry.name;
        if (entry.isDirectory()) check(relative);
        else assert.ok(paths.has(relative), 'Missing packed file: ' + relative);
      }
    }
    check(dir);
  }
  assert.ok(
    [...paths].every((file) => !file.startsWith('test/')),
    'Test fixtures must not ship',
  );

  const project = path.join(temp, 'project');
  const home = path.join(temp, 'home');
  fs.mkdirSync(project);
  fs.mkdirSync(home);
  fs.writeFileSync(
    path.join(project, 'package.json'),
    '{"name":"pack-smoke","version":"1.0.0","private":true}',
  );
  npm(
    [
      'install',
      '--offline',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--no-package-lock',
      path.join(temp, packed.filename),
    ],
    project,
  );
  const cli = path.join(project, 'node_modules', pkg.name, 'bin', 'cli.js');
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const invoke = (...args) => run(process.execPath, [cli, ...args], project, env);
  assert.equal(invoke('--version').trim(), pkg.version);
  assert.match(invoke('--help'), /--upgrade/);
  invoke('--agents');
  invoke('--agents', '--doctor');
  assert.ok(fs.existsSync(path.join(project, '.abhishreeteams/protocols/takeover.md')));
  invoke();
  invoke('--doctor');
  assert.ok(fs.existsSync(path.join(home, '.gemini/config/skills/abhishreeteams/SKILL.md')));
  for (const host of ['claude', 'codex', 'copilot']) {
    invoke('--host', host);
    invoke('--host', host, '--doctor');
  }
});
