// shared helpers for the Kawaii Mall API (Cloudflare Pages Functions + D1 binding "DB")
export const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
export const okId = s => typeof s === 'string' && /^[a-z0-9._]{1,30}$/i.test(s);
// "today" in India time (UTC+5:30), as YYYY-MM-DD
export const dayIST = (t = Date.now()) => new Date(t + 330 * 60000).toISOString().slice(0, 10);
