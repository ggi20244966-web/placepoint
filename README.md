# PlacePoint: campus placement and internship portal

A full-stack portal for a B.Tech college's placement cell. Students see which drives they are eligible for and track applications. The TPO posts drives, shortlists candidates, exports CSV and reads placement analytics.

- `client/` React + TypeScript + Vite + Tailwind CSS + Recharts
- `server/` Node.js + Express + Prisma + PostgreSQL, with JWT and bcrypt
- `docs/` Architecture and database diagrams (PNG) and `ARCHITECTURE.md`
- `preview/placepoint-preview.html` A single-file build you can open by double-clicking (demo data, no setup)

## Run the demo in 30 seconds (no database)

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173 and press **Enter as Student** or **Enter as TPO Admin**. The app runs on seeded demo data kept in your browser. The **Reset demo data** button in the sidebar restores the starting state.

## Run with the real backend (Express + PostgreSQL)

1. Start PostgreSQL and create a database, for example `placepoint`.
2. Set up the server:

```bash
cd server
npm install
cp .env.example .env          # edit DATABASE_URL and JWT_SECRET
npm run db:push               # creates the tables
npm run db:seed               # loads the demo campus
npm run dev                   # API on http://localhost:4000/api
```

3. Point the client at it:

```bash
cd client
cp .env.example .env          # VITE_API_URL=http://localhost:4000
npm run dev
```

The sidebar header now shows **Connected to live API**. If the server is stopped, the app falls back to local demo data automatically.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Student (Diruwo Oroge, CSE, CGPA 5.75) | `ggi2024.4966@ggi.ac.in` | `Demo@123` |
| TPO Admin (Ritu Sharma) | `tpo@ggi.edu.in` | `Demo@123` |

## A 5-minute demo script

1. **Landing:** point out the live statistics, then click **Enter as Student**.
2. **Drives:** Atlassian shows *Not Eligible (CGPA criteria)* with the reason and a disabled button. Press **Details** to see each rule checked.
3. **Apply** to Razorpay. Open **My applications** to see the pipeline.
4. **Profile:** add a phone number and a resume PDF and watch the completeness bar and the live resume preview update.
5. Switch to **TPO Admin** (top bar). Show the three charts, with the Chart or Table toggle.
6. **Drives, Post new drive:** publish a new drive. Switch back to Student and it is already in the feed.
7. **Candidates:** filter by CGPA and skill, press **Shortlist**, then **Export shortlisted**.

## Project structure

```
client/src
  api/          index.ts picks server or mock; mockApi.ts, httpApi.ts, session.ts
  data/seed.ts  Deterministic demo campus (shared with the server seed)
  lib/          eligibility.ts, analytics.ts, profile.ts, csv.ts, format.ts
  components/   Shell, DriveCard, Pipeline, charts, ui primitives
  pages/        Landing, student/*, tpo/*
server/
  prisma/       schema.prisma, seed.ts
  src/          app.ts, index.ts, config.ts, lib/, middleware/, routes/
```

## Notes

- The server imports the eligibility and analytics code from `client/src/lib`, so there is one copy of each rule. Keep the `client` and `server` folders side by side.
- Company names are used only as realistic examples. Packages, eligibility criteria and outcomes are illustrative demo data, not real offers.
- Resume upload stores the file name and size only (the PDF itself is not uploaded anywhere).
