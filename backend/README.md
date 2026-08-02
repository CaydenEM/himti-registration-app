# HIMTI Membership Application API

Express and PostgreSQL backend for the HIMTI membership application portal. It provides account registration, JWT authentication, profile management, division discovery, application submission and editing, and administrator review endpoints for the React frontend.

## Features

- Applicant and administrator authentication with JWT bearer tokens.
- Password hashing with bcrypt.
- Applicant profile retrieval and updates.
- Active HIMTI division listing.
- One application per applicant with three ranked division choices, editable while its status is `PENDING`.
- Administrator statistics, search, filtering, detail review, approval, and rejection.
- Zod request validation and consistent JSON errors.
- Helmet, CORS, request logging, and rate limiting for authentication routes.
- Versioned, tracked SQL migrations and idempotent seed data.
- Database-backed integration tests with targeted cleanup.

## Technology

- Node.js 18 or newer
- Express 5
- PostgreSQL 14 or newer
- `pg` for explicit SQL access
- Zod 4
- JSON Web Tokens and bcrypt
- Jest and Supertest

## Quick start

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Create the database

Connect to PostgreSQL as a role with `CREATEDB` permission and run:

```sql
CREATE DATABASE himti_registration OWNER postgres;
```

In DBeaver, set the connection's database to `himti_registration`, then refresh `Schemas > public > Tables` after migration.

### 3. Configure the environment

Copy the example file:

```bash
cp .env.example .env
```

PowerShell equivalent:

```powershell
Copy-Item .env.example .env
```

Required configuration:

```dotenv
NODE_ENV=development
PORT=5000

DATABASE_URL=postgresql://postgres:your_password@127.0.0.1:5432/himti_registration
DATABASE_CONNECTION_TIMEOUT_MS=5000
DATABASE_SSL=false

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1h
BCRYPT_SALT_ROUNDS=10

CLIENT_URL=http://localhost:5173

ADMIN_EMAIL=admin@himti.id
ADMIN_PASSWORD=replace_with_a_strong_password
ADMIN_FULL_NAME=HIMTI Administrator
ADMIN_NIM=ADMIN001
```

Do not commit `.env`. If the database password contains URL-reserved characters such as `@`, `:`, `/`, `#`, or `%`, percent-encode the password inside `DATABASE_URL`.

`DATABASE_SSL=false` is appropriate for local PostgreSQL. Enable SSL for a hosted database that requires it.

### 4. Verify, migrate, and seed PostgreSQL

```bash
npm run db:test
npm run migrate
npm run seed
```

The schema contains:

- `users`
- `divisions`
- `himti_applications` (personal application data, three priorities, answers, document links, and review state)
- `migrations`

Migration files live in `src/database/migrations`. Seed modules live in `src/database/seeds`.

### 5. Start the API

Development with automatic restart:

```bash
npm run dev
```

Production-style start:

```bash
npm start
```

The default base URL is `http://localhost:5000/api/v1`. Check it with:

```bash
curl http://localhost:5000/api/v1/health
```

The frontend development server proxies `/api` to port `5000`, so local frontend requests use `/api/v1` without additional configuration.

## API response format

Successful responses use:

```json
{
  "success": true,
  "message": "Human-readable result.",
  "data": {}
}
```

Errors use:

```json
{
  "success": false,
  "message": "Human-readable error.",
  "code": "MACHINE_READABLE_CODE",
  "errors": []
}
```

Protected endpoints require:

```http
Authorization: Bearer <jwt-token>
```

## Endpoints

All routes are prefixed with `/api/v1`.

### Health

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | API health check |

### Authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register an applicant account |
| `POST` | `/auth/login` | Public | Authenticate and return a JWT |
| `GET` | `/auth/me` | Authenticated | Restore the current session/profile |

### Profile and divisions

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/users/me` | Authenticated | Retrieve the current profile |
| `PATCH` | `/users/me` | Authenticated | Update editable profile fields |
| `GET` | `/divisions` | Public | List active divisions |

### Applicant applications

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/applications` | Applicant | Submit the five-section application with three division priorities |
| `GET` | `/applications/me` | Applicant | Retrieve the application; returns `data: null` when none exists |
| `PATCH` | `/applications/me` | Applicant | Edit the sections of a pending application |

### Administration

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/admin/statistics` | Admin | Application totals by status |
| `GET` | `/admin/applications` | Admin | Paginated search and filtering |
| `GET` | `/admin/applications/:applicationId` | Admin | Full application review detail |
| `PATCH` | `/admin/applications/:applicationId/status` | Admin | Accept, reject, or reset an application status |

Admin list query parameters include `page`, `limit`, `search`, `status`, `divisionId`, `intakeYear`, `sortBy`, and `sortOrder`.

## Seed data

`npm run seed` is safe to rerun. It inserts the eight HIMTI divisions under their four commissions and ensures these accounts exist:

- Administrator: values come from the `ADMIN_*` environment variables.
- Demo applicant: `user@binus.ac.id` with the local demo password defined by the seed module.

Change all demo/default credentials before any shared or production deployment. Seeding does not create an application, so demo accounts begin with `data: null` from `/applications/me`.

## Testing

Run the complete database-backed suite:

```bash
npm test
```

Run in watch mode:

```bash
npm run test:watch
```

The integration suite currently covers 20 authentication, validation, profile/application, authorization, and administrator-flow checks. Test records use unique identifiers and cleanup deletes only records created by the suite. A separate test database is still recommended for CI and team environments.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start with Nodemon |
| `npm start` | Start with Node |
| `npm run lint` | Run ESLint |
| `npm run format` | Format files with Prettier |
| `npm test` | Run integration tests serially |
| `npm run test:watch` | Run Jest in watch mode |
| `npm run db:test` | Test PostgreSQL connectivity |
| `npm run migrate` | Apply pending migrations |
| `npm run seed` | Apply idempotent seed modules |
| `npm run db:backup` | Create a PostgreSQL dump under `backups/` |
| `npm run migrate:down` | **Destructive:** drop all application tables and enum types |

On Windows, the backup script automatically checks standard PostgreSQL 16–18 installation paths. Set `PG_DUMP_PATH` to the full `pg_dump.exe` path when PostgreSQL is installed elsewhere.

## Architecture

```text
backend/
├── scripts/                 # Migration, seed, rollback, and backup commands
├── src/
│   ├── config/              # Validated environment and PostgreSQL pool
│   ├── controllers/         # HTTP request/response handling
│   ├── database/
│   │   ├── migrations/      # Versioned SQL migrations
│   │   └── seeds/           # Idempotent seed modules
│   ├── middleware/          # Auth, authorization, validation, limits, errors
│   ├── repositories/        # All SQL queries
│   ├── routes/              # REST route definitions
│   ├── services/            # Business rules
│   ├── tests/integration/   # Database-backed API tests
│   ├── utils/               # JWT, password, error, async helpers
│   ├── validators/          # Zod request schemas
│   ├── app.js               # Express application
│   └── server.js            # Database check and HTTP listener
├── .env.example
├── eslint.config.js
├── jest.config.js
└── package.json
```

## Troubleshooting

### Password authentication failed (`28P01`)

The password in `DATABASE_URL` does not match the PostgreSQL role. Confirm the same host, username, and password work in DBeaver, then update `.env`.

### Database does not exist (`3D000`)

Connect to the default `postgres` database, create `himti_registration`, and rerun `npm run db:test`.

### Tables are not visible in DBeaver

Ensure the DBeaver connection's database is `himti_registration`, not `postgres`, then refresh `Schemas > public > Tables`.

### Frontend cannot reach the API

Confirm the backend runs on port `5000`, the frontend runs on port `5173`, and `CLIENT_URL` matches the frontend origin.

## Security and current limitations

- Never commit `.env`, database dumps, JWT secrets, or production credentials.
- Use a long random `JWT_SECRET` and strong administrator password outside local development.
- Keep PostgreSQL password authentication enabled; do not leave local `trust` rules in `pg_hba.conf`.
- Binary file uploads are not implemented. Applicants provide public-view CV and signed commitment-letter URLs; the admin **Review CV** control opens the submitted CV link.
- Email verification, password reset, token revocation, and notifications are not implemented.
- Review deployment-specific SSL, reverse-proxy, logging, CORS, and rate-limit settings before production use.
