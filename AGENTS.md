# AGENTS.md

## Project Context

FlowState Business Manager: a React + Vite frontend backed by a self-hosted
Node.js/Express + PostgreSQL API (see `server/`).

Start with `README.md` for local setup and environment variables.

## Key Files

- `src/`: frontend application source.
- `src/api/client.js`: frontend API client (`export const api`) — wraps
  `fetch` calls to `server/`.
- `src/lib/AuthContext.jsx`: React auth context wrapping the API client's
  `auth` methods.
- `vite.config.js`: Vite config; proxies `/api` and `/uploads` to the local
  Express server in dev.
- `server/`: the Express + PostgreSQL API — auth (JWT), generic CRUD for all
  business entities, the POS/sales/purchase/expense/return business-logic
  endpoints, and file upload.
- `.env.local` (frontend, optional) / `server/.env` (backend, required): see
  `.env.local.example` and `server/.env.example`.

## Working Notes

- Run the frontend with `npm run dev` (project root) and the API with
  `npm run dev` inside `server/`. They need to run at the same time; see
  README.md.
- The frontend never talks to PostgreSQL directly — all data access goes
  through `server/src/routes/entities.routes.js` (generic CRUD) or
  `server/src/routes/functions.routes.js` (POS/sales/purchase/expense/return
  business logic).
- Entity data is scoped per user (`owner_user_id` on every entity row), so
  multiple accounts can use the same server instance without seeing each
  other's data.
- Keep the frontend API client's interface (`api.auth.*`,
  `api.entities.<Name>.*`, `api.functions.invoke`,
  `api.integrations.Core.UploadFile`) stable — components across the app
  depend on this exact shape.
- Run the relevant checks from `package.json` (frontend) before finishing
  code changes.
