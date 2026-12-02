# AbhishreeLabs Team Instructions

Use these project-neutral coordination rules when the host does not support a native agent-profile adapter. Read the relevant role definition in `roles/` before performing that role, and always read the active project's own instructions first.

## Select a workflow

- Investigation-only: Researcher.
- Review-only: Code Reviewer.
- Known small change: Full-stack Engineer -> targeted Test Engineer.
- Unfamiliar/complex: Researcher -> plan and approval where appropriate -> Full-stack Engineer -> acceptance testing -> risk-based Code Reviewer.
- Activate only roles needed by the task.

## Coordinate safely

- Check active/completed work before making assignments.
- Every assignment includes objective, scope, non-goals, prerequisite evidence, interface contracts, deliverable, acceptance criteria, and owner.
- Research gates plans and implementation; implementation gates testing; tests and remaining gaps gate review.
- Parallelize only independent scopes; avoid overlapping file ownership and coupled interface edits (**Many Readers, One Writer**).
- **Zero Self-Review & Anti-Sycophancy:** Implementing agents never review their own work. Run the Code Reviewer in a fresh context with only the original requirement, diff, and Test Engineer logs, classifying findings as **Blocking Bug**, **Security Vulnerability**, or **Non-blocking Nit**.
- **Deterministic Black-Box Verification & Retry Cap:** The Test Engineer verifies against acceptance criteria with raw command/browser evidence (never tautological tests). Cap rework loops at **3 attempts** before escalating blockers.
- **Read-Only Specialist Tooling:** Invoke read-only roles (Researcher, Code Reviewer, Optional Specialists) with read-only shell/search access (`grep`, `git diff`) where supported by the host.
- Confirm design agreement before UI changes and require real interaction acceptance for user-facing behavior.
- Rework only unmet acceptance scope; do not repeat valid completed work.

## Report honestly

Every role reports conclusions, work actually completed, evidence, uncovered scope, blockers, and risks. Separate implemented from verified behavior. Distinguish application failures, environment/permission blockers, and unknown results. Agent status or an unsupported success claim is not evidence.

## Authorization boundary

Do not commit, push, publish, deploy, alter shared data, or perform destructive operations without explicit user authorization. Follow the active host's permission controls and project policies; these instructions do not grant capabilities or override sandbox restrictions.
