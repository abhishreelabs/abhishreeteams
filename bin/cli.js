#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const version = require('../package.json').version;
let trustedRoot;
const legacy = require('./legacy-hashes.json');
const hash = (value) => crypto.createHash('sha256').update(value).digest('hex');
const normalize = (value) => value.replace(/\r\n/g, '\n');
const gitHash = (value) =>
  crypto
    .createHash('sha1')
    .update('blob ' + Buffer.byteLength(value) + '\0')
    .update(value)
    .digest('hex');
const root = path.resolve(__dirname, '..');
const start = '<!-- abhishreeteams:begin -->';
const end = '<!-- abhishreeteams:end -->';
const args = process.argv.slice(2),
  opts = new Set(args);
const help = `AbhishreeTeams — safety-first engineering orchestration
Usage:
  npx abhishreeteams                    Install Gemini / Antigravity skill
  npx abhishreeteams --agents           Install portable repo guidance and roles
  npx abhishreeteams --host <name>      gemini, claude, codex, copilot
  npx abhishreeteams --upgrade          Upgrade verified pristine managed files with backups
  npx abhishreeteams --doctor           Check an installation
  npx abhishreeteams --uninstall        Remove only unchanged managed content
  npx abhishreeteams --dry-run          Preview without writing
  npx abhishreeteams --version          Print version
`;
function read(p) {
  const bytes = fs.readFileSync(p);
  const text = bytes.toString('utf8');
  if (!Buffer.from(text, 'utf8').equals(bytes)) throw Error('Invalid UTF-8: ' + p);
  return text;
}
function exists(p) {
  return fs.existsSync(p);
}
function list(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => fs.statSync(path.join(dir, f)).isFile())
    .sort();
}
function safe(p) {
  const relative = path.relative(trustedRoot, path.resolve(p));
  if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative))
    throw Error('Path outside trusted root: ' + p);
  for (let at = path.resolve(p); at !== trustedRoot; at = path.dirname(at)) {
    const stat = fs.lstatSync(at, { throwIfNoEntry: false });
    if (stat && stat.isSymbolicLink()) throw Error('Refusing symbolic link: ' + at);
    if (stat && at !== path.resolve(p) && !stat.isDirectory()) throw Error('Not a directory: ' + at);
    if (stat && at === path.resolve(p) && !stat.isFile()) throw Error('Not a regular file: ' + at);
    if (at === path.dirname(at)) break;
  }
}
function stagedWrite(dest, original, updated, createMode = 0o666) {
  safe(dest);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  safe(dest);
  const temp = fs.mkdtempSync(path.join(path.dirname(dest), '.abhishreeteams-tmp-'));
  const staged = path.join(temp, 'content');
  try {
    const mode = original === null ? createMode : fs.statSync(dest).mode & 0o777;
    fs.writeFileSync(staged, updated, { flag: 'wx', mode });
    if (original !== null && process.platform !== 'win32') fs.chmodSync(staged, mode);
    safe(dest);
    const now = exists(dest) ? read(dest) : null;
    if (now !== original) throw Error('File changed during installation: ' + dest);
    // A hard link publishes a complete new file without replacing an existing path.
    if (original === null) {
      try {
        fs.linkSync(staged, dest);
      } catch (error) {
        if (!['EPERM', 'ENOTSUP', 'EOPNOTSUPP', 'EXDEV', 'EMLINK'].includes(error.code)) throw error;
        safe(dest);
        console.warn('Hard links unavailable; using non-atomic exclusive copy for ' + dest);
        fs.copyFileSync(staged, dest, fs.constants.COPYFILE_EXCL);
      }
    } else {
      fs.renameSync(staged, dest);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
function replaceExisting(dest, original, updated) {
  stagedWrite(dest, original, updated);
}
let manifest = {};
let manifestPath;
let manifestOriginal = null;
let quiet = false;
function log(...args) {
  if (!quiet) console.log(...args);
}
function key(dest) {
  return path.relative(trustedRoot, dest).split(path.sep).join('/');
}
function record(dest, value) {
  manifest[key(dest)] = { version, sha256: hash(value) };
}
const versionPattern = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
function compareVersions(a, b) {
  const left = versionPattern.exec(a),
    right = versionPattern.exec(b);
  if (!left || !right) throw Error('Invalid managed version metadata');
  for (let i = 1; i <= 3; i++) {
    const delta = BigInt(left[i]) - BigInt(right[i]);
    if (delta !== 0n) return delta > 0n ? 1 : -1;
  }
  if (!left[4] || !right[4]) return left[4] ? -1 : right[4] ? 1 : 0;
  const x = left[4].split('.'),
    y = right[4].split('.');
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === undefined) return -1;
    if (y[i] === undefined) return 1;
    if (x[i] === y[i]) continue;
    const xn = /^\d+$/.test(x[i]),
      yn = /^\d+$/.test(y[i]);
    if (xn && yn) return BigInt(x[i]) > BigInt(y[i]) ? 1 : -1;
    if (xn !== yn) return xn ? -1 : 1;
    return x[i] > y[i] ? 1 : -1;
  }
  return 0;
}
function rejectDowngrade(installed, dest) {
  if (installed && compareVersions(installed, version) > 0)
    throw Error('Refusing downgrade from ' + installed + ' to ' + version + ': ' + dest);
}
function pristine(dest, value, src) {
  const item = manifest[key(dest)];
  return (
    (item && typeof item.version === 'string' && item.sha256 === hash(value)) ||
    (src && legacy[path.relative(root, src).split(path.sep).join('/')] === gitHash(value))
  );
}
function backup(dest, value, dry = false) {
  const target = dest + '.abhishreeteams-backup-' + hash(value).slice(0, 16);
  safe(target);
  if (exists(target)) {
    if (read(target) !== value) throw Error('Backup conflict: ' + target);
  } else if (!dry) stagedWrite(target, null, value, 0o600);
  log('Backup', target);
  if (!dry && !quiet)
    console.warn('Backup retained; review it before committing or exposing it to host discovery.');
}
function file(src, dest, action, dry) {
  safe(dest);
  const content = read(src),
    current = exists(dest) ? read(dest) : null;
  if (action === 'install') rejectDowngrade(manifest[key(dest)]?.version, dest);
  if (action === 'doctor') {
    if (current !== content) throw Error('Missing or modified managed file: ' + dest);
    log('OK', dest);
    return;
  }
  if (action === 'uninstall') {
    if (current === null) return;
    if (current !== content && !pristine(dest, current, src))
      throw Error('Refusing to delete changed file: ' + dest);
    log(dry ? 'Would remove' : 'Removed', dest);
    if (!dry) {
      safe(dest);
      if (read(dest) !== current) throw Error('File changed: ' + dest);
      fs.unlinkSync(dest);
    }
    return;
  }
  if (current !== null && current !== content) {
    if (!pristine(dest, current, src))
      throw Error(
        'Refusing to overwrite: ' + dest + '; edited or unrecognized content; back up and reconcile manually',
      );
    if (!opts.has('--upgrade'))
      throw Error('Refusing to overwrite: ' + dest + '; recognized older content; rerun with --upgrade');
    log(dry ? 'Would upgrade' : 'Upgraded', dest);
    backup(dest, current, dry);
    if (!dry) {
      stagedWrite(dest, current, content);
      record(dest, content);
    }
    return;
  }
  if (current === content) {
    log('Already installed', dest);
    if (!dry) record(dest, content);
    return;
  }
  log(dry ? 'Would install' : 'Installed', dest);
  if (!dry) {
    stagedWrite(dest, null, content);
    record(dest, content);
  }
}
function buildBlock(source, eol) {
  const body = source.replace(/\r?\n/g, eol);
  return (
    start +
    eol +
    '<!-- abhishreeteams:version=' +
    version +
    ';sha256=' +
    hash(normalize(body)) +
    ' -->' +
    eol +
    body +
    eol +
    end
  );
}
function parseMarkers(original, dest) {
  const markers = [];
  let offset = 0;
  let fence = null;
  for (const line of original.split(/(?<=\n)/)) {
    const trimmed = line.replace(/\r?\n$/, '');
    const delimiter = trimmed.match(/^ {0,3}(`{3,}|~{3,})/);
    if (delimiter) {
      if (!fence) fence = delimiter[1];
      else if (
        delimiter[1][0] === fence[0] &&
        delimiter[1].length >= fence.length &&
        /^ {0,3}(`{3,}|~{3,})\s*$/.test(trimmed)
      )
        fence = null;
    } else if (!fence && (trimmed === start || trimmed === end)) markers.push({ text: trimmed, offset });
    offset += line.length;
  }
  const starts = markers.filter((m) => m.text === start);
  const ends = markers.filter((m) => m.text === end);
  const a = starts[0]?.offset ?? -1;
  const b = ends[0]?.offset ?? -1;
  if (a < 0 !== b < 0 || (a >= 0 && (b < a || starts.length !== 1 || ends.length !== 1)))
    throw Error('Malformed managed section: ' + dest);
  return { a, b, fence };
}
function embeddedMetadata(block) {
  const match = block.match(
    /^<!-- abhishreeteams:begin -->(\r?\n)<!-- abhishreeteams:version=(\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.+-]+)?);sha256=([a-f0-9]{64}) -->\1([\s\S]*)\1<!-- abhishreeteams:end -->$/,
  );
  if (!match) return null;
  return { version: match[2], valid: hash(normalize(match[4])) === match[3] || hash(match[4]) === match[3] };
}
function embeddedPristine(block) {
  return embeddedMetadata(block)?.valid === true;
}
function agents(dest, action, dry) {
  safe(dest);
  const present = exists(dest);
  const original = present ? read(dest) : '';
  const source = read(path.join(root, 'adapters/portable/AGENTS.md')).trimEnd();
  const { a, b, fence } = parseMarkers(original, dest);
  const previousBlock = a >= 0 ? original.slice(a, b + end.length) : null;
  const eol = (previousBlock ?? original).includes('\r\n') ? '\r\n' : '\n';
  const block = buildBlock(source, eol);
  const metadata = previousBlock && embeddedMetadata(previousBlock);
  if (action === 'install') {
    rejectDowngrade(manifest[key(dest)]?.version, dest);
    rejectDowngrade(metadata?.version, dest);
  }
  if (action === 'doctor') {
    if (a < 0 || original.slice(a, b + end.length) !== block)
      throw Error('Missing or modified managed section: ' + dest);
    log('OK', dest);
    return;
  }
  if (action === 'uninstall') {
    if (a < 0) return;
    if (
      original.slice(a, b + end.length) !== block &&
      !pristine(dest, original.slice(a, b + end.length)) &&
      !embeddedPristine(original.slice(a, b + end.length))
    )
      throw Error('Refusing to remove changed section: ' + dest);
    let before = original.slice(0, a),
      after = original.slice(b + end.length);
    const preserveEmpty = before === eol;
    // Remove only the separators introduced by installation; preserve custom text.
    if (before.endsWith(eol)) before = before.slice(0, -eol.length);
    if (after.startsWith(eol)) after = after.slice(eol.length);
    const updated = before + after;
    log(dry ? 'Would update' : 'Updated', dest);
    if (!dry) {
      if (updated || preserveEmpty) replaceExisting(dest, original, updated);
      else {
        safe(dest);
        if (read(dest) !== original) throw Error('File changed: ' + dest);
        fs.unlinkSync(dest);
      }
    }
    return;
  }
  if (a >= 0) {
    const previous = original.slice(a, b + end.length);
    if (previous !== block) {
      if (!pristine(dest, previous) && !embeddedPristine(previous))
        throw Error(
          'Refusing to replace changed section: ' +
            dest +
            '; edited or unrecognized content; back up and reconcile manually',
        );
      if (!opts.has('--upgrade'))
        throw Error(
          'Refusing to replace changed section: ' + dest + '; recognized older block; rerun with --upgrade',
        );
      log(dry ? 'Would upgrade' : 'Upgraded', dest);
      backup(dest, original, dry);
      if (!dry) {
        stagedWrite(dest, original, original.slice(0, a) + block + original.slice(b + end.length));
        record(dest, block);
      }
    } else {
      log('Already installed', dest);
      if (!dry) record(dest, block);
    }
    return;
  }
  if (fence) throw Error('Unclosed Markdown fence: ' + dest);
  const oldPortable = legacy['adapters/portable/AGENTS.md'] === gitHash(original);
  if (oldPortable && !opts.has('--upgrade'))
    throw Error('Legacy portable instructions detected; rerun with --agents --upgrade');
  if (original && !oldPortable && !quiet)
    console.warn('Preserving existing unmarked AGENTS.md; review any redundant older team instructions.');
  const updated = (present && !oldPortable ? original + eol : '') + block + eol;
  log(dry ? 'Would update' : 'Updated', dest);
  if (oldPortable) backup(dest, original, dry);
  if (!dry) {
    stagedWrite(dest, present ? original : null, updated);
    record(dest, block);
  }
}
function main() {
  if (opts.has('--help') || opts.has('-h')) return log(help);
  if (opts.has('--version')) return log(require('../package.json').version);
  if (args.filter((a) => a === '--host').length > 1) throw Error('Duplicate --host');
  const valid = new Set(['--agents', '--host', '--doctor', '--uninstall', '--dry-run', '--upgrade']);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--host') {
      if (!args[++i] || args[i].startsWith('--')) throw Error('Missing --host value');
      continue;
    }
    if (!valid.has(args[i])) throw Error('Unknown argument: ' + args[i]);
  }
  if (opts.has('--agents') && opts.has('--host')) throw Error('--agents and --host are mutually exclusive');
  if (opts.has('--doctor') && opts.has('--uninstall'))
    throw Error('--doctor and --uninstall are mutually exclusive');
  const hostAt = args.indexOf('--host'),
    host = opts.has('--agents') ? 'portable' : hostAt >= 0 ? args[hostAt + 1] : 'gemini';
  if (!(opts.has('--agents') ? ['portable'] : ['gemini', 'claude', 'codex', 'copilot']).includes(host))
    throw Error('Unknown host: ' + host);
  const action = opts.has('--doctor') ? 'doctor' : opts.has('--uninstall') ? 'uninstall' : 'install',
    dry = opts.has('--dry-run');
  if (opts.has('--upgrade') && action !== 'install') throw Error('--upgrade requires install mode');
  trustedRoot = fs.realpathSync(host === 'portable' ? process.cwd() : os.homedir());
  if (host === 'portable' && action === 'install' && !exists(path.join(trustedRoot, '.git')))
    console.warn('No .git entry in current directory; installing into ' + trustedRoot);
  const home = trustedRoot,
    base =
      host === 'gemini'
        ? path.join(home, '.gemini/config/skills/abhishreeteams')
        : host === 'claude'
          ? path.join(home, '.claude/agents')
          : host === 'codex'
            ? path.join(home, '.codex/agents')
            : host === 'copilot'
              ? path.join(home, '.copilot/agents')
              : trustedRoot;
  manifestPath =
    host === 'portable'
      ? path.join(base, '.abhishreeteams', 'manifest.json')
      : path.join(base, '.abhishreeteams-manifest.json');
  safe(manifestPath);
  if (exists(manifestPath)) {
    manifestOriginal = read(manifestPath);
    const parsed = JSON.parse(manifestOriginal);
    if (
      !parsed ||
      parsed.schema !== 1 ||
      !parsed.files ||
      Array.isArray(parsed.files) ||
      typeof parsed.files !== 'object'
    )
      throw Error('Invalid installer manifest');
    for (const [file, entry] of Object.entries(parsed.files)) {
      if (
        !entry ||
        typeof entry.version !== 'string' ||
        !versionPattern.test(entry.version) ||
        typeof entry.sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(entry.sha256)
      ) {
        throw Error('Invalid installer manifest entry: ' + file);
      }
    }
    manifest = parsed.files;
  }
  const operations = [];
  const add = (src, dest) => operations.push((d) => file(src, dest, action, d));
  if (host === 'portable') {
    operations.push((d) => agents(path.join(base, 'AGENTS.md'), action, d));
    for (const dir of ['roles', 'protocols'])
      for (const f of list(path.join(root, dir)))
        add(path.join(root, dir, f), path.join(base, '.abhishreeteams', dir, f));
    add(
      path.join(root, 'optional-specialists.md'),
      path.join(base, '.abhishreeteams', 'optional-specialists.md'),
    );
  } else if (host === 'gemini') {
    for (const f of ['SKILL.md', 'optional-specialists.md']) add(path.join(root, f), path.join(base, f));
    for (const dir of ['roles', 'protocols'])
      for (const f of list(path.join(root, dir))) add(path.join(root, dir, f), path.join(base, dir, f));
  } else {
    const dir = path.join(root, 'adapters', host);
    for (const f of list(dir).filter((f) => f !== 'README.md')) add(path.join(dir, f), path.join(base, f));
  }
  // Preflight known conflicts. Unexpected I/O errors may leave completed files in place.
  if ((action === 'install' || action === 'uninstall') && !dry) {
    quiet = true;
    try {
      operations.forEach((op) => op(true));
    } finally {
      quiet = false;
    }
  }
  let completed = 0;
  try {
    for (const op of operations) {
      op(dry);
      completed++;
      if (!dry && action === 'install') {
        const next = JSON.stringify({ schema: 1, files: manifest }, null, 2) + '\n';
        if (next !== manifestOriginal) {
          stagedWrite(manifestPath, manifestOriginal, next);
          manifestOriginal = next;
        }
      }
    }
    if (!dry && action === 'uninstall' && manifestOriginal !== null) {
      safe(manifestPath);
      if (read(manifestPath) !== manifestOriginal) throw Error('Manifest changed during uninstall');
      fs.unlinkSync(manifestPath);
    }
  } catch (error) {
    throw Error(
      error.message +
        (dry || action === 'doctor'
          ? ''
          : '; operation incomplete after ' + completed + ' steps; resolve error and rerun'),
    );
  }
  log('AbhishreeTeams ' + action + (dry ? ' preview' : '') + ' complete');
}
try {
  main();
} catch (e) {
  console.error('abhishreeteams: ' + e.message);
  process.exitCode = 1;
}
