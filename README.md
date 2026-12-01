# CivicConnect

Use Node.js 24. From the repository root:

1. Install dependencies with `npm ci --prefix server` and `npm ci --prefix client`.
2. Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` to your Atlas connection string, including the database name (for example `.../civicconnect`). Set `JWT_SECRET` to at least 32 random characters. Use the database user's name and password without the `<` `>` brackets. If startup fails with `querySrv ECONNREFUSED`, set `DNS_SERVERS=8.8.8.8,1.1.1.1`.
3. Start the API with `npm --prefix server start` and the client with `npm --prefix client run dev` in another terminal. The client development proxy expects the API on port 5000.
4. Create the single Government Admin once with `npm run admin:create` from the `server` folder. It asks for the name, email and password (8–72 characters, typed hidden). You can set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` instead to skip the prompts. The script refuses to create a second admin; the Atlas database already has one (`admin_1@civicconnect.gov`). To reset that admin's password, set `ADMIN_PASSWORD` and run `npm run admin:reset-password`.
5. Run `npm --prefix server test`, which uses a temporary in-memory database and never touches Atlas, and `npm --prefix client run build`.

See [handoff.md](handoff.md) for progress.
