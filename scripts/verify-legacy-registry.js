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
    cwd: temp, encoding: 'utf8',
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
  fs.writeFileSync(path.join(temp, 'package.json'), '{"name":"registry-check","version":"1.0.0","private":true}');
  npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', path.join(temp, packed.filename)]);
  const installed = path.join(temp, 'node_modules', 'abhishreeteams');
  const gitHash = bytes => crypto.createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  for (const [file, expected] of Object.entries(legacy)) {
    const bytes = fs.readFileSync(path.join(installed, file));
    assert.equal(gitHash(bytes), expected, 'Registry mismatch: ' + file);
  }
  for (const [file, fixture] of [['SKILL.md','SKILL.md'],['adapters/portable/AGENTS.md','AGENTS.md']]) {
    assert.deepEqual(fs.readFileSync(path.join(installed,file)), fs.readFileSync(path.join(root,'test/fixtures/v1.0.1',fixture)), 'Fixture mismatch: '+file);
  }
  const other = versions.filter(v => v !== '1.0.1');
  if (other.length) console.warn('Other published versions require separate migration assessment:', other.join(', '));
  console.log('Verified all legacy hashes against the published v1.0.1 tarball.');
} finally {
  fs.rmSync(temp,{recursive:true,force:true});
}
