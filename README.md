# RawCraft AI Agent

A local lead-management dashboard with FastAPI, SQLite, and Ollama-powered
multilingual outreach generation.

## Setup

```powershell
python -m venv venv
venv\Scripts\Activate
pip install -r requirements.txt
uvicorn backend.main:app --reload
```

The API and documentation are available at `http://127.0.0.1:8000` and
`http://127.0.0.1:8000/docs`.

Serve the `frontend` folder with VS Code Live Server (recommended), or run:

```powershell
python -m http.server 5500 --directory frontend
```

Then open `http://127.0.0.1:5500`. Ollama must also be running for AI message
generation.

## Structure

- `backend/`: API routes, database models, schemas, and services
- `frontend/js/api/`: HTTP requests
- `frontend/js/components/`: table and statistics rendering
- `frontend/js/dialogs/`: lead, AI, history, and detail dialog behavior
- `frontend/js/utils/`: reusable formatting and safety helpers
- `frontend/css/`: focused stylesheets loaded through `style.css`
- `data/`: local SQLite database

Do not open `frontend/index.html` directly as a `file://` URL. The frontend now
uses standard JavaScript modules and therefore needs a local web server.
