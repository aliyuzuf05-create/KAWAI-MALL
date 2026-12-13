import { json, okId } from './_util.js';
import { addRace, raceTop } from './race.js';
const TOP = 20;
// The Lucky Wall shows the 1 Lakh Race board (this month's race coins), not saved wallet coins
async function board(db) {
  const top = await raceTop(db, TOP);
  const p = await db.prepare("SELECT n FROM totals WHERE k = 'players'").first();
  return { top: top.map(t => ({ id: t.id, c: t.e, done: !!t.at })), players: p ? p.n : 0, race: true };
}
export async function onRequestGet({ env }) { return json(await board(env.DB)); }
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const id = String(b.id || '').toLowerCase().trim(); let coins = Math.floor(Number(b.coins));
  if (!okId(id) || !Number.isFinite(coins) || coins < 0) return json({ error: 'bad input', ...(await board(env.DB)) }, 403);
  const now = Date.now();
  const old = await env.DB.prepare('SELECT coins, updated FROM players WHERE id = ?').bind(id).first();
  if (!old) {
    coins = Math.min(coins, 50000); // first sync: allow coins saved on the phone, within reason
    await env.DB.batch([
      env.DB.prepare('INSERT INTO players(id, coins, updated) VALUES (?, ?, ?)').bind(id, coins, now),
      env.DB.prepare("INSERT INTO totals(k, n) VALUES ('players', 1) ON CONFLICT(k) DO UPDATE SET n = n + 1"),
    ]);
  } else {
    // anti-cheat: coins can't grow faster than real play allows (about 400 + 600/min)
    const mins = Math.max(0, (now - (old.updated || now)) / 60000);
    coins = Math.min(coins, old.coins + 400 + Math.round(600 * mins));
    if (coins !== old.coins) await env.DB.prepare('UPDATE players SET coins = ?, updated = ? WHERE id = ?').bind(coins, now, id).run();
    try { await addRace(env.DB, id, coins - old.coins); } catch (e) { }
  }
  return json(await board(env.DB));
}
