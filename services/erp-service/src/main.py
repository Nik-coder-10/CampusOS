"""ERP integration service scaffold.

Milestone 1 intentionally exposes no authentication, scraping or submission
endpoint. Keep all ERP-specific access behind an approved adapter and never
accept, log or persist ERP passwords, CAPTCHA answers or session cookies.
"""

from fastapi import FastAPI

app = FastAPI(title="CampusOS ERP service", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "mode": "scaffold", "erp_integration": "not-implemented"}


@app.get('/connector')
def connector_info() -> dict[str, object]:
    return {
        "provider": "jecrc-mastersoft",
        "mode": "demo",
        "authorized": False,
        "note": "No live ERP integration is approved or implemented. See docs/erp-integration.md.",
    }
