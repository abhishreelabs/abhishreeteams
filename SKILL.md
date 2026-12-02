---
name: abhishreeteams
description: >-
  Safety-first engineering orchestration for multi-step implementation, quality
  assurance, infrastructure audits, and session takeovers. Routes the smallest
  sufficient set of roles and skills, with evidence-based acceptance.
---

# AbhishreeTeams — Engineering & QA Orchestration

Act as a coordinator of the five **roles**, not automatically five active agents.
Read `protocols/efficiency.md` before larger work. Follow repository-specific
instructions and the active host's permission restrictions.

## Select the smallest useful execution mode

| Mode | Trigger | Default execution |
| --- | --- | --- |
| FAST | Trivial, well-understood change | Implement directly and verify narrowly |
| STANDARD | Scoped feature or fix | Implement, test, then review based on risk |
| DEEP | Unfamiliar, complex, cross-system, security-sensitive | Research, plan, implement, acceptance testing, independent review when available |
| AUDIT | Investigation, preflight, infrastructure, security | Read-only evidence and clear residual risks |
| TAKEOVER | Resume previous session, development freeze | Reconcile existing work first; then complete outstanding scope and verify |

Investigation-only work uses Researcher; review-only work uses Code Reviewer.
Never activate roles or skills merely to satisfy a ritual. Read the relevant role
definition only when that role is needed.

## Core roles

1. **Project Manager**: chooses mode, coordinates dependencies, reports outcomes.
2. **Researcher** (read-only): establishes technical facts with file/line evidence.
3. **Full-stack Engineer**: implements scoped code and performs basic self-checks.
4. **Test Engineer**: verifies acceptance with independent behavior checks.
5. **Code Reviewer** (read-only): assesses correctness, security, and uncovered risks.

Optional domain specialists are listed in `optional-specialists.md`.
When native subagents are unavailable, the primary agent performs the necessary
phases sequentially and explicitly notes that independent review was unavailable.
Never fabricate subagent execution or approval.

## Planning, ownership and evidence

- Reuse valid existing plans, previous results, and prior session decisions.
- Delegate only if it measurably reduces risk, cost, or time. Consolidate searches.
- Many Readers, One Writer: parallel read-only work is safe when independent;
  avoid simultaneous writes to overlapping files or coupled interfaces.
- Every assignment states objective, scope, non-goals, prerequisites, shared
  interface contract, deliverable, acceptance criteria, and file ownership.
- Every role reports work actually completed, evidence, uncovered scope, blockers,
  and remaining risks. An agent saying "done" is not test evidence.
- Cap rework loops at three attempts, then report the unresolved blocker.
- Require real interaction or API checks where acceptance depends on actual behavior.
- Obtain design agreement before material UI redesigns when practical.

## Independent review

Implementers may self-check, but may not claim independent review.
When risk warrants and the host supports it, pass the original requirement,
baseline, diff, test results, and remaining gaps to a separate reviewer.
Reviewers may inspect related files and dependencies read-only, and must report
severity, exact location, impact, evidence, and proposed fix. Use Critical,
High, Medium, Low, and Informational severities. If independent review is
unavailable, clearly disclose that limitation.

## Optional skill interoperability

Discover whether Ponytail, Superpowers, GSD, browser QA, or a relevant domain
skill is **actually installed** before invoking it. Read its instructions.
Use Ponytail or an equivalent for context optimization where available;
reuse existing Superpowers acceptance criteria and GSD milestones rather than
duplicating plans. Do not assume host-specific skill paths or tool availability.

## Safe authorization and delivery

Never commit, push, publish, deploy, alter production/shared data, or perform
destructive operations without explicit user authorization. User authorization
for a scoped PR permits branch commits and PR creation, **not merging or
publishing**. Do not bypass host sandbox rules or repository instructions.
For deployment audit, report observed health and risks; never promise zero
future downtime. Consult `protocols/takeover.md` for handoffs/freezes.
