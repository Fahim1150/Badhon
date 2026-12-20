# BADHON — Blood Donation Management System

[![CI/CD](https://github.com/Fahim1150/Badhon/actions/workflows/ci-cd.yml/badge.svg?branch=development)](https://github.com/Fahim1150/Badhon/actions/workflows/ci-cd.yml)
![Branch](https://img.shields.io/badge/branch-development-blue)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

**BADHON** (বাঁধন, "bond") is a full-stack blood donation management system that connects blood donors with people in urgent need of blood. It was developed as a **Web Design and Programming Lab-II** academic project.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Project Objectives](#2-project-objectives)
3. [Key Features](#3-key-features)
4. [User Roles and Functionalities](#4-user-roles-and-functionalities)
5. [Technology Stack](#5-technology-stack)
6. [Project Architecture](#6-project-architecture)
7. [Folder Structure](#7-folder-structure)
8. [Database Design and Collections](#8-database-design-and-collections)
9. [API Endpoints](#9-api-endpoints)
10. [Authentication and Authorization](#10-authentication-and-authorization)
11. [Installation and Setup](#11-installation-and-setup)
12. [Environment Variables](#12-environment-variables)
13. [Running the Project Locally](#13-running-the-project-locally)
14. [Testing](#14-testing)
15. [Deployment Information](#15-deployment-information)
16. [Future Improvements](#16-future-improvements)
17. [Contributors](#17-contributors)
18. [License](#18-license)

---

## 1. Project Overview

BADHON lets registered users create a donor profile, publish blood requests, respond to requests, and record donations. Donations are verified by an administrator, and only **verified** donations count toward a donor's 90-day recovery period. Anyone can search the donor directory by blood group and district; contact details are hidden for donors who are not currently available.

The system is a decoupled **React single-page application** talking to a **Node.js/Express REST API** backed by **MongoDB**.

## 2. Project Objectives

- Provide a central platform to find blood donors by blood group and district.
- Let patients and relatives post blood requests with urgency, location and deadline.
- Let donors accept or decline requests and manage their own availability.
- Enforce donor safety through a 90-day cooldown based on admin-verified donations.
- Protect personal data through authentication, role-based access and hidden contact details.
- Apply core web-programming concepts: REST API design, MVC structure, JWT authentication, validation, and containerised deployment.

## 3. Key Features

- **Account system:** registration and login with bcrypt-hashed passwords and JWT sessions.
- **Donor profiles:** blood group, phone (Bangladesh format `01XXXXXXXXX`), district and availability toggle.
- **Donor directory and search:** filter by blood group, district and availability; contact details are returned only for available donors.
- **Blood requests:** full CRUD with urgency (`Low`, `Medium`, `High`, `Emergency`), required units, hospital, deadline and notes.
- **Donor responses:** donors accept or decline a request; accepting moves the request to `Matched`. Duplicate responses and responding to one's own request are rejected.
- **Auto-expiry:** pending/matched requests past their `neededBy` date are marked `Expired` when requests are read or responded to.
- **Donation records and verification:** donors submit donations (`pending`); admins `verify` or `reject` them. Admins cannot review their own donation.
- **90-day eligibility rule:** availability is automatically disabled while the donor is inside the recovery window.
- **Patient profiles:** users can save a patient profile; admins have full patient CRUD.
- **Admin area:** user, donor, patient and donation management through admin-only endpoints.
- **Security hardening:** Helmet headers, CORS allow-list, request sanitisation against NoSQL operator injection, and auth rate limiting.

## 4. User Roles and Functionalities

Roles are defined in the `User` model as `USER` (default) and `ADMIN`. Guests are unauthenticated visitors.

| Capability | Guest | USER | ADMIN |
|---|:---:|:---:|:---:|
| Register / log in | ✅ | ✅ | ✅ |
| Search donors (`/api/donors/search`) | ✅ | ✅ | ✅ |
| Browse blood requests | ✅ | ✅ | ✅ |
| Create donor profile, toggle availability | — | ✅ | ✅ |
| Create / update / delete own blood requests | — | ✅ | ✅ |
| Update / delete / change status of **any** blood request | — | — | ✅ |
| Respond (accept/decline) to others' requests | — | ✅ (needs donor profile) | ✅ (needs donor profile) |
| Submit donation records, view own history | — | ✅ (needs donor profile) | ✅ |
| Save own patient profile | — | ✅ | ✅ |
| Edit own account (name, email) | — | ✅ | ✅ |
| Verify / reject donations | — | — | ✅ |
| Manage users, donors, patients | — | — | ✅ |

## 5. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, ESLint 10 |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 8 |
| Authentication | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| Security | `helmet`, `cors`, `express-rate-limit`, custom input sanitiser |
| Containerisation | Docker, Docker Compose (MongoDB 7, Node 20 Alpine, Nginx Alpine) |
| Web server / TLS | Nginx reverse proxy with HTTPS (certificates supplied via Let's Encrypt/Certbot per `DEPLOYMENT.md`) |
| CI | GitHub Actions |
| API testing | Postman collections (in `test/`), Newman in CI |

## 6. Project Architecture

```text
┌───────────────────┐   HTTPS    ┌──────────────────────┐   /api/*   ┌──────────────────┐   Mongoose   ┌───────────┐
│  Browser (React)  │ ─────────▶ │  Nginx (client img)  │ ─────────▶ │  Express API     │ ───────────▶ │  MongoDB  │
│  SPA, JWT in      │            │  serves static build │   proxy    │  routes →        │              │           │
│  localStorage     │ ◀───────── │  + proxies /api/     │ ◀───────── │  middleware →    │ ◀─────────── │           │
└───────────────────┘            └──────────────────────┘            │  controllers →   │              └───────────┘
                                                                     │  models          │
                                                                     └──────────────────┘
```

- **Backend (MVC):** `routes/` → `middleware/` → `controllers/` → `models/`. The JSON API is the "view" layer (see `server/views/README.md`).
- **Frontend:** a single-page app in `client/src/App.jsx` using the History API for client-side routing (no router library). API calls go through a shared `apiRequest` helper using `VITE_API_URL`.
- **Production topology (Docker Compose):** Nginx is the only publicly exposed service (ports 80/443). The API and MongoDB sit on an internal Docker network; MongoDB's port is bound to loopback only.

**Client routes:**

| Path | Page | Access |
|---|---|---|
| `/` | Home | Public |
| `/login`, `/register` | Authentication | Public |
| `/requests` | Blood requests | Public view; actions require login |
| `/donors` | Donor directory | Public |
| `/dashboard` | User dashboard | Logged in |
| `/donor` | Donor profile and donations | Logged in |
| `/profile` | Account and patient profile | Logged in |
| `/admin` | Admin dashboard | `ADMIN` |

## 7. Folder Structure

```text
Badhon/
├── .github/workflows/ci-cd.yml      # CI pipeline (deploy job is commented out)
├── client/                          # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── App.jsx                  # All pages, routing and API helper
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── src_backup/                  # Backup copy of earlier source
│   ├── ssl/                         # Local self-signed certificate files
│   ├── .env                         # VITE_API_URL for local development
│   ├── default.conf                 # Nginx config template (HTTPS + /api proxy)
│   ├── Dockerfile                   # Multi-stage build → Nginx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                          # Express backend
│   ├── config/
│   │   ├── db.js                    # MongoDB connection
│   │   ├── mongo-init.js            # Creates least-privilege DB user (Docker)
│   │   └── security.js              # JWT secret + production env validation
│   ├── controllers/                 # auth, user, donor, donation, patient, bloodRequest
│   ├── middleware/                  # authMiddleware, roleMiddleware, sanitizeMiddleware
│   ├── models/                      # User, Donor, Donation, Patient, BloodRequest
│   ├── routes/                      # auth, user, donor, donation, patient, bloodRequest
│   ├── views/README.md              # Notes on the MVC "view" boundary
│   ├── Dockerfile
│   ├── package.json
│   └── server.js                    # App entry point
├── ops/                             # Backup and certificate-renewal scripts + systemd units
├── test/                            # Postman collections
├── docker-compose.yml               # Production stack (MongoDB, API, Nginx client)
├── .env.production.example          # Production environment template
├── DEPLOYMENT.md                    # Detailed production deployment guide
└── LAB03_SETUP.md                   # Lab 03 CRUD notes
```

## 8. Database Design and Collections

MongoDB is accessed through Mongoose. All schemas use timestamps (`createdAt`, `updatedAt`) except the embedded response sub-document. Default database name: `badhon`.

| Collection | Model | Key fields |
|---|---|---|
| `users` | `User` | `name`, `email` (unique), `password` (hash), `role` (`USER` \| `ADMIN`) |
| `donors` | `Donor` | `user` (ref, unique), `name`, `email`, `phone` (`^01\d{9}$`), `bloodGroup`, `district`, `lastDonationDate`, `available` |
| `donations` | `Donation` | `donor` (ref), `date` (not in future), `hospital`, `units` (1–10), `status` (`pending` \| `verified` \| `rejected`), `recipientReference`, `notes`, `reviewedBy`, `reviewedAt`, `rejectionReason` |
| `patients` | `Patient` | `user` (ref, unique, sparse), `name`, `age` (0–150), `gender`, `bloodGroup`, `phone`, `address`, `disease`, `emergencyContact` |
| `bloodrequests` | `BloodRequest` | `requester` (ref), `patientName`, `bloodGroup`, `location`, `hospital`, `contactNumber`, `requiredUnits`, `urgency`, `neededBy`, `notes`, `status`, `matchedDonor`, `matchedDonorUser`, `responses[]` |

**Relationships**

```text
User 1 ──── 0..1 Donor 1 ──── * Donation          (Donation.reviewedBy → User)
User 1 ──── 0..1 Patient
User 1 ──── * BloodRequest 1 ──── * responses[] (embedded; each references Donor and User)
```

**Enumerations**

- Blood groups: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`
- Blood request status: `Pending`, `Matched`, `Fulfilled`, `Cancelled`, `Expired`
- Donor response status: `Accepted`, `Declined`
- Patient gender: `Male`, `Female`, `Other`

**Indexes:** `users.email` (unique), `donors.user` (unique), `patients.user` (unique, sparse), `donations.donor`, and compound `donations { donor: 1, date: -1 }`.

## 9. API Endpoints

Base path: `/api`. Protected routes expect `Authorization: Bearer <token>`.

**General**

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api` | Public | API welcome message |
| GET | `/api/health` | Public | Health check (`{"status":"ok"}`) |

**Authentication** — `/api/auth` (rate-limited: 10 requests / 15 min per client)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register (`name`, `email`, `password`); role is always `USER` |
| POST | `/api/auth/login` | Public | Log in; returns `token` and `user` |

**Donors** — `/api/donors`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/donors` | User | Create own donor profile (`phone`, `bloodGroup`, `district`) |
| GET | `/api/donors/me` | User | Get own donor profile |
| PUT | `/api/donors/me` | User | Update own profile and availability |
| GET | `/api/donors/search` | Public | Search by `bloodGroup`, `district`/`location`, `available` |
| GET | `/api/donors` | User | List donors (`bloodGroup`, `district`, `search` by name) |
| GET | `/api/donors/:id` | User | Get donor by ID |
| PUT | `/api/donors/:id` | Admin | Update donor |
| DELETE | `/api/donors/:id` | Admin | Delete donor |

**Blood Requests** — `/api/blood-requests`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/blood-requests` | User | Create a request |
| GET | `/api/blood-requests` | Public (optional auth) | List; filters: `bloodGroup`, `status`, `urgency`, `district`, `search`, `myRequests=true` |
| GET | `/api/blood-requests/my` | User | List own requests |
| GET | `/api/blood-requests/:id` | Public (optional auth) | Get one request |
| PUT | `/api/blood-requests/:id` | Owner / Admin | Update request fields |
| PATCH | `/api/blood-requests/:id/status` | Owner / Admin | Change status |
| POST | `/api/blood-requests/:id/respond` | User (donor) | Accept / decline (`status`, optional `message`) |
| DELETE | `/api/blood-requests/:id` | Owner / Admin | Delete request |

**Donations** — `/api/donations`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/donations` | User (donor) | Submit donation (`date`, `hospital`, `units`, optional `recipientReference`, `notes`) |
| GET | `/api/donations/my` | User (donor) | Own history with eligibility info |
| GET | `/api/donations/pending` | Admin | List donations awaiting review |
| PATCH | `/api/donations/:id/review` | Admin | Set `status` to `verified` or `rejected` (optional `rejectionReason`) |

**Patients** — `/api/patients`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/patients/me` | User | Get own patient profile |
| PUT | `/api/patients/me` | User | Create or update own patient profile (upsert) |
| POST | `/api/patients` | Admin | Create patient |
| GET | `/api/patients` | Admin | List patients |
| GET | `/api/patients/:id` | Admin | Get patient |
| PUT | `/api/patients/:id` | Admin | Update patient |
| DELETE | `/api/patients/:id` | Admin | Delete patient |

**Users** — `/api/users`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users/me` | User | Get own account |
| PUT | `/api/users/me` | User | Update own `name` and `email` |
| GET | `/api/users` | Admin | List users (password excluded) |
| GET | `/api/users/:id` | Admin | Get user |
| PUT | `/api/users/:id` | Admin | Update user |
| DELETE | `/api/users/:id` | Admin | Delete user |
| POST | `/api/users` | Admin | Create user (legacy, see note) |
| POST | `/api/users/login` | Public | Login (legacy, see note) |

> **Note:** `POST /api/users` and `POST /api/users/login` are legacy Lab 03 endpoints that read capitalised fields (`Email`, `Password`) which do not match the current `User` schema (`email`, `password`). Use `/api/auth/register` and `/api/auth/login` for account creation and login; the client uses only those.

**Example — login**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"your-password"}'
```

## 10. Authentication and Authorization

- **Registration:** passwords are hashed with `bcryptjs` (10 salt rounds). Every self-registered account receives the `USER` role.
- **Login:** returns a JWT signed with `JWT_SECRET`, valid for **1 day**, with payload `{ userId, role }`.
- **Request authentication:** `authMiddleware` validates the `Bearer` token and sets `req.user`. An `optional` variant is used on public blood-request reads so logged-in users get personalised filtering.
- **Role authorization:** `authorizeRoles("ADMIN")` guards admin-only routes and returns `403` otherwise. Ownership checks for blood requests are performed inside the controller (owner or admin).
- **Client session:** the SPA stores the token and user object in `localStorage` (`badhon_token`, `badhon_user`) and redirects unauthenticated visitors away from protected pages. The `/admin` page additionally requires an `ADMIN` role.
- **Hardening:** `helmet` headers; CORS allow-list (localhost origins in development, only `APP_ORIGIN` in production); `sanitizeMiddleware` strips keys beginning with `$` or containing `.` from request bodies and params; auth routes are rate-limited; regex search input is escaped.
- **Production checks:** with `NODE_ENV=production` the server refuses to start unless `JWT_SECRET` is ≥ 32 characters, `MONGO_URI` is an authenticated MongoDB URI, and `APP_ORIGIN` is a public HTTPS origin.
- **Creating an admin:** there is no admin seeding or promotion endpoint. Register normally, then promote the account directly in MongoDB:

  ```bash
  mongosh badhon --eval 'db.users.updateOne({ email: "you@example.com" }, { $set: { role: "ADMIN" } })'
  ```

  Log in again afterwards so the new role is included in your token.

## 11. Installation and Setup

### Prerequisites

- [Node.js](https://nodejs.org/) **22 LTS** recommended (CI uses 22; Docker images use 20) and npm
- [MongoDB](https://www.mongodb.com/try/download/community) running locally, or a MongoDB Atlas connection string
- Git

### Clone and install

```bash
git clone -b development https://github.com/Fahim1150/Badhon.git
cd Badhon

# Backend dependencies
cd server
npm install

# Frontend dependencies
cd ../client
npm install
```

## 12. Environment Variables

### Backend — `server/.env`

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (default `3000`) |
| `MONGO_URI` | No in dev | MongoDB connection string (default `mongodb://localhost:27017/badhon`). **Required and authenticated in production.** |
| `JWT_SECRET` | Recommended in dev | Secret used to sign tokens. If unset in development, a random secret is generated on each start (tokens become invalid after a restart). **Required (≥ 32 chars) in production.** |
| `APP_ORIGIN` | Production | Allowed CORS origin; must be a public HTTPS origin in production |
| `NODE_ENV` | No | Set to `production` to enable strict validation |

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017/badhon
JWT_SECRET=replace-with-a-long-random-string
```

Generate a strong secret with `openssl rand -hex 32`.

### Frontend — `client/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the API (default `http://localhost:3000/api`) |

```env
VITE_API_URL=http://localhost:3000/api
```

### Production — `.env.production` (repo root)

Copy `.env.production.example` and fill in the blanks: `DOMAIN`, `APP_ORIGIN`, `JWT_SECRET`, `MONGO_ROOT_USERNAME`, `MONGO_ROOT_PASSWORD`, `MONGO_APP_USERNAME`, `MONGO_APP_PASSWORD`, `MONGO_URI`, `MONGO_BACKUP_URI`, `TLS_CERT_PATH`, `TLS_KEY_PATH`. See [DEPLOYMENT.md](DEPLOYMENT.md). Never commit this file.

## 13. Running the Project Locally

1. **Start MongoDB** (local service, or e.g. `mongod`).

2. **Start the API** (terminal 1):

   ```bash
   cd server
   node server.js        # or: npm start
   ```

   Expect `MongoDB connected` and `Server running on port 3000`. Verify:

   ```bash
   curl http://localhost:3000/api/health
   ```

3. **Start the client** (terminal 2):

   ```bash
   cd client
   npm run dev
   ```

4. Open **http://localhost:5173**. The development CORS allow-list already permits this origin.

**Other client scripts**

```bash
npm run build     # production build to client/dist
npm run preview   # preview the production build
npm run lint      # ESLint
```

## 14. Testing

Postman collections are provided in [`test/`](test/) (e.g. `BADHON_Lab03_CRUD.postman_collection.json`, `341_BADHON_api_patients.postman_collection.json`). Import them into Postman and set the base URL to your running API.

The CI workflow runs Newman, but only against `JSONPlaceholder_API_50_Request_Test_Suite.postman_collection.json`; the BADHON-specific collections are not run automatically, and there are no unit tests.

## 15. Deployment Information

The repository contains a production-oriented configuration, documented in [DEPLOYMENT.md](DEPLOYMENT.md):

- **Docker Compose stack** (`docker-compose.yml`): `mongodb` (MongoDB 7, authenticated, private network), `server` (Node 20 Alpine, non-root user, health-checked), and `client` (Vite build served by Nginx with HTTP→HTTPS redirect, security headers and `/api/` reverse proxy).
- **Target environment:** a single Linux host (VPS) with Docker, Certbot-issued TLS certificates, and the repository checked out at `/opt/badhon`.
- **Operations:** `ops/` contains an encrypted MongoDB backup script (`mongodump` + `rclone`) and a certificate renewal script, each with a systemd service and timer.
- **CI:** `.github/workflows/ci-cd.yml` runs on pushes and pull requests to `development`: client lint and build, server dependency install, Newman API test run, and Docker image builds.

```bash
# On the host, from the repository root
cp .env.production.example .env.production   # then fill in all values
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production ps
```

> **Status notes:** The automated SSH deploy job in the workflow is currently **commented out**. The hosting provider is not specified in the repository, and the live status and URL of any previous deployment are not verified here, so none are listed. `.env.production.example` and `DEPLOYMENT.md` reference a sample domain/host that you should replace with your own.


## 16. Contributors

| Name | GitHub | Role |
|---|---|---|
| Fahim Ahmad | [@Fahim1150](https://github.com/Fahim1150) | Project Manager |
| Alisha Akter | [@alisha-akter](https://github.com/alisha-akter) | Frontend Engineer |
| Md. Ijajul Haque | [@ijaj7076](https://github.com/ijaj7076) | Backend Engineer |
| Md. Mazbaul Alam | [@Mezbaul32](https://github.com/Mezbaul32) | SQA Engineer |

_Course: Web Design and Programming Lab-II._

## 17. License

No `LICENSE` file is currently included in this repository (`server/package.json` declares `ISC`). Add a `LICENSE` file to state the terms under which this project may be used.
