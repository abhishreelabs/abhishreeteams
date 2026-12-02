#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const start = '<!-- abhishreeteams:begin -->';
const end = '<!-- abhishreeteams:end -->';
const args = process.argv.slice(2), opts = new Set(args);
const help = `AbhishreeTeams — safety-first engineering orchestration
Usage:
  npx abhishreeteams                    Install Gemini / Antigravity skill
  npx abhishreeteams --agents           Install portable repo guidance and roles
  npx abhishreeteams --host <name>      gemini, claude, codex, copilot
  npx abhishreeteams --doctor           Check an installation
  npx abhishreeteams --uninstall        Remove only unchanged managed content
  npx abhishreeteams --dry-run          Preview without writing
  npx abhishreeteams --version          Print version
`;
function read(p) { return fs.readFileSync(p, 'utf8'); }
function exists(p) { return fs.existsSync(p); }
function list(dir) { return fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir,f)).isFile()).sort(); }
function safe(p) { for (let at=path.resolve(p); ; at=path.dirname(at)) { if (exists(at) && fs.lstatSync(at).isSymbolicLink()) throw Error('Refusing symbolic link: ' + at); if (at===path.dirname(at)) break; } }
function file(src, dest, action, dry) {
  safe(dest);
  const content = read(src), current = exists(dest) ? read(dest) : null;
  if (action === 'doctor') {
    if (current !== content) throw Error('Missing or modified managed file: ' + dest);
    console.log('OK', dest); return;
  }
  if (action === 'uninstall') {
    if (current === null) return;
    if (current !== content) throw Error('Refusing to delete changed file: ' + dest);
    console.log(dry ? 'Would remove' : 'Removed', dest);
    if (!dry) fs.unlinkSync(dest);
    return;
  }
  if (current !== null && current !== content) throw Error('Refusing to overwrite: ' + dest);
  if (current === content) { console.log('Already installed', dest); return; }
  console.log(dry ? 'Would install' : 'Installed', dest);
  if (!dry) { fs.mkdirSync(path.dirname(dest), {recursive:true}); fs.writeFileSync(dest, content, {flag:'wx'}); }
}
function agents(dest, action, dry) {
  safe(dest);
  const original = exists(dest) ? read(dest) : '';
  const source = read(path.join(root,'adapters/portable/AGENTS.md')).trimEnd();
  const block = start + '\n' + source + '\n' + end;
  const a = original.indexOf(start), b = original.indexOf(end);
  if ((a < 0) !== (b < 0) || (a >= 0 && (b < a || original.indexOf(start,a+1) >= 0 || original.indexOf(end,b+1) >= 0)))
    throw Error('Malformed managed section: '+dest);
  if (action === 'doctor') {
    if (a < 0 || original.slice(a,b+end.length) !== block) throw Error('Missing or modified managed section: '+dest);
    console.log('OK', dest); return;
  }
  if (action === 'uninstall') {
    if (a < 0) return;
    if (original.slice(a,b+end.length) !== block) throw Error('Refusing to remove changed section: '+dest);
    let before=original.slice(0,a), after=original.slice(b+end.length);
    // Remove only the separators introduced by installation; preserve custom text.
    if (before.endsWith('\n')) before=before.slice(0,-1);
    if (after.startsWith('\n')) after=after.slice(1);
    const updated=before+after;
    console.log(dry?'Would update':'Updated',dest);
    if (!dry) { if (updated) fs.writeFileSync(dest,updated); else fs.unlinkSync(dest); }
    return;
  }
  if (a >= 0) {
    if (original.slice(a,b+end.length) !== block) throw Error('Refusing to replace changed section: '+dest);
    console.log('Already installed',dest); return;
  }
  const updated = (original ? original+'\n' : '') + block + '\n';
  console.log(dry?'Would update':'Updated',dest);
  if (!dry) fs.writeFileSync(dest,updated,{flag:exists(dest)?'w':'wx'});
}
function main() {
  if (opts.has('--help') || opts.has('-h')) return console.log(help);
  if (opts.has('--version')) return console.log(require('../package.json').version);
  const valid = new Set(['--agents','--host','--doctor','--uninstall','--dry-run']);
  for (let i=0;i<args.length;i++) {
    if (args[i] === '--host') { if (!args[++i] || args[i].startsWith('--')) throw Error('Missing --host value'); continue; }
    if (!valid.has(args[i])) throw Error('Unknown argument: '+args[i]);
  }
  if (opts.has('--agents') && opts.has('--host')) throw Error('--agents and --host are mutually exclusive');
  if (opts.has('--doctor') && opts.has('--uninstall')) throw Error('--doctor and --uninstall are mutually exclusive');
  const hostAt=args.indexOf('--host'), host=opts.has('--agents')?'portable':hostAt>=0?args[hostAt+1]:'gemini';
  if (!['portable','gemini','claude','codex','copilot'].includes(host)) throw Error('Unknown host: '+host);
  const action=opts.has('--doctor')?'doctor':opts.has('--uninstall')?'uninstall':'install', dry=opts.has('--dry-run');
  const home=os.homedir(), base=host==='gemini'?path.join(home,'.gemini/config/skills/abhishreeteams')
    :host==='claude'?path.join(home,'.claude/agents')
    :host==='codex'?path.join(home,'.codex/agents')
    :host==='copilot'?path.join(home,'.copilot/agents'):process.cwd();
  const operations = [];
  const add = (src,dest) => operations.push(d => file(src,dest,action,d));
  if (host==='portable') {
    operations.push(d=>agents(path.join(base,'AGENTS.md'),action,d));
    for (const f of list(path.join(root,'roles'))) add(path.join(root,'roles',f),path.join(base,'.abhishreeteams/roles',f));
  } else if (host==='gemini') {
    for (const f of ['SKILL.md','optional-specialists.md']) add(path.join(root,f),path.join(base,f));
    for (const dir of ['roles','protocols'])
      for (const f of list(path.join(root,dir))) add(path.join(root,dir,f),path.join(base,dir,f));
  } else {
    const dir=path.join(root,'adapters',host);
    for (const f of list(dir).filter(f=>f!=='README.md')) add(path.join(dir,f),path.join(base,f));
  }
  // All conflicts are checked before changing any file, avoiding partially applied installs.
  if ((action==='install' || action==='uninstall') && !dry) operations.forEach(op=>op(true));
  operations.forEach(op=>op(dry));
  console.log('AbhishreeTeams '+action+(dry?' preview':'')+' complete');
}
try { main(); } catch (e) { console.error('abhishreeteams: '+e.message); process.exitCode=1; }
