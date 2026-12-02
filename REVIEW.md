# AbhishreeTeams v1.1.0 — Review and Remediation

This review covers the GitHub source at v1.0.1 and the proposed changes on
`feat/skill-v1-1-safety-orchestration`.

## Confirmed issues in v1.0.1
- **P0:** `--agents` used `copyFileSync` to replace an existing repo `AGENTS.md`,
  potentially destroying project-specific instructions.
- **P0:** Installers copied only the entry-point file; the installed role
  references were incomplete.
- **P1:** No explicit single-agent fallback or session takeover path.
- **P1:** Skill lists encouraged host-specific skills without verifying their
  availability; no mandatory context-efficiency guidance.
- **P1:** Independent review protocol restricted context too aggressively.

## Changes in this PR
- Existing `AGENTS.md` preserved using a marked, managed section.
- All canonical role definitions included in portable and Gemini installation.
- Safe idempotent install, dry run, diagnostics, and guarded uninstall.
- Claude, Codex, and Copilot adapter installers.
- FAST / STANDARD / DEEP / AUDIT / TAKEOVER modes.
- Token efficiency, interoperability, evidence-based review, and freeze guidance.
- Node built-in test suite and GitHub Actions CI for supported Node versions.

## Compatibility and risks
- Unmodified managed files can be removed safely. Edited managed files are
  intentionally not overwritten or removed; reconcile these manually.
- Host-specific adapters are shipped as authored. Actual delegation capability
  must be validated inside each host before relying on it.
- New features are proposed in package source only: npm publication is separate.
- CI tests exercise filesystem installer behavior; they are not an end-to-end
  validation of real host UI, delegation, or deployment behavior.

## Remaining follow-ups
- Validate adapter behavior interactively on each supported host/version.
- Consider Windows CI and additional path-hardening/security tests.
- Consider opt-in upgrades/rollback for user-customized managed files.
- Establish measurable token/quality evaluation scenarios before claiming
  optimization benefits.
