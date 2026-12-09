# JECRC / Mastersoft ERP integration investigation

**Date of inspection:** 2026-12-09
**Method:** a single read-only HTTP GET to the publicly reachable sign-in page at
`https://jecrc.mastersofterp.in/`, plus a public web search for developer
documentation. No login was attempted. No credentials, CAPTCHA answers, cookies,
session tokens, form POSTs or private paths were used. No automated submission
or scraping was performed.

## What can legitimately be established from the public page

| Area | Observation | Implication |
| --- | --- | --- |
| Platform | ASP.NET WebForms (`default.aspx`), `__VIEWSTATE`, `__EVENTVALIDATION`, `__doPostBack`, an obfuscated form action URL | Stateful, server-rendered forms; sessions are cookie-based. There is no documented REST API on this portal. |
| Credentials | Inputs `txt_username` and `txt_password`; a client-side `encryptData()` step uses `jsrsasign` with a per-page `RSA_MOD_B64`, `RSA_EXP_B64` and `RSA_NONCE` | Credentials are RSA-encrypted in the browser before postback. Any client reimplementation would be a credential-handling risk and is out of scope. |
| CAPTCHA | Four-character image CAPTCHA (`txtcaptcha`, `imgCaptcha`, `PageMethods.GetLoginCaptcha`), refresh button, separate CAPTCHA for password reset | A mandatory human check on the login path. It must not be solved, bypassed or automated. |
| Additional factors | Device-fingerprint script, virtual keyboard, hidden fields for email/mobile OTP (`hdnemailotp`, `hdnmobotp`, `hdnotpattemps`, …) | Server-side policies may require OTP. We cannot assume password + CAPTCHA is sufficient. |
| Remember Me | Client-side cookie holding usernames (`loadRememberedUsers`) | Usernames may be cached in the browser; CampusOS must never mirror this into a server-side credential store. |
| Mobile apps | Official Android app link `com.iitms.jecrc` and iOS QR code are advertised | A private mobile API probably exists, but it is not public or documented. Reverse engineering it without permission is not acceptable. |
| Documentation | No API documentation on the sign-in page; `robots.txt` returns 404 | No authorized public developer surface was found. |
| Other Mastersoft properties | Public search surfaced LIBMAN / LIBRFCAPI, `schoolapi.mastersofterp.in`, CIMS and FAAS portals | These are separate products (library, school, fees). Their existence does **not** grant access to JECRC student academic records. No calls were made. |

## Feasibility of each required capability

| Capability | Authorized mechanism found? | Milestone 1 behavior |
| --- | --- | --- |
| Authentication / session management | No. CAPTCHA + possible OTP + RSA client encryption are access controls, not an integration API. | Interface defined; methods throw `NotImplementedError`. CampusOS never asks for or stores ERP passwords. |
| Student profile | No documented endpoint. | Fictional profile, `source: "demo"`. |
| Attendance | No documented endpoint. | Fictional attendance records; real calculations run on demo records only. |
| Notices | No documented endpoint. | Fictional notices. |
| Assignments | No documented endpoint. | Fictional assignment list. |
| Assignment submission | No documented or authorized upload path; constraints unknown. | Disabled. No file is uploaded, no ERP form is posted. |
| Timetable / examinations | No documented endpoint. | Fictional schedule data. |

**Conclusion:** no legitimate, documented integration mechanism for JECRC student
records is available at this time. The connector interface is therefore
implemented with an explicitly labelled demo adapter. This is a deliberate
design decision, not an incomplete scraper.

## Alternatives considered

| Option | Assessment |
| --- | --- |
| **Official API / data-sharing agreement with JECRC + Mastersoft** | Recommended. Requires written authorization, scoped credentials, sandbox, rate limits and a documented data contract. |
| **Institution SSO (SAML/OAuth/OIDC) for identity + official API for data** | Good long-term shape: students authenticate with the university; CampusOS stores only opaque subject IDs, never ERP passwords. Still requires an official data API. |
| **Student-supplied exports (CSV/PDF) uploaded by the student** | Viable interim feature if the university permits it. Every imported value must be labelled by source and timestamp; no automated ERP access. Out of milestone 1 scope. |
| **Manual entry / calendar subscription provided by the student** | Acceptable and honest; user owns the data and can delete it. |
| **Browser automation of the WebForms portal** | Rejected: would have to handle CAPTCHA/OTP, risks violating access controls and terms of use, and produces fragile unauthorized access. |
| **Reverse engineering the official mobile app API** | Rejected without written permission; private endpoints are not an authorized integration mechanism. |

## Requirements for enabling live mode

1. Written authorization from JECRC University and Mastersoft naming the permitted data and operations.
2. A documented API or sanctioned integration endpoint with an environment for testing.
3. An approved student-consent flow. Students authenticate through the university's own mechanism; CampusOS must never collect ERP passwords.
4. Secrets held in a managed secret store (never in `.env` files in production), encrypted connection metadata, scoped least-privilege access.
5. Defined upload constraints (size, MIME types, retention, plagiarism/virus scanning) before any submission feature is enabled.
6. Audit logging, rate limiting, deletion/retention policy, and a privacy review.

Until all six are met, `ERP_CONNECTOR_MODE=live` is intentionally rejected at
runtime. The demo adapter's stated limitations are rendered in the dashboard and
Settings pages so no one mistakes fictional records for ERP data.

## Milestone 2 update — integration readiness (2026-12-09)

The public portal was **not re-inspected** in milestone 2. No new endpoint was
discovered and no request was made to the university. The conclusion above is
unchanged.

### Explicit capability reporting

`ErpConnector.getCapabilities()` now reports both demo-shaped flags and explicit
live flags. The JECRC adapter returns:

| Flag | Value | Meaning |
| --- | --- | --- |
| `supportsAuthentication` | false | No approved login mechanism; CAPTCHA/OTP must not be automated |
| `supportsAttendanceSync` | false | No documented attendance endpoint |
| `supportsNoticeSync` | false | No documented notice endpoint |
| `supportsAssignmentSync` | false | No documented assignment endpoint |
| `supportsAssignmentSubmission` | false | No authorized upload path; submission disabled |
| `supportsTimetableSync` | false | No documented timetable endpoint |
| `supportsExamSync` | false | No documented examination endpoint |

This is asserted by `packages/erp-connectors/src/capabilities.test.ts`.

### New contracts (interfaces only)

- `OfficialApiIntegration` — future sanctioned Mastersoft API; requires `isAuthorized()` and documented endpoints.
- `AuthorizedManualImport` — student-supplied CSV/manual data, always stamped `imported`/`manual`.
- `ErpSynchronizationService` — future authorized background sync; never browser automation.

`JECRC_INTEGRATION_READINESS` records `authorized: false` and the six requirements
listed above. It is surfaced in connector documentation and tests, not presented
as a working integration.

### Exact authorization and technical preconditions

1. A signed agreement with JECRC University and Mastersoft naming the permitted data, operations and retention period.
2. A documented API/sandbox (or approved bulk export) with base URL, schemas, error codes, rate limits and versioning.
3. Student consent and institution-controlled identity (SAML/OAuth/OIDC). CampusOS must never collect ERP passwords, CAPTCHA answers or OTPs.
4. Scoped credentials in a managed secret store; `ConnectionMetadata` holds only AES-GCM ciphertext plus a KMS key reference.
5. Upload constraints (size, MIME types, content scanning, retention) and a human confirmation step before any submission.
6. Audit log persistence, distributed rate limiting, deletion/export flows and a privacy review.

Until all six are satisfied, live mode stays disabled and all live capability
flags stay false. Student-owned data entered in CampusOS is explicitly labelled
and is never upgraded to "verified ERP" status automatically.

## Milestone 3 — exact requirements before enabling live ERP integration

No new request was made to the ERP. The following are the **minimum** items that
must exist before any live capability flag is changed.

### Official API access

- A signed agreement naming JECRC University and Mastersoft as authorizing a specific CampusOS integration.
- A documented API base URL, version, endpoint list, response schemas, error codes and published rate limits.
- A sandbox with representative (non-production) student data for end-to-end testing.
- A named data-processing agreement covering storage, retention and deletion of any records synced into CampusOS.

### Student data permissions

- Per-student, explicit, revocable consent that names each data category (attendance, notices, assignments, timetable, exams).
- Least-privilege access: a student may read only their own records; any service credential must be scoped to the agreed fields.
- A documented retention period and deletion/export path. CampusOS must never treat a screenshot, CSV or scraped page as verified ERP data.

### Assignment submission permissions

- Written confirmation that an approved submission endpoint exists and that CampusOS may use it.
- Published upload constraints: maximum size, allowed MIME types, content scanning, retry semantics and acknowledgement format.
- A mandatory human confirmation step showing the exact file and deadline before submission.
- A verifiable ERP receipt returned by the official API. A local upload, compression result or database row is never a submission receipt.

### Authentication integration

- Institution-controlled SSO (SAML/OIDC/OAuth) used by the student; CampusOS never asks for, transmits or stores ERP passwords, CAPTCHA answers or OTPs.
- No automation of WebForms postbacks, CAPTCHA, virtual keyboard or OTP challenges.
- Session mapping from the institution identity to a CampusOS user via an opaque subject identifier only.

### API credentials and rotation

- Credentials issued by the university/Mastersoft, stored in a managed secret store; only a key reference (`ERP_CLIENT_SECRET_REF`) belongs in configuration.
- Documented rotation schedule (e.g. 90 days), emergency revocation path, and audit trail for every use.
- Separate sandbox and production credentials; no credential reuse across environments.
- Encryption in transit and at rest, with access logs that never contain secrets, cookies or tokens.

Until every item is satisfied, `ERP_CONNECTOR_MODE=live` remains blocked and
all `supports*` capability flags remain `false`. Web Push and email notifications
in milestone 3 refer only to user-owned CampusOS data, never to ERP records.
