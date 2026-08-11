# RawCraft LeadFlow

A local lead-management and outreach application built with FastAPI, SQLite, Vanilla JavaScript, and Ollama.

RawCraft LeadFlow helps users import business leads from CSV or Excel files, organise lead information, track outreach activity, and generate multilingual messages using a locally running large language model.

## Features

- Import leads from CSV and Excel (`.xlsx`) files
- Preview and validate imported records
- Detect duplicate leads during import
- Add, edit, view, and delete leads
- Search leads and filter them by status
- Track leads as New, Contacted, Interested, and other statuses
- Generate initial and follow-up outreach messages
- Generate messages in multiple languages
- Store outreach history for each lead
- Track generated, sent, and replied messages
- Open prepared messages in WhatsApp or an email client
- View lead statistics on the dashboard
- Process data locally without requiring a paid AI API

## Technology Stack

### Backend

- Python
- FastAPI
- Uvicorn
- SQLAlchemy
- SQLite
- Pydantic
- OpenPyXL
- HTTPX

### Frontend

- HTML
- CSS
- Vanilla JavaScript
- JavaScript modules

### Local AI

- Ollama
- Locally installed language model

## Screenshots

Screenshots can be added here after they are stored in a `screenshots` folder.

```markdown
![Dashboard](screenshots/dashboard.png)
![Lead Import](screenshots/lead-import.png)
![AI Outreach](screenshots/ai-outreach.png)
```

## Project Structure

```text
RawCraft_AI_Agent/
├── backend/
│   ├── database/
│   │   └── database.py
│   ├── models/
│   │   ├── lead.py
│   │   └── outreach.py
│   ├── routes/
│   │   ├── ai.py
│   │   └── leads.py
│   ├── schemas/
│   │   ├── ai.py
│   │   └── lead.py
│   ├── services/
│   │   ├── lead_import.py
│   │   └── ollama_service.py
│   └── main.py
├── frontend/
│   ├── css/
│   ├── js/
│   │   ├── api/
│   │   ├── components/
│   │   ├── dialogs/
│   │   └── utils/
│   └── index.html
├── migrate_outreach_tracking.py
├── requirements.txt
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Before running the application, install:

- Python 3.11 or later
- VS Code or another code editor
- Ollama
- VS Code Live Server extension, or another local HTTP server

## Installation

### 1. Clone the repository

```powershell
git clone https://github.com/Marsh0007/rawcraft-ai-agent.git
cd rawcraft-ai-agent
```

### 2. Create a virtual environment

```powershell
python -m venv venv
```

### 3. Activate the virtual environment

In PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

If PowerShell blocks the activation script, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

### 4. Install the dependencies

```powershell
python -m pip install -r requirements.txt
```

## Running the Application

The backend, frontend, and Ollama must run at the same time.

### 1. Start Ollama

Make sure Ollama is installed and running. The language model configured in `backend/services/ollama_service.py` must also be available locally.

You can verify Ollama with:

```powershell
ollama list
```

### 2. Start the FastAPI backend

From the project root:

```powershell
python -m uvicorn backend.main:app --reload
```

The backend will be available at:

- API: `http://127.0.0.1:8000`
- Swagger documentation: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

### 3. Start the frontend

#### Option A: VS Code Live Server

Right-click `frontend/index.html` and select:

```text
Open with Live Server
```

Make sure you open `frontend/index.html`, not the project root.

#### Option B: Python HTTP server

From the project root, run:

```powershell
python -m http.server 5500 --directory frontend
```

Then open:

```text
http://127.0.0.1:5500
```

Do not open `frontend/index.html` directly with a `file://` address. The frontend uses JavaScript modules and requires a local web server.

## Lead Import

The application supports CSV and Excel files.

Typical lead fields include:

- Business name
- Category
- Phone
- Email
- Website
- Location
- Notes
- Status

Before saving imported records, the application provides a preview and validates the available data. Duplicate detection helps prevent the same leads from being imported repeatedly.

## Outreach Workflow

1. Import leads from CSV or Excel, or add them manually.
2. Search and filter the lead list.
3. Select a lead and generate an AI outreach message.
4. Choose the language and message type.
5. Review and edit the generated message.
6. Open the message in WhatsApp or an email client.
7. Update the outreach status.
8. Review the saved outreach history.

## API Overview

### Leads

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/leads` | List leads |
| `POST` | `/api/leads` | Create a lead |
| `GET` | `/api/leads/{id}` | Get one lead |
| `PUT` | `/api/leads/{id}` | Update a lead |
| `DELETE` | `/api/leads/{id}` | Delete a lead |

### AI Outreach

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/ai/leads/{id}/outreach` | Generate an outreach message |
| `GET` | `/api/ai/leads/{id}/history` | Get outreach history |
| `PATCH` | `/api/ai/outreach/{id}/status` | Update outreach status |

Interactive API documentation is available at:

```text
http://127.0.0.1:8000/docs
```

## Local Data and Privacy

Lead information is stored locally in a SQLite database. AI message generation is performed through Ollama running on the local computer.

Database files, imported spreadsheets, virtual environments, and environment files should not be committed to GitHub.

## Current Limitations

- Ollama must be running for AI message generation.
- WhatsApp and email actions open the corresponding external application.
- The application is designed primarily for local use.
- It does not automatically send messages in the background.

## Future Improvements

- User authentication
- Exportable outreach reports
- Advanced dashboard analytics
- Additional import-column mapping options
- Lead scoring and prioritisation
- Deployment configuration
- Automated testing

## Purpose

This project demonstrates practical experience with:

- Data import and validation
- CSV and Excel processing
- Data cleaning and duplicate detection
- Relational data storage
- REST API development
- CRUD operations
- Modular frontend development
- Local AI integration
- Outreach-status tracking

## Author

**Gaurav Tiwari**

GitHub: [Marsh0007](https://github.com/Marsh0007)