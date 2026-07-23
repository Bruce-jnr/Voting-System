# College Election Management System

A React, TypeScript, Express, and MySQL election platform implementing voter authentication, anonymous ballot submission, administration APIs, Arkesel SMS delivery, voter imports, and candidate image storage.

## Implemented functionality

### Voter portal

- Index-number and password authentication
- Role-aware routing that prevents administrators from entering voter pages
- Authenticated voter welcome screen
- Multi-category ballot with abstention support
- Ballot review and final confirmation
- Transactional, anonymous vote submission
- Non-identifying participation receipt
- Database-enforced duplicate-vote prevention

### Administrator portal

- Live dashboard metrics from MySQL
- Election creation and lifecycle controls
- Category and candidate management
- Candidate photograph uploads
- Voter search, activation, disabling, and setup-SMS resending
- CSV and XLSX voter imports with rejection reports
- Live anonymous result totals
- SMS delivery history
- Administrative audit history

## Requirements

- Node.js 22 or newer
- MySQL 8.0 or newer
- An Arkesel account for real SMS delivery

## Initial setup

1. Copy `.env.example` to `.env` and configure the database and secrets.
2. Install dependencies:

   ```powershell
   npm.cmd install
   ```

3. Create or upgrade the MySQL database:

   ```powershell
   npm.cmd run db:migrate
   ```

4. Set a temporary `SEED_ADMIN_PASSWORD` containing at least 12 characters, then create the initial administrator:

   ```powershell
   npm.cmd run db:seed
   ```

   The initial administrator index number is `ADMIN001`. Remove `SEED_ADMIN_PASSWORD` from `.env` after use.

## Database model

Voters and administrators share the `users` table. Their account type is determined by the `role` column:

```sql
SELECT * FROM users WHERE role = 'VOTER';
```

For convenient database inspection, the migration also creates a read-only `voters` view:

```sql
SELECT * FROM voters;
```

Voter identity and participation are stored separately from anonymous ballot selections. The database never links an anonymous ballot to a voter record.

## End-to-end test voter

After seeding the administrator, create a test voter and an open test election:

```powershell
$env:TEST_VOTER_PASSWORD='choose-a-test-password'
npm.cmd run db:seed:test-voter
Remove-Item Env:TEST_VOTER_PASSWORD
```

The default test index number is `TEST/VOTER/001`. The fixture creates:

- An active voter with a configured password
- An open two-hour test election
- One category
- One candidate
- An eligible participation record

Do not use the test fixture for a real election. Every execution creates another test election.

## Development

Run the frontend and API together:

```powershell
npm.cmd run dev:all
```

- Web application: `http://localhost:5173`
- API: the `PORT` configured in `.env`
- Administrator interface: `http://localhost:5173/admin`
- Health check: `GET /api/health`

Vite forwards same-origin `/api` requests in production. For split deployments, set `VITE_API_URL` to the API origin when building the frontend and configure `FRONTEND_URL` on the API.

## Source structure

The frontend uses a flat, feature-oriented structure with at most one directory level below `src`:

```text
src/
 admin/
    AdminDashboard.tsx
    AdminShell.tsx
    AdminShared.tsx
    Overview.tsx
    Elections.tsx
    Voters.tsx
    ImportVoters.tsx
    Results.tsx
    Logs.tsx
 election/
    ElectionSystemRoutes.tsx
    ElectionShared.tsx
    LoginPage.tsx
    WelcomePage.tsx
    BallotPage.tsx
    ReviewPage.tsx
    ConfirmPage.tsx
    data.ts
 api.ts
 App.tsx
 main.tsx
 styles.css
```

Backend code is under `server/`, with routes, database configuration, SMS integration, migrations, and seed scripts separated by responsibility.

## Production

Build both applications:

```powershell
npm.cmd run build:all
```

Set `NODE_ENV=production`, apply migrations, and start the API:

```powershell
npm.cmd run db:migrate
npm.cmd start
```

In production the Express server serves the compiled frontend from `dist`. Terminate TLS at a trusted reverse proxy and forward the real client IP.

## Important security properties

- Passwords and OTPs use Argon2id hashes.
- Setup/reset tokens are stored as SHA-256 hashes and expire after 15 minutes.
- Authentication uses two-hour, HTTP-only, SameSite strict cookies.
- Login attempts are rate-limited; accounts lock for 15 minutes after five failures.
- Voter identity is stored in `election_participation`; choices are stored separately under anonymous ballot UUIDs.
- Vote submission uses a single MySQL transaction and row locks.
- Unique database constraints prevent repeated participation and duplicate selections.
- Election status and opening/closing times are enforced by the backend.
- Candidate uploads accept JPEG, PNG, and WebP files within the configured limit.
- Administrative actions, failed logins, imports, and SMS operations are recorded.
- Phone numbers returned by the voter-management API are masked.

## Key API groups

- `/api/auth`: login, logout, session, password setup, and password reset initiation
- `/api/voter`: current election, ballot, participation, and transactional voting
- `/api/admin/voters`: voter creation, import, listing, and setup-SMS resending
- `/api/admin/elections`: election controls, categories, statistics, and results
- `/api/admin/categories`: candidate creation and listing
- `/api/admin/candidates`: withdrawal and disqualification
- `/api/admin/dashboard`: consolidated live administration metrics
- `/api/admin/sms-logs`: SMS delivery attempts and failure information
- `/api/admin/audit-logs`: administrative audit history

## Election provisioning order

1. Seed the initial administrator.
2. Create an election through `POST /api/admin/elections`.
3. Add categories.
4. Add candidates and optional photographs.
5. Import voters.
6. Create eligibility rows in `election_participation` or let the first ballot request create an eligible participation row according to institutional policy.
7. Open the election only after a complete simulation.

For a real election, test Arkesel delivery, database backups, restoring from backup, simultaneous submissions, poll closing behavior, and the full mobile flow before opening voting.

## Verification commands

Compile the frontend and backend:

```powershell
npm.cmd run build:all
```

Apply the schema:

```powershell
npm.cmd run db:migrate
```

Check the running API and database connection:

```text
GET /api/health
```

The voter flow has been verified for authentication, ballot retrieval, receipt generation, stored participation, and HTTP 409 duplicate-vote rejection.
