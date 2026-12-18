// 🏆 1 LAKH RACE — first players to EARN 1,00,000 coins in a month win a real gift.
// Counts only coins EARNED this month (spending never hurts), fed by /api/leaderboard syncs.
// Dec 2026: the old Lucky Wall coins were merged into this race (column "carry" = coins brought in from the wall),
// and the Lucky Wall now shows this race board, so there is one board only.
// GET ?id=me -> { month, goal, top: [{id, e}], winners: [{id, at}], me: {e, rank} }
import { json, okId, dayIST } from './_util.js';
export const GOAL = 100000;
export const monthIST = (t = Date.now()) => dayIST(t).slice(0, 7);
// Dec 2026: "first to 1 lakh wins". From Jan 2027 (Ali, 2026-12-18): MOST race coins at the end of the month wins — nobody "finishes" early.
export const raceMode = m => (m <= '2026-12' ? 'first' : 'top');
const prevMonth = m => { const y = +m.slice(0, 4), mo = +m.slice(5, 7); return mo === 1 ? (y - 1) + '-12' : y + '-' + String(mo - 1).padStart(2, '0'); };
export async function ensureRace(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS race (month TEXT, id TEXT, earned INTEGER DEFAULT 0, active REAL DEFAULT 0, days INTEGER DEFAULT 0, lastday TEXT, updated INTEGER, finished INTEGER, carry INTEGER DEFAULT 0, PRIMARY KEY (month, id))').run();
}
// the board shown on the Lucky Wall and in the race card: winners first, then the most coins
export async function raceTop(db, n = 10) {
  await ensureRace(db);
  const r = await db.prepare('SELECT id, earned AS e, finished AS at FROM race WHERE month = ? AND earned > 0 ORDER BY (finished IS NULL), finished, earned DESC LIMIT ?').bind(monthIST(), n).all();
  return r.results;
}
// called from the leaderboard sync with the coins the player gained since their last sync
export async function addRace(db, id, delta) {
  await ensureRace(db);
  const now = Date.now(), m = monthIST(now), today = dayIST(now);
  const r = await db.prepare('SELECT * FROM race WHERE month = ? AND id = ?').bind(m, id).first();
  if (!r) { await db.prepare('INSERT INTO race (month, id, earned, active, days, lastday, updated) VALUES (?, ?, 0, 0, 1, ?, ?)').bind(m, id, today, now).run(); return; }
  if (r.finished) return;
  const gap = Math.max(0, (now - (r.updated || now)) / 60000);
  const active = (r.active || 0) + (gap <= 2 ? gap : 0.5); // only time spent playing counts
  const days = (r.days || 0) + (r.lastday !== today ? 1 : 0);
  const cap = Math.round(600 * active + 1200 * days + 1000) + (r.carry || 0); // anti-cheat: nobody can earn faster than real play allows (coins merged from the Lucky Wall sit on top)
  const earned = Math.max(r.earned || 0, Math.min((r.earned || 0) + Math.max(0, Math.floor(delta)), cap)); // never lower a count (e.g. after a manual recount)
  const finished = (raceMode(m) === 'first' && earned >= GOAL) ? now : null;
  await db.prepare('UPDATE race SET earned = ?, active = ?, days = ?, lastday = ?, updated = ?, finished = ? WHERE month = ? AND id = ?').bind(earned, active, days, today, now, finished, m, id).run();
}
export async function onRequestGet({ request, env }) {
  await ensureRace(env.DB);
  const m = monthIST(), me = String(new URL(request.url).searchParams.get('id') || '').toLowerCase();
  const top = await env.DB.prepare('SELECT id, earned AS e FROM race WHERE month = ? AND finished IS NULL AND earned > 0 ORDER BY earned DESC LIMIT 10').bind(m).all();
  const win = await env.DB.prepare('SELECT id, finished AS at FROM race WHERE month = ? AND finished IS NOT NULL ORDER BY finished ASC LIMIT 3').bind(m).all();
  let mine = null;
  if (okId(me)) { const r = await env.DB.prepare('SELECT earned, finished FROM race WHERE month = ? AND id = ?').bind(m, me).first(); if (r) { const above = await env.DB.prepare('SELECT COUNT(*) AS n FROM race WHERE month = ? AND earned > ?').bind(m, r.earned).first(); mine = { e: r.earned, done: !!r.finished, rank: (above ? above.n : 0) + 1 }; } }
  let last = [];
  const pm = prevMonth(m);
  if (raceMode(pm) === 'top') last = (await env.DB.prepare('SELECT id, earned AS e FROM race WHERE month = ? AND earned > 0 ORDER BY earned DESC LIMIT 3').bind(pm).all()).results;
  return json({ month: m, mode: raceMode(m), goal: raceMode(m) === 'first' ? GOAL : null, top: top.results, winners: win.results, me: mine, last });
}
