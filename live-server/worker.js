// kawaii-live: the multiplayer server for Kawaii Mall City (Cloudflare Worker "kawaii-live" + one Durable Object per room).
// Players only ever send numbers: where they are, which ready-made message they tapped, race checkpoints.
// There is NO free text anywhere, nothing is saved, and names are picked from word lists inside the game.
import { DurableObject } from 'cloudflare:workers';

const LIVE = new Set(['https://kawaiimallcity.com', 'https://www.kawaiimallcity.com']);
const PREVIEW = /^https:\/\/[a-z0-9-]+\.kawai-mall\.pages\.dev$/;
const MAX = 40, ROOMS = 6;
const CP = [[240, 240, 3400], [240, -240, 7600], [-240, -240, 7600], [-240, 240, 7600], [20, 240, 4000]]; // race checkpoints: x, z, fastest honest time in ms since the one before

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    if (url.pathname !== '/ws') return new Response('Kawaii Mall live server');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    const test = !LIVE.has(origin); if (test && !env.DEV && !PREVIEW.test(origin)) return new Response('not allowed', { status: 403 });
    const mall = url.searchParams.get('mall') === 'insta' ? 'insta' : 'kawaii';
    for (let i = 1; i <= ROOMS; i++) { // a full room (40 players) sends the next player to a new one
      const res = await env.ROOM.getByName((test ? 'test-' : '') + mall + '-' + i).fetch(req);
      if (res.status !== 409) return res;
    }
    return new Response('all rooms are full', { status: 503 });
  },
};

const int = (v, a, b) => { v = Math.floor(Number(v)); return v >= a && v <= b ? v : a; };
const num = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v * 100) / 100)) : 0; };

export class MallRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.pl = new Map(); this.dirty = new Set(); this.timer = null; this.race = null;
    for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.pl.set(ws, { ...a, tok: 20, tt: Date.now(), et: 0 }); }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  pub(p) { return { id: p.id, k: p.k, n: p.n, look: p.look, u: p.u, p: [p.x, p.y, p.z, p.r, p.f] }; }
  async fetch(req) {
    const q = new URL(req.url).searchParams, ip = req.headers.get('CF-Connecting-IP') || '';
    if (this.pl.size >= MAX) return new Response('full', { status: 409 });
    if ([...this.pl.values()].filter(p => p.ip === ip).length >= 8) return new Response('too many from one place', { status: 429 });
    const pid = String(q.get('pid') || ''); if (!/^[a-z0-9]{16,32}$/.test(pid)) return new Response('bad id', { status: 400 });
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('kawaii-' + pid))), k = [...h.slice(0, 6)].map(b => b.toString(16).padStart(2, '0')).join('');
    const n = String(q.get('n') || '').split('.').slice(0, 3).map(v => int(v, 0, 99)), look = String(q.get('look') || '').split('.').slice(0, 6).map(v => int(v, 0, 15));
    while (n.length < 3) n.push(0); while (look.length < 6) look.push(0);
    const u = String(q.get('u') || ''), store = /^[a-z0-9._]{1,30}$/i.test(u) ? u : '';
    for (const [ws, p] of this.pl) if (p.k === k) { this.drop(ws); try { ws.close(4001, 'opened again'); } catch (e) { } } // the same player on a second tab
    const pair = new WebSocketPair(), ws = pair[1]; let id; const used = new Set([...this.pl.values()].map(p => p.id)); do id = 1 + Math.floor(Math.random() * 9999); while (used.has(id));
    const p = { id, k, n, look, u: store, ip, x: 0, y: 0, z: 231, r: 0, f: 0, tok: 20, tt: Date.now(), et: 0 };
    this.ctx.acceptWebSocket(ws); this.pl.set(ws, p); this.keep(ws, p);
    ws.send(JSON.stringify(['hi', id, k, Date.now(), [...this.pl.values()].filter(o => o !== p).map(o => this.pub(o)), this.race ? this.raceInfo() : null]));
    this.all(['j', this.pub(p)], ws);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  keep(ws, p) { const { tok, tt, et, ...a } = p; try { ws.serializeAttachment(a); } catch (e) { } }
  all(m, not) { const s = JSON.stringify(m); for (const ws of this.pl.keys()) if (ws !== not) try { ws.send(s); } catch (e) { } }
  to(id, m) { for (const [ws, p] of this.pl) if (p.id === id) { try { ws.send(JSON.stringify(m)); } catch (e) { } return; } }
  flush() { this.timer = null; if (!this.dirty.size) return; const l = []; for (const p of this.dirty) l.push([p.id, p.x, p.y, p.z, p.r, p.f]); this.dirty.clear(); this.all(['s', l]); }
  webSocketMessage(ws, raw) {
    const p = this.pl.get(ws); if (!p || typeof raw !== 'string' || raw.length > 160) return;
    const now = Date.now(); p.tok = Math.min(24, p.tok + (now - p.tt) / 1000 * 9); p.tt = now; if (--p.tok < 0) { if (p.tok < -60) { this.drop(ws); try { ws.close(4008, 'too fast'); } catch (e) { } } return; } // at most ~9 messages a second
    let m; try { m = JSON.parse(raw); } catch (e) { return; } if (!Array.isArray(m)) return;
    switch (m[0]) {
      case 'p': p.x = num(m[1], -800, 6300); p.y = num(m[2], 0, 60); p.z = num(m[3], -900, 1000); p.r = num(m[4], -7, 7); p.f = int(m[5], 0, 31); this.dirty.add(p); if (!this.timer) this.timer = setTimeout(() => this.flush(), 180); if (now - (p.sv || 0) > 5000) { p.sv = now; this.keep(ws, p); } break;
      case 'e': if (now - p.et < 900) return; p.et = now; this.all(['e', p.id, int(m[1], 0, 40)]); break;
      case 'l': p.look = (Array.isArray(m[1]) ? m[1] : []).slice(0, 6).map(v => int(v, 0, 15)); while (p.look.length < 6) p.look.push(0); this.keep(ws, p); this.all(['i', this.pub(p)], ws); break;
      case 'n': p.u = /^[a-z0-9._]{1,30}$/i.test(String(m[1] || '')) ? String(m[1]) : ''; this.keep(ws, p); this.all(['i', this.pub(p)], ws); break;
      case 'fr': case 'fa': if (now - (p.ft || 0) < 1500) return; p.ft = now; this.to(int(m[1], 0, 9999), [m[0], p.id]); break;
      case 'r': this.joinRace(p, now); break;
      case 'rx': this.quitRace(p.id); break;
      case 'c': this.check(p, int(m[1], 0, 9), now); break;
    }
  }
  drop(ws) { const p = this.pl.get(ws); if (!p) return; this.pl.delete(ws); this.dirty.delete(p); this.all(['x', p.id]); this.quitRace(p.id); }
  webSocketClose(ws, code) { this.drop(ws); try { ws.close(code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code) ? code : 1000); } catch (e) { } }
  webSocketError(ws) { this.drop(ws); }
  /* ---- car race: 15 s to join, 6 s on the grid, one lap around the mall ---- */
  raceInfo() { const r = this.race; return { s: r.s, at: r.at, ids: [...r.d.keys()] }; }
  joinRace(p, now) {
    if (this.race && this.race.s !== 'join') return this.to(p.id, ['rb']);
    if (!this.race) { this.race = { s: 'join', at: now + 15000, d: new Map(), out: [] }; setTimeout(() => this.grid(), 15000); }
    if (this.race.d.size >= 10) return this.to(p.id, ['rb']);
    this.race.d.set(p.id, { cp: 0, t: 0 }); this.all(['r', this.raceInfo()]);
  }
  grid() { const r = this.race; if (!r) return; if (!r.d.size) { this.race = null; this.all(['r', null]); return; } r.s = 'go'; r.at = Date.now() + 6000; r.n = r.d.size; for (const d of r.d.values()) d.t = r.at; this.all(['r', this.raceInfo()]); setTimeout(() => { if (this.race === r) this.endRace(); }, 6000 + 150000); }
  check(p, i, now) {
    const r = this.race, d = r && r.s === 'go' && r.d.get(p.id); if (!d || d.done || i !== d.cp || !CP[i]) return;
    if (now - d.t < CP[i][2] || Math.hypot(p.x - CP[i][0], p.z - CP[i][1]) > 75) return; // too quick or not really there
    d.t = now; d.cp++; if (d.cp < CP.length) return; d.done = 1; r.out.push(p.id); this.all(['rf', p.id, r.out.length, now - r.at, r.n]); if (r.out.length >= r.d.size) this.endRace();
  }
  quitRace(id) { const r = this.race; if (!r || !r.d.has(id) || r.d.get(id).done) return; r.d.delete(id); if (r.s === 'join') { this.all(['r', this.raceInfo()]); return; } if ([...r.d.values()].every(d => d.done)) this.endRace(); }
  endRace() { this.race = null; this.all(['r', null]); }
}
