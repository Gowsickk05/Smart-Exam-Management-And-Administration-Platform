Setup and run the backend (Prisma + Express)

1. Copy `.env.example` to `.env` and set `DATABASE_URL` to your Postgres database.

2. From `server/` install dependencies:

```bash
cd server
npm install
```

3. Generate Prisma client and run migrations:

```bash
npm run prisma:generate
npm run prisma:migrate
```

4. Start dev server:

```bash
npm run dev
```

CRUD endpoints are available at `http://localhost:4000/api/<model>` (e.g. `/api/exams`).
