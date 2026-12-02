# Token and Context Efficiency

1. Start from current task and minimal necessary repo context; do not scan all
   directories or load every role/skill by default.
2. Discover relevant optimization skills (including Ponytail when available);
   read their real instructions before invoking them.
3. Prefer file-limited grep, diff hunks, commit history, relevant tests, and
   small command outputs. Broaden only when evidence is insufficient.
4. Reuse verified previous research, plans, logs, and accepted requirements;
   revalidate only facts that may have changed.
5. Delegate only when valuable; pass concise findings and file references,
   not repeated full-context dumps. Never launch redundant researchers.
6. Keep tests proportionate to impact while respecting safety. Report untested
   paths rather than inventing verification or sacrificing correctness.
7. Distinguish application failures, permission/environment blockers, and
   unknowns. Prevent endless retries: max three scoped repair loops.
