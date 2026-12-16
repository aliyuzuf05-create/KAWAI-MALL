import { json, okId, dayIST } from './_util.js';
// counters: daily(day,k) and totals(k). k = 'play' | 'v:<store>' | 'l:<store>'
async function read(db, u) {
  const day = dayIST();
  const t = await db.prepare("SELECT n FROM daily WHERE day = ? AND k = 'play'").bind(day).first();
  const all = await db.prepare("SELECT n FROM totals WHERE k = 'play'").first();
  const out = { today: t ? t.n : 0, total: all ? all.n : 0, likes: {}, visits: {}, vday: {} };
  if (u) {
    const r = await db.prepare('SELECT k, n FROM totals WHERE k IN (?, ?)').bind('v:' + u, 'l:' + u).all();
    for (const x of r.results) (x.k[0] === 'v' ? out.visits : out.likes)[u] = x.n;
    const vd = await db.prepare('SELECT n FROM daily WHERE day = ? AND k = ?').bind(day, 'v:' + u).first();
    out.vday[u] = vd ? vd.n : 0;
  }
  return out;
}
async function report(db) {
  const since = dayIST(Date.now() - 13 * 86400000);
  const days = await db.prepare("SELECT day, n FROM daily WHERE k = 'play' AND day >= ? ORDER BY day").bind(since).all();
  const stores = await db.prepare("SELECT substr(k, 3) AS u, n FROM totals WHERE k LIKE 'v:%' ORDER BY n DESC LIMIT 30").all();
  const today = await db.prepare("SELECT substr(k, 3) AS u, n FROM daily WHERE day = ? AND k LIKE 'v:%' ORDER BY n DESC LIMIT 30").bind(dayIST()).all();
  const players = await db.prepare("SELECT n FROM totals WHERE k = 'players'").first();
  const insta = await db.prepare("SELECT day, n FROM daily WHERE k = 'play_insta' AND day >= ? ORDER BY day").bind(since).all();
  return { players_per_day: days.results, insta_mall_players_per_day: insta.results, top_stores_all_time: stores.results, top_stores_today: today.results, coin_players: players ? players.n : 0, note: 'days are India time' };
}
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.get('report')) return json(await report(env.DB));
  const u = (url.searchParams.get('u') || '').toLowerCase();
  return json(await read(env.DB, okId(u) ? u : ''));
}
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch (e) { b = {}; }
  const day = dayIST(); const u = String(b.u || '').toLowerCase();
  let k = null;
  if (b.type === 'play') k = 'play'; else if ((b.type === 'visit' || b.type === 'like') && okId(u)) k = (b.type === 'visit' ? 'v:' : 'l:') + u;
  if (k) await env.DB.batch([
    env.DB.prepare('INSERT INTO daily(day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1').bind(day, k),
    env.DB.prepare('INSERT INTO totals(k, n) VALUES (?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1').bind(k),
  ]);
  if (k === 'play' && b.mall === 'insta') await env.DB.batch([ // INSTA MALL players are also counted on their own
    env.DB.prepare('INSERT INTO daily(day, k, n) VALUES (?, ?, 1) ON CONFLICT(day, k) DO UPDATE SET n = n + 1').bind(day, 'play_insta'),
    env.DB.prepare('INSERT INTO totals(k, n) VALUES (?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1').bind('play_insta'),
  ]);
  return json(await read(env.DB, okId(u) ? u : ''));
}
