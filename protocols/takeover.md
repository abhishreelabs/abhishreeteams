# Session Takeover and Development Freeze

## Reconcile before changing anything
- Identify repository, target branch, user goal, and previous session state.
- Inspect current branch, working tree, recent relevant commits, open PRs,
  existing plans, and stated acceptance criteria using targeted reads.
- Separate completed and verified tasks from partially complete and blocked
  tasks. Avoid repeating completed work or overwriting uncommitted edits.
- Verify tooling availability; do not pretend inaccessible local sessions,
  agent histories, credentials, or deployments were inspected.

## Continue safely
- Choose FAST/STANDARD/DEEP/AUDIT depending on outstanding risks.
- Assign remaining tasks with explicit ownership and dependency contracts.
- Do not commit/push/deploy unless authorized for that action. Review security,
  migrations, dependencies, tests, and rollback expectations before release.

## Freeze / final audit
- Review branch synchronization, status, CI, deployment health, domain/DNS,
  secrets management, database safety and backup/restore evidence, alerting,
  and recovery procedures where applicable and accessible.
- Production status is an observation, never a guarantee of uptime.
- Report a crisp release ledger: Completed, Verified, Not verified,
  Pending, Blockers, and Next owner/action. Mark inaccessible checks honestly.
- No automatic destructive cleanup, production migration, merge, or publish.
