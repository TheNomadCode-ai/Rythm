# Rythm MVP

Social-first music diary app inspired by Letterboxd behavior for songs and albums.

## What is included

- Email/password auth with secure cookie sessions
- Song rating (1-10) with optional notes
- Album reviews with rating + long-form text
- Follow/unfollow users
- Activity feed (ratings, listens, album reviews)
- Public Spheres with top albums, favorite artists, recent reviews
- Music search + import from Spotify (when API keys are set) and iTunes fallback
- 30s snippet playback when preview URLs are available

## Tech stack

- Next.js 16 (App Router, server actions)
- Prisma + SQLite
- Tailwind CSS
- Zod validation

## Setup

1) Install dependencies

```bash
npm install
```

2) Configure environment values in `.env`

```env
DATABASE_URL="file:./dev.db"
SESSION_SECRET="change_me_for_production"
SPOTIFY_CLIENT_ID=""
SPOTIFY_CLIENT_SECRET=""
```

Spotify values are optional. If omitted, iTunes search still works.

3) Create database and run migrations

```bash
npm run db:migrate
```

4) Seed demo data

```bash
npm run db:seed
```

5) Start the app

```bash
npm run dev
```

Open `http://localhost:3000`.

## Demo users after seeding

- `susha@example.com` / `password123`
- `maya@example.com` / `password123`
- `arjun@example.com` / `password123`

## Build & lint

```bash
npm run lint
npm run build
```
