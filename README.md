# NetGuard — Network Security Threat Intelligence Dashboard

> Full-stack security dashboard built with **React + Tailwind CSS** (frontend) and **Node.js + Express** (backend API), connected to a remote **MySQL** database.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + Tailwind CSS v4 |
| Backend | Node.js + Express 5 (Vercel Serverless) |
| Database | MySQL (Hostinger Remote) |
| Auth | JWT (jsonwebtoken + bcryptjs) |
| Charts | Chart.js + react-chartjs-2 |

## Features

- 🔐 **Authentication** — JWT login/register with role-based access (admin/analyst)
- 📊 **Dashboard** — Real-time stats, severity & category charts
- 🛡️ **Threat Management** — Full CRUD with filters, search, pagination, CSV export
- 🔔 **Alert System** — Severity-based alerts, resolve/delete actions
- 🚫 **IP Block Management** — Block/unblock IPs (admin only)
- 👥 **User Management** — Admin panel for user roles
- 📝 **Audit Logs** — Full action history with filters

## Database Schema (6 Tables)

- `users` — Authentication & roles
- `categories` — Threat categories (DDoS, Malware, etc.)
- `threats` — Security incidents with CRUD
- `alerts` — IDS-style alerts
- `blocked_ips` — IP block management
- `audit_logs` — User action trail

## Quick Start

```bash
# Install dependencies
npm install

# Initialize database (creates tables + seeds data)
npm run init-db

# Start backend API (port 3001)
npm run server

# Start frontend dev server (port 5173)
npm run dev
```

Default admin credentials: `admin` / `admin123`

## Deploy to Vercel

1. Push to GitHub
2. Connect repo to Vercel
3. Add environment variables in Vercel dashboard:
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `JWT_SECRET`
   - `VITE_API_URL` (leave empty for same-domain)
4. Deploy!
