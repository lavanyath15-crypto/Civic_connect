# CivicConnect

Use Node.js 24. From the repository root:

1. Install dependencies with `npm ci --prefix server` and `npm ci --prefix client`.
2. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` to your Atlas connection string, including the database name (for example `.../civicconnect`). Set `JWT_SECRET` to at least 32 random characters. Use the database user's name and password without the `<` `>` brackets. If startup fails with `querySrv ECONNREFUSED`, set `DNS_SERVERS=8.8.8.8,1.1.1.1`.
3. Start the API with `npm --prefix server start` and the client with `npm --prefix client run dev` in another terminal. The client development proxy expects the API on port 5000.
4. Create the single Government Admin once with `npm run admin:create` from the `server` folder. It asks for the name, email and password (8–72 characters, typed hidden). You can set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` instead to skip the prompts. The script refuses to create a second admin; the Atlas database already has one (`admin_1@civicconnect.gov`). To reset that admin's password, set `ADMIN_PASSWORD` and run `npm run admin:reset-password`.
5. Run `npm --prefix server test`, which uses a temporary in-memory database and never touches Atlas, and `npm --prefix client run build`.

## Deployment

Live site: https://civicconnect-three.vercel.app

The site deploys on Vercel from this repository's `main` branch; every push redeploys it. [vercel.json](vercel.json) builds the client into `client/dist` and sends every `/api/*` request to one Vercel Function, [api/index.js](api/index.js), which runs the same Express app as local development. The function runs in Mumbai (`bom1`), next to the Atlas cluster.

- Environment variables (set in the Vercel project, never committed): `MONGODB_URI` and `JWT_SECRET`. `DNS_SERVERS` is only for local development.
- Atlas must allow connections from anywhere (`0.0.0.0/0`), because Vercel's IP addresses change.
- Vercel limits each request to 4.5 MB, so the browser shrinks photos (longest side 1600 px, JPEG) before uploading them.

See [handoff.md](handoff.md) for progress.
