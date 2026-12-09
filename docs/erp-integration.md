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
