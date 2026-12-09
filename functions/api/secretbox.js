// 🎁 Secret Box Hunt — the box's place and code live in D1 (table "secretbox"), never in this public repo.
// GET  -> { on, x, z, hint, ends, finds }   (no code)
// POST -> { code } when the player opens the box (also counts finders)
import { json } from './_util.js';
async function ensure(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS secretbox (id INTEGER PRIMARY KEY, active INTEGER, x REAL, z REAL, code TEXT, hint TEXT, ends TEXT, finds INTEGER DEFAULT 0)').run();
}
async function current(db) {
  await ensure(db);
  const r = await db.prepare('SELECT * FROM secretbox WHERE active = 1 ORDER BY id DESC LIMIT 1').first();
  if (!r) return null;
  if (r.ends && Date.now() > Date.parse(r.ends)) return null;
  return r;
}
export async function onRequestGet({ env }) {
  const r = await current(env.DB);
  if (!r) return json({ on: false });
  return json({ on: true, x: r.x, z: r.z, hint: r.hint || '', ends: r.ends || '', finds: r.finds || 0 });
}
export async function onRequestPost({ request, env }) {
  const r = await current(env.DB);
  if (!r) return json({ on: false });
  let b = {}; try { b = await request.json(); } catch (e) { }
  // must be standing next to the box
  if (!(Math.hypot((+b.x || 0) - r.x, (+b.z || 0) - r.z) < 12)) return json({ on: true, far: true });
  if (b.first) await env.DB.prepare('UPDATE secretbox SET finds = COALESCE(finds, 0) + 1 WHERE id = ?').bind(r.id).run();
  return json({ on: true, code: r.code, ends: r.ends || '' });
}
