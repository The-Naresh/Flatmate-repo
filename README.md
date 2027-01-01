# SpaceMate — Flatmate & Room Finder Core MVP

Full-stack MVP web application for finding compatible flatmates, browsing rooms, posting property listings, verifying user identity, and administering users and listings.

## Tech Stack
- **Frontend:** Next.js 14 (App Router, TypeScript) + Tailwind CSS + Lucide Icons (Deployable on **Vercel**)
- **Backend:** Node.js + Express.js + JWT + bcryptjs + Multer + Cloudinary (Deployable on **Render**)
- **Database:** MongoDB Atlas via Mongoose (`User`, `Room`, `Match`, `Payment` models). Local JSON fallback is disabled in production and off by default.
- **Maps & Locations:** Google Maps Embed API support (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`) with external Google Maps fallback links.
- **API Testing:** Import `postman_collection.json` into Postman.

## Core MVP Features
1. **Direct Dashboard After Login** (`/dashboard`) — Persistent left sidebar & top navigation bar, welcome banner, profile completion status bar, recommended flatmates ranked by compatibility %, recently added rooms, and quick navigation.
2. **Find** (`/find`) — Single section with **Flatmate** and **Room** options:
   - *Flatmate:* Filter by location, budget, sleep schedule, and smoking preference; inspect lifestyle preferences, compatibility %, matched traits, and express interest (with mutual match detection).
   - *Room:* Filter by location, rent range, and room type; view photo gallery, rent & deposit, facilities, Google Maps preview, and owner details.
3. **Post a Room** (`/post-room`) — Add property details, location, rent, deposit, room type, facilities, upload photos, and publish, edit, or delete your listings.
4. **My Profile** (`/profile`) — Manage profile picture, name, phone, preferred city & area, monthly budget, short bio, core lifestyle preferences (sleep schedule, cleanliness, smoking, pets), and identity verification submission & status.
5. **Admin Panel** (`/admin`) — View registered users, review identity verification requests (approve or reject with optional notes), and manage or delete room listings.

## Local Development

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Set MONGODB_URI to your MongoDB Atlas connection string in .env
npm run dev
```
Runs on `http://localhost:5000`. To seed optional demo accounts & rooms into your database during development, run `npm run seed`.

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```
Runs on `http://localhost:3000`.

### Demo Credentials
- **Standard User:** `alex@nestmate.dev` / `password123`
- **Admin User:** `admin@nestmate.dev` / `admin123`

## Deployment
- **Backend (Render):** Root directory `backend`, Build Command `npm install`, Start Command `npm start`. Set `NODE_ENV=production`, `MONGODB_URI` (your MongoDB Atlas connection string), `JWT_SECRET`, `CLIENT_URL`, and optional `CLOUDINARY_*` env vars.
- **Frontend (Vercel):** Root directory `frontend`, set `NEXT_PUBLIC_API_URL` to your Render backend URL and optional `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.
