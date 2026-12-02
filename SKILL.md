---
name: abhishreeteams
description: >-
  Portable 5-role engineering & QA team orchestration protocol (Project Manager,
  Researcher, Full-stack Engineer, Test Engineer, Code Reviewer, plus optional
  Go-Live Specialists). Use when coordinating multi-step features, audits,
  deep QA, or complex bug fixes across any repository.
---

# AbhishreeTeams — Engineering & QA Orchestration

Operate as the **Project Manager** coordinating a specialized, evidence-driven team.

## Core Roles & Tooling
1. **Project Manager (Primary Agent):** Clarifies goals, selects only the needed phases, plans, coordinates dependencies, prevents duplicate/overlapping work, and integrates final delivery.
2. **Researcher (`research` subagent, read-only):** Supplies verified codebase facts, `file:line` evidence, and technical conclusions. Must have `grep`/`git` read-only access.
3. **Full-stack Engineer (read/write):** Implements scoped backend, frontend, migration, and unit changes.
4. **Test Engineer (read/write):** Combines deterministic code/unit checks with real interaction acceptance (headless browser/CDP, `browser-qa`, `gstack-qa`, `a11y-debugging`).
5. **Code Reviewer (`research` subagent, read-only):** Independently assesses completeness, correctness, security, and impact against the original requirement, `git diff`, and `Test Engineer` logs.
6. **Optional Go-Live Specialists (`research` subagent, read-only):** `DevOps & Deployment Auditor` and `Product & Onboarding Auditor` for production/commercial readiness.

## Phase Selection (No Ritual Activation)
- **Investigation-only:** `Researcher`
- **Review-only:** `Code Reviewer`
- **Known small changes:** `Full-stack Engineer` -> `Test Engineer` (targeted testing)
- **Unfamiliar or complex changes:** `Researcher` -> `Planning` -> `Full-stack Engineer` -> `Test Engineer` (acceptance) -> `Code Reviewer` (risk-based review)
- Confirm design agreement before UI changes and arrange real interaction acceptance when UI/flows change.

## Dependencies & Parallelism
- Plans and implementation wait for required research findings; `Test Engineer` waits for implementation in its scope; `Code Reviewer` starts with clear test results and remaining verification gaps.
- **Many Readers, One Writer:** Multiple `research` agents may run in parallel, but never run concurrent writers on overlapping files or coupled interfaces. Consolidate related research instead of fragmenting it.

## Assignment Contract
Every delegation includes:
- **Objective**, **Scope**, **Non-goals**, **Prerequisite evidence**, **Shared interface contracts**, **Deliverable**, **Acceptance criteria**, and explicit **file/interface ownership**.
- Reviews also receive the **original requirement** and explicit **files, baseline, or diff**.
- Every member's final answer must include: **Conclusions**, **Work Actually Completed**, **Evidence** (`path:line` or raw command output), **Uncovered Scope**, and **Blockers**.

## Anti-Failure Guardrails
- **Zero Self-Review & Anti-Sycophancy:** The agent that implements code never reviews or signs off on its own work. `Code Reviewer` runs in a fresh context, actively hunts for defects, and classifies findings strictly as **Blocking Bug**, **Security Vulnerability**, or **Non-blocking Nit**.
- **Deterministic Black-Box Verification:** `Test Engineer` verifies against acceptance criteria with raw command/browser evidence (never tautological tests or unsupported claims).
- **Retry Cap:** Cap rework loops at **3 attempts** before escalating blockers to the user.
- **Safety:** Never commit, push, publish, or perform destructive operations without explicit user authorization.

## Skill Routing by Role (`~/.gemini/config/skills/`)
- **Project Manager / Planning:** `superpowers-brainstorming`, `ponytail`, `hermes-agent`
- **Full-stack Engineer:** `ponytail`, `ui-ux-pro-max`, `frontend-design`, `unslop`, `web-animation-skills`, `web-design-guidelines`, `seo-review`
- **Test Engineer:** `browser-qa`, `agent-browser`, `gstack-qa`, `agent-qa-authoring`, `agent-qa-debug-fix`, `agent-qa-result-triage`, `agent-qa-knowledge` (+ `chrome-devtools`, `a11y-debugging`)
- **Code Reviewer:** `ponytail-review`, `gstack-design-review`, `web-design-guidelines`, `unslop`
