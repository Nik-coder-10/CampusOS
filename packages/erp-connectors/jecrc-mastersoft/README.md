# JECRC Mastersoft connector

The TypeScript implementation lives in [`../src/jecrc-mastersoft`](../src/jecrc-mastersoft).
This directory is reserved for university-specific configuration and a future
authorized live adapter.

Current status: **demo only**. The public login interface was inspected
read-only; findings and limits are documented in
[`docs/erp-integration.md`](../../../docs/erp-integration.md). No credentials,
CAPTCHA values, cookies, session tokens or private endpoint URLs are stored in
this repository.

Rules for any future live implementation:

1. Obtain written authorization and an approved integration mechanism from JECRC / Mastersoft.
2. The student must authenticate through that approved mechanism; CampusOS must never proxy or harvest ERP passwords.
3. Never solve, bypass or automate CAPTCHA, OTP or other access controls.
4. Prefer explicit user consent for each operation; submission must be reviewed by the student before it occurs.
5. Keep all ERP-specific code behind `ErpConnector` so the frontend does not change.
