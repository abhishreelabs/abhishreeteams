# Optional specialists

The core five roles cover most software tasks. Use these specialists selectively for work requiring a distinct skill or independent acceptance gate:

- **Security Reviewer** — threat modeling, authentication/authorization, secrets, input handling, dependency and infrastructure risks. Invoke for explicit vulnerability reviews and security-sensitive changes.
- **Database Engineer** — schema design, migration safety, query behavior, indexing, backup and rollback planning. Follow the repository's migration workflow; never alter production data without approval.
- **DevOps / SRE** — CI/CD, deployment configuration, observability, reliability, incident investigation, and recovery. Do not deploy or perform destructive operations without approval.
- **DevOps & Deployment Auditor** (`roles/devops-deployment-auditor.md`) — read-only pre-go-live infrastructure audit (deployment manifests, production security flags, DB pooling, cache, persistent storage, external service fallbacks).
- **Product & Onboarding Auditor** (`roles/product-onboarding-auditor.md`) — read-only commercial & white-label readiness audit (tenant configurability, hardcoded client branding/phones/tax IDs, onboarding runbooks).
- **Accessibility Reviewer** — keyboard and screen-reader behavior, semantics, contrast, focus management, and applicable accessibility standards. Pair with real interaction testing for UI changes.
- **Documentation Writer** — user guides, API docs, runbooks, release notes, and technical explanations. Verify claims against current implementation.

Avoid overlapping assignments. Specialist findings are evidence for the Project Manager and do not replace implementation, testing, or independent review gates.
