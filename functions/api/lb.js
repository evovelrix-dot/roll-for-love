// Roll for Love — real leaderboard (Cloudflare Pages Function + D1).
// Bindings: D1 database as DB. Secret: SALT (any long random string).
// The game runs in the player's browser, so nothing here trusts the client:
// every number is bounds-checked against real elapsed time and the game's own limits.

const BEST = { // rarest-find whitelist: item id -> base odds (1 in N), mirrors the game's pool
  alone:1, read:5, ghost:10, unmatch:15, talk:25, friendz:30, orbit:40, bread:50, park:75, situ:100,
  blind:150, rebound:250, college:300, bench:500, flag:1e3, catfish:2e3, bomb:5e3, played:8e3,
  uup:2.5e4, ldr:6e4, gas:1e5, zombie:3e5, toxic:5e5, cheat:2.5e6, thirdw:4e6, narc:1e7,
  cheated:4e7, married:1e8, invite:5e8, left:1e26, stays:1e27
};
const PEAK = 1e13;            // permanent luck ceiling in the game
const MAX_RATE = 250000;      // rolls per real second (bulk packs included) — generous on purpose
const MIN_WIN_TP = 6 * 3600;  // nobody legit finishes the true ending in under 6h of play time
const SUBMIT_GAP = 30;        // seconds between submits per player
const REG_LIMIT = 5;          // new players per IP per hour
const BAD = /(fuck|shit|nigg|fag|cunt|retard|rape|hitler|nazi|kys)/i;
const NAME_OK = /^[\p{L}\p{N} _.\-']{1,16}$/u;

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const now = () => Math.floor(Date.now() / 1000);
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const rid = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? v : null;
function cleanName(n) { if (typeof n !== 'string') return null; n = n.normalize('NFKC').trim().replace(/\s+/g, ' '); if (!NAME_OK.test(n) || BAD.test(n.replace(/[^a-z]/gi, ''))) return null; return n; }

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'leaderboard offline' }, 503);
  const by = new URL(request.url).searchParams.get('by') || 'rolls';
  const q = {
    rolls: 'SELECT name,rolls,luck,best,won FROM players WHERE flagged=0 AND hidden=0 AND rolls>0 ORDER BY rolls DESC LIMIT 100',
    rare:  'SELECT name,rolls,luck,best,won FROM players WHERE flagged=0 AND hidden=0 AND rolls>0 ORDER BY best_o DESC, updated ASC LIMIT 100',
    fast:  'SELECT name,rolls,luck,best,won,won_tp FROM players WHERE flagged=0 AND hidden=0 AND won=1 ORDER BY won_tp ASC LIMIT 100'
  }[by];
  if (!q) return json({ error: 'bad board' }, 400);
  const [rows, cnt] = await Promise.all([env.DB.prepare(q).all(), env.DB.prepare('SELECT COUNT(*) c FROM players WHERE flagged=0 AND rolls>0').first()]);
  return new Response(JSON.stringify({ by, total: cnt.c, rows: rows.results }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=10' } });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'leaderboard offline' }, 503);
  const origin = request.headers.get('origin'); if (origin && origin !== new URL(request.url).origin) return json({ error: 'bad origin' }, 403);
  const raw = await request.text(); if (raw.length > 2048) return json({ error: 'too big' }, 413);
  let b; try { b = JSON.parse(raw) } catch { return json({ error: 'bad json' }, 400) }
  const salt = env.SALT || 'set-a-SALT-secret';
  const t = now();

  if (b.op === 'register') {
    const name = cleanName(b.name); if (!name) return json({ error: 'name not allowed' }, 400);
    const ip = await sha((request.headers.get('cf-connecting-ip') || '?') + salt);
    await env.DB.prepare('DELETE FROM regs WHERE t<?').bind(t - 3600).run();
    const r = await env.DB.prepare('SELECT COUNT(*) c FROM regs WHERE ip_hash=?').bind(ip).first();
    if (r.c >= REG_LIMIT) return json({ error: 'slow down' }, 429);
    const id = rid(), token = rid() + rid();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO regs(ip_hash,t) VALUES(?,?)').bind(ip, t),
      env.DB.prepare('INSERT INTO players(id,token_hash,name,created,updated) VALUES(?,?,?,?,?)').bind(id, await sha(token + salt), name, t, t - SUBMIT_GAP)
    ]);
    return json({ id, token });
  }

  if (b.op === 'submit') {
    if (typeof b.id !== 'string' || typeof b.token !== 'string' || b.id.length > 64 || b.token.length > 128) return json({ error: 'auth' }, 401);
    const p = await env.DB.prepare('SELECT * FROM players WHERE id=?').bind(b.id).first();
    if (!p || p.token_hash !== await sha(b.token + salt)) return json({ error: 'auth' }, 401);
    const dt = t - p.updated; if (dt < SUBMIT_GAP) return json({ error: 'slow down', wait: SUBMIT_GAP - dt }, 429);
    const name = cleanName(b.name) || p.name;
    const rolls = num(b.rolls), luck = num(b.luck), tp = num(b.tp);
    if (rolls === null || luck === null || tp === null || typeof b.best !== 'string' || !(b.best in BEST)) return json({ error: 'bad data' }, 400);
    const won = b.won ? 1 : 0, hidden = b.hidden ? 1 : 0;
    // hard rejects: impossible values
    if (rolls < p.rolls || tp < p.tp) return json({ error: 'went backwards' }, 400);
    if (luck > PEAK * 1.01) return json({ error: 'bad data' }, 400);
    let flag = null;
    const elapsed = t - p.updated + 60;
    if (rolls - p.rolls > elapsed * MAX_RATE) flag = 'roll rate';
    if (tp - p.tp > elapsed + 30) flag = 'play time faster than real time';
    if (b.best === 'stays' && !won) flag = 'stays without ending';
    if (won && !p.won && tp < MIN_WIN_TP) flag = 'ending too fast';
    if (BEST[b.best] > BEST[p.best] && BEST[b.best] >= 1e26 && rolls - p.rolls < 1 && b.best !== p.best) flag = 'rare find with no rolls';
    const bestId = BEST[b.best] >= BEST[p.best] ? b.best : p.best;
    const wonTp = p.won ? p.won_tp : (won ? Math.floor(tp) : null);
    await env.DB.prepare('UPDATE players SET name=?,rolls=?,luck=?,best=?,best_o=?,won=?,won_tp=?,tp=?,hidden=?,flagged=?,flag_why=?,updated=? WHERE id=?')
      .bind(name, Math.floor(rolls), luck, bestId, BEST[bestId], won || p.won, wonTp, Math.floor(tp), hidden, flag ? 1 : p.flagged, flag || p.flag_why, t, b.id).run();
    return json({ ok: true, flagged: !!(flag || p.flagged) });
  }
  return json({ error: 'bad op' }, 400);
}
