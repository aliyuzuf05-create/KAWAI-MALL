// Players buy their OWN store or villa with 10,000 game coins. Everyone sees them (saved in D1).
import { json, okId } from './_util.js';
const PRICE = 10000, MAX_VILLAS = 16;
const CATS = ['Food', 'Beauty', 'Fashion', 'Cute & Aesthetic', 'Stationery', 'Toys', 'Games', 'Jewellery', 'Shoes', 'Electronics', 'Perfume', 'Handmade', 'Flowers', 'Pets', 'Watches', 'Sports', 'Bags', 'Grocery', 'Cinema', 'General'];
// kids play this game: block rude words in names and products
const BAD = /(fuck|shit|bitch|sex|porn|nude|nangi|chut|chod|bhosd|madarc|behenc|bhenc|gaand|gand\b|lund|randi|harami|kamina|kutt[ae]|suar|xxx|boob|dick|pussy|bastard|idiot|stupid|nigg)/i;
const clean = (s, n) => String(s || '').replace(/https?:\/\/\S+|www\.\S+|\S+\.(com|in|net|org|app|dev)\b\S*/gi, '').replace(/[<>{}\\]/g, '').replace(/\d{7,}/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const bad = msg => json({ error: 'bad', msg }, 400);
async function ensure(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS owned (id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, cat TEXT, items TEXT, style INTEGER, slot INTEGER, created INTEGER, PRIMARY KEY (id, kind))').run();
}
async function list(db) {
  const r = await db.prepare('SELECT id, kind, name, cat, items, style, slot FROM owned ORDER BY created').all();
  return r.results.map(x => ({ ...x, items: (() => { try { return JSON.parse(x.items || '[]'); } catch (e) { return []; } })() }));
}
export async function onRequestGet({ env }) { await ensure(env.DB); return json({ own: await list(env.DB), price: PRICE, maxVillas: MAX_VILLAS }); }
export async function onRequestPost({ request, env }) {
  const db = env.DB; await ensure(db);
  let b; try { b = await request.json(); } catch (e) { return bad('😢 Something went wrong'); }
  const id = String(b.id || '').replace(/^@/, '').toLowerCase().trim(), kind = b.kind;
  if (!okId(id)) return bad('✏️ Type your real Instagram ID');
  if (!['store', 'villa', 'istore', 'ivilla'].includes(kind)) return bad('😢 Something went wrong'); // i* = INSTA MALL (kawaiimallcity.com/insta-mall/)
  const isStore = kind === 'store' || kind === 'istore';
  const name = clean(b.name, 32);
  if (name.length < 2) return bad('✏️ Type a name (at least 2 letters)');
  if (BAD.test(name)) return bad('🙅 Please choose a nicer name');
  let cat = null, items = [], style = null, slot = null;
  if (isStore) {
    cat = CATS.includes(b.cat) ? b.cat : 'General';
    items = (Array.isArray(b.items) ? b.items : []).slice(0, 6).map(i => ({ n: clean(i && i.n, 24), p: Math.max(1, Math.min(999, Math.round(Number(i && i.p) || 0))) })).filter(i => i.n.length >= 2);
    if (!items.length) return bad('🛍️ Add at least 1 product');
    if (items.some(i => BAD.test(i.n))) return bad('🙅 Please use nicer product names');
  } else {
    style = Math.max(0, Math.min(9, Math.round(Number(b.style) || 0)));
  }
  const have = await db.prepare('SELECT 1 FROM owned WHERE id = ? AND kind = ?').bind(id, kind).first();
  if (have) return json({ error: 'have', msg: isStore ? '✅ @' + id + ' already owns a store!' : '✅ @' + id + ' already owns a villa!', own: await list(db) }, 409);
  const p = await db.prepare('SELECT coins FROM players WHERE id = ?').bind(id).first();
  if (!p || p.coins < PRICE) return json({ error: 'coins', msg: '😢 You need 🪙 ' + PRICE + ' coins (saved: ' + (p ? p.coins : 0) + '). Keep playing!' }, 402);
  if (!isStore) {
    const used = (await db.prepare('SELECT slot FROM owned WHERE kind = ?').bind(kind).all()).results.map(r => r.slot);
    for (let s = 0; s < MAX_VILLAS; s++) if (!used.includes(s)) { slot = s; break; }
    if (slot === null) return json({ error: 'full', msg: '😢 All villa plots are sold! New plots coming soon.' }, 409);
  }
  const now = Date.now();
  await db.batch([
    db.prepare('UPDATE players SET coins = coins - ?, updated = ? WHERE id = ?').bind(PRICE, now, id),
    db.prepare('INSERT INTO owned(id, kind, name, cat, items, style, slot, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, kind, name, cat, JSON.stringify(items), style, slot, now),
  ]);
  return json({ ok: true, coins: p.coins - PRICE, own: await list(db) });
}
