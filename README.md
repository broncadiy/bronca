# Bronca

Website for **Bronca**, a cultural association from Lleida that publishes fanzines and comics:
an online shop for fanzines and merch, news and a blog, an agenda of local art and culture
events, and a community space for comments.

The site is public. An account is only needed to comment and to order. Orders are paid by
Bizum, bank transfer or in person, and collected at events or in Lleida: there is no shipping
and no payment provider.

## Status and roadmap

| Phase | What | Status |
|---|---|---|
| 1 | Foundation: accounts, admin and member roles, member management, deployment | Done |
| 2 | News, blog and agenda: admins write and publish posts and events | Next |
| 3 | Community: comments on posts and events, a community board, moderation | |
| 4 | Shop: fanzines and merch with stock, orders, order management for admins | |
| 5 | Legal pages (privacy, legal notice, cookies), search engine visibility, visual design | |

## Stack

| Layer | Technology | Hosting (free tier) |
|---|---|---|
| Frontend | React 19, TypeScript, Vite | Cloudflare Workers (static assets) |
| Backend | Python 3.13, FastAPI, SQLAlchemy 2, Alembic, Pydantic | Render (Docker) |
| Database | PostgreSQL | Neon |
| Tests | pytest, Playwright, GitHub Actions | GitHub |

The frontend's API types are generated from the backend's OpenAPI schema
(`npm run gen:api`), so an API change that the frontend doesn't follow breaks the build.

### Why these hosts

- **Cloudflare, not Vercel, for the frontend.** Vercel's free plan is for personal,
  non-commercial use only, and a shop is commercial even when payments happen offline.
  Cloudflare's free plan allows commercial use.
- **Render's free tier sleeps** after 15 minutes without requests and takes about a minute to
  wake up. A scheduled job keeps it awake (see [Keep the API awake](#keep-the-api-awake)).
- **Neon's free plan** gives 1 GB of storage and 100 hours of compute a month per project. The
  database sleeps when idle, which is why the keep-alive job opens `/health`, an endpoint
  that never touches the database.

## Accounts and roles

- **Visitors** read everything that is published, without an account.
- **Members** (every new account) also comment and order.
- **Admins** also publish content, manage the shop and its orders, and change roles in
  *Membres*. Admins can't change their own role, so the site can't lose its last admin by
  accident.

Accounts reuse the authentication built for VGC Lab: short-lived JWT access tokens with
rotating, hashed refresh tokens (reusing a stolen one logs the account out everywhere), a login
rate limit, optional two-factor authentication with an authenticator app, and single-use
recovery codes. There is no email yet, so **recovery codes are the only way to reset a
forgotten password**; the account page explains this to users.

## Project structure

```
backend/
  app/main.py          FastAPI app and routes
  app/routers/         /auth and /users endpoints
  app/models.py        Database models
  app/security.py      Passwords, tokens, two-factor codes, recovery codes
  migrations/          Alembic migrations
  tests/               pytest suite
frontend/
  src/pages/           Pages (home, login, account, members)
  src/api/             Typed API client, generated from openapi.json
  e2e/                 Playwright end-to-end tests
  wrangler.jsonc       Cloudflare Workers configuration
docker-compose.yml     The whole stack locally (and in CI)
```

## Run it locally

You need Python 3.13, Node.js 22 and PostgreSQL (or Docker).

```bash
# Everything at once, with Docker
docker compose up --build        # site on http://localhost:5173, API on http://localhost:8000

# Or the backend and frontend separately, for development
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env             # then edit DATABASE_URL and JWT_SECRET
alembic upgrade head
uvicorn app.main:app --reload

cd frontend
npm install
cp .env.example .env
npm run dev
```

## Tests

```bash
cd backend && pytest             # API, roles, authentication, migrations
cd frontend && npm run lint && npm run build
cd frontend && npm run test:e2e  # browser tests, against a running stack (docker compose up)
```

The end-to-end tests make a user an admin with `psql`. By default they use the Docker Compose
database; set `E2E_PSQL` to point them elsewhere, for example
`E2E_PSQL="psql postgresql://bronca:bronca@localhost:5432/bronca"`.

CI runs all of this on every push: backend tests, frontend lint and build, the API contract
check, and the browser tests against the whole stack in Docker.

## Deploy

1. **Database (Neon):** create a project in the EU (Frankfurt) region and copy its
   connection string. Change its start from `postgresql://` to `postgresql+psycopg://`.
2. **API (Render):** New → Web Service → this repository, root directory `backend`, runtime
   Docker, instance type Free. Environment variables:
   - `DATABASE_URL`: the Neon connection string from step 1
   - `JWT_SECRET`: a long random string (`python -c "import secrets; print(secrets.token_urlsafe(48))"`)
   - `CORS_ORIGINS`: `["https://<the site's address>"]`, filled in after step 3

   The container applies the database migrations every time it starts.
3. **Website (Cloudflare Workers):** Workers & Pages → Create → Import a repository → this
   repository. Root directory `frontend`, build command `npm run build`, deploy command
   `npx wrangler deploy`. Build variable `VITE_API_URL`: the Render address from step 2.
4. **First admin:** sign up on the site, then run this in Neon's SQL Editor with your username:

   ```sql
   UPDATE users SET role = 'admin' WHERE username = 'your-username';
   ```

   From then on, admins promote others from the *Membres* page.

### Keep the API awake

The workflow `.github/workflows/keep-alive.yml` opens `https://bronca-api.onrender.com/health`
in headless Chrome every 10 minutes. It uses a browser because a service that Render has stopped
answers plain requests with a 503 and stays stopped; it only starts when its waking page runs in
a browser. If the API's address changes, update it in the workflow.

- One service awake all month fits within Render's 750 free hours. A second one in the same
  account wouldn't.
- The repository has to stay public: GitHub Actions is free without a minute limit only there.
- It must open `/health`: any page that reads data would also keep the database awake and use up
  Neon's free compute hours.
- GitHub pauses scheduled workflows after 60 days without activity in the repository. The
  *Actions* tab has a button to enable them again.

## License

Copyright (C) 2026 BRONCA

The source code is licensed under the GNU Affero General Public License v3.0; see
[LICENSE](LICENSE).

Under section 7(e) of that license, no rights are granted to use the name "Bronca" or its logo
as a trademark. Modified versions must use a different name.

Fanzines, texts, images and other published content are not covered by this license: they
belong to their authors.
