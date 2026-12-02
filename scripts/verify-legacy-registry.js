'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const legacy = require('../bin/legacy-hashes.json');
const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'abhishreeteams-registry-'));
function npm(args) {
  const result = spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd: temp,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return result.stdout;
}
try {
  const versions = JSON.parse(npm(['view', 'abhishreeteams', 'versions', '--json']));
  console.log('Published versions:', JSON.stringify(versions));
  assert.ok(versions.includes('1.0.1'), 'v1.0.1 is not published');
  const [packed] = JSON.parse(npm(['pack', 'abhishreeteams@1.0.1', '--ignore-scripts', '--json']));
  console.log('Published v1.0.1 tarball integrity:', packed.integrity);
  fs.writeFileSync(
    path.join(temp, 'package.json'),
    '{"name":"registry-check","version":"1.0.0","private":true}',
  );
  npm([
    'install',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--no-package-lock',
    path.join(temp, packed.filename),
  ]);
  const installed = path.join(temp, 'node_modules', 'abhishreeteams');
  const gitHash = (bytes) =>
    crypto
      .createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex');
  for (const [file, expected] of Object.entries(legacy)) {
    const bytes = fs.readFileSync(path.join(installed, file));
    assert.equal(gitHash(bytes), expected, 'Registry mismatch: ' + file);
  }
  for (const [file, fixture] of [
    ['SKILL.md', 'SKILL.md'],
    ['adapters/portable/AGENTS.md', 'AGENTS.md'],
  ]) {
    assert.deepEqual(
      fs.readFileSync(path.join(installed, file)),
      fs.readFileSync(path.join(root, 'test/fixtures/v1.0.1', fixture)),
      'Fixture mismatch: ' + file,
    );
  }
  for (const old of versions.filter((v) => v !== '1.0.1')) {
    const [archive] = JSON.parse(npm(['pack', 'abhishreeteams@' + old, '--ignore-scripts', '--json']));
    fs.rmSync(path.join(temp, 'node_modules'), { recursive: true, force: true });
    npm([
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
      '--no-package-lock',
      path.join(temp, archive.filename),
    ]);
    const historical = {};
    for (const file of Object.keys(legacy)) {
      const target = path.join(installed, file);
      if (fs.existsSync(target)) historical[file] = gitHash(fs.readFileSync(target));
    }
    console.log('HISTORICAL ' + old + ' ' + JSON.stringify(historical));
    console.log(
      'HISTORICAL CLI ' +
        old +
        ' ' +
        (fs.existsSync(path.join(installed, 'bin/cli.js'))
          ? JSON.stringify(fs.readFileSync(path.join(installed, 'bin/cli.js'), 'utf8'))
          : 'absent'),
    );
  }
  console.log('Verified all legacy hashes against the published v1.0.1 tarball.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
