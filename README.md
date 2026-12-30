# CodeAlpha_BackendDev_JobBoard
Build a backend API using **Django** or **Express.js** for a hiring platform that lets employers post jobs and candidates search listings, upload resumes, apply, and track application status.

## Express.js implementation

This repository contains an Express.js API backed by SQLite/Sequelize.

### Setup

```powershell
npm.cmd install
Copy-Item .env.example .env
npm.cmd start
```

The API listens on `http://localhost:3000` by default.

The web app is served from the same origin at `http://localhost:3000/`. It includes job search,
authentication, candidate applications/resume uploads, employer job posting/application review,
notifications, and admin reporting screens.

### Main endpoints

- `POST /api/auth/register` and `POST /api/auth/login`
- `GET /api/jobs` (supports `q`, `location`, `type`, `status`, and `salaryMin`)
- `POST /api/jobs` and `PATCH /api/jobs/:id` (employer)
- `POST /api/resumes` (candidate, multipart field `resume`)
- `POST /api/applications`, `GET /api/applications/mine` (candidate)
- `GET /api/applications/job/:jobId`, `PATCH /api/applications/:id/status` (employer)
- `GET /api/notifications` and `PATCH /api/notifications/:id/read`
- `GET /api/admin/users` and `GET /api/admin/stats` (admin)

Set `JWT_SECRET` in `.env`. Resume uploads accept PDF, DOC, and DOCX files up to 5 MB.

### Demo company and roles

Populate the local SQLite database with the fictional **Northstar Digital** employer and
six sample jobs spanning full-time, part-time, contract, and internship roles:

```powershell
npm.cmd run seed:demo
```

The seed is safe to rerun. Use the following local-only employer account to sign in and
open the Employer dashboard:

- Email: `demo.employer@northstar.example`
- Password: `demo-password-123`

This account and password are for local demonstration only; do not use them in production.

### Test

```powershell
npm.cmd test
```
