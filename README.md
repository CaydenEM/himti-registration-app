# HIMTI Membership Application Portal

React/Vite frontend connected to an Express/PostgreSQL REST API for account registration, authentication, profile management, HIMTI applications, and admin review.

## Local setup

1. Create a PostgreSQL database named `himti_registration`.
2. Copy `backend/.env.example` to `backend/.env` and replace the database username, password, and JWT secret.
3. Install, migrate, and seed the backend:

   ```powershell
   cd backend
   npm install
   npm run db:test
   npm run migrate
   npm run seed
   npm run dev
   ```

4. In a second terminal, start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The frontend runs at `http://localhost:5173` and proxies `/api` to the backend at `http://localhost:5000`.

For a separately deployed API, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to the complete API prefix.

## Verification

```powershell
cd frontend
npm run lint
npm run build

cd ..\backend
npm run lint
npm run db:test
npm test
```

Run `npm test` only after `DATABASE_URL` points to a migrated database. The integration suite creates uniquely named records and removes only those records after the run.

See [INTEGRATION_REPORT.md](./INTEGRATION_REPORT.md) for the before/after audit and remaining environment blocker.
