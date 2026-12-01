# OpenField

One-click, **fully local** AI generation stack for Windows. Unzip, double-click,
and create with image / video / audio models running on **your own GPU** — no
account, no cloud, no credits.

## Download

Grab the latest build from the **[Releases](../../releases)** page
(`openfield-0.1.0-win64.zip`, ~4.3 GB) and verify it with the published SHA-256:

```
82ba966ab87bc8851618b60c804aa579926ab62373b43cc94dd26cc7d41469e9  openfield-0.1.0-win64.zip
```

## What's here

- `index.html` `download.html` `models.html` `404.html` — the public marketing site
  (mirrors <https://openfield-pages.higgsfeild.workers.dev>).
- `api/catalog.json` — the **signed model catalog** (ed25519) the app fetches.
- `HANDOFF.md` — build/deploy handoff.

## Run it (Windows 10/11 x64, NVIDIA 4→32 GB)

1. Unzip the release zip.
2. Double-click `start-openfield.bat`.
3. Your browser opens the studio at `http://127.0.0.1:8790/`.
