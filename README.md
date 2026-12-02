# AbhishreeTeams

> Portable engineering and QA orchestration for AI coding agents. Select the
> smallest useful workflow, verify actual behavior, and preserve project rules.

[![npm version](https://img.shields.io/npm/v/abhishreeteams?style=for-the-badge&logo=npm)](https://www.npmjs.com/package/abhishreeteams)

## Install

**Gemini / Antigravity global skill**:

```bash
npx abhishreeteams
```

This installs `SKILL.md`, all canonical role files, supporting specialist
information, and orchestration protocols under
`~/.gemini/config/skills/abhishreeteams/`.

**Portable repository instructions** (Cursor or other hosts that consume `AGENTS.md`):

```bash
npx abhishreeteams --agents
```

This keeps existing `AGENTS.md` content and adds a marked AbhishreeTeams section.
It also installs roles, protocols and specialist guidance under `.abhishreeteams/`.
Running the command again is safe; modified managed content is never
silently overwritten.

**Dedicated agent profiles** (host-specific behavior and tools vary):

```bash
npx abhishreeteams --host claude
npx abhishreeteams --host codex
npx abhishreeteams --host copilot
```

These install bundled profiles to the host's default *personal* agent directory.
For project-local host agent profiles, review and copy the definitions in
[adapters/](adapters/) manually. Host availability must be verified in
the host itself. Existing conflicting files are not overwritten.

You can also use the community Skills CLI:

```bash
npx skills add abhishreelabs/abhishreeteams --skill abhishreeteams
```

This is a separate installer with its own supported destinations.

## Upgrade an existing installation

```bash
npx abhishreeteams --upgrade --dry-run
npx abhishreeteams --upgrade
npx abhishreeteams --agents --upgrade
npx abhishreeteams --host claude --upgrade
```

The upgrade recognizes exact v1.0.1 shipped content and subsequently installed
content recorded in a versioned SHA-256 manifest. It backs up changed pristine
files before replacement; edited managed files are refused. For a customized
legacy unmarked AGENTS.md, existing text is preserved, so reconcile redundant
old team instructions manually. Keep manifests intact and review backups before
removing them. The managed AGENTS.md block also carries its own body hash,
so a pristine block can be upgraded even when the manifest is missing.
Hashes detect accidental edits, not malicious modifications. Ordinary installs never overwrite differing files.

## CLI maintenance

```bash
npx abhishreeteams --doctor       # default Gemini / Antigravity
npx abhishreeteams --uninstall    # default Gemini / Antigravity
npx abhishreeteams --agents --dry-run
npx abhishreeteams --agents --doctor
npx abhishreeteams --agents --uninstall
npx abhishreeteams --host claude --doctor
npx abhishreeteams --version
```

For the default installation, omit the selector (or use `--host gemini`).
Otherwise use the same `--agents` or `--host` selector when diagnosing or removing
an installation. `--uninstall` removes only unchanged managed content and
preserves unrelated `AGENTS.md` instructions. Existing modified managed
files must be reconciled manually. If a conflict exists, installation fails
rather than replacing the file. Run the installer only in a trusted workspace
with no concurrent filesystem writers. Individual file changes are guarded,
but a crash or filesystem failure can leave a partial installation; rerun the
same command after resolving the reported error (including `--upgrade` if used).
New files are staged before publication. On filesystems without hard-link
support, the installer warns and falls back to non-atomic exclusive copying.
A crash during that fallback can leave an incomplete file; inspect and move
it aside before retrying. A hard crash can leave `.abhishreeteams-tmp-*`
directories; inspect and remove these manually once no installer is active.
Symlinks above the canonical home/workspace root are supported; symlinks below
it are refused, including dotfiles-manager links. Invalid UTF-8 is refused.
Backups and empty directories are retained intentionally. Backups and the
manifest may appear in Git status or host discovery directories; review them
before committing. Host discovery behavior needs interactive validation.
If a dotfiles manager symlinks a destination below home, install manually
in the resolved target following the host instructions. If an editor converts
line endings in a tracked file, its byte-exact hash no longer matches; back up
and compare the content with the original release before moving it aside and
reinstalling. --agents targets the current directory, not necessarily a Git
repository.

## Execution modes

| Mode | When | Typical activities |
| --- | --- | --- |
| FAST | Small, known change | Implement and targeted verification |
| STANDARD | Normal feature/fix | Implement, test, risk-based review |
| DEEP | Cross-system or complex | Research, plan, implement, test, independent review |
| AUDIT | Investigate/readiness | Read-only evidence collection and gap report |
| TAKEOVER | Resume or freeze development | Reconcile prior work, finish pending scope, audit |

The canonical role descriptions are in [roles/](roles/). The five
engineering roles are Project Manager, Researcher, Full-stack Engineer,
Test Engineer, and Code Reviewer. These are responsibilities, **not a
requirement to launch five subagents**. Optional specialists are documented
in [optional-specialists.md](optional-specialists.md).

If native subagents are unavailable, one agent may execute the phases
sequentially. It must not pretend independent review took place.

## Safety and efficiency

See [SKILL.md](SKILL.md), [efficiency protocol](protocols/efficiency.md),
and [takeover protocol](protocols/takeover.md). Key properties:

- Minimal necessary roles and skill loading; targeted reads and reused evidence.
- Ponytail, GSD, and Superpowers integration only if actually present.
- Many Readers, One Writer, avoiding concurrent conflicting edits.
- Evidence-based verification, reviewer read-only context, and honest gaps.
- No commit, push, merge, publication, deployment or shared-data modification
  without the relevant authorization.
- No guarantee of future production uptime from a point-in-time audit.

## Development

Requires Node.js 18 or later. The installer uses only Node core modules.

```bash
npm test
npm run verify:legacy # requires public npm registry access
```

The tests cover cross-host installer behavior, non-destructive `AGENTS.md`
editing, idempotence, conflict refusal, diagnostics, uninstall, and dry-run.
The suite packs and installs the actual tarball into an isolated project and
checks the shipped files. A separate registry check compares legacy hashes
and fixtures with the published v1.0.1 tarball.
GitHub Actions checks Node 18 (legacy compatibility), 22 and 24 on Linux,
plus Node 24 on Windows and macOS. See [CHANGELOG.md](CHANGELOG.md) for release history.
Only maintained Node releases are recommended for production.

## Host adapters

- [Claude Code](adapters/claude/README.md)
- [Codex](adapters/codex/README.md)
- [GitHub Copilot](adapters/copilot/README.md)
- [Portable / Gemini](adapters/portable/README.md)

Adapters are translations of role definitions, not identical capability
guarantees. Follow the active project's own instructions and host permissions.

## License

MIT. See [LICENSE](LICENSE).
