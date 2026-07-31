# College Election Management System

A full-stack election platform built with React, TypeScript, Express, and MySQL. It provides election-scoped voter authentication, anonymous transactional voting, administration tools, Arkesel SMS delivery, voter imports, candidate image storage, readiness validation, results, and audit logging.

## Implemented functionality

### Voter portal

- Dedicated voter login at `/login`
- Election-scoped authentication using index number, voter key, and password
- Six-character voter keys in the `ABC123` format
- SMS-based password setup and self-service password recovery
- Authenticated welcome page showing the voter key's assigned election
- Database-backed categories, candidates, and candidate photographs
- Multi-category ballots with abstention support
- Draft selections persisted per voter and election in the browser
- Review and final confirmation screens
- Transactional anonymous ballot submission
- Non-identifying participation receipt
- Server-enforced election windows and duplicate-vote prevention
- Secure logout that terminates the server session

### Administrator portal

- Dedicated officer and administrator login at `/admin/login`
- Live dashboard metrics from MySQL
- Election creation, editing, scheduling, opening, pausing, closing, cancellation, and deletion
- Pre-election readiness testing and server-side opening gate
- Category and candidate CRUD
- Candidate photograph uploads
- Election-scoped voter creation, editing, disabling, searching, and pagination
- CSV and XLSX voter imports with row-level validation and SMS reports
- Password setup SMS resending with voter-key rotation
- Anonymous result totals
- Paginated audit history
- SMS delivery history with provider and network failure details
- Application modals instead of native browser alerts and confirmations

## Requirements

- Node.js 22 or newer
- MySQL 8.0 or newer
- An Arkesel account for real SMS delivery

## Initial setup

1. Copy `.env.example` to `.env` and configure the database, JWT secret, frontend URL, upload directory, and Arkesel credentials.

2. Install dependencies:

   ```powershell
   npm.cmd install
   ```

3. Create the MySQL database named by `DB_NAME` and grant the configured database user access to it.

4. Initialize missing tables:

   ```powershell
   npm.cmd run db:migrate
   ```

   `server/schema.sql` is the canonical fresh-install schema. It uses `CREATE TABLE IF NOT EXISTS`; changing an existing production table should be performed through a reviewed migration rather than by deleting or recreating live tables.

5. Temporarily set `SEED_ADMIN_PASSWORD` to a password containing at least 12 characters, then seed the initial administrator:

   ```powershell
   npm.cmd run db:seed
   ```

   The seeded administrator uses staff ID `ADMIN001`. Remove `SEED_ADMIN_PASSWORD` from `.env` after seeding.

## Authentication routes

| User type | Login URL | Required credentials |
| --- | --- | --- |
| Voter | `/login` | Index number, election voter key, and password |
| Officer or administrator | `/admin/login` | Staff ID and password |

Both pages use the backend authentication service, but the backend determines the role and authorization. Navigating to `/admin` without an administrative session redirects to `/admin/login`.

## Database model

Administrative accounts and voters are intentionally separated:

- `users` contains officers, administrators, and super administrators.
- `voters` contains election-scoped voter accounts.
- Each voter row belongs to exactly one election.
- A person registered in multiple elections receives a separate voter row and key for each election.
- `voter_password_tokens` stores hashed, expiring setup and reset requests.
- `voter_participation` records whether a scoped voter has completed voting.
- `ballots` and `vote_selections` store anonymous choices without a voter identifier.

Useful inspection queries:

```sql
SELECT id, index_number, role, account_status FROM users;

SELECT id, election_id, index_number, voter_key_hint, account_status
FROM voters;

SELECT election_id, COUNT(*) AS ballot_count
FROM ballots
GROUP BY election_id;
```

The database never stores a relationship between a voter identity and an anonymous ballot.

## Voter provisioning and SMS

Voters are created individually or imported into a selected election. Every registration receives its own six-character voter key.

The initial setup SMS includes:

- Voter key
- Six-digit OTP
- Password setup link
- Fifteen-minute expiration notice

Resending a setup SMS generates a new voter key and invalidates the previous key and setup token.

Import results separately report successfully created voters, rejected rows, and SMS failures. SMS attempts are recorded in `sms_logs`. Arkesel's V2 endpoint is configured through:

```text
ARKSEL_APIKEY
ARKSEL_SENDER_ID
ARKESEL_BASE_URL
```

The default provider URL is `https://sms.arkesel.com/api/v2/sms/send`.

## Password recovery

Voters can select **Forgot your password?** from `/login`.

They provide:

- Index number
- Election voter key
- Last four digits of the registered phone number

If the information matches, the system sends a single-use reset link and OTP. The public response is intentionally generic so it does not reveal whether a voter account exists.

A successful reset:

- Replaces the Argon2id password hash
- Reactivates the voter account
- Clears account lockout and failed-login counters
- Invalidates all unused setup and reset tokens

Administrators should assist only when a voter no longer controls the registered phone, has an incorrect number, or cannot receive SMS. Administrators never see or choose voter passwords.

## Election readiness

Every election has a **Readiness test** action. The server evaluates:

- Opening and closing dates
- Active categories
- Candidate coverage for category selection limits
- Duplicate ballot numbers
- Assigned voters
- Voter password activation
- Latest password-setup SMS delivery

Checks return `PASS`, `WARN`, or `FAIL`. Warnings are informational. Failed checks prevent the election from being opened or resumed, even if a request bypasses the browser interface.

## Election cancellation and deletion

Cancelling an election requires typing `CANCEL` exactly. The API independently verifies this confirmation.

Draft, scheduled, open, and paused elections may be cancelled. A cancelled election may be permanently deleted even when ballots have been submitted. Deletion transactionally removes:

- Vote selections
- Ballots
- Candidates and categories
- Election-scoped voters and password tokens
- Voter participation
- The election

Deletion of submitted ballots is intentionally restricted to elections already placed in `CANCELLED` status.

## End-to-end test voter

After seeding the administrator, a disposable test election and voter can be created with:

```powershell
$env:TEST_VOTER_PASSWORD='choose-a-test-password'
npm.cmd run db:seed:test-voter
Remove-Item Env:TEST_VOTER_PASSWORD
```

The default test index number is `TEST/VOTER/001`. The script prints the generated voter key and creates:

- An active scoped voter
- An open two-hour test election
- One category
- One candidate

Do not run this fixture for a real election. Every execution creates another test election.

## Development

Run the frontend and API together:

```powershell
npm.cmd run dev:all
```

- Web application: `http://localhost:5173`
- Voter login: `http://localhost:5173/login`
- Administrator login: `http://localhost:5173/admin/login`
- Administrator dashboard: `http://localhost:5173/admin`
- API: the `PORT` configured in `.env`
- Health check: `GET /api/health`

For split deployments, set `VITE_API_URL` to the API origin when building the frontend and configure `FRONTEND_URL` on the API. `FRONTEND_URL` must be the public browser origin because it is used in setup and reset SMS links.

## Source structure

The frontend uses a flat feature-oriented structure with at most one directory level below `src`:

```text
src/
  admin/
    AdminDashboard.tsx
    AdminLoginPage.tsx
    AdminModal.tsx
    AdminShared.tsx
    AdminShell.tsx
    Elections.tsx
    ImportVoters.tsx
    Logs.tsx
    Overview.tsx
    Results.tsx
    Voters.tsx
  election/
    BallotPage.tsx
    ConfirmPage.tsx
    ElectionShared.tsx
    ElectionSystemRoutes.tsx
    ForgotPasswordPage.tsx
    LoginPage.tsx
    ReviewPage.tsx
    SetPasswordPage.tsx
    types.ts
    WelcomePage.tsx
  api.ts
  App.tsx
  main.tsx
  styles.css
```

Backend responsibilities are separated under:

```text
server/
  routes/
    admin.ts
    auth.ts
    voter.ts
  scripts/
    migrate.ts
    seed.ts
    seed-test-voter.ts
  services/
    electionReadiness.ts
    sms.ts
  config.ts
  db.ts
  index.ts
  middleware.ts
  schema.sql
  types.ts
  utils.ts
```

## Key API groups

- `/api/auth`: role-aware login, logout, session, password setup, and reset
- `/api/voter`: current election, ballot, participation, and transactional voting
- `/api/admin/dashboard`: consolidated administration metrics
- `/api/admin/elections`: election CRUD, readiness, lifecycle controls, statistics, and results
- `/api/admin/categories`: candidate creation and category-scoped candidate listing
- `/api/admin/candidates`: candidate editing, deletion, withdrawal, and disqualification
- `/api/admin/voters`: scoped voter CRUD, import, pagination, and setup SMS resending
- `/api/admin/sms-logs`: delivery attempts and provider/network failures
- `/api/admin/audit-logs`: paginated administrative audit history

## Election provisioning order

1. Seed the initial administrator.
2. Sign in at `/admin/login`.
3. Create an election.
4. Add ballot categories.
5. Add candidates and optional photographs.
6. Import or create voters under that election.
7. Resolve voter-import and SMS-delivery failures.
8. Run the readiness test.
9. Schedule or open the election only after a complete simulation.

## Security properties

- Passwords and OTPs use Argon2id hashes.
- Setup and reset tokens are stored as SHA-256 hashes.
- Setup and reset requests expire after 15 minutes and are single-use.
- Authentication uses two-hour HTTP-only cookies with `SameSite=Strict`.
- Login and recovery requests are rate-limited.
- Accounts lock for 15 minutes after five failed login attempts.
- Voter-key authentication uses a SHA-256 hash; the administration list also stores the generated six-character key as its display hint.
- Vote submission uses a MySQL transaction and row locks.
- Unique constraints prevent duplicate participation and duplicate candidate ballot numbers.
- Election status and opening/closing times are enforced by the API.
- Readiness failures cannot be bypassed through the frontend.
- Candidate uploads accept JPEG, PNG, and WebP files within the configured limit.
- Administrative actions, imports, readiness checks, authentication failures, and SMS operations are logged.
- Voter phone numbers returned by administration APIs are masked.
- Unsubmitted ballot selections are isolated by voter ID and election ID in browser storage.

## Production

Build the frontend and API:

```powershell
npm.cmd run build:all
```

Set `NODE_ENV=production`, initialize the schema, seed the first administrator if required, and start the server:

```powershell
npm.cmd run db:migrate
npm.cmd start
```

Express serves the compiled frontend from `dist`. Terminate TLS at a trusted reverse proxy and forward the real client IP.

Before a real election:

- Test database backup and restoration.
- Run an Arkesel sandbox test and a controlled real delivery test.
- Verify the public `FRONTEND_URL` in setup and reset links.
- Test concurrent submissions and duplicate-vote rejection.
- Test opening, pausing, resuming, closing, and cancellation.
- Test mobile, keyboard-only, and screen-reader workflows.
- Run a complete rehearsal with test voters.
- Export and review audit and SMS logs.

## Verification commands

Compile the frontend and API:

```powershell
npm.cmd run build:all
```

Initialize missing schema objects:

```powershell
npm.cmd run db:migrate
```

Check the running API and database connection:

```text
GET /api/health
```
