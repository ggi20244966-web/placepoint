# PlacePoint: system architecture and database schema

A campus placement and internship portal for B.Tech students and the Training and Placement Office (TPO).
Use the two PNG files in this folder directly on your architecture slide: `architecture.png` and `database-schema.png`.

## 1. System architecture

| Layer | Technology | Job |
|---|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, Recharts | Landing page, student portal, TPO command center |
| API layer in the browser | `client/src/api/` | One `api` object. It uses the Express server when one answers, otherwise the built-in mock API |
| Mock API | `localStorage` | Seeded demo database in the browser, so the demo works with no setup |
| Backend | Node.js, Express | REST API under `/api` |
| Security | JWT, bcrypt, helmet, CORS, rate limiting, zod | Sign-in, role checks, input validation |
| Database | PostgreSQL with Prisma ORM | Users, StudentProfiles, Drives, Applications |
| Shared logic | `client/src/lib/eligibility.ts`, `analytics.ts` | Eligibility rules and statistics, used by both the browser and the server |

**Why a mock API fallback?** `client/src/api/index.ts` checks `VITE_API_URL` and calls `/api/health`. If the server answers, every call goes to Express and PostgreSQL. If not, every call goes to the mock API, which enforces the same rules and returns the same JSON. The screens never know which one they are using.

**Request flow for "Apply":** React button, `api.apply(driveId)`, `POST /api/applications` with `Authorization: Bearer <jwt>`, `requireAuth` verifies the token, `requireRole("STUDENT")` checks the role, the route runs `checkEligibility()`, Prisma inserts the row, and the JSON response updates the UI.

## 2. Database schema

Four tables. Full definition in `server/prisma/schema.prisma`.

**User**: `id`, `name`, `email` (unique), `passwordHash` (bcrypt), `role` (`STUDENT` or `TPO`), `createdAt`

**StudentProfile** (one per student user): `id`, `userId` (unique, FK to User), `rollNo` (unique), `branch`, `semester`, `batch`, `cgpa`, `backlogs`, `phone`, `about`, `skills[]`, `github`, `linkedin`, `resumeFileName`, `resumeSizeKb`, `resumeUploadedAt`

**Drive**: `id`, `company`, `title`, `type` (`FULL_TIME` or `INTERNSHIP`), `location`, `description`, `packageLpa`, `stipendPerMonth`, `minCgpa`, `maxBacklogs`, `eligibleBranches[]`, `techStack[]`, `deadline`, `postedAt`, `postedById` (FK to User)

**Application**: `id`, `studentId` (FK), `driveId` (FK), `status`, `stageReached`, `appliedAt`, `updatedAt`. A unique index on (`studentId`, `driveId`) means a student can apply to a drive only once.

**Relationships:** User 1 to 0..1 StudentProfile. User (TPO) 1 to many Drive. StudentProfile 1 to many Application. Drive 1 to many Application.

**Application status:** `APPLIED` to `ONLINE_ASSESSMENT` to `TECHNICAL_INTERVIEW` to `OFFER_EXTENDED`, or `REJECTED` at any point. `stageReached` remembers the furthest stage, so the conversion funnel stays correct after a rejection.

| Status in the database | Label in the tracker | Badge in the TPO table |
|---|---|---|
| APPLIED | Applied | Applied |
| ONLINE_ASSESSMENT | Online Assessment | Shortlisted |
| TECHNICAL_INTERVIEW | Technical Interview | Interview Scheduled |
| OFFER_EXTENDED | Offer Extended | Selected |
| REJECTED | Not Selected | Not Selected |

## 3. Role-based access control

| Action | Public | Student | TPO Admin |
|---|:--:|:--:|:--:|
| View landing statistics and open drives | yes | yes | yes |
| Sign in, one-click demo sign-in | yes | yes | yes |
| Edit own profile and resume | | yes | |
| Apply to a drive (only when eligible) | | yes | |
| View own applications | | yes | |
| Post a drive | | | yes |
| View all candidates, change status, export CSV | | | yes |
| View analytics | | | yes |

The server enforces this in `server/src/middleware/auth.ts`. The browser also hides screens a role cannot use, but that is only for display.

## 4. Eligibility engine

A drive is **Eligible** for a student when all of these hold:

1. `student.cgpa >= drive.minCgpa`
2. `student.backlogs <= drive.maxBacklogs`
3. `student.branch` is in `drive.eligibleBranches`
4. The deadline has not passed

Otherwise the card shows **Not Eligible (CGPA / Backlog / Branch criteria)** or **Closed**, with the reason, and the Apply button is disabled. The server repeats the check, so the rule cannot be bypassed.

## 5. REST API

| Method and path | Access | Purpose |
|---|---|---|
| `GET /api/health` | public | Health check |
| `POST /api/auth/login` | public | Email and password sign-in, returns a JWT |
| `POST /api/auth/demo` | public (can be disabled) | One-click demo sign-in for `STUDENT` or `TPO` |
| `GET /api/auth/me` | signed in | Current user |
| `GET /api/stats` | public | Total drives, placement rate, highest CTC, active internships |
| `GET /api/drives` | public | All drives |
| `GET /api/drives/summary` | TPO | Drives with applicant, shortlist and offer counts |
| `POST /api/drives` | TPO | Publish a new drive |
| `GET /api/profile/me` | Student | Own profile |
| `PUT /api/profile/me` | Student | Update profile and resume details |
| `GET /api/applications/mine` | Student | Own applications with drives |
| `POST /api/applications` | Student | Apply (eligibility checked) |
| `GET /api/applications` | TPO | All applications with student and drive |
| `PATCH /api/applications/:id/status` | TPO | Move a candidate forward or reject |
| `GET /api/students` | TPO | All students |
| `GET /api/analytics` | TPO | Branch, package and funnel data |

## 6. Security notes

- Passwords are hashed with bcrypt and never returned by the API.
- JWTs are signed with HS256 using `JWT_SECRET` and expire after 8 hours.
- Every request body is validated with zod. Prisma uses parameterised queries, which prevents SQL injection.
- Login and demo endpoints are rate limited. helmet sets secure headers. CORS allows only the origins in `CORS_ORIGINS`.
- CSV export neutralises cells that start with `=`, `+`, `-` or `@`, so a spreadsheet cannot run them as formulas.
- Set `ALLOW_DEMO_LOGIN=false` on any real deployment.

## 7. Suggested slide text

**Slide: Architecture.** React single-page app talks to a Node.js and Express REST API over HTTPS and JSON. The API validates every request, checks the JWT and the user's role, and reads and writes PostgreSQL through Prisma. Eligibility rules and statistics are written once and shared by the browser and the server.

**Slide: Database.** Four tables: User, StudentProfile, Drive, Application. Students and TPO admins share the User table and are separated by a role. An Application links one student to one drive, and a unique index stops duplicate applications.

**Slide: Security.** bcrypt password hashing, JWT authentication, role-based route protection, zod validation, rate limiting, and server-side eligibility checks.
