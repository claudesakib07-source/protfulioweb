# Shofiqul Islam Sakib — Portfolio

**NestJS** backend + static frontend.
- `public/` — the website (`index.html`) and the admin panel (`admin.html`)
- `src/` — NestJS API (projects CRUD, file upload, admin password guard)
- `data/projects.json` — your work list (saved by the admin panel)
- `uploads/` — videos & thumbnails you upload

## Run locally
```bash
npm install
cp .env.example .env     # then set ADMIN_PASSWORD
npm run start:dev
```
Site: http://localhost:3000 · Admin: http://localhost:3000/admin.html

## Kaj add korbo kivabe (How to add your work)
1. Open `/admin.html` and log in with `ADMIN_PASSWORD`.
2. Fill in title, client, category, year.
3. Paste a **YouTube / Vimeo / Google Drive link**, **or** upload a video file (mp4/webm/mov).
4. Optional thumbnail. Save — it appears on the site instantly.
   You can also edit, delete and reorder (↑ ↓) projects there.

## API
| Method | Path | Auth |
|---|---|---|
| GET | `/api/projects` | public |
| POST | `/api/projects` (multipart: fields + `videoFile`, `thumbFile`) | `x-admin-key` |
| PATCH | `/api/projects/:id` | `x-admin-key` |
| PUT | `/api/projects/order` `{ ids: [] }` | `x-admin-key` |
| DELETE | `/api/projects/:id` | `x-admin-key` |

## Personalise
- Showreel: `public/assets/videos/showreel.mp4`
- Photo: `public/assets/images/me.jpg`
- Email & social links: Contact/footer section of `public/index.html`

## Deploy
Needs a Node host with a persistent disk (uploads and `data/` are files), e.g. Render, Railway, a VPS.
`npm install && npm run build && npm run start:prod`, set `ADMIN_PASSWORD` and `PORT`.
