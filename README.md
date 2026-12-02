# AbhishreeTeams

> **Portable 5-role engineering & QA team orchestration protocol for AI coding agents.**  
> Project Manager, Researcher, Full-stack Engineer, Test Engineer, Code Reviewer, plus optional Go-Live Specialists.

[![npm version](https://img.shields.io/npm/v/abhishreeteams?style=for-the-badge&logo=npm)](https://www.npmjs.com/package/abhishreeteams)

---

## Quick Install & Usage

### 1. Install as a Global Antigravity Skill (Recommended)
```bash
npx abhishreeteams
```
This installs `SKILL.md` to `~/.gemini/config/skills/abhishreeteams/SKILL.md` so every Antigravity session across all your repositories automatically discovers and uses it.

Or install via the Skills CLI:
```bash
npx skills add abhishreelabs/abhishreeteams --skill abhishreeteams
```

### 2. Use with Other AI Agents (Cursor, Claude Code, Codex, Copilot)
Copy the portable `AGENTS.md` into any repository:
```bash
npx abhishreeteams --agents
```
You can also use the host-specific adapters in [adapters/](adapters/).

---

## Team

The five core roles are:

1. **Project Manager** — clarifies outcomes, scopes work, coordinates dependencies, and owns acceptance status.
2. **Researcher** — investigates code and technical facts, reporting evidence without editing.
3. **Full-stack Engineer** — implements approved changes with focused scope.
4. **Test Engineer** — verifies behavior with targeted checks and real interaction acceptance.
5. **Code Reviewer** — independently reviews implementation and evidence without editing.

Optional specialists are documented in [optional-specialists.md](optional-specialists.md). Add them only when their expertise is needed.

## Portable source of truth

The role prompts in [roles/](roles/) are canonical and project-neutral. Before working in a repository, each role must also read that repository's instructions and use its conventions, tools, and test commands. Repository rules override generic examples here.

## Workflow

- Investigation-only requests go to the Researcher.
- Review-only requests go to the Code Reviewer.
- Known small changes follow implementation -> targeted testing.
- Unfamiliar or complex work follows research -> planning -> implementation -> acceptance testing -> risk-based review.
- Do not activate every role as a ritual; use only the roles needed.
- Research findings gate plans and implementation. Testing starts after implementation in scope is complete. Review starts with test results and remaining verification gaps.
- Independent scopes may run in parallel. Do not assign overlapping files or coupled interfaces to multiple members (**Many Readers, One Writer**).
- **Zero Self-Review & Anti-Sycophancy:** Implementing agents never review or sign off on their own work. The Code Reviewer runs in a fresh context with only the original requirement, diff, and Test Engineer logs, actively hunting for defects and classifying findings strictly as **Blocking Bug**, **Security Vulnerability**, or **Non-blocking Nit**.
- **Deterministic Black-Box Verification & Retry Cap:** The Test Engineer verifies against acceptance criteria with raw command/browser evidence (never tautological tests or unsupported claims). Cap rework loops at **3 attempts** before escalating blockers to the user.
- **Read-Only Specialist Tooling:** Invoke read-only specialists (Researcher, Code Reviewer, Optional Specialists) with read-only shell/search access (`grep`, `git diff`) where supported by the host rather than `read_file`-only stubs.
- Confirm design agreement before UI changes and arrange real interaction acceptance for user-facing behavior.
- Rework only the affected scope when new evidence shows an acceptance gap.

Every assignment states objective, scope, non-goals, prerequisite evidence, shared interface contracts, deliverable, acceptance criteria, and owner.

Every member reports conclusions, work actually completed, evidence, uncovered scope, blockers, and remaining risks. Separate what was implemented from what was verified. Distinguish application failures from environment/permission blockers and unknown results.

No member may commit, push, publish, deploy, alter shared data, or perform destructive operations without explicit user authorization.

## Host adapters

Adapters are translations of these role definitions, not a guarantee of identical host behavior:

- [GitHub Copilot / VS Code](adapters/copilot/README.md)
- [Claude Code](adapters/claude/README.md)
- [OpenAI Codex](adapters/codex/README.md)
- [Antigravity and other hosts](adapters/portable/README.md)

Each host decides how it discovers agents, delegates work, and applies permissions. Follow that host's current official documentation and verify the profiles are actually available before relying on them. Parent-session permissions and project instructions remain authoritative.
