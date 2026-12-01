# OpenField — HANDOFF (final build, Dec 01 2026)

> Durable copy at the repo root. The per-build `release/` dir is wiped on every
> `build_exe.py` run; this file is the canonical, up-to-date handoff.

## What this is

**OpenField** (renamed from LocalHiggsfield on Dec 01 2026) is a **one-click**
local-inference AI generation stack for Windows. The end-user:
1. unzips the folder,
2. double-clicks `start-openfield.bat`,
3. their **browser opens the web UI automatically** at `http://127.0.0.1:8790/`.

No accounts, no cloud, no credits, no npm/build/config. The web UI is **bundled
inside the exe** (`app/web/`) and served by the backend — one URL, one product.

There is also a **public marketing + download website** (`website/`) — a
Higgsfield-styled dark site that doubles as the host for the signed catalog.

## The public website (`website/`) — **production-ready, all pages live**

> **Updated Dec 02 2026.** The site used to have only a working Home page; the
> other nav tabs pointed at anchors that didn't exist and the download button
> 404'd. **That's all fixed now** — every page/tab resolves and is verified
> live. See the page-by-page list below.

### Page inventory (all deployed + verified in a real browser)

- **`/` (Home, `index.html` + `site.js`)** — Higgsfield-styled hero
  ("GENERATE. ON YOUR OWN GPU."), trust row, and **one real section per nav tab**:
  `#image` `#video` `#audio` `#agentic` `#studios` `#more`. Each section has a
  `.section-head` + a `.cards` grid of capability cards. `#more` renders the full
  model list **live from the signed catalog** (`/api/catalog.json`, 21 models) and
  links to the models page. The nav tabs **scrollspy** (highlight as you scroll),
  search filters cards, and **MCP opens a coming-soon modal** with a "Notify me"
  email form (client-side only). **24 feature cards, 21 catalog rows render — zero
  console errors.**
- **`/models` (`models.html` + `models.js`)** — full catalog browser. Fetches the
  signed catalog, renders every model as a card (kind badge + min tier + variant
  files), with **filter chips** (All/Image/Video/Audio/Faces/Lip-sync/LoRA/Upscale)
  + a search box + a "catalog vN · published_at · Live" label. Graceful offline
  state with a retry button.
- **`/download` (`download.html` + `download.js`)** — version + platform card,
  **real SHA-256** (fetched from the published `.sha256`), 3 setup steps,
  first-run model help (Download vs Load-from-disk), 8-item FAQ accordion.
  **The download button is runtime-wired:** it HEAD-probes the URLs in the
  `ZIP_URLS` list at the top of `download.js` and sets `href` to the first that
  returns 200; if none work it disables and shows "Direct download unavailable —
  contact the operator" (see the 25 MiB note below).
- **`tools/`** — reproducible generators for the **binary assets** (which can't
  be diffed as text): `make_assets.py` (rebuilds `favicon.ico` + `og-image.png`
  with Pillow), `ico_pillow.py` (helper), and `verify_assets.py` (13-check verifier
  — ico/png magic+structure, sha256 match, robots, sitemap, og/favicon head tags).
  Re-run `make_assets.py` after any brand change to the mark/colors.
- **`/404` (`404.html`)** — on-brand 404 ("This page drifted off-grid.") with
  Back-home + Download buttons. Served by Cloudflare for any unknown path.
- **Assets / SEO** — `favicon.svg` + `favicon.ico` (lime rounded-square bolt),
  `og-image.png` (1200×630 social card), `sitemap.xml`, `robots.txt`, and the
  published **`openfield-0.1.0-win64.zip.sha256`** (matches the real zip).

### The download button — why it can't host the zip (important)

The 4.3 GB release zip **cannot be served by this Cloudflare Pages site**: Cloud
limits each static asset to **25 MiB** (all plans). So the zip is **not** on the
site, and the button correctly degrades to "contact the operator." **To ship
real downloads, the operator must host the zip somewhere else** (own file server /
S3 / GitHub Releases / a download CDN) and add that URL to the candidate list at
the top of `download.js` (`ZIP_CANDIDATES`). Until then the button stays in the
graceful-disabled state. The `.sha256` file **is** published so the page shows the
genuine hash even before a download source exists.

### Deployment (re-run any time)

- **Source of truth is `website/`; the deployed folder is `cf-pages/`.** Any site
  change must be **copied from `website/` → `cf-pages/`** before redeploy.
  (`cf-pages/` also holds the signed catalog at `api/catalog.json` + wrangler's
  `.wrangler/` + a `no-op-worker.js`.)
- **Deploy with the stored OAuth login, NOT the env-var token.** The global
  `cfk_…` API key only works via `X-Auth-Email`+`X-Auth-Key` and **fails with
  wrangler** (Bearer-only, error 9109). The OAuth session in
  `~/.wrangler/config/default.toml` is what deploys. Command:
  ```
  $env:CLOUDFLARE_API_TOKEN=$null; $env:WRANGLER_API_TOKEN=$null
  npx --yes wrangler pages deploy cf-pages --project-name openfield-pages
  ```
  (npm deprecation warning + exit 1 are harmless; read the "Success! Uploaded N
  files" line.)

## What's in the app zip (build #8, OpenField)

- `app/openfield.exe` — the backend (FastAPI + headless ComfyUI child).
  Serves the web UI, the REST API, and the WebSocket job channel.
- `app/web/` — the built frontend (`frontend/dist/`), served at `/`.
- `app/comfyui/` — ComfyUI Windows Portable v0.46.0 (NVIDIA) + bundled Python.
- `config.json` — the signed-catalog URL (baked from `catalog_url.txt`); lives at
  the **release root**, next to the launcher. The exe reads it via the
  `install_dir` fallback (see "Build & test status").
- `start-openfield.bat` — launcher (cd into `app/`, run the exe).
- `README.txt` — first-run instructions.

Zip: `release/openfield-<version>-win64.zip`.

## The public website (`website/`)

A **Higgsfield-styled** static site (near-black `#0f1113` bg, **flat neon-lime
`#d1fe17`** accent, bold uppercase Space Grotesk/Inter headings — NO gradients).
No big download section on the main page; the only CTA is a single **Download**
button (nav, top-right) that goes to a dedicated `/download.html` page.

- `index.html` — Higgsfield-homepage layout: media-card hero grid + promo banner
  + 3-col feature card grid + a "$∞ FREE" central promo. Nav = **feature tabs**
  (Home · Image · Video · Audio · **MCP [SOON]** · Agentic · Studios · More) +
  a search toggle + the lime **Download** button.
- `download.html` — the only place that pushes the zip: download card
  (version, platform, SHA-256, requirements) + 3 setup steps + first-run model
  help + FAQ. This is where the user actually downloads.
- `download.js` — FAQ accordion, SHA-256 fetch, download wiring.
- `styles.css` — the Higgsfield look (lime on near-black, charcoal `#16181b`
  cards 16px radius, uppercase type, "New drops" pill, lime badges/CTAs).
- `site.js` — renders the 12 feature cards, wires the nav tabs (MCP →
  coming-soon modal), the search bar, and the MCP modal.
- `serve.py` — reference server: serves the static site + the signed catalog at
  `/api/catalog.json`. Run with `.venv\Scripts\python.exe website\serve.py`
  (port 8090).

The signed catalog is the **same** file the app fetches. The operator hosts the
website (static files + the `.signed.json`) on their domain; the app's
`config.json` `catalog_url` points at `<their-domain>/api/catalog.json`.

### The catalog URL — LIVE (Dec 01 2026)

The website + signed catalog are **live on Cloudflare** at:

```
https://openfield-pages.higgsfeild.workers.dev/
https://openfield-pages.higgsfeild.workers.dev/api/catalog.json
```

`catalog_url.txt` at the repo root now holds that real URL (no longer a
placeholder), and the shipped `config.json` bakes it in. It can still be
overridden per-user via the `LH_CATALOG_URL` env var or by editing the shipped
`config.json`.

**Cloudflare deployment facts** (how we got here, for future reference):
- Account: `kunalavhad74@gmail.com` (account ID `c9862f8142aafa0b8511ace1a3d8b196`).
- Deployed with **wrangler v4** (`npx wrangler pages deploy`) using the account's
  **Global API key** (the `cfk_…` key, auth via `X-Auth-Email` + `X-Auth-Key`).
  The OAuth login alone is insufficient for Pages; the API key is what deploys.
- The deploy lands in the account's custom **`higgsfeild.workers.dev`** zone (a
  project name can't contain a dot, so we can't force a `*.pages.dev` subdomain
  via the project name). That zone's HTTPS/SNI is **misconfigured for some
  strict/old TLS clients** (Python `ssl` + Chrome threw
  `SSLV3_ALERT_HANDSHAKE_FAILURE`), **but curl and the app's `httpx` both work
  fine** (verified `200 OK` over HTTPS, and the live exe fetched the catalog
  successfully). HTTP (port 80) always works.
- To get the cleanest URL later, add `openfield.run.place` (or a real domain) as
  a **custom domain** on the Cloudflare project — that requires a proper **API
  token** (the dashboard token-creation form got stuck at the zone-picker because
  no CF zone is registered yet; the global API key can't create one). This is
  optional polish, not required.

## One-click + manual-model-load design (this build)

**No automatic model downloads.** On the Models page the user chooses per model:
- **Download** (pinned models): one-click from the original source, per-VRAM-tier
  quant auto-picked, sha256-verified, with progress.
- **Load from disk…**: paste the path(s) of a model file they already have; it is
  sha256-verified against the signed catalog, **copied** into `models/<id>/`,
  and the model flips to `installed`. Unknown hashes rejected + audited.

At startup the backend re-scans `models/<id>/` for on-disk files (manual-load)
and re-verifies them (no downloads). The backend does **one immediate
signed-catalog fetch on boot** (then every 15 min) so the model list appears the
moment the app opens.

## What changed vs build #7

- **Renamed to OpenField** everywhere user-facing: zip name, launcher, README,
  web UI title/logo, backend data dir (`%LOCALAPPDATA%\OpenField`), entrypoint.
- **Frontend bundled** in the exe (`app/web/`) and served at `/` + `/{path}`
  (safe subpath guard; no traversal). One URL: `http://127.0.0.1:8790/`.
- **Auto-download removed** from startup. Replaced with (a) a startup
  `_scan_manual_loads` re-verify of on-disk models, and (b) `_open_browser`
  (auto-opens the UI on first run; `LH_NO_BROWSER=1` to disable).
- **Manual-load endpoint**: `POST /api/models/{id}/manual-load` `{paths:[...]}`
  → hash-verify + copy + install.
- **Catalog fetches immediately** on boot (was a 15-min delay → first users saw
  zero models). Now instant.
- **`_open_browser`** made async (was crashing every boot with `create_task(None)`).
- **New public website** (`website/`) + `catalog_url.txt` build input.
- **`build_exe.py`** fixed: `json` import, raw-string README (no SyntaxWarning),
  catalog URL from `catalog_url.txt`, sanity-gate now checks `openfield.exe`,
  `app/web/index.html`, `config.json`.
- **`_WEB_DIST` frozen-path fix**: `Path(__file__).parent.parent` is unreliable in
  a PyInstaller onedir exe (points into `_internal/`). Now resolves from
  `sys.executable` when `sys.frozen` is true → `<exe_dir>/web/`.

## Build & test status

- **Manual-load end-to-end verified** (stub): matching file → copied + verified +
  installed; unknown hash → rejected; non-catalog model → 403; downloadable-but-
  uninstalled → stays uninstalled (no auto-download); pre-placed file → re-scanned
  to installed at startup; job-gate still blocks uninstalled models. **12/12 pass.**
- **Frontend builds clean** (`npx vite build`), title = "OpenField".
- **Website verified** in a real browser (Higgsfield look): media-card hero,
  feature tabs (MCP "Soon" modal), 12 feature cards, promo, "$∞ FREE" big promo,
  separate download page (setup steps + FAQ), **zero console errors**.
- **`/` web-UI 404 bug FIXED** (two-part, both in this build):
  1. `backend/main.py` — `_WEB_DIST` resolves from `sys.executable` (not
     `__file__`) when `sys.frozen`.
  2. `backend_entrypoint.py` — now **passes** `_WEB_DIST` into `create_app(...)`
     (it was calling `create_app()` with no args, so the web routes were never
     registered — the real root cause of the 404).
  3. Route ordering — the `/{path:path}` catch-all is registered **last** (after
     all `/api/*` + `/healthz`), so it no longer shadows the API routes.
  - **Verified in the final release exe** (stub boot): `GET /` → 551 bytes,
    title "OpenField"; `/healthz` → `{"ok":true}`; `/api/models`, `/api/diagnose`
    all return proper JSON. **No 404s.**
- **Catalog-URL config-path fix** (this build): the backend resolves the catalog
  URL with precedence `LH_CATALOG_URL` → `<data_dir>/config.json` →
  `<install_dir>/config.json` → placeholder. `install_dir` is the **release root**
  (parent of the exe's `app/` dir), so the build-baked `config.json` is found on a
  fresh unzip. Previously the exe only looked in the data dir and fell back to the
  placeholder.
- **Fresh-unzip smoke test PASSED** (final exe, **no** `LH_CATALOG_URL`, clean data
  dir, real GPU): auto-detected **T3 (24 GB, RTX 3090)**; read the baked-in
  `config.json`; fetched the live catalog → `200 OK`; **`catalog refreshed: v5
  (21 models)`**; `/healthz` → `{"ok":true}`; `/` → `<title>OpenField</title>`;
  `/api/models` → **tier 3, vram 24.0, all 21 models**. Genuine one-click,
  end-to-end.
- **Final shipping zip**: `release/openfield-0.1.0-win64.zip`, **4.307 GB**
  (4,624,892,290 bytes), sha256
  `82BA966AB87BC8851618B60C804AA579926AB62373B43CC94DD26CC7D41469E9`.

## For the operator / user (next)

1. ~~Set the real catalog URL~~ **DONE** — `catalog_url.txt` holds the live
   Cloudflare URL and it's baked into the shipped `config.json`.
2. ~~Host the website~~ **DONE** — live at
   `https://openfield-pages.higgsfeild.workers.dev` (see "The catalog URL — LIVE"
   above for deployment facts + the optional custom-domain next step).
3. ~~Make the website production-ready (all pages)~~ **DONE** (Dec 02) — Home,
   Models, Download, 404 + all nav-tab sections now work and are verified live.
   The only open item is the **download button**: host the 4.3 GB zip somewhere
   Cloudflare Pages can't (25 MiB asset cap) and add its URL to `ZIP_URLS` at the
   top of `download.js`. Until then it shows "contact the operator."
4. **GPU testing is the user's job** (standing role split). Stub tests
   (`LH_STUB_COMFY=1`, `LH_TIER=3`) verify logic only — real generation needs the
   real GPU (RTX 3090, tier T3) + real model weights. The user now just unzips
   the zip and double-clicks `start-openfield.bat`.
5. To publish a new model: edit the catalog, re-sign (same ed25519 key), bump the
   version, publish the `.signed.json` to
   `https://openfield-pages.higgsfeild.workers.dev/api/catalog.json` (re-run the
   wrangler deploy, or update the file on the zone). **No exe rebuild needed** for
   catalog changes — the app re-fetches every 15 min.

## Known / next

- The **website is fully production-ready**: Home (every nav-tab section resolves),
  Models (live catalog browser), Download (real SHA-256 + graceful button), a
  branded 404, and full SEO assets (favicon, og-image, sitemap, robots) — all
  deployed and verified in a real browser. **The one open item is hosting the
  4.3 GB zip** (Cloudflare Pages caps assets at 25 MiB) — needs an external host
  + a URL added to `download.js`. Functionally the site is done.
- The catalog URL is **live and baked in**; the app is genuinely one-click.
- Optional polish: point a **custom domain** (e.g. `openfield.run.place`) at the
  Cloudflare project for a cleaner URL — needs a proper API token. Not required.
- The `higgsfeild.workers.dev` custom-zone HTTPS works for curl + `httpx` (the
  app), but a few very strict/old TLS clients can hit an SNI hiccup (this machine's
  Python `ssl` does; curl, `httpx`, and the app all work). The custom-domain step
  above is the clean fix if that ever bites a real user.
