# Checkpoint 3 — Authentication: PostgreSQL + JWT + Login/Register UI

**Date:** 2026-12-02

---

## What was built

Full authentication system: a PostgreSQL-backed user store, JWT-based session tokens, protected API routes, and dark-themed login/register screens on the frontend.

---

## Database setup

**PostgreSQL 18** was already installed and running as a Windows service (`postgresql-x64-18`).

A dedicated database and user were created:

```sql
CREATE DATABASE opsledger;
CREATE USER opsledger_user WITH PASSWORD 'opsledger123';
GRANT ALL PRIVILEGES ON DATABASE opsledger TO opsledger_user;
ALTER DATABASE opsledger OWNER TO opsledger_user;
```

The `users` table is auto-created by SQLAlchemy when the backend starts (`Base.metadata.create_all(bind=engine)` in `main.py`). You never need to create it manually.

---

## New backend files

```
backend/
├── app/
│   ├── db/
│   │   ├── database.py     ← SQLAlchemy engine, session, Base, get_db()
│   │   └── models.py       ← User model (id, email, name, password, created_at)
│   └── api/
│       ├── deps.py         ← get_current_user() JWT auth dependency
│       └── routes_auth.py  ← POST /api/v1/auth/register and /login
```

### `backend/app/db/database.py`

Creates the database connection using the `DATABASE_URL` from `.env`.

```python
engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine)
```

**Key detail:** The connection string must use `postgresql+psycopg2://` (not just `postgresql://`) because SQLAlchemy 2.x defaults to the newer psycopg3 driver which isn't installed. Using `+psycopg2` explicitly tells it to use the psycopg2 driver we installed.

```
DATABASE_URL=postgresql+psycopg2://opsledger_user:opsledger123@localhost:5432/opsledger
```

### `backend/app/db/models.py`

The `users` table schema:

| Column | Type | Notes |
|---|---|---|
| `id` | Integer | Primary key, auto-incremented |
| `email` | String | Unique, indexed |
| `name` | String | Display name |
| `password` | String | bcrypt hash — the plaintext password is NEVER stored |
| `created_at` | DateTime | Auto-set to UTC now on insert |

### `backend/app/api/routes_auth.py`

Two public endpoints (no token required):

**`POST /api/v1/auth/register`**
- Accepts: `{ name, email, password }`
- Checks if email already exists → returns `400` if so
- Hashes the password with bcrypt
- Saves user to the database
- Returns a JWT token + user info

**`POST /api/v1/auth/login`**
- Accepts: `{ email, password }`
- Looks up user by email → returns `401` if not found
- Verifies the entered password against the stored bcrypt hash → returns `401` if wrong
- Returns a JWT token + user info

**Response shape (both endpoints):**
```json
{
  "access_token": "eyJhbGci...",
  "token_type": "bearer",
  "name": "Aditya",
  "email": "you@company.com"
}
```

### `backend/app/api/deps.py`

A FastAPI **dependency** that protects routes. Any route that adds `Depends(get_current_user)` will automatically:

1. Read the `Authorization: Bearer <token>` header from the request
2. Decode and verify the JWT signature and expiry
3. Look up the user in the database by the `sub` (user ID) claim
4. Return the `User` object to the route handler — or raise `401` if anything fails

```python
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    user = db.get(User, int(payload["sub"]))
    ...
```

### Protected route — `routes_qa.py`

The `/api/v1/qa/stream` endpoint now requires authentication:

```python
@router.post("/qa/stream")
async def qa_stream(
    body: QARequest,
    request: Request,
    current_user: User = Depends(get_current_user),  # ← auth enforced here
):
```

An unauthenticated request returns `401 Unauthorized` immediately — the LLM is never called.

---

## How JWT works (simply)

1. User registers or logs in → backend creates a **JWT token** (a signed string)
2. The token encodes `{ user_id, email, expiry }` and is signed with `JWT_SECRET`
3. Frontend stores the token in `localStorage`
4. On every API call, frontend sends `Authorization: Bearer <token>` in the header
5. Backend verifies the signature — if valid, the user is trusted; if tampered or expired, `401`
6. Token expiry: **24 hours** (configurable via `JWT_EXPIRE_HOURS` in `.env`)

The token is **stateless** — the backend doesn't store it anywhere. It trusts the signature alone.

---

## New frontend files

```
frontend/src/
├── api/
│   └── authClient.js        ← login() and register() fetch helpers
├── pages/
│   ├── LoginPage.jsx        ← dark-themed login form
│   └── RegisterPage.jsx     ← dark-themed register form
```

### `frontend/src/api/authClient.js`

Two simple async functions that call the backend auth endpoints and throw a readable error if the response is not OK.

### `frontend/src/pages/LoginPage.jsx`

Dark-themed login form. Exports reusable layout components (`AuthLayout`, `Field`, `AuthInput`, `SubmitButton`, `ErrorBox`) that `RegisterPage` also imports and reuses.

### `frontend/src/pages/RegisterPage.jsx`

Dark-themed register form. Reuses components from `LoginPage.jsx`.

---

## Updated files

### `frontend/src/App.jsx`

Now manages auth state with a simple 3-state page machine:

| State | Shows |
|---|---|
| `'login'` | Login screen |
| `'register'` | Register screen |
| `'app'` | Main Q&A console |

**Session persistence:** On page load, App checks `localStorage` for a saved user object. If found, it restores the session and goes straight to the app — the user stays logged in across refreshes.

**Logout:** Clears `localStorage` and returns to the login screen.

The header shows the logged-in user's name and a **Sign out** button.

### `frontend/src/api/streamClient.js`

The `streamSOPAnswer()` function now accepts a `token` argument and sends it in the `Authorization` header:

```js
headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`,
}
```

### `frontend/src/components/CommandConsole.jsx`

Accepts a `token` prop from `App.jsx` and passes it to `streamSOPAnswer()`.

---

## New packages installed

```
# Backend (venv)
sqlalchemy          — ORM for database interaction
psycopg2-binary     — PostgreSQL driver (binary, no compile needed)
passlib[bcrypt]     — password hashing
python-jose[cryptography]  — JWT encoding/decoding
email-validator     — validates EmailStr in Pydantic models
```

---

## `.env` additions

```
DATABASE_URL=postgresql+psycopg2://opsledger_user:opsledger123@localhost:5432/opsledger
JWT_SECRET=change-this-secret-in-production
```

**Important:** Change `JWT_SECRET` to a long random string before deploying to production. Anyone who knows the secret can forge tokens.

---

## Full auth flow (end to end)

```
1. User opens http://localhost:5173
   → App checks localStorage → no saved session → shows Login screen

2. User clicks "Create one" → Register screen
   → Fills name, email, password → submits

3. Frontend calls POST /api/v1/auth/register
   → Backend hashes password, saves user to PostgreSQL
   → Returns JWT token

4. Frontend saves { access_token, name, email } to localStorage
   → Navigates to main app

5. User asks a question in CommandConsole
   → Frontend calls POST /api/v1/qa/stream with Authorization: Bearer <token>
   → Backend verifies JWT → if valid, streams answer
   → If token missing/invalid → 401, stream never starts

6. User clicks "Sign out"
   → localStorage cleared → Login screen shown again

7. User refreshes the page
   → App reads localStorage → session restored → goes straight to app
```

---

## How to run from scratch

```powershell
# Terminal 1 — backend
cd backend
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload

# Terminal 2 — frontend
cd frontend
npm run dev
```

Open `http://localhost:5173` → Register → Login → use the Q&A console.

There are **no default credentials** — you must register first.
