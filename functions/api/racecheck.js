// ✅ RACE CHECK — compares each top player's race score with their wallet (+ coins spent on stores/villas since the race began).
// If the race counts clearly fewer coins than the wallet shows, something is wrong (like the Rush/Café bug of Dec 2026): ok = false.
// Used by the daily reel job before it shows the race. GET /api/racecheck
import { json } from './_util.js';
import { monthIST, GOAL } from './race.js';
const TOL = 1500; // small differences are normal (coins earned in the last seconds before a sync)
const raceStart = m => m === '2026-12' ? Date.UTC(2026, 11, 9, 18, 30) : Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1, 1) - 330 * 60000;
export async function onRequestGet({ env }) {
  const m = monthIST(), start = raceStart(m);
  const r = await env.DB.prepare(`SELECT r.id, r.earned AS race, r.finished, p.coins AS wallet,
      (SELECT COUNT(*) * 10000 FROM owned o WHERE o.id = r.id AND o.created >= ?) AS spent
    FROM race r JOIN players p ON p.id = r.id WHERE r.month = ? ORDER BY r.earned DESC LIMIT 15`).bind(start, m).all();
  const rows = r.results.map(x => { const expected = x.wallet + x.spent, gap = expected - x.race; return { ...x, expected, gap, ok: gap <= TOL }; });
  return json({ month: m, goal: GOAL, ok: rows.every(x => x.ok), checked: rows.length, rows });
}
