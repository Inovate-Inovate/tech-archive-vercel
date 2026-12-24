# Tech-Archive

### Login
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 11-57-52" src="https://github.com/user-attachments/assets/d6b6a1ef-7657-464a-9846-a58009dc5a92" />

---

### Feed
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 11-58-25" src="https://github.com/user-attachments/assets/f3aa7faf-c53c-4783-99ab-2926d27c5be8" />

---

### Post
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 11-59-52" src="https://github.com/user-attachments/assets/30978092-e317-4cfd-8423-19f01440d11e" />

---

### Search filters
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 11-58-46" src="https://github.com/user-attachments/assets/5640bfb6-b8c7-4649-b9b3-842f4de9055b" />

---

### Uploading the Project
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 12-00-52" src="https://github.com/user-attachments/assets/b983a94d-64f0-459f-a241-e734b2b8d217" />
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 12-02-07" src="https://github.com/user-attachments/assets/591ca7d7-6fe2-4612-acdf-88f960e98a3f" />
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 12-01-14" src="https://github.com/user-attachments/assets/7e2c5d79-1499-4475-90b7-505d3a9a0341" />

---

### User Profile
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 11-59-13" src="https://github.com/user-attachments/assets/f007e92b-8c5a-4aae-9e12-a944d17bcc94" />
<img width="2960" height="1778" alt="Screenshot from 2026-09-05 11-59-26" src="https://github.com/user-attachments/assets/1f8b4a9a-a720-41af-88e3-7cb7edb72bba" />

---

---

## Prerequisites

- Node.js 18+
- PostgreSQL running on `localhost:5432` (or a cloud DB — see below)
- npm

Local Setup Guide

# Ubuntu
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Create database
sudo -u postgres createdb tech_archive_dev

# Create user
sudo -u postgres psql -c "CREATE USER your_user WITH PASSWORD 'your_password';"
sudo -u postgres psql -c "GRANT ALL ON DATABASE tech_archive_dev TO your_user;"
```

Then set `DATABASE_URL` in `backend/.env` to:
```
DATABASE_URL="postgresql://your_user:your_password@localhost:5432/tech_archive_dev?schema=public"
```

# Setup


### 1. Clone and install dependencies

git clone https://github.com/Inovate-Ishaan/Tech-Archive.git
cd Tech-Archive

# Backend
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npx prisma db seed

# Frontend
cd ../frontend
npm install
```

### 2. Configure environment

Get `BREVO_API_KEY` and `EMAIL_FROM` from your own Brevo account (see below), and set up your own `JWT_SECRET` and `DATABASE_URL`.

Edit `backend/.env`:
- `DATABASE_URL` — your PostgreSQL connection string
- `JWT_SECRET` — a random secret for signing tokens (at least 32 characters in production)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — required Cloudinary credentials for post thumbnails, images uploaded inside post markdown, and avatars (images are stored only on Cloudinary; there is no local disk fallback)
- `BREVO_API_KEY` — Brevo API key from **Transactional / SMTP & API → API Keys** (required in production for OTP emails; in development the backend falls back to an Ethereal test inbox and returns a preview URL)
- `EMAIL_FROM` — a sender email verified in Brevo under **Senders, Domains & Dedicated IPs → Senders**; emails are sent with the name “Tech Archive” (required in production; for production, authenticate your own domain with SPF/DKIM)
- `CORS_ORIGIN` — comma-separated list of allowed frontend origins (for example `http://localhost:5173,https://your-app.example`); set this explicitly in production — leaving it unset allows any origin
- `RESTRICT_EMAIL_DOMAIN` — `false` for the first deployment (any email may register/sign in); set to `true` before the public release (see below)

The backend validates the required variables at startup and exits with a clear error if any are missing.

### 3. Run

Open two terminals:


# Terminal 1 — Backend (port 4000)
cd backend
npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend
VITE_API_URL=http://localhost:4000 npx vite --host
```

## Admin dashboard

Admins can open the dashboard at `/admin`. Admin access is stored on the user record as a database role and is checked by the backend on every admin request.

Grant or revoke access from the `backend` directory (the user must already be registered):

```bash
npm run admin:grant -- user@example.com
npm run admin:revoke -- user@example.com
```

The last remaining admin cannot be revoked. New accounts always start as regular users, and there is no public endpoint for changing roles.

Deleting a post from the dashboard is a soft delete: the post is hidden from feeds, search, profiles, tags, and bookmarks, but admins can restore it from the **Deleted** tab. Author-initiated deletes use the same soft-delete behaviour.

The **Tags** tab lets admins add tags in bulk (one per line or comma-separated, with duplicates skipped) and delete tags. Deleting a tag removes it from any posts that used it without deleting those posts.

## First deployment notes

- **Frontend env:** copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to the deployed API URL before building — Vite inlines `VITE_*` values at build time. Keep `VITE_RESTRICT_EMAIL_DOMAIN="false"` for this deployment (see below).
- **Database:** back up the database, then apply migrations with `npx prisma migrate deploy` (not `migrate dev`) in `backend/`.
- **First admin:** register the account through the site, then grant admin access with `npm run admin:grant -- <email>` (see Admin dashboard above).
- **Search & sort UI is hidden** for this deployment via `SHOW_SEARCH_AND_SORT` in `frontend/src/components/navAndSearchBar/navAndSearchBar.jsx`. The components and API helpers are kept in the codebase; flip the flag to re-enable them in a later release.
- **Email restriction:** registration is open to any email for now (`RESTRICT_EMAIL_DOMAIN=false`, `VITE_RESTRICT_EMAIL_DOMAIN=false`). Before the public release, set both to `true` to restrict to `@iitbhilai.ac.in` — first decide how existing non-institute accounts are handled, since sign-in applies the same check.
