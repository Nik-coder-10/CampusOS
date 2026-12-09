# ERP service (scaffold)

Python/FastAPI service reserved for a future **authorized** Mastersoft
integration. It currently exposes only `/health` and `/connector`, both of which
state that no live ERP integration exists.

Run locally (after installing the dependencies):

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -e .
uvicorn src.main:app --reload --port 8001
```

No credentials, CAPTCHA handling, cookies or private portal paths belong here
until JECRC/Mastersoft provides an approved integration mechanism.
