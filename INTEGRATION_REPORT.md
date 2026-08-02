# Frontend–Backend Integration Report

Date: 2 August 2026

## Outcome

The frontend now uses the Express API for every data operation. Mock fallbacks were removed, authentication sessions are verified against the backend, profile edits persist to PostgreSQL, the application form matches the backend schema, pending applications can be updated, and admin list/search/review actions use live endpoints.

Code and live database verification are green. PostgreSQL is connected to `himti_registration`, migrations and seed data are present, and the complete database-backed integration suite passes. All submitted applications were intentionally cleared after verification, so both seeded demo accounts currently begin with no application.

## Before and after

| Area | Before | After |
|---|---|---|
| API behavior | Network failures silently returned fake divisions, applications, and statistics. | All calls use the real `/api/v1` API and show actionable network/backend errors. |
| Login | The token was logged to the console; role casing sent admins to the wrong route. | The token is attached by one interceptor, sensitive debug logs are removed, and role routing uses the normalized role. |
| Session state | A stale `localStorage.user` was trusted without checking the JWT. | Startup calls `GET /auth/me`; expired/invalid sessions are cleared before protected routes render. |
| Profile | Saving only changed local browser state after a fake delay. | All editable profile fields call `PATCH /users/me`, then refresh shared auth state from the returned database record. |
| Application form | Originally requested GPA, LINE ID, three division priorities, CV, and commitment documents without persisting most of them; it also used hardcoded division UUIDs. | Restored the five-section workflow with live divisions. GPA, LINE ID, three distinct priorities and reasons, CV URL, commitment-letter URL, answers, and links now persist through `POST /applications` and `PATCH /applications/me`. |
| Application updates | The UI linked to an update page, but the page blocked every pending application. | Pending applications are prefilled and editable; reviewed applications remain read-only. |
| Optional values | Clearing an optional profile/application value could not clear the database column because SQL used `COALESCE`. | Repository updates distinguish omitted values from explicit `null`, so optional fields can be cleared. |
| User dashboard | A missing application produced noisy 404 errors, while a server outage could be displayed as “No Application Yet.” | A new user receives `200` with `data: null`; outages still get a retry state, and simultaneous development requests are deduplicated. |
| Admin search | Typing did not reliably make a new request, and request errors were swallowed. | Search is debounced, page state resets correctly, and failed requests show a toast. |
| Admin review access | Applicant details were accessible only by clicking the applicant's name. | Every table row has a rightmost **Review CV** control that opens the submitted CV; full application details show all priorities, reasons, and document links. |
| Validation | Application division IDs accepted arbitrary mock strings. Validation field paths were awkward for forms. | Division IDs must be UUIDs and validation errors expose frontend field names. |
| Migration | `npm run migrate` looked in `backend/migrations`, which did not exist. A second duplicate migrator had no migration tracking. | The supported migrator reads `src/database/migrations`, records applied files, and the initial SQL safely tolerates an existing schema. |
| Database diagnostics | A bad URL could hang without a useful explanation, while migration and seed commands printed raw stack traces. | Connection timeout/SSL settings are explicit, and database, migration, and seed commands explain rejected credentials concisely. |
| Tests | The integration suite deleted every application, division, and user in the configured database. | Test records use unique names and cleanup targets only the records created by the suite. |
| Jest configuration | The setup file path pointed to a directory that did not exist, so the suite could not start. | Jest loads `src/tests/integration/setup.js`, allowing the database-backed suite to run. |
| Secrets | A real-looking PostgreSQL password was committed in `.env.example`. | The example uses `your_password`; local secrets remain in ignored `.env`. |
| Linting | Backend `npm run lint` failed because ESLint 10 had no flat config. | A backend flat ESLint config is present and lint passes. |
| Documentation | The backend README contained stale paths, unsafe test warnings, and incomplete setup guidance. | The README now documents PostgreSQL/DBeaver setup, environment variables, endpoints, migrations, seeds, testing, architecture, troubleshooting, and limitations. |
| Git hygiene | Ignore rules were duplicated, inconsistent, and did not cover all monorepo outputs or database backups. | Root, backend, and frontend ignore files consistently exclude secrets, dependencies, generated output, caches, logs, backups, and local specification documents while retaining `.env.example`, migrations, and seeds. |

## API connections now used

| Frontend feature | Backend endpoint |
|---|---|
| Register | `POST /api/v1/auth/register` |
| Login | `POST /api/v1/auth/login` |
| Restore current session | `GET /api/v1/auth/me` |
| Update profile | `PATCH /api/v1/users/me` |
| Load divisions | `GET /api/v1/divisions` |
| Submit application | `POST /api/v1/applications` |
| View application | `GET /api/v1/applications/me` |
| Edit pending application | `PATCH /api/v1/applications/me` |
| Admin statistics | `GET /api/v1/admin/statistics` |
| Admin list/search/filter | `GET /api/v1/admin/applications` |
| Admin application detail | `GET /api/v1/admin/applications/:id` |
| Admin decision | `PATCH /api/v1/admin/applications/:id/status` |

## Files removed

- `backend/src/database/migrate.js` — duplicate migration implementation without migration tracking.
- `backend/src/database/seed.js` — duplicate seed entry point that imported a seed but never ran it.
- `frontend/public/icons.svg` — unused starter sprite with no project references.
- Mock datasets and mock fallback functions inside `frontend/src/services/api.js`.
- Unused mock login function, debug statements, imports, parameters, and variables reported by lint.

Existing content in `FULLSPEC.md` and `MVP.md` was not modified; both root-level planning documents are now explicitly ignored by Git. The pre-existing `.vscode/settings.json` deletion was also not changed.

## What was wrong in the original implementation

The main issue was not one isolated bug; it was the lack of a single API contract. The UI was designed for a broader, different data model than the backend, then mock fallbacks made that mismatch look successful. As a result, screens appeared populated while PostgreSQL was never involved.

Specific mistakes were:

1. Frontend fields and flows were implemented without checking the database schema and Zod validators.
2. Backend outages were converted into fake success data, hiding connection failures.
3. The local database URL used the JDBC-style `jdbc:postgresql://` scheme; Node `pg` expects `postgresql://` and also needs valid credentials.
4. Backend roles (`ADMIN`, `APPLICANT`) and frontend roles (`admin`, `user`) were compared inconsistently.
5. Authentication state trusted browser storage and printed token diagnostics.
6. Profile saving and several application controls never called a matching endpoint.
7. Migration and seed logic was duplicated, and the primary migration script pointed at the wrong folder.
8. Errors were swallowed in user/admin screens, so real failures looked like empty data.
9. The integration test cleanup was dangerously broad.
10. A database password was placed in a committed example file.

## Verification performed

- Frontend lint: passed with zero warnings.
- Frontend production build: passed.
- Backend lint: passed with zero warnings.
- Backend JavaScript syntax checks: passed.
- Backend health request through Express/Supertest: `200`, `success: true`.
- Mock fallback search: no mock/fallback code remains in `frontend/src`.
- Database connection: passed against `himti_registration`.
- Full integration suite: passed, 20 of 20 tests, including the empty-application response regression.

### Latest database command results

The database initially rejected the configured password with `28P01`. After the local role credentials and database were configured, the checks were rerun:

| Command | Result |
|---|---|
| `npm run db:test` | Passed: connected to `himti_registration`. |
| `npm run migrate` | Passed: the existing migration was detected and safely skipped. |
| `npm run seed` | Passed: divisions and both demo accounts were confirmed. |
| `npm test` | Passed: 1 suite, 20 tests. |

The tests create uniquely named records and remove only their own records afterward.

## Current database state

- Database: `himti_registration`
- Schema: `public`
- Users: 2 (`admin@himti.id` and `user@binus.ac.id`)
- Active divisions: 8
- Submitted applications: 0
- Applied migration records: 2 (`001_initial_schema.sql` and `002_expand_application_sections.sql`)
- `GET /api/v1/applications/me` returns `200` with `data: null` for a user without an application

The database was fully reset on 2 August 2026 by dropping the application tables and replaying both migrations. Seed data was then restored for the eight active divisions and the requested admin/applicant demo accounts. No application was seeded, so both accounts start with a clean application state. A pre-reset SQL backup is retained under the ignored `backend/backups/` directory.

## Documentation and repository hygiene

- Replaced the backend README with current setup and operational documentation.
- Updated all three `.gitignore` files for the monorepo, backend, and frontend.
- Verified `.env` files, dependencies, builds, coverage, caches, logs, and database backups are ignored.
- Verified `.env.example`, SQL migrations, JavaScript seed modules, and source files remain trackable.
- Added `/FULLSPEC.md` and `/MVP.md` as root-local ignored planning documents.
- Historically tracked root `node_modules` files must be committed as deletions before Git stops tracking them permanently; ignore rules do not retroactively remove tracked files.

## Running the connected application

```powershell
cd backend
npm run db:test
npm test
npm run dev
```

In another terminal, run `npm run dev` from `frontend`. The browser uses the Vite proxy to reach the connected backend.
