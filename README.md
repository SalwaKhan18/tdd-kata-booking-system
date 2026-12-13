# Gather — Event Ticket Booking

Gather is a full-stack event discovery and ticket booking application. It supports account registration and login, searchable upcoming events, seat-safe booking and cancellation, and administrator tools for event inventory.

> **Assessment scope:** No Incubyte assessment PDF was available in the workspace. The implementation therefore covers the requirements supplied in the project brief; PDF-specific acceptance criteria could not be checked.

## Features

- Register and sign in with email/password; API requests use signed JWT bearer tokens.
- Roles are assigned on the server. Public registration always creates a `USER`; only the configured seed process creates an `ADMIN`.
- Browse, paginate, sort, search and filter upcoming events by name, venue, category, dates and price.
- Book one or more tickets, see booking history, and cancel eligible bookings.
- Admin UI can create events, edit event names, add seats and delete events. The API supports partial updates to event details and rejects invalid inventory changes.
- SQLite persistence, Prisma migrations, development seed data and a separate SQLite test database.
- Responsive React interface with loading, empty and error states.

## Technology

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Lucide React, Vitest, React Testing Library.
- **Backend:** Node.js, TypeScript, Express, Prisma, SQLite, JWT, bcrypt, Zod, Vitest and Supertest.

## Architecture

The backend separates HTTP routes/controllers, validation, authentication and error middleware, services and Prisma-backed repositories. Business rules live in services; controllers translate requests and responses.

The frontend is a React SPA. Pages use small components and API service modules; `AuthContext` holds the signed-in session. Frontend route protection improves navigation UX, while authorization is independently enforced by the API.

## Database

The Prisma schema is in [`backend/prisma/schema.prisma`](./backend/prisma/schema.prisma); the checked-in initial migration is in [`backend/prisma/migrations/`](./backend/prisma/migrations/).

- `User`: unique email, bcrypt password hash, role and timestamps.
- `Event`: unique event code, event details, integer ticket price, total/available seats and timestamps.
- `Booking`: user/event references, ticket count, integer total price, status and timestamps.
- Booking foreign keys use `RESTRICT` so event/user records with booking history cannot be deleted. Indexes support upcoming-event and booking lookups.
- Monetary amounts are integer minor units (for example, 3,550 means $35.50); the UI formats values for display. This avoids floating-point arithmetic.

The development database is persistent at `backend/prisma/dev.db` by default. Automated tests use `backend/test.db`; both are ignored by Git.

**Local database check (Dec 13, 2026):** The Prisma migration was up to date. The persistent development database contained **5 upcoming events, 3 users, and 2 bookings**. It was already seeded, so startup does not require rerunning migrations or the seed command.

## API

All routes are prefixed with `/api`. Except for registration and login, routes require `Authorization: Bearer <token>`. Request validation errors and application errors use `{ "error": "..." }`.

| Method and path | Access | Purpose |
|---|---|---|
| `POST /api/auth/register` | Public | Register with `{ "name", "email", "password" }`; returns `{ "user", "token" }`. |
| `POST /api/auth/login` | Public | Authenticate with `{ "email", "password" }`; returns `{ "user", "token" }`. |
| `GET /api/events` | User | List upcoming events; accepts `page`, `pageSize`, `sort` (`dateTime`, `name`, `ticketPrice`) and `order` (`asc`, `desc`). |
| `GET /api/events/search` | User | Search using `name`, `venue`, `category`, ISO `from`/`to`, integer-minor-unit `minPrice`/`maxPrice`, and pagination/sort parameters. |
| `POST /api/events` | Admin | Create an event with `eventCode`, `name`, `description`, `venue`, `category`, timezone-qualified ISO `dateTime`, integer-minor-unit `ticketPrice`, and `totalSeats`. |
| `PUT /api/events/:id` | Admin | Partially update event fields. Seat totals cannot be reduced below already-booked seats. |
| `DELETE /api/events/:id` | Admin | Delete an event only when referential integrity permits it; returns `204`. |
| `POST /api/events/:id/add-seats` | Admin | Add inventory with `{ "seats": <positive integer> }`. |
| `POST /api/events/:id/book` | User | Book with `{ "tickets": <positive integer> }`; returns the booking and event. |
| `GET /api/bookings/me` | User | Return the authenticated user's bookings with event details and status. |
| `POST /api/bookings/:id/cancel` | Booking owner | Cancel before the event starts; returns the updated booking. |

List and search responses include `events` and `pagination` (`page`, `pageSize`, `totalItems`, `totalPages`). Event `ticketPrice` and booking `totalPrice` are integer minor units in API payloads.

## Business rules and security

- Passwords are hashed with bcrypt; request schemas enforce field lengths and formats. Passwords must be at least 10 characters and no more than 72 UTF-8 bytes.
- JWT configuration is environment-based. The API validates the token and loads the user's current role from the database, rather than relying on a client-supplied role.
- Event administration and seat additions require the `ADMIN` role. Booking history is scoped to the authenticated user; only the owner can cancel.
- Booking checks the event start time and available inventory. Seat decrement and booking creation happen in a database transaction; the conditional inventory update prevents two concurrent requests from reserving the same last seat.
- Cancellation conditionally changes a confirmed booking once and restores its seats in the same transaction. Repeated or concurrent cancellation cannot restore seats twice.
- API input is validated with Zod, JSON bodies are limited to 100 KB, CORS uses the configured frontend origin, and unexpected errors return a safe generic response.
- Event deletion is restricted when booking history references that event.

## Setup

Requirements: Node.js 20+ and npm. From the repository root:

```powershell
npm install
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Set `JWT_SECRET` in `backend\.env` to a private random value of at least 32 characters. For example, generate one locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Never commit `.env` files or reuse the example secret.

### Database and seed data

Prisma loads the backend environment file for database commands. Apply the checked-in migration, generate the client, and seed development events:

```powershell
npm run db:generate -w backend
npm run db:migrate:deploy -w backend
npm run db:seed -w backend
```

The seed creates five realistic development events. To create or update an administrator, set all three values in `backend\.env` before seeding:

```dotenv
ADMIN_NAME="Gather Admin"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="use-a-private-password-of-at-least-12-characters"
```

If these values are blank, the admin seed is skipped. Seeded credentials are local setup values, not application defaults.

For intentional schema development, use `npm run db:migrate -w backend` to create a migration; do not use `db push` against production data.

### Environment variables

| Variable | Location | Purpose |
|---|---|---|
| `DATABASE_URL` | Backend | SQLite connection string; example `file:./dev.db` resolves relative to the Prisma schema in `backend/prisma/`. |
| `JWT_SECRET` | Backend | Private signing secret; at least 32 characters. |
| `JWT_TTL_SECONDS` | Backend | Token lifetime; defaults to `86400`. |
| `PORT` | Backend | API port; defaults to `3001`. |
| `FRONTEND_ORIGIN` | Backend | Allowed browser origin; defaults to `http://localhost:5173`. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Backend seed | Optional administrator account created by the seed command. |
| `VITE_API_URL` | Frontend | API base URL; example `http://localhost:3001/api`. |

The available templates are [`backend/.env.example`](./backend/.env.example) and [`frontend/.env.example`](./frontend/.env.example).

## Run the application

Start the backend and frontend in separate PowerShell terminals. These commands use the existing `backend/prisma/dev.db` database and do not rerun migrations or seeding.

**Terminal 1 — backend:**
```powershell
Set-Location F:\tdd-kata-booking-system\backend
$env:DATABASE_URL = 'file:./dev.db'
$env:JWT_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
$env:FRONTEND_ORIGIN = 'http://localhost:5173'
$env:PORT = '3001'
npm run dev
```

**Terminal 2 — frontend:**
```powershell
Set-Location F:\tdd-kata-booking-system\frontend
$env:VITE_API_URL = 'http://localhost:3001/api'
npm run dev -- --host 127.0.0.1
```

Open [http://localhost:5173](http://localhost:5173) (or go directly to [http://localhost:5173/login](http://localhost:5173/login)). The API runs at [http://localhost:3001](http://localhost:3001). The backend command generates a temporary JWT secret on each start; after restarting the backend, sign in again to get a token signed with the new secret.

## Tests and verification

Run the suites and other checks from the root:

```powershell
npm test
npm run build
npm run lint
npm audit
```

**Executed verification (Dec 13, 2026):**

- `npm test`: backend **42 tests passed** across 6 files; frontend **15 tests passed** across 6 files.
- `npm run build`: backend TypeScript build and frontend TypeScript check/Vite production build passed.
- `npm run lint`: passed.
- `npm audit`: **0 vulnerabilities**.
- The backend booking tests cover overselling prevention and race-safe cancellation. The application was also smoke-tested through registration/login, event listing, booking, booking history, cancellation and seat restoration.

Test setup pushes the Prisma schema only to `backend/test.db`; it does not use the development database. The test database is local and ignored by Git.

## Screenshots

These are genuine browser screenshots of the running application:

| View | Screenshot |
|---|---|
| Login | ![Login](./screenshots/login.png) |
| Events dashboard | ![Events dashboard](./screenshots/events-dashboard.png) |
| Event filtering | ![Event filtering](./screenshots/event-filtering.png) |
| Booking interaction | ![Booking interaction](./screenshots/booking-interaction.png) |
| My bookings | ![My bookings](./screenshots/my-bookings.png) |
| Admin dashboard | ![Admin dashboard](./screenshots/admin-dashboard.png) |

## Git development workflow

The repository history contains incremental test-first and implementation commits rather than a single generated application commit. Local Git identity is configured as `SalwaKhan18 <salwak0186@gmail.com>`; AI co-authorship is recorded separately in commit trailers. No remote is configured and nothing has been pushed.

The original Copilot SDK session event archive and both associated fork archives were recovered and copied byte-for-byte into [`prompts/`](./prompts/). These are raw event logs, not reformatted transcripts. See [`prompts/README.md`](./prompts/README.md) for the file names and handling cautions; inspect for personal or sensitive values before sharing or committing.

## My AI Usage

The AI tool used in this development session was **Copilot SDK in VS Code**. It assisted with architecture and implementation, test generation, debugging dependency and integration issues, and drafting project documentation. Backend features were developed in test-first increments where practical; automated tests, builds, lint, dependency audit and API behavior were executed to verify generated changes. Original SDK event archives are preserved in `prompts/`; no transcript was reconstructed. No claim is made that the applicant independently authored or manually reviewed AI-generated code.

## Known scope limits

- The assessment PDF was not present, so its specific criteria remain unverified.
- Review raw conversation exports for personal or sensitive values before sharing or committing.
- The admin page's event editor exposes name editing; other event fields are available through the admin API.
- No remote repository is configured, and no deployment or GitHub push has been performed.
