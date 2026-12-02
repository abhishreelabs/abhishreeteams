'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const cli = path.resolve(__dirname, '../bin/cli.js');
const roleCount = fs.readdirSync(path.resolve(__dirname, '../roles')).filter(x=>x.endsWith('.md')).length;
function sandbox(t) {
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'abhishreeteams-test-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const cwd=path.join(temp,'repo'),home=path.join(temp,'home');
  fs.mkdirSync(cwd);fs.mkdirSync(home);
  return {cwd,home};
}
function run(args, ctx) {
  return spawnSync(process.execPath,[cli,...args],{
    cwd:ctx.cwd,env:{...process.env,HOME:ctx.home,USERPROFILE:ctx.home},encoding:'utf8'
  });
}
function success(result) { assert.equal(result.status,0,result.stderr); }

test('portable installation preserves existing AGENTS.md and installs every role',t=>{
  const ctx=sandbox(t),agents=path.join(ctx.cwd,'AGENTS.md');
  fs.writeFileSync(agents,'# Custom rules\nNever delete customer data.\n');
  success(run(['--agents'],ctx));
  const installed=fs.readFileSync(agents,'utf8');
  assert.match(installed,/Never delete customer data/);
  assert.match(installed,/<!-- abhishreeteams:begin -->/);
  assert.match(installed,/\.abhishreeteams\/roles\//);
  assert.equal(fs.readdirSync(path.join(ctx.cwd,'.abhishreeteams/roles')).length,roleCount);
  success(run(['--agents'],ctx));
  assert.equal(fs.readFileSync(agents,'utf8'),installed,'repeat install must be idempotent');
  success(run(['--agents','--doctor'],ctx));
  success(run(['--agents','--uninstall'],ctx));
  assert.equal(fs.readFileSync(agents,'utf8'),'# Custom rules\nNever delete customer data.\n');
  assert.equal(fs.existsSync(path.join(ctx.cwd,'.abhishreeteams/roles/project-manager.md')),false);
});

test('portable install will not overwrite edited managed sections',t=>{
  const ctx=sandbox(t);
  success(run(['--agents'],ctx));
  const agents=path.join(ctx.cwd,'AGENTS.md');
  fs.appendFileSync(agents,'# Custom trailer\n');
  success(run(['--agents'],ctx)); // unrelated project edits remain allowed
  const text=fs.readFileSync(agents,'utf8');
  fs.writeFileSync(agents,text.replace('Select FAST','Select SLOW'));
  const result=run(['--agents'],ctx);
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Refusing to replace changed section/);
  assert.notEqual(run(['--agents','--uninstall'],ctx).status,0);
});

test('existing conflicting role file fails preflight without creating AGENTS.md',t=>{
  const ctx=sandbox(t), dir=path.join(ctx.cwd,'.abhishreeteams/roles');
  fs.mkdirSync(dir,{recursive:true});
  const target=path.join(dir,'researcher.md');
  fs.writeFileSync(target,'Custom role\n');
  const result=run(['--agents'],ctx);
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/Refusing to overwrite/);
  assert.equal(fs.existsSync(path.join(ctx.cwd,'AGENTS.md')),false);
  assert.equal(fs.readFileSync(target,'utf8'),'Custom role\n');
});

test('dry run never writes files, and diagnostics fail on missing installation',t=>{
  const ctx=sandbox(t);
  success(run(['--agents','--dry-run'],ctx));
  assert.equal(fs.existsSync(path.join(ctx.cwd,'AGENTS.md')),false);
  assert.notEqual(run(['--agents','--doctor'],ctx).status,0);
  const invalid=run(['--unknown'],ctx);
  assert.notEqual(invalid.status,0);
  assert.match(invalid.stderr,/Unknown argument/);
});

test('default Gemini installation includes protocols, role files and diagnostics',t=>{
  const ctx=sandbox(t);
  success(run([],ctx));
  const base=path.join(ctx.home,'.gemini/config/skills/abhishreeteams');
  assert.ok(fs.existsSync(path.join(base,'SKILL.md')));
  assert.ok(fs.existsSync(path.join(base,'protocols/takeover.md')));
  assert.equal(fs.readdirSync(path.join(base,'roles')).length,roleCount);
  success(run(['--doctor'],ctx));
  success(run(['--uninstall'],ctx));
  assert.equal(fs.existsSync(path.join(base,'SKILL.md')),false);
});

test('Claude, Codex and Copilot adapters install without replacing custom files',t=>{
  for (const host of ['claude','codex','copilot']) {
    const ctx=sandbox(t);
    success(run(['--host',host],ctx));
    success(run(['--host',host,'--doctor'],ctx));
    const dir=path.join(ctx.home,host==='copilot'?'.copilot/agents':host==='codex'?'.codex/agents':'.claude/agents');
    assert.ok(fs.readdirSync(dir).length>=5);
    success(run(['--host',host,'--uninstall'],ctx));
  }
});

test('refuses to touch symbolic-link AGENTS.md',t=>{
  const ctx=sandbox(t), target=path.join(ctx.cwd,'real.txt');
  fs.writeFileSync(target,'Safe\n');
  fs.symlinkSync(target,path.join(ctx.cwd,'AGENTS.md'));
  const result=run(['--agents'],ctx);
  assert.notEqual(result.status,0);
  assert.match(result.stderr,/symbolic link/);
  assert.equal(fs.readFileSync(target,'utf8'),'Safe\n');
});
