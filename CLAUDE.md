# Orrin

Straight-razor course + shaving-kit shop. Personal portfolio demo.
The full plan, status and decisions live in [REFACTOR.md](REFACTOR.md) (read section 0 first).
Daily log for the user (Vietnamese): [NHAT-KY.md](NHAT-KY.md), newest day on top.

## Stack
- Front-end: plain HTML / CSS / JS. No framework, no build tool.
- Back-end: Node.js + Express 5 + PostgreSQL (`backend/`, `database/`), Neon now; Render hosting later.
- Design source: Figma file `i47mUgqzkSQfUlGJCWKGfH`, page "UI Design" only. Ignore the Wireframes page and layers named "Old (unused)".

## Scope
- Real: products DB, admin CRUD (owner only), orders saved to DB, read-only preview mode on Log in.
- Demo only: Lesson Player, videos, payment. Student sign-up is on hold.

## Working rules
1. Do not change existing UI or features unless asked.
2. No framework, no build tool on the front-end.
3. Never delete a file until the user approves the list.
4. Do only the requested phase, then stop, summarise, give a checklist and wait.
5. After each phase, update REFACTOR.md and this file.
6. Save usage: check only the changed area plus the console; few full-page screenshots.

## Conventions
- Font: Sequel Sans on the web (Figma fonts do not matter).
- Keep button effects. Mobile cards use 12px padding.
- Code comments in Vietnamese. Files are UTF-8, LF, 2-space indent (Markdown excluded).
- Cart: `localStorage` key `orrin-cart-3`, items `{ slug, color?, name, note, price, qty, img }`, `cart:change` event, max qty 10, free shipping from $150 (else $9). Prices in the cart are display only: `POST /api/orders` takes slug + qty + color and the server prices everything.
- Commits: Conventional Commits.
- JS: one `export function initX()` per feature in `assets/js/modules/`, called from `main.js`; it returns early if its elements are missing. Data only through `services/` (api.js, cart.js). Build DOM with `el()` from `utils/dom.js`, never `innerHTML`.
- Checks before commit: `node tools/smoke.mjs`, `node tools/e2e.mjs`, `node tools/api.mjs` (need `backend/.env` + `npm install` in `backend/`); for "no visual change" work also style-snapshot before/after + style-compare (expect 0).
- CSS: new style goes in the component's own file (shared by 2+ pages → `components/`, one page → `pages/`). Media queries sit right under the component, desktop-first (`max-width` 1280/1024/767/374). Colors only via `tokens.css` variables. A page links files in order base → layout → components → pages; add a `<link>` when a page starts using a component.

## Status
- 2026-12-23: removed unused files (see REFACTOR.md 1.5).
- 2026-12-23: Phase 0 done. Moved to `C:\Dev\orrin`, Node v26.15.1 installed, git repo on `main` (local identity uses GitHub noreply email), zip backup in `C:\Dev`. Not pushed. Next: Phase 1, wait for approval.
- 2026-12-23: Phase 1 done. Front-end lives in `frontend/` (assets in `frontend/assets/images|fonts`). Live Server root is `/frontend`.
- 2026-12-23: Phase 2 done. CSS split into `frontend/assets/css/{base,layout,components,pages}` (35 files), each page links only what it uses. `style.css` deleted.
- 2026-12-23: Phase 3 done. JS is ES modules in `frontend/assets/js/` (entry `main.js`), no globals. `script.js` / `products.js` deleted. Tests in `tools/` (see tools/README.md). Next: Phase 3.5 (new Figma UI), wait for approval.
- 2026-12-23: indentation changed 4 → 2 spaces (Q10), whitespace-only commit.
- Order agreed 2026-12-23: Phases 1–3 (structure only, no UI change) → Phase 3.5 (build the new Figma UI) → Phase 4 → back-end. Push to GitHub last.
- Admin preview ("View as store owner"): fully clickable, Save/Delete show "Preview mode, changes are not saved"; server runs full validation and business rules first, then refuses to save (REFACTOR.md 3.6.1). Goal: show recruiters the logic, not just the UI.
- Copy: follow Figma as-is. Home "The Kit" now uses the Figma sentence (user approved 2026-12-24). Course Leo T. testimonial also follows Figma ("I started with the Foundation Set...", user approved 2026-12-24).
- Mobile copy: where Figma mobile has shorter text, HTML holds both (`__long` / `__short`, `.feature__text`) and CSS shows one per screen.
- 2026-12-24: Phase 3.5, Home page done (not committed, waiting for review). New nav + footer on all 6 pages; `login.html` exists since 2026-12-24 (`about.html` exists since 2026-12-24). Home mobile uses `--pad-x: 20px` (since 2026-12-27 every page does). Unused old Home images listed in REFACTOR.md Phase 3.5, waiting for delete approval.
- 2026-12-24: Phase 3.5, Course page done (not committed, waiting for review). Outcomes is now scroll-pinned (≥768px, `timeline.js`), no auto-play/drag. Course mobile uses the same 20px / 64px spacing as Home. Testimonial + pricing overrides moved from home.css into their shared component files.
- 2026-12-24: Home + Course committed. Free lesson page done and committed; desktop and mobile hero use different images via `<picture>` (Figma per screen).
- 2026-12-24: About page `about.html` built and committed. Shared card CSS moved to `components/feature.css`; light Mentors variant `.mentors--light`. Login page and cart drawer design still to come.
- 2026-12-24: Shaving Kits page rebuilt from Figma (committed). Category filter options are chips (`.filters .filters__option`, real checkbox kept inside). Mobile (`page-kits`): "Filters" button opens a full-screen filter sheet (`.is-open`, X / Show N tools / Esc close it), 2-column products. 27 products (3 pages, from Figma pages 2–3); detail data in `data/products.js`.
- 2026-12-24: Log in (`login.html`) and Lesson Player (`lesson.html`) built from Figma (committed). Shared slim top bar `components/topbar.css`. Course data in `data/lessons.js` via `getCourse()`; each lesson's Figma image (`images/lessons/`) is its video poster. Login and progress are demo only (nothing saved).
- 2026-12-24: Shaving Kits filters allow one option per group (committed).
- 2026-12-24: Admin pages built from Figma (not committed, waiting for review): `admin.html`, `admin-products.html`, `admin-product.html?item=`, `admin-orders.html?order=`. Shared `components/admin.css`, helpers in `utils/admin.js`. Products = the 30 store products (new `stock` field); sample orders in `data/orders.js` tuned to the Figma numbers. Preview mode: Save runs full validation, then shows "Preview mode: changes are not saved." Login "View as store owner" opens `admin.html`. Next: back-end.
- 2026-12-24: Admin pages and front-end audit committed.
- 2026-12-25: Phase 5 done (not committed): `backend/` Express server (serves `frontend/` + `/api`, helmet CSP: no inline scripts), Neon Postgres in Singapore, `database/schema.sql` + generated `seed.sql`. Run from `backend/`: `npm run dev` (http://localhost:3000), `npm run db:setup`, `npm run db:admin` (owner account from ADMIN_EMAIL / ADMIN_PASSWORD in `.env`). Secrets only in `backend/.env` (git-ignored). Phase 4 (SEO) moved after the back-end. Next: Phase 6 (products API).
- 2026-12-25: Phase 6 mostly done (not committed): `/api/products`, `/api/products/:slug`, `/api/courses/:slug`. `services/api.js` fetches and maps back to the old data shape. Data pages need the server running: `npm run dev` in `backend/` (Live Server on 5500 calls port 3000 in dev). Loading: `page-loading.js` + `components/page-loading.css`; errors: `loadSafely()` in `main.js` shows `.load-error`. Open: Q7 (shop cards still static HTML), bad-slug page, deleting `data/products.js` + `data/lessons.js` (needs approval).
- 2026-12-25: Owner account created (`npm run db:admin`). Phases 5 + 6 committed after a full re-check.
- 2026-12-25: Phase 9 done (owner login, done before Phases 7–8): `/api/auth/login|preview|logout|me`, sessions in Postgres (`session` table, cookie `orrin.sid`, `SESSION_SECRET` in `.env`), 5 failed logins / 5 min → 429 (user chose 5 min), JSON-only writes. Admin pages check the session first (`admin-shell.js`) and redirect to `login.html?next=`; preview shows `.admin-preview`. Admin Save is still preview-only for everyone until Phase 11. Tools enter preview with `previewOwner()`.
- 2026-12-26: Phase 11 product part done (not committed): `/api/admin/products` (GET all incl. hidden, POST, PATCH `/:slug`, DELETE = hide) + public `/api/images/:id`. Uploaded images live in DB table `uploads` (≤2MB JPG/PNG ≥800px, checked from file bytes). Order: zod → image → DB rules → `wouldSave` → `previewGuard` → `ownerTransaction` (2nd write guard). Slug from name on create, kept on rename. CSP now allows `blob:` images (`config/security.js`, shared with tools). Admin form/list call the API; owner delete asks `confirm()`. Orders part of Phase 11 still to do.
- 2026-12-26 feedback fixes (not committed): shop cards synced from DB (`catalog-sync.js`, Q7 solved; Figma card images kept unless an upload), `/api/images` CORP `cross-origin`, admin View store → shaving-kits.html, owner session 30 days + nav "Log in" shows account name (`account-link.js`, localStorage hint `orrin-signed-in`), login.html skips the form when signed in. DB currently holds the user's manual test edits, so seed-based e2e/api counts differ.
- 2026-12-26: Phase 11 orders part done: `/api/admin/orders`, `/api/admin/stats`, `PATCH /api/admin/orders/:id` (forward-only status rules, 422 otherwise). Admin money uses prices stored at purchase. `data/*.js` stay (seed source for build-seed.mjs).
- 2026-12-26: full-site audit fixes committed (`cf9760d`). Page-transition prototype on branch `try/page-transitions` (not merged, waiting for the user). UX proposals and questions for the user in NHAT-KY.md 2026-12-26.
- 2026-12-26 (user feedback): orders split by `orders.is_sample`. Owner sees only real orders (none until Phase 8 checkout), preview sees only the 23 sample orders (real customer data never shown to the public preview). Overview "this month" = current month in shop time zone (`SHOP_TZ` Asia/Ho_Chi_Minh) for owner, December 2026 for preview. Existing DB migrated with `npm run db:migrate` (`backend/scripts/migrate.js`, safe to rerun). Page transitions merged into `main` (+ `assets/js/view-transition.js` in every `<head>` swallows aborted-transition errors). Items inside sections (heading, text, cards) slide up on scroll, 90ms apart in order within each section, 0.7s ease-in-out (`scroll-fade.js`, `components/scroll-fade.css`); not whole sections (user feedback 2026-12-26).
- 2026-12-26: Phases 7, 8 done (cart in localStorage, real orders via `POST /api/orders`, stock decremented), Phase 12 sign-up saving done (no email sending yet), Phase 4 SEO part done (OG tags, robots/sitemap, lazy images), README + render.yaml + 404 page. DB changes via `npm run db:migrate`. e2e/api create real orders with a per-run email and delete them (restoring stock).
- 2026-12-26: user decided the GitHub repo will be **private** (licensed Sequel Sans in `fonts/` stays in the repo). Push only after the user's final check.
- 2026-12-26 (user feedback): Shaving Kits "Start With A Set" shows every set in the DB (`catalog-sync.js` builds cards for new sets). More than 3 sets → desktop/tablet slider (`sets-slider.js`, arrows next to "Compare sets", scroll-snap, mouse drag); mobile stays stacked like Figma. Set image height capped to the screen (≥768px) so a whole card fits. Admin "new orders" badge no longer hard-coded in HTML: last count kept in sessionStorage (`orrin-admin-new`) and filled before paint by `assets/js/admin-badge.js` (classic script after the admin nav), so it does not blink between admin pages.
- 2026-12-26 (user feedback, round 2): placeholder links (`data-placeholder`, `placeholder-links.js`) keep hover but do nothing on click. Kit-detail gallery is sticky on desktop (sizing changed 2026-12-27, see below). Admin ≤1024: 60px top bar + menu button opening a full-screen menu (`admin-shell.js` setupMenu). Mentor photos and Home/About stats photos are capped to the screen height on ≥768px; mobile unchanged (Figma). Mentor grid keeps the Figma empty cells.
- 2026-12-26 (layout audit fixes, committed): admin tables scroll inside `.admin-table-wrap` (edge shadows), the page itself never scrolls sideways; preview banner aligned at ≤1024; admin form rows `flex: none` when stacked; lesson tabs edge shadow on mobile; Course hero media and Home shop large photos capped to the screen (≥768, `width: 100%` keeps the width); login panel tighter on short screens (`min-width: 768px and max-height: 860px`).
- 2026-12-27 (user answers): mobile `--pad-x` is 20px on every page (token in `tokens.css`, Figma mobile frames all use 20). Kit-detail photos scale by % of the column (square, no `svh` caps); two columns down to 768, one column on mobile. Testimonial photos `object-fit: cover` (no stretching on tablets). Footer © 2026. Mentor grid stays as Figma (mobile already matches 4296:2081). User keeps hero and add-to-cart as they are.
- 2026-12-29 (afternoon): all 16 content proposals applied; review arrows work (`reviews.js`); `migrate.js` had committed merge markers (fixed, rerun safe). Customer/admin/security audit fixes: cancel restocks, max 10 per product across colours (server + `services/cart.js`), tampered carts repaired in `readCart`/`refreshCart`, stepper capped at stock, image upload needs a complete file and ≤6000px, admin order panel shows subtotal/discount/phone, revenue counts discounts. Open for the user: restore deleted products, per-account lockout, Origin check, Privacy/Terms pages.
- 2026-12-29: kit-detail mobile rebuilt from Figma "Expert Set – Mobile" (4297:2286): back bar "‹ Shaving Kits", edge-to-edge photo, `.set-pick` set picker (mobile only, built in `product-detail.js` from all sets), price on Buy now (`.kit__buy-price`) instead of Add to cart (`.kit__cart-price`), 2-column In the box + related, lessons/reviews per Figma. Section heights match Figma within 2px. Desktop/tablet unchanged except breadcrumb top = 60px at ≤1024. Content audit by agent listed in NHAT-KY 2026-12-29 (waiting for the user).
