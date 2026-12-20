// 🎁 Secret Box Hunt — which store hides the box, the code and the hints live in D1 (table "secretbox"), never in this public repo.
// A row may have an optional "starts" (ISO time): the round stays hidden (on: false) until then.
// GET  -> { on, k, hint0, hintsTotal, ends, finds }      k = the store id, lightly scrambled (so the box can be drawn)
// POST { hint: i }   -> { hint } (or { beam: true } for the last hint)
// POST { store: id } -> { code } when the player opens the box in the right store
import { json } from './_util.js';
async function ensure(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS secretbox (id INTEGER PRIMARY KEY, active INTEGER, x REAL, z REAL, code TEXT, hint TEXT, ends TEXT, finds INTEGER DEFAULT 0, store TEXT, hints TEXT)').run();
}
async function current(db) {
  await ensure(db);
  const r = await db.prepare('SELECT * FROM secretbox WHERE active = 1 ORDER BY id DESC LIMIT 1').first();
  if (!r) return null;
  if (r.ends && Date.now() > Date.parse(r.ends)) return null;
  if (r.starts && Date.now() < Date.parse(r.starts)) return null; // optional start time (column added by hand): hidden until then
  let hints = []; try { hints = JSON.parse(r.hints || '[]'); } catch (e) { }
  if (!hints.length && r.hint) hints = [r.hint];
  return { ...r, hints };
}
const scramble = s => btoa([...String(s)].map((ch, i) => String.fromCharCode(ch.charCodeAt(0) ^ (7 + i % 5))).join(''));
export async function onRequestGet({ env }) {
  const r = await current(env.DB);
  if (!r) return json({ on: false });
  return json({ on: true, id: r.id, k: scramble(r.store || ''), hint0: r.hints[0] || '', hintsTotal: r.hints.length, ends: r.ends || '', finds: r.finds || 0 });
}
export async function onRequestPost({ request, env }) {
  const r = await current(env.DB);
  if (!r) return json({ on: false });
  let b = {}; try { b = await request.json(); } catch (e) { }
  if (b.hint !== undefined) {
    const i = Math.floor(+b.hint); const h = r.hints[i];
    if (!h) return json({ on: true, none: true });
    return json(h === 'BEAM' ? { on: true, beam: true } : { on: true, hint: h });
  }
  if (String(b.store || '').toLowerCase() !== String(r.store || '').toLowerCase()) return json({ on: true, wrong: true });
  if (b.first) await env.DB.prepare('UPDATE secretbox SET finds = COALESCE(finds, 0) + 1 WHERE id = ?').bind(r.id).run();
  return json({ on: true, code: r.code, ends: r.ends || '' });
}
