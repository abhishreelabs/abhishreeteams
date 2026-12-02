# Changelog

## 1.1.0

### Added
- FAST, STANDARD, DEEP, AUDIT and TAKEOVER execution modes; context-efficiency
  and session-freeze protocols.
- Explicit single-agent fallback and interoperability with installed skills.
- Complete portable and Gemini role delivery, Claude/Codex/Copilot profile
  installation, diagnostics, dry run, guarded removal and version output.
- Node installer regression tests and Linux/Windows/macOS CI.
- Explicit hash-verified upgrades with backups and v1.0.1 migration.

### Fixed
- Portable installation no longer overwrites existing project instructions.
- Managed instructions preserve existing LF/CRLF content and reject malformed,
  duplicate, nested or modified sections.
- Existing files are checked before modification; project instruction updates
  use staged replacement, including new files. Invalid UTF-8 is refused.
- Canonical trusted roots permit symlinks above home or workspace; symlinks
  below that root and invalid host paths are refused.
- Independent review can inspect relevant read-only context rather than
  relying exclusively on the diff and test logs.

### Compatibility and limitations
- Node 18 remains the compatibility floor; maintained Node releases are
  recommended for production.
- Modified managed content requires manual reconciliation.
- Install in a trusted workspace without concurrent writers. Multi-file
  operations are not transactional; unexpected I/O errors can leave partial
  progress. Resolve the error and rerun. Symlink checks do not guarantee
  protection against adversarial concurrent filesystem changes.
- Native host discovery and delegation still need interactive validation.
  No token-savings benchmark is claimed.

## 1.0.1

- Initial npm CLI and portable five-role orchestration.
