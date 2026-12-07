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
Drop your own files in with these names; each one replaces its placeholder automatically
(placeholders live in `public/assets/images/ph/`):

| File | Where it shows |
|---|---|
| `public/assets/videos/showreel.mp4` | Plays in the big hero picture and in the "Play reel" pop-up |
| `public/assets/images/hero.jpg` | Hero still (shown until/instead of the showreel video) |
| `public/assets/images/me.jpg` | Framed portrait next to your name (portrait, ~4:5). Other photos used on the page sit next to it in `public/assets/images/` |
| `public/assets/images/me-cutout.png` | Intro screen: a cut-out photo of you with a transparent background |

The smaller framed pictures (timeline, statements, full-width strips) are the `img` tags in
`public/index.html`; point their `src` at your own stills.
Email and social links are in the footer of `public/index.html`.
The link-preview picture is `public/assets/og.jpg` (1200×630); the tab icon is `public/favicon.png`.

Fonts (League Gothic, Instrument Serif, Inter Tight; SIL Open Font License) and Lenis (MIT)
are bundled in `public/fonts/` and `public/js/vendor/`, so the site needs no CDN.

## Deploy
Needs a Node host with a persistent disk (uploads and `data/` are files), e.g. Render, Railway, a VPS.
`npm install && npm run build && npm run start:prod`, set `ADMIN_PASSWORD` and `PORT`.
Set `SITE_URL` to your live address (e.g. `https://sakib.com`) so links shared on Facebook,
LinkedIn or WhatsApp show the preview card (`public/assets/og.jpg`). Without it the server
uses the address the visitor typed.
