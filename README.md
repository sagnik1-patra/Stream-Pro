# Streeme Pro — Full YouTube‑style project (all buttons wired)

**What’s inside**
- **Express backend** with JSON DB (file-based): videos, likes (per user), comments, subscriptions.
- **Seeder** (optional) that downloads free/CC videos to `uploads/` and fills catalog.
- **Frontend** (static HTML + JS):
  - Home feed with search + tag chips
  - Watch page with **Like/Dislike**, **Share**, **Download**, **Subscribe**, and **Comments**
  - Upload page (video + optional thumbnail)

## Run
```bash
cd backend
npm install
# Optional: download local copies
npm run seed
npm start    # http://localhost:4000
```
Open **http://localhost:4000**

## How buttons work
- **Like/Dislike** — toggled per user using a localStorage token; persisted in `data.json`.
- **Share** — copies the watch URL to clipboard.
- **Download** — downloads local file if seeded/uploaded, otherwise uses remote URL.
- **Subscribe** — per-channel toggle, per user, persisted in `data.json`.
- **Comments** — read + post. New comments appear instantly.
- **Upload** — adds your video to the catalog with tags.

## Notes
- This is YouTube‑inspired, not a pixel‑perfect clone or branding.
- Sources include Blender Open Movies (CC BY) and NASA media (PD). Keep attribution if you publish.
