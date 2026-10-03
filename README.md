# Choyon Portfolio + Voluntary Location Sharing

A premium React portfolio with an explicit location-sharing flow and a private FastAPI dashboard API.

## Project structure

- `frontend/` React + TypeScript + Vite portfolio
- `backend/` FastAPI API + SQLAlchemy persistence
- `backend/data/` local SQLite storage for development

## Local development

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env  # Windows
# or cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Set a strong `ADMIN_TOKEN` in `.env` before exposing the API to the internet.

### Frontend

```bash
cd frontend
npm install
# copy .env.example to .env and update VITE_API_BASE_URL when needed
npm run dev
```

## Deployment

### Frontend

Vercel / Netlify / GitHub Pages are suitable for the React build. Set:

`VITE_API_BASE_URL=https://YOUR-API-DOMAIN`

### Backend

Run the supplied `Dockerfile` on Cloud Run, Render, Railway, or another container host. For production use PostgreSQL by setting `DATABASE_URL`.

### Security

- The browser requests permission before collecting coordinates.
- Exact location is stored only after the visitor consents.
- The public site never exposes the stored visitor map.
- Admin endpoints require `Authorization: Bearer <ADMIN_TOKEN>`.
- Location submission is rate-limited in memory.
- Do not commit `.env` files or database files.

## Accuracy note

The client asks the browser for high-accuracy coordinates and watches briefly for a better reading. No website can guarantee perfect GPS accuracy because the browser ultimately depends on the device, operating system, sensors, network conditions, and the permissions chosen by the visitor. The recorded `accuracy` value is stored alongside each coordinate so the dashboard can show what the device reported.
