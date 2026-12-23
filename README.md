# Camagru

A webcam sticker-photo social app — the classic 42/1337 school project ("Camagru"), built as a hand-rolled PHP backend with a vanilla JS frontend, no frameworks.

**Live demo:** [camagru-m.vercel.app](https://camagru-m.vercel.app/) · **API:** [camagru-tt5j.onrender.com](https://camagru-tt5j.onrender.com)

![Landing page](docs/screenshots/landing.png)

## What it does

Camagru lets a signed-in user capture a photo from their webcam (or upload one), overlay it with one or more sticker/filter graphics, and publish the result to a public gallery. Every photo in the gallery can be liked and commented on by other users, and comment authors get an email notification.

- **Webcam capture & upload** — center-cropped to a 512×512 canvas either way
- **Sticker overlays** — a library of PNG stickers, alpha-blended onto the photo server-side with GD
- **Public gallery** — paginated, newest-first, with like/comment counts
- **Likes & comments** — real interactions, backed by plain SQL
- **Email notifications** — comment on someone's photo and they get an email (opt-out from their profile)
- **Auth** — JWT sessions, bcrypt password hashing, email verification, password reset
- **Profile** — change username/email/password, toggle email notifications

## This deployment is a public demo

Because this instance is publicly reachable, a few things are intentionally different from the base project:

- **Registration, email verification and password reset/change are disabled.** Visitors sign in with one of five shared test accounts instead (surfaced on the landing page).
- **Profile edits and photo deletion are disabled**, since accounts are shared across every visitor.
- **The editor still works for real** — your webcam photo is composited with the chosen stickers via the same GD pipeline as production — but the result is returned as a data URI and never written to disk or the database.
- **Likes and comments are real** and write to the shared database, so you'll see (and add to) other visitors' activity.
- ~100 seed accounts with ~250 pre-composited photos, realistic likes and comments populate the gallery so it doesn't look empty.

![Login page with demo notice](docs/screenshots/login.png)

## Tech stack

| Layer | Choice |
|---|---|
| Backend | PHP 8.2 + Apache — no framework, no Composer packages |
| Database | PostgreSQL, accessed via PDO (prepared statements, `ERRMODE_EXCEPTION`) |
| Image processing | GD (center-crop, resize, alpha-composite stickers, JPEG encode) |
| Auth | Hand-rolled HS256 JWT + bcrypt |
| Email | Raw `fsockopen` SMTP client (no PHPMailer) |
| Frontend | Vanilla HTML/CSS/JS — XHR-based `apiFetch`, no bundler, no framework |
| Infra | Docker Compose (backend, frontend, Postgres) for local dev; Render (backend) + Vercel (static frontend) in production, Supabase Postgres as the shared DB |

The "no frameworks" constraint is a 42/1337 evaluation requirement — every route, every SQL query, and every image transform in `backend/` is plain PHP.

## Architecture

```
frontend/public/   → static HTML/CSS/JS, served by Nginx (or Vercel)
backend/           → PHP 8.2 + Apache, manual router in index.php
  controllers/     → Auth, Image, User, Sticker
  middleware/      → CORS, JWT auth guard
  utils/           → JWT, Mailer, Response, Sanitize
  uploads/         → user photos (persistent volume in prod; seed/ is committed)
  stickers/        → sticker PNGs served statically
database/init.sql  → idempotent schema (users, images, likes, comments)
```

`index.php` is a manual router: a `switch` over `"$method $uri"` for static routes, plus a few `preg_match` rules for `/api/images/:id/...` patterns. All booleans coming back from PostgreSQL (`'t'`/`'f'`) are normalized through a `toBool()` helper before being JSON-encoded.

![Gallery with seeded photos](docs/screenshots/gallery.png)

## Running it locally

Requires Docker and Docker Compose.

```bash
git clone https://github.com/mohamedhabiballah1/camagru.git
cd camagru
cp backend/.env.example backend/.env   # fill in SMTP + JWT secret; DB defaults match docker-compose
docker compose up --build
```

- Frontend: [http://localhost:8080](http://localhost:8080)
- Backend API: [http://localhost:3000](http://localhost:3000)
- Postgres: `localhost:5433` (user `camagru_user`, db `camagru`)

`database/init.sql` runs automatically on first boot via Postgres's `docker-entrypoint-initdb.d`. Sticker overlays are bind-mounted read-only from `frontend/public/assets/overlays` into the backend container at `/var/www/html/stickers`.

To fill the gallery with the demo accounts, photos, likes and comments:

```bash
docker compose exec -T db psql -U camagru_user -d camagru < database/seed.sql
```

It stops without changes if the database already has users.

### Hosting next to another app

`database/setup-shared-db.sh path/to/admin.env` gives Camagru its own schema and login inside an existing Supabase project, adds the demo data, and saves the settings for Render in `backend/.env.render` (ignored by git).


## API overview

```
POST   /api/auth/login
GET    /api/images?page=N              — public gallery, 5/page
GET    /api/images/mine                — signed-in user's photos
POST   /api/images                     — capture/upload + composite (multipart)
DELETE /api/images/:id
GET    /api/images/:id/comments
POST   /api/images/:id/comment
POST   /api/images/:id/like
GET    /api/images/:id/liked
GET    /api/user/profile
PUT    /api/user/update
POST   /api/user/change-password
PUT    /api/user/preferences
GET    /api/stickers
```

(`register`, `verify`, `forgot-password` and `reset-password` exist in the codebase but return `403` on this public demo deployment — see above.)

## License

School project — no license, for educational purposes.
