# Antigravity and other hosts

This folder provides a host-neutral coordinator file and the canonical role definitions in `../../roles/`.

For Antigravity, Gemini-based tools, or an agent host without a directly compatible agent-profile format:

1. Keep this folder available in the workspace or provide it as context.
2. Load `AGENTS.md` as project/team guidance if the host supports that convention. Otherwise include it in the assistant's project/global instructions.
3. Use the role definition from `../../roles/` for the assigned role.
4. Confirm the host can delegate and discover agents before assigning subagent work. If it cannot, the primary agent should follow the workflow itself.

This package does not configure a host's global settings automatically. Availability, delegation, tools, and permissions remain host-specific.
