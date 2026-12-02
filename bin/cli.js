#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const args = process.argv.slice(2);
const pkgRoot = path.resolve(__dirname, '..');

if (args.includes('--help') || args.includes('-h')) {
  console.log(`abhishreeteams - Portable 5-role engineering & QA team orchestration

Usage:
  npx abhishreeteams              Install global skill (~/.gemini/config/skills/abhishreeteams/SKILL.md)
  npx abhishreeteams --agents     Copy portable AGENTS.md into current directory
  npx abhishreeteams --help       Show this help message
`);
  process.exit(0);
}

if (args.includes('--agents')) {
  const src = path.join(pkgRoot, 'adapters', 'portable', 'AGENTS.md');
  const dest = path.join(process.cwd(), 'AGENTS.md');
  fs.copyFileSync(src, dest);
  console.log(`Copied portable AGENTS.md to ${dest}`);
  process.exit(0);
}

const skillDir = path.join(os.homedir(), '.gemini', 'config', 'skills', 'abhishreeteams');
fs.mkdirSync(skillDir, { recursive: true });
const skillDest = path.join(skillDir, 'SKILL.md');
fs.copyFileSync(path.join(pkgRoot, 'SKILL.md'), skillDest);
console.log(`Installed abhishreeteams skill to ${skillDest}`);
