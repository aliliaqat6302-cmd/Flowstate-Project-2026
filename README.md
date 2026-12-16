# FlowState Business Manager

A self-hosted POS / business management app: React + Vite frontend, Node.js
(Express) + PostgreSQL backend.

## Project layout

```
.
├── src/                # React frontend
├── server/             # Express + PostgreSQL API
├── docker-compose.yml  # optional local PostgreSQL
└── vite.config.js      # proxies /api and /uploads to the API server in dev
```

## 1. Prerequisites

For a first-time Windows setup from a project ZIP, use the [step-by-step Windows guide](WINDOWS-SETUP.md).

- Node.js 18+
- PostgreSQL 13 or newer. Create a dedicated database and an application role
  that can create tables in it. The API initializes its tables on startup.
- For Docker, set `POSTGRES_PASSWORD` in your shell and run
  `docker compose up -d postgres`. This starts a local PostgreSQL instance on
  `127.0.0.1:5432` with database and username `flowstate`.

## 2. Install dependencies

From the project root:

```bash
npm install
```

Then, in the `server` folder:

```bash
cd server
npm install
cd ..
```

## 3. Configure environment variables

**Backend** — copy `server/.env.example` to `server/.env` and fill it in:

```bash
cp server/.env.example server/.env
```

Set `DATABASE_URL` to your PostgreSQL connection string. For the Docker setup,
use `postgresql://flowstate:<password>@127.0.0.1:5432/flowstate` with the
password you set in `POSTGRES_PASSWORD`. URL-encode reserved characters in
the password. Generate a `JWT_SECRET` for this instance.

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The Vite dev server proxies `/api` to `http://127.0.0.1:3001` by default. If the
API uses another address, set `VITE_API_PROXY_TARGET` in the frontend shell before
starting Vite.

## 4. Run it

In one terminal, start the API:

```bash
cd server
npm run dev
```

You should see:

```
[db] connected to PostgreSQL
[server] FlowState API listening on http://localhost:3001
```

In another terminal, start the frontend:

```bash
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`).

## 5. Create an account

Two options:

- **Through the UI**: configure `SMTP_URL` and `SMTP_FROM` in `server/.env`.
  From `server/`, run `npm run check:smtp`. At `/register`, enter your email
  and password, verify the six-digit code from the inbox, then sign in at
  `/login`. See [SMTP and presentation setup](PRESENTATION-SETUP.md).
  For local development, `DEV_LOG_CODES=true` prints the code in the server
  console when both SMTP settings are absent.
- **Seed a local account**: from `server/`, run
  ```bash
  npm run seed:admin -- you@example.com yourpassword
  ```
  then log in directly at `/login`.

## 6. Testing against PostgreSQL end to end

A quick smoke test once both servers are running:

1. Register or seed a user (step 5), then log in.
2. Go to **Products** → add a product with a cost/selling price and opening
   stock.
3. Go to **POS**, add that product to the cart, and complete a sale.
4. Check **Dashboard** — revenue/profit and the cash-flow numbers should
   reflect the sale.
5. Check **Inventory** — stock should have decremented, with a matching
   `InventoryMovement` entry.

Use `psql` with the database connection string to inspect stored data.
Accounts are in `flowstate_users`. Business records and their owner IDs are in
`flowstate_entities`, where `entity_type` identifies the record type and `data`
holds its fields.

## Deploying

- **Frontend**: `npm run build` produces a static `dist/` you can serve from
  any static host (Vercel, Netlify, nginx, etc.). Set `VITE_API_BASE_URL` to
  your deployed API's URL before building if it's not served from the same
  origin under `/api`.
- **Backend**: `npm start` inside `server/` runs the production server. Set
  real values for `DATABASE_URL`, `JWT_SECRET`, and `CLIENT_ORIGIN` (your
  deployed frontend's origin, for CORS) in the environment.
- **File uploads**: `server/uploads` is local disk storage. For a
  multi-instance deployment, swap `server/src/routes/upload.routes.js` for
  object storage (S3, R2, etc.) instead of the local disk.
- **Email flows**: configure `SMTP_URL`, `SMTP_FROM`, and the frontend's public
  `CLIENT_ORIGIN` to deliver signup verification, password resets, and customer
  sign-in codes. After upgrading, existing unverified users can sign in with their
  current details to reach email verification and request a code. Their
  workspace data stays linked to the same account.
- **Customer sign-in**: from Customers, open the key icon on a customer record,
  enable sign-in for their email, and share the generated link. The customer
  receives a one-time code and can view their own profile. Disabling access or
  changing the sign-in email invalidates active customer sessions.
