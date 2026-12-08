# CIVIC CONNECT

An end-to-end mini-project platform that connects citizens reporting public problems with university researchers and industry partners who can solve them.

## Run locally

### 1. Frontend

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

### 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

By default, with no `DATABASE_URL`, the API uses `civic_connect.db` for an instant local demo. For the requested MySQL setup, create the database and set this in `backend/.env`:

```env
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/civic_connect?charset=utf8mb4
```

The API creates its tables and seeds realistic community reports on first start.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Citizen | citizen@demo.com | Demo@123 |
| University | university@demo.com | Demo@123 |
| Industry | industry@demo.com | Demo@123 |
| Admin | admin@civicconnect.org | Admin@123 |

## Key capabilities

- Interactive Three.js isometric city hero, responsive across desktop and mobile.
- Secure password hashing, signed bearer sessions, role-restricted API actions.
- Citizens can report problems with photo data, category, location, and status tracking.
- Universities can express interest and send solution proposals; industry can offer technical support.
- Administrators can review reports, manage status, inspect users, and monitor collaborations.
