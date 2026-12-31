# CampusCare release checks

## Environment

Keep secrets in Render environment settings or an ignored local backend/.env. Vercel needs only the public VITE_API_URL ending in /api/v1. Use HTTPS. Configure NODE_ENV=production, DATABASE_URL with TLS, a randomly generated JWT_SECRET, JWT_EXPIRES_IN, BREVO_API_KEY and EMAIL_FROM on the backend. EMAIL_FROM must be a verified sender.

Render and production builds trust only https://campus-care-hub.vercel.app for browser requests. The origin is set in src/config/env.js. CLIENT_URL applies only outside production and Render. Deploy the updated backend for this change to take effect.

Check these settings before deploying. Render startup requires a PostgreSQL URL with sslmode=require. Use a JWT duration with units such as 24h. Vercel builds require an absolute HTTPS API URL. The older VITE_API_BASE_URL variable remains supported. Keep the frontend public folder limited to assets intended for anyone to download.

Rotate the previously embedded Brevo key and Neon database password, update each authorized consumer, then revoke the old credentials. Rotate JWT_SECRET when replacing the old release to invalidate previously issued tokens. Retire any administrator credentials that were shared in older project documents. Review tracked files and repository history separately before publishing. Git ignore rules cannot remove a previously committed secret.

The current Neon database already has an administrator. The seed only initializes reference data. A new database needs a separately provisioned administrator and a matching verified account credential with a bcrypt password hash. Keep the password in a password manager and remove any obsolete administrator login settings from Render.

## Database and rollout

Use npm ci and npx prisma generate in backend, then npx prisma migrate deploy and npm start. Use npm ci and npm run build in frontend. Deploy the backend commit before directing the new browser client to it. Restarting an old build leaves the old assignment and authentication code running.

Use versioned migrations. Avoid db push on Neon. The legacy workload, secondary skill and timing columns and existing category statistics table are retained while the earlier Render release can access them. They are unused by the new assignment code. The one-time account reset is not part of startup, migrations or seeding.

Check /api/v1/health, log in with the administrator and verify a test registration with an inbox you control. Review employee ID, email, skill and block against the college roster before approving staff. Verify an assignment, completion OTP, feedback and logout. In-memory limits apply per API process. Use a shared limiter before scaling to multiple instances.

## Local integration tests

Use a dedicated, disposable local PostgreSQL schema named test. In a separate shell, set TEST_DATABASE_URL to a localhost or 127.0.0.1 PostgreSQL connection ending in ?schema=test. Set DATABASE_URL to that same test URL for the migration command. Run npx prisma migrate deploy, npx prisma generate and npm test in backend. Tests truncate that test schema's application data and mock email. Never point test fixtures at the deployed database.

In frontend run npm run lint and npm run build.
