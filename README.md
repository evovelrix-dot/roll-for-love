# Roll for Love

A joke gacha. The drop rates say everyone finds love, 1 in 1.
They lie. 1 in 100,000,000,000,000,000,000,000,000 you get *Someone Who Left*.

Single-file web game: `index.html` (HTML + CSS + JS, no build step, no dependencies besides Google Fonts).

## Files
| file | what |
|---|---|
| `index.html` | the whole game (public build — dev mode removed) |
| `sw.js` | service worker: works offline, installable |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | PWA install / home-screen icon |
| `og.png` | link preview image (Discord, TikTok, iMessage) |
| `_headers` | Cloudflare Pages headers (no-cache for the page + service worker) |

## Deploy (Cloudflare Pages)
Workers & Pages → Create → Pages → Connect to Git → pick this repo.
- Framework preset: **None**
- Build command: *(leave empty)*
- Build output directory: **/**

Every push to `main` redeploys.

After you have the final domain, change `og:image` in `index.html` to the full URL
(e.g. `https://rollforlove.pages.dev/og.png`) — Discord/Twitter need an absolute link for the preview image.

## Real leaderboard (Cloudflare D1) — one-time setup
The **Ranks → Players** tab talks to `functions/api/lb.js` (a Pages Function). Without the setup below the game still works; that tab just says the leaderboard is offline.
1. Cloudflare → Storage & Databases → **D1** → Create database → name `rfl-lb`.
2. Open `rfl-lb` → **Console** → paste everything in `schema.sql` → Execute.
3. Workers & Pages → your Pages project → Settings → **Bindings** → Add → D1 database → variable name **`DB`** → database `rfl-lb` (Production).
4. Same page → **Variables and Secrets** → Add → type **Secret**, name **`SALT`**, value = any long random string (40+ characters). Never commit it.
5. Deployments → **Retry deployment** (bindings only apply to new deployments).

Anti-cheat: the server never trusts the browser. Names are filtered; every submit needs the player's secret token;
rolls/play time can't go backwards or grow faster than real time; luck can't pass ×10¹³; only real item ids are accepted;
true endings under 6h of play are flagged. Flagged players are hidden. To moderate: D1 console →
`UPDATE players SET flagged=1 WHERE name='...';` (or `flagged=0` to restore).

## Saves
Progress is stored in the browser (`localStorage`), per device. Players can back up / move a save with
**More → Save Code**. Clearing site data deletes the save.

## Credits
Game design: Vel · Code: Claude
