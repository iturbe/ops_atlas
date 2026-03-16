## AI Ops Atlas Studio

Local multi-page web app for exploring an AI Ops competency atlas and sketching AI agent designs.

### Project structure

```text
frontend/
  index.html          # Home + workflow landing page
  atlas.html          # Atlas experience (CSV → interactive map)
  scenario-lab.html   # Scenario Lab scenario-to-agent designer
  styles.css          # Shared visual language across pages
  atlas.js            # Atlas page behavior
  scenario-lab.js     # Scenario Lab behavior + API wiring
  home.js             # Home page workflow loading + animations
  shared.js           # Shared browser utilities

backend/
  app.py              # Flask app with health, atlas summary, and Scenario Lab endpoints
  prompts.py          # Prompt scaffolding and JSON schema for LLM calls
  csv_loader.py       # Utility for loading atlas CSV data + retrieval helpers
  requirements.txt    # Python dependencies
  .env.example        # Example environment configuration

data/
  atlas.csv           # Sample atlas data
```

### Running the frontend (served by Flask, dynamic Scenario Lab + workflow)

The Flask backend also serves the frontend pages and assets, so you only need **one** local server running.

Once the backend is running (see below), open:

- **Home:** `http://127.0.0.1:5000/` – landing + workflow visualization (loads `/data/my_workflow.md`).
- **Atlas:** `http://127.0.0.1:5000/atlas` – Atlas experience (CSV → interactive map).
- **Scenario Lab:** `http://127.0.0.1:5000/scenario-lab` – Scenario Lab scenario-to-agent designer (calls the same Flask app).

The Atlas page still expects a CSV with columns:
`Theme, Subtheme, Title, Definition, Details, Notes/Example/Extras`.

### Running the backend (Flask + OpenAI Responses)

1. Create and activate a virtual environment (optional but recommended):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Create a `.env` file in `backend/` (or copy `.env.example`):

- Point `ATLAS_CSV_PATH` at the Atlas CSV (by default, `../data/atlas.csv`).
- Set `OPENAI_API_KEY` to a valid key.
- Optionally set `OPENAI_MODEL` (defaults to `gpt-4.1-mini`).

4. Start the server from the `backend/` directory:

```bash
python app.py
```

The Flask app will start on `http://127.0.0.1:5000` with these endpoints:

- `GET /health` – basic health check (legacy).
- `GET /atlas` – full atlas rows (legacy).
- `GET /api/health` – health check plus atlas summary.
- `GET /api/atlas/summary` – summary stats for the Atlas CSV.
- `POST /api/generate-agent` – Scenario Lab: scenario + controls → grounded agent blueprint JSON.

Scenario Lab (`scenario-lab.html`) calls `POST /api/generate-agent` directly from the browser. The OpenAI API key is only used server-side inside `backend/app.py`.

