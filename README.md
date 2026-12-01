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

## Saves
Progress is stored in the browser (`localStorage`), per device. Players can back up / move a save with
**More → Save Code**. Clearing site data deletes the save.

## Credits
Game design: Vel · Code: Claude
