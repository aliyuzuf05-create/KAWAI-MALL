/* 👥 KAWAII MALL multiplayer: see other players live, ready-made messages, friends, car races and the 8 PM Mall Party.
   Loaded by index.html after the city is ready. If the server is away or full, the game simply goes on as single player. */
import * as THREE from 'three';

const TEST = /\.kawai-mall\.pages\.dev$/.test(location.hostname), Q = new URLSearchParams(location.search);
const SERVER = Q.get('live') && /^localhost$/.test(location.hostname) ? 'ws://' + Q.get('live') : 'wss://kawaii-live.yusufali384874.workers.dev';
// nothing typed by players is ever shown: names come from these lists, messages from SAY
const N1 = ['Pinky', 'Happy', 'Sunny', 'Sweet', 'Lucky', 'Fluffy', 'Candy', 'Sparkle', 'Bubbly', 'Cherry', 'Cosmic', 'Jelly', 'Magic', 'Cozy', 'Starry', 'Mango', 'Honey', 'Rainbow', 'Cookie', 'Berry'];
const N2 = ['Panda', 'Bunny', 'Kitty', 'Teddy', 'Fox', 'Koala', 'Penguin', 'Duck', 'Tiger', 'Deer', 'Hamster', 'Owl', 'Peacock', 'Otter', 'Puppy', 'Parrot', 'Turtle', 'Dolphin', 'Lion', 'Unicorn'];
const E2 = ['🐼', '🐰', '🐱', '🧸', '🦊', '🐨', '🐧', '🦆', '🐯', '🦌', '🐹', '🦉', '🦚', '🦦', '🐶', '🦜', '🐢', '🐬', '🦁', '🦄'];
const SAY = [
  ['👋', 'Hi!', 'हाय!', 'ഹായ്!'], ['😊', 'How are you?', 'कैसे हो?', 'സുഖമാണോ?'], ['🛍️', 'Come to my store!', 'मेरी दुकान पर आओ!', 'എന്റെ കടയിലേക്ക് വരൂ!'], ['🏎️', 'Let’s race!', 'चलो रेस करें!', 'നമുക്ക് റേസ് ചെയ്യാം!'],
  ['🚶', 'Follow me!', 'मेरे साथ आओ!', 'എന്റെ കൂടെ വരൂ!'], ['✋', 'Wait for me!', 'मेरा इंतज़ार करो!', 'എനിക്കായി കാത്തിരിക്കൂ!'], ['💃', 'Let’s dance!', 'चलो नाचें!', 'നമുക്ക് ഡാൻസ് ചെയ്യാം!'], ['🎮', 'Let’s go to the Game Café!', 'चलो गेम कैफ़े!', 'ഗെയിം കഫേയിലേക്ക് പോകാം!'],
  ['😍', 'Nice store!', 'बहुत सुंदर दुकान!', 'അടിപൊളി കട!'], ['👏', 'Well done!', 'शाबाश!', 'കലക്കി!'], ['🙏', 'Thank you!', 'धन्यवाद!', 'നന്ദി!'], ['😅', 'Sorry!', 'सॉरी!', 'സോറി!'],
  ['👍', 'Yes', 'हाँ', 'അതെ'], ['👎', 'No', 'नहीं', 'വേണ്ട'], ['🎉', 'See you at the Mall Party!', 'मॉल पार्टी में मिलते हैं!', 'മാൾ പാർട്ടിയിൽ കാണാം!'], ['👋', 'Bye!', 'बाय!', 'ബൈ!']];
const EMO = [['👋', 'wave'], ['💃', 'dance'], ['🦘', 'jump'], ['❤️', 'heart'], ['😂', 'laugh'], ['😭', 'cry'], ['👏', 'clap'], ['🎉', 'party']]; // codes 20-27
const CP = [[240, 240], [240, -240], [-240, -240], [-240, 240], [20, 240]], PRIZE = [100, 70, 50, 30];
const FLOOR = { x: 0, z: 280, w: 16, d: 24 }, DJ = { x: -19.5, z: 280 };

export function createMulti(G) {
  const { scene, camera, player, car, cam, ECON, T, toast, Batch, LAMBERT, LOOK, SND } = G, INSTA = G.INSTA;
  const $ = id => document.getElementById(id), mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  /* ---------- me ---------- */
  const rnd = n => Math.floor(Math.random() * n);
  const ME = Object.assign({ on: true, n: [rnd(20), rnd(20), 1 + rnd(99)], pid: '', store: false }, ls('kmc_live') || {}); if (!/^[a-z0-9]{16,32}$/.test(ME.pid)) ME.pid = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  const FR = ls('kmc_friends') || {}, HID = new Set(ls('kmc_hidden') || []), saveMe = () => ls('kmc_live', ME); saveMe();
  const nick = n => N1[n[0] % 20] + ' ' + N2[n[1] % 20] + ' ' + n[2], face = n => E2[n[1] % 20];
  const storeOf = u => u ? G.STORES().find(s => !s.vacant && s.u.toLowerCase() === u.toLowerCase()) : null;
  const nameOf = p => { const s = storeOf(p.u); return s ? s.n : nick(p.n); };
  const myStore = () => ME.store && ECON.me && storeOf(ECON.me) ? ECON.me : '';
  const lookArr = () => { const L = ECON.look || {}; return [L.skin || 0, L.hair || 0, L.top || 0, L.legs || 0, L.long ? 1 : 0, { car: 0, scooter: 1, bike: 2 }[ECON.veh] || 0]; };
  /* ---------- connection ---------- */
  const P = new Map(); let ws = null, myId = 0, off = 0, tries = 0, retry = 0, up = false, sendT = 0, lastS = '', lastLook = '', idle = 0;
  const now = () => Date.now() + off, send = m => { if (up) try { ws.send(JSON.stringify(m)); } catch (e) { } };
  function connect() {
    if (ws || !ME.on || document.hidden) return; clearTimeout(retry); lastLook = lookArr().join('.') + myStore();
    try { ws = new WebSocket(SERVER + '/ws?mall=' + (INSTA ? 'insta' : 'kawaii') + '&pid=' + ME.pid + '&n=' + ME.n.join('.') + '&look=' + lookArr().join('.') + '&u=' + encodeURIComponent(myStore())); } catch (e) { ws = null; return; }
    const W = ws; W.onmessage = e => { if (W !== ws || e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (er) { return; } try { got(m); } catch (er) { console.error(er); } };
    W.onclose = e => { if (W !== ws) return; ws = null; up = false; clearAll(); pill(); if (e.code === 4001) { toast(T('👥 You opened the game in another tab', '👥 गेम दूसरे टैब में खुला है', '👥 ഗെയിം മറ്റൊരു ടാബിൽ തുറന്നു')); return; } if (ME.on && !document.hidden) { tries++; retry = setTimeout(connect, Math.min(60000, 2000 * 2 ** Math.min(tries, 5))); } };
  }
  function disconnect() { clearTimeout(retry); if (ws) { const W = ws; ws = null; up = false; try { W.close(1000); } catch (e) { } } clearAll(); pill(); }
  let hideT = 0; document.addEventListener('visibilitychange', () => { clearTimeout(hideT); if (document.hidden) hideT = setTimeout(disconnect, 20000); else { tries = 0; connect(); } });
  addEventListener('pagehide', disconnect); addEventListener('pageshow', () => { tries = 0; connect(); });
  setInterval(() => { if (up) try { ws.send('ping'); } catch (e) { } }, 25000);
  function got(m) {
    const p = P.get(m[1]);
    switch (m[0]) {
      case 'hi': up = true; tries = 0; myId = m[1]; off = m[3] - Date.now(); lastS = ''; for (const o of m[4]) add(o); pill(); if (m[5]) raceMsg(m[5]); if (m[4].length) toast('👥 ' + (m[4].length === 1 ? T('1 player is here — say hi! 👋', '1 खिलाड़ी यहाँ है — हाय बोलो! 👋', '1 കളിക്കാരൻ ഇവിടെയുണ്ട് — ഹായ് പറയൂ! 👋') : m[4].length + T(' players are here — say hi! 👋', ' खिलाड़ी यहाँ हैं — हाय बोलो! 👋', ' കളിക്കാർ ഇവിടെയുണ്ട് — ഹായ് പറയൂ! 👋'))); break;
      case 'j': add(m[1]); pill(); if (!HID.has(m[1].k)) toast((FR[m[1].k] ? '💖 ' : '👋 ') + nameOf(m[1]) + T(' came to the city!', ' शहर में आ गए!', ' നഗരത്തിൽ എത്തി!')); break;
      case 'i': add(m[1]); break;
      case 'x': if (p) { kill(p); P.delete(m[1]); pill(); } break;
      case 's': for (const a of m[1]) { const o = P.get(a[0]); if (o) { o.t = a.slice(1); o.seen = true; } } break;
      case 'e': if (m[1] === myId) act(LOCAL, m[2]); else if (p && !HID.has(p.k)) act(p, m[2]); break;
      case 'fr': if (p && !HID.has(p.k) && !FR[p.k]) ask('💖 ' + nameOf(p) + T(' wants to be friends', ' दोस्त बनना चाहते हैं', ' കൂട്ടുകൂടാൻ ആഗ്രഹിക്കുന്നു'), T('Accept', 'हाँ', 'സമ്മതം'), () => { befriend(p); send(['fa', p.id]); }); break;
      case 'fa': if (p && p.asked) befriend(p); break;
      case 'r': raceMsg(m[1]); break;
      case 'rf': raceDone(m); break;
      case 'rb': toast(T('🏁 A race is running — wait for the next one', '🏁 रेस चल रही है — अगली का इंतज़ार करो', '🏁 റേസ് നടക്കുന്നു — അടുത്തതിന് കാത്തിരിക്കൂ')); break;
    }
  }
  function befriend(p) { FR[p.k] = { n: p.n, u: p.u || '' }; ls('kmc_friends', FR); tag(p); toast('💖 ' + T('You are friends with ', 'अब आप दोस्त हैं: ', 'ഇനി കൂട്ടുകാർ: ') + nameOf(p)); }
  /* ---------- drawing the others ---------- */
  function sprite(w, h, sx, sy, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(sx, sy, 1); return s; }
  const gone = s => { if (!s) return; s.parent && s.parent.remove(s); if (s.material.map) s.material.map.dispose(); s.material.dispose(); };
  const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  function tag(p) {
    gone(p.tag); const fr = FR[p.k], nm = nameOf(p); p.tag = sprite(384, 72, 5, 0.94, (g, w, h) => { let px = 36; g.font = `800 ${px}px ${G.FONT}`; const tx = (fr ? '💖 ' : face(p.n) + ' ') + nm; while (g.measureText(tx).width > w - 44 && px > 16) g.font = `800 ${--px}px ${G.FONT}`; const tw = g.measureText(tx).width + 36; g.fillStyle = fr ? '#ff4fa3' : 'rgba(255,255,255,.94)'; round(g, (w - tw) / 2, 6, tw, h - 12, 28); g.fill(); g.fillStyle = fr ? '#fff' : '#7a1450'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tx, w / 2, h / 2 + 2); });
    p.tag.position.y = 4.1; p.g.add(p.tag);
  }
  const mats = {}, matOf = c => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c }));
  function dress(p) {
    if (p.body) { p.g.remove(p.body, p.arm, ...p.legs); p.body.geometry.dispose(); p.arm.geometry.dispose(); }
    const [sk, ha, to, le, lo] = p.look, C = (a, i) => a[i % a.length], S = C(LOOK.skin, sk), H = C(LOOK.hair, ha), O = C(LOOK.top, to), b = new Batch(), CAP = new THREE.CapsuleGeometry(0.55, 0.9, 4, 12), LIMB = new THREE.CapsuleGeometry(0.16, 0.6, 3, 8), BALL = new THREE.SphereGeometry(1, 14, 10);
    b.add(CAP, O, 0, 1.55, 0, 1, 1, 1); b.add(BALL, S, 0, 2.8, 0, 0.62, 0.6, 0.6); b.add(BALL, H, 0, 2.98, -0.12, 0.67, 0.56, 0.62); if (lo) { b.box(0, 2.35, -0.44, 1, 1.1, 0.35, H); for (const k of [-1, 1]) b.add(BALL, H, k * 0.55, 3.35, -0.1, 0.27, 0.27, 0.27); }
    for (const k of [-1, 1]) { b.add(BALL, '#2a1420', k * 0.21, 2.78, 0.56, 0.08, 0.1, 0.06); b.add(BALL, '#ff9db8', k * 0.36, 2.62, 0.5, 0.1, 0.06, 0.05); } b.add(LIMB, S, -0.72, 1.6, 0, 1, 1, 1);
    p.body = new THREE.Mesh(b.geo(), LAMBERT); p.arm = new THREE.Mesh(LIMB.clone().translate(0, -0.4, 0), matOf(S)); p.arm.position.set(0.72, 2, 0);
    p.legs = [-0.25, 0.25].map(x => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.6, 3, 8).translate(0, -0.45, 0), matOf(C(LOOK.legs, le))); l.position.set(x, 0.95, 0); return l; });
    p.g.add(p.body, p.arm, ...p.legs); for (const o of [p.body, p.arm, ...p.legs]) o.castShadow = true;
    if (p.veh) { p.g.remove(p.veh); p.veh = null; }
  }
  function add(o) {
    let p = P.get(o.id); if (!p) { p = { id: o.id, g: new THREE.Group(), t: o.p, x: o.p[0], y: o.p[1], z: o.p[2], r: o.p[3], w: 0, v: 0, seen: false }; scene.add(p.g); P.set(o.id, p); }
    p.k = o.k; p.n = o.n; p.look = o.look; p.u = o.u; if (FR[p.k]) { FR[p.k] = { n: p.n, u: p.u || '' }; ls('kmc_friends', FR); } dress(p); tag(p);
  }
  function kill(p) { gone(p.tag); gone(p.bub); gone(p.fx); if (p.body) { p.body.geometry.dispose(); p.arm.geometry.dispose(); } scene.remove(p.g); if (p === target) { target = null; } }
  function clearAll() { for (const p of P.values()) kill(p); P.clear(); if (RACE.on) stopRace(); RACE.info = null; banner(''); }
  /* ---------- messages and moves ---------- */
  const LOCAL = { g: new THREE.Group(), me: true, r: 0 }; scene.add(LOCAL.g);
  function act(p, code) {
    if (code < 20) { const s = SAY[code]; if (!s) return; gone(p.bub); const tx = T(s[1], s[2], s[3]); p.bub = sprite(560, 150, 7.4, 1.98, (g, w, h) => { let px = 46; g.font = `800 ${px}px ${G.FONT}`; while (g.measureText(s[0] + ' ' + tx).width > w - 60 && px > 20) g.font = `800 ${--px}px ${G.FONT}`; const tw = g.measureText(s[0] + ' ' + tx).width + 52; g.fillStyle = '#ff86c2'; round(g, (w - tw) / 2 - 5, 3, tw + 10, 104, 46); g.fill(); g.fillStyle = '#fff'; round(g, (w - tw) / 2, 8, tw, 94, 42); g.fill(); g.beginPath(); g.moveTo(w / 2 - 18, 100); g.lineTo(w / 2 + 18, 100); g.lineTo(w / 2, 134); g.fill(); g.fillStyle = '#3a1030'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[0] + ' ' + tx, w / 2, 58); }); p.bub.position.y = p.me ? 4.9 : 5.4; p.bubT = 4.5; p.g.add(p.bub); if (s[0] === '👋') { p.mv = 'wave'; p.mvT = 1.8; } blip(700); return; }
    const e = EMO[code - 20]; if (!e) return; p.mv = e[1]; p.mvT = e[1] === 'dance' ? 6 : 2; gone(p.fx); p.fx = sprite(128, 128, 1.9, 1.9, (g, w) => { g.font = `96px ${G.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e[0], w / 2, 70); }); p.fxT = 0; p.g.add(p.fx); blip(880);
  }
  function blip(f) { try { if (SND.ctx && SND.on && SND.ctx.state === 'running') G.tone(f, SND.ctx.currentTime, 0.12, 'sine', 0.07, SND.master, f * 1.4); } catch (e) { } }
  let sayT = 0; function say(code) { if (Date.now() - sayT < 950) return; sayT = Date.now(); close(); if (up) send(['e', code]); else act(LOCAL, code); if (!RACE.on && code === 3) joinRace(); }
  function animate(p, dt, t, arms, body) { // shared by the others and by my own player
    if (p.mvT > 0) { p.mvT -= dt; const m = p.mv; if (m === 'wave' || m === 'clap' || m === 'party') arms.forEach((a, i) => { if (m !== 'wave' || i === arms.length - 1) { a.rotation.x = 0; a.rotation.z = (i || arms.length === 1 ? 1 : -1) * (2.5 + Math.sin(t * 14) * 0.35); } }); if (m === 'dance') { arms.forEach((a, i) => { a.rotation.z = (i || arms.length === 1 ? 1 : -1) * (1.6 + Math.sin(t * 8 + i) * 0.9); }); body(Math.abs(Math.sin(t * 8)) * 0.35, Math.sin(t * 4) * 1.1); } if (m === 'jump') body(Math.abs(Math.sin(t * 7)) * 1.5, 0); if (p.mvT <= 0) { arms.forEach(a => a.rotation.z = 0); p.mv = ''; } }
    if (p.bub && (p.bubT -= dt) <= 0) { gone(p.bub); p.bub = null; } if (p.fx) { p.fxT += dt; p.fx.position.y = 4.8 + p.fxT * 1.1; p.fx.material.opacity = Math.max(0, 1 - Math.max(0, p.fxT - 1.2)); if (p.fxT > 2.2) { gone(p.fx); p.fx = null; } }
  }
  /* ---------- buttons and menus ---------- */
  const css = mk('style'); css.textContent = `#bTalk{position:fixed;left:50%;transform:translateX(-50%);bottom:26px;z-index:10;width:62px;height:62px;border-radius:50%;border:0;font-size:27px;background:rgba(255,255,255,.95);box-shadow:0 4px 0 #f3b5d4,0 4px 14px rgba(0,0,0,.2)}
#livePill{border:0;border-radius:99px;padding:6px 12px;font:800 13px/1.1 'Baloo 2','Noto Sans Devanagari','Baloo Chettan 2',system-ui,sans-serif;background:rgba(255,255,255,.94);color:var(--ink);box-shadow:0 3px 10px rgba(120,0,60,.18)}#livePill i{display:inline-block;width:9px;height:9px;border-radius:50%;background:#bbb;margin-right:6px}#livePill.on i{background:#2ecc71}
.emoR{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;margin:6px 0 10px}.emoR button{border:0;border-radius:14px;background:var(--soft);font-size:24px;padding:8px 0}.sayR{display:grid;grid-template-columns:1fr 1fr;gap:7px;overflow:auto;touch-action:pan-y}.sayR .btn{text-align:left;font-size:14.5px;min-height:46px}
#raceBan{position:fixed;left:50%;transform:translateX(-50%);top:158px;z-index:12;background:linear-gradient(#7e57c2,#5e35b1);color:#fff;font:800 17px/1.25 'Baloo 2','Noto Sans Devanagari','Baloo Chettan 2',system-ui,sans-serif;border-radius:18px;padding:9px 16px;text-align:center;display:none;box-shadow:0 5px 16px rgba(60,0,90,.35);width:max-content;max-width:88vw}#toast{width:max-content}#raceBan button{margin-top:6px;font-size:15px}
#raceBig{position:fixed;left:0;right:0;top:34%;z-index:12;text-align:center;font:800 96px 'Baloo 2',system-ui,sans-serif;color:#fff;text-shadow:0 5px 0 #e0328a,0 8px 24px rgba(0,0,0,.35);pointer-events:none}
.plr{display:flex;align-items:center;gap:8px;padding:9px 4px;border-bottom:1px solid #fde3f0;font-weight:800}.plr span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.plr .btn{font-size:13px;padding:7px 9px}.clean #bTalk,.clean #raceBan,.rushing #bTalk,.rushing #raceBan,.cafeing #bTalk,.cafeing #raceBan{display:none!important}`; document.head.appendChild(css);
  const bTalk = mk('button', '', '💬'); bTalk.id = 'bTalk'; bTalk.setAttribute('aria-label', 'Messages'); document.body.appendChild(bTalk);
  const lp = mk('button'); lp.id = 'livePill'; $('top').appendChild(lp);
  const ban = mk('div'); ban.id = 'raceBan'; document.body.appendChild(ban); const big = mk('div'); big.id = 'raceBig'; document.body.appendChild(big);
  function sheet(id) { const s = mk('div', 'sheet'); s.id = id; const x = mk('button', 'x', '✕'); x.onclick = close; const h = mk('h2'), b = mk('div', 'list'); s.append(x, h, b); document.body.appendChild(s); G.sheets.push(id); return { h, b, open: () => G.openSheet(id) }; }
  const close = () => G.closeSheets(), shTalk = sheet('talkSheet'), shLive = sheet('liveSheet'), shOne = sheet('playerSheet');
  bTalk.onclick = () => { shTalk.h.textContent = T('💬 Say something', '💬 कुछ बोलो', '💬 എന്തെങ്കിലും പറയൂ'); shTalk.b.innerHTML = ''; const r = mk('div', 'emoR'); EMO.forEach((e, i) => { const b = mk('button', '', e[0]); b.setAttribute('aria-label', e[1]); b.onclick = () => say(20 + i); r.appendChild(b); }); const g = mk('div', 'sayR'); SAY.forEach((s, i) => { const b = mk('button', 'btn', s[0] + ' ' + T(s[1], s[2], s[3])); b.onclick = () => say(i); g.appendChild(b); }); shTalk.b.append(r, g); shTalk.open(); };
  const shown = () => [...P.values()].filter(p => !HID.has(p.k));
  function pill() { const n = shown().length + 1; lp.className = up ? 'on' : ''; lp.innerHTML = '<i></i>'; lp.append(up ? n + T(' online', ' ऑनलाइन', ' ഓൺലൈൻ') : ME.on ? T('Connecting…', 'जुड़ रहा है…', 'കണക്റ്റ് ചെയ്യുന്നു…') : T('Playing alone', 'अकेले खेल रहे हो', 'ഒറ്റയ്ക്ക് കളിക്കുന്നു')); }
  function openLive() {
    const b = shLive.b; b.innerHTML = ''; shLive.h.textContent = T('👥 Players in the city', '👥 शहर में खिलाड़ी', '👥 നഗരത്തിലെ കളിക്കാർ');
    const me = mk('div', 'plr'); me.append(mk('span', '', face(ME.n) + ' ' + (myStore() ? storeOf(myStore()).n : nick(ME.n)) + T(' (you)', ' (आप)', ' (നിങ്ങൾ)'))); const nb = mk('button', 'btn', T('🎲 New name', '🎲 नया नाम', '🎲 പുതിയ പേര്')); nb.onclick = () => { ME.n = [rnd(20), rnd(20), 1 + rnd(99)]; ME.store = false; saveMe(); disconnect(); connect(); setTimeout(openLive, 600); }; me.append(nb); b.append(me);
    const l = shown().sort((a, c) => !!FR[c.k] - !!FR[a.k]); if (!l.length) b.append(mk('div', 'muted', up ? T('Nobody else is here right now. Most players come at 8 PM for the Mall Party 🎉', 'अभी और कोई नहीं है। रात 8 बजे मॉल पार्टी में सब आते हैं 🎉', 'ഇപ്പോൾ മറ്റാരുമില്ല. രാത്രി 8 മണിക്ക് മാൾ പാർട്ടിക്ക് എല്ലാവരും വരും 🎉') : T('Not connected right now. The game still works.', 'अभी कनेक्ट नहीं है। गेम फिर भी चलेगा।', 'ഇപ്പോൾ കണക്റ്റ് അല്ല. ഗെയിം എന്നാലും കളിക്കാം.')));
    for (const p of l) { const r = mk('div', 'plr'); r.append(mk('span', '', (FR[p.k] ? '💖 ' : face(p.n) + ' ') + nameOf(p))); const g = mk('button', 'btn pink', T('Go there', 'वहाँ जाओ', 'അങ്ങോട്ട്')); g.onclick = () => goTo(p); const o = mk('button', 'btn', '•••'); o.onclick = () => openOne(p); r.append(g, o); b.append(r); }
    const away = Object.entries(FR).filter(([k]) => !l.some(p => p.k === k)); if (away.length) { b.append(mk('div', 'muted', T('💖 Friends (not online)', '💖 दोस्त (ऑनलाइन नहीं)', '💖 കൂട്ടുകാർ (ഓൺലൈനല്ല)'))); for (const [k, f] of away) { const r = mk('div', 'plr'); r.append(mk('span', '', face(f.n) + ' ' + nameOf(f))); const x = mk('button', 'btn', '✕'); x.onclick = () => { delete FR[k]; ls('kmc_friends', FR); openLive(); }; r.append(x); b.append(r); } }
    const w = mk('div', 'opt'); w.style.marginTop = '12px'; const tg = mk('button', 'btn' + (ME.on ? ' on' : ''), ME.on ? T('👥 Multiplayer on', '👥 मल्टीप्लेयर चालू', '👥 മൾട്ടിപ്ലെയർ ഓൺ') : T('👤 Multiplayer off', '👤 मल्टीप्लेयर बंद', '👤 മൾട്ടിപ്ലെയർ ഓഫ്')); tg.onclick = () => { ME.on = !ME.on; saveMe(); if (ME.on) { tries = 0; connect(); } else disconnect(); pill(); openLive(); }; w.append(tg);
    if (ECON.me && storeOf(ECON.me)) { const s = mk('button', 'btn' + (ME.store ? ' on' : ''), T('🏪 Show my store name', '🏪 मेरी दुकान का नाम दिखाओ', '🏪 എന്റെ കടയുടെ പേര് കാണിക്കുക')); s.onclick = () => { ME.store = !ME.store; saveMe(); openLive(); }; w.append(s); }
    if (HID.size) { const h = mk('button', 'btn', T('🙈 Show hidden players', '🙈 छुपे खिलाड़ी दिखाओ', '🙈 മറച്ചവരെ കാണിക്കുക') + ' (' + HID.size + ')'); h.onclick = () => { HID.clear(); ls('kmc_hidden', []); pill(); openLive(); }; w.append(h); }
    b.append(w); shLive.open();
  }
  lp.onclick = openLive; let target = null;
  function openOne(p) {
    target = p; const b = shOne.b; b.innerHTML = ''; shOne.h.textContent = (FR[p.k] ? '💖 ' : face(p.n) + ' ') + nameOf(p); const g = mk('div', 'tiles two'), B = (t, f, c) => { const x = mk('button', 'btn' + (c || ''), t); x.onclick = f; g.append(x); };
    B(T('👋 Say hi', '👋 हाय बोलो', '👋 ഹായ് പറയൂ'), () => say(0), ' pink'); B(T('📍 Go there', '📍 वहाँ जाओ', '📍 അങ്ങോട്ട് പോകൂ'), () => goTo(p));
    if (!FR[p.k]) B(T('💖 Add friend', '💖 दोस्त बनाओ', '💖 കൂട്ടുകൂടൂ'), () => { p.asked = true; send(['fr', p.id]); close(); toast(T('💖 Friend request sent', '💖 दोस्ती का न्योता भेजा', '💖 റിക്വസ്റ്റ് അയച്ചു')); }); const s = storeOf(p.u); if (s) B(T('🏪 Visit their store', '🏪 उनकी दुकान देखो', '🏪 അവരുടെ കട കാണൂ'), () => G.goToStore(s));
    B(T('🏁 Car race', '🏁 कार रेस', '🏁 കാർ റേസ്'), () => { close(); joinRace(); }); B(T('🙈 Hide this player', '🙈 इसे छुपाओ', '🙈 ഇവരെ മറയ്ക്കൂ'), () => { HID.add(p.k); ls('kmc_hidden', [...HID]); delete FR[p.k]; ls('kmc_friends', FR); close(); pill(); toast(T('🙈 Hidden — you won’t see them again', '🙈 छुपा दिया', '🙈 മറച്ചു')); }); b.append(g); shOne.open();
  }
  function goTo(p) { close(); if (RACE.on) return; if (p.t[4] & 4) { toast(T('🏠 This player is at home right now', '🏠 यह खिलाड़ी अभी घर में है', '🏠 ഇവർ ഇപ്പോൾ വീട്ടിലാണ്')); return; } G.teleport(p.t[0] + 2.5, p.t[2] + 2.5, p.t[0], p.t[2]); }
  function ask(txt, yes, fn) { banner(txt, yes, fn); clearTimeout(ask.t); ask.t = setTimeout(() => { if (ban.dataset.t === txt) banner(''); }, 12000); }
  function banner(txt, btn, fn) { if (ban.dataset.t === txt && !btn) return; ban.dataset.t = txt; ban.innerHTML = ''; ban.style.display = txt ? 'block' : 'none'; if (!txt) return; ban.append(mk('div', '', txt)); if (btn) { const b = mk('button', 'btn pink', btn); b.onclick = () => { banner(''); fn(); }; ban.append(b); } }
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function tap(x, y) { v2.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(v2, camera); let best = null, bd = 90; const s = new THREE.Sphere(new THREE.Vector3(), 1.9); for (const p of shown()) { if (!p.g.visible) continue; s.center.set(p.x, p.y + 2.2, p.z); if (ray.ray.intersectsSphere(s)) { const d = camera.position.distanceTo(s.center); if (d < bd) { bd = d; best = p; } } } if (best) openOne(best); return !!best; }
  /* ---------- 🏁 car race: one lap around the mall ---------- */
  const RACE = { on: false, info: null, cp: 0, solo: false, save: null, at: 0 };
  const gate = new THREE.Group(); { const b = new Batch(); for (const k of [-1, 1]) { b.cyl(k * 9, 5, 0, 0.5, 10, '#ffffff'); b.sph(k * 9, 10.4, 0, 1.1, '#ff4fa3'); } for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) b.box(-8.5 + i, 8.2 + j, 0, 1, 1, 0.4, (i + j) % 2 ? '#ffffff' : '#ff4fa3'); gate.add(new THREE.Mesh(b.geo(), LAMBERT)); const beam = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd95e', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })); beam.position.y = 20; gate.add(beam); gate.visible = false; scene.add(gate); }
  function setGate() { const c = CP[RACE.cp]; gate.visible = RACE.on && !!c; if (c) { gate.position.set(c[0], 0, c[1]); gate.rotation.y = [Math.PI / 4, -Math.PI / 4, Math.PI / 4, -Math.PI / 4, Math.PI / 2][RACE.cp]; } }
  function joinRace() { if (RACE.on) return; if (player.home || player.bus || player.boat) { toast(T('🏁 Go outside first, then race', '🏁 पहले बाहर आओ, फिर रेस', '🏁 ആദ്യം പുറത്തിറങ്ങൂ')); return; } close(); if (up) send(['r']); else startRace([0], now() + 5000, true); }
  function raceMsg(r) {
    RACE.info = r; if (!r) { if (RACE.on && !RACE.solo) stopRace(); else if (!RACE.on && RACE.lobby) banner(''); RACE.lobby = false; return; }
    if (r.s === 'join') { RACE.lobby = true; const inn = r.ids.includes(myId); if (inn) banner(T('🏁 Race starts soon — ', '🏁 रेस शुरू होने वाली है — ', '🏁 റേസ് ഉടൻ — ') + r.ids.length + T(' in. Get ready!', ' तैयार!', ' പേർ. തയ്യാറാകൂ!')); else if (!RACE.on && !player.home) banner(T('🏁 Car race! ', '🏁 कार रेस! ', '🏁 കാർ റേസ്! ') + r.ids.length + T(' joined', ' शामिल', ' പേർ ചേർന്നു'), T('Join the race', 'रेस में आओ', 'ചേരൂ'), joinRace); return; }
    if (RACE.lobby) banner(''); RACE.lobby = false; if (r.ids.includes(myId) && !RACE.on) startRace(r.ids, r.at, false);
  }
  function startRace(ids, at, solo) {
    close(); const i = Math.max(0, ids.indexOf(myId)); if (player.drive) G.toggleDrive(); G.teleport(6, 246, 6, 200);
    RACE.save = { veh: ECON.veh || 'car', fuel: ECON.fuel, run: player.run }; Object.assign(RACE, { on: true, cp: 0, solo, at, t0: 0, cnt: '' }); ECON.veh = 'car'; ECON.fuel = 100; player.drive = true; $('bDrive').textContent = '🚶';
    car.pos.set(14 - Math.floor(i / 2) * 8, 0, i % 2 ? 243.5 : 236.5); car.h = Math.PI / 2; car.v = 0; cam.yaw = -Math.PI / 2; cam.pitch = 0.3; cam.intro = 0; player.pos.copy(car.pos); player.run = true; setGate();
  }
  function stopRace() { if (!RACE.on) return; RACE.on = false; gate.visible = false; big.textContent = ''; const s = RACE.save; if (s) { ECON.veh = s.veh; ECON.fuel = s.fuel; player.run = s.run; G.saveEcon(true); } banner(''); }
  function dayRaces(add) { const d = new Date(now() + 19800000).toISOString().slice(0, 10), o = ls('kmc_races') || {}; if (o.d !== d) { o.d = d; o.n = 0; } if (add) { o.n++; ls('kmc_races', o); } return o.n; }
  function finish(place, ms, n) { // coins for the first 5 races of a day only, so racing can't be farmed
    const paid = dayRaces() < 5, c = paid ? (n > 1 ? PRIZE[Math.min(3, place - 1)] : 20) : 0; dayRaces(true); const time = (ms / 1000).toFixed(1) + ' s'; stopRace(); if (c) G.earn(c, ''); act(LOCAL, 27);
    banner((n > 1 ? ['🥇', '🥈', '🥉'][place - 1] || '🏁' : '🏁') + ' ' + (n > 1 ? T('Place ', 'स्थान ', 'സ്ഥാനം ') + place + '/' + n + ' • ' : '') + time + (c ? ' • 🪙 +' + c : ''), T('Race again', 'फिर से रेस', 'വീണ്ടും റേസ്'), joinRace); const t = ban.dataset.t; setTimeout(() => { if (ban.dataset.t === t) banner(''); }, 9000);
  }
  function raceDone(m) { if (m[1] === myId) { finish(m[2], m[3], m[4]); return; } const p = P.get(m[1]); if (p && !HID.has(p.k)) toast((['🥇', '🥈', '🥉'][m[2] - 1] || '🏁') + ' ' + nameOf(p) + T(' finished!', ' पहुँच गए!', ' ഫിനിഷ് ചെയ്തു!')); }
  function raceTick() {
    if (!RACE.on) return; if (!player.drive) { if (!RACE.solo) send(['rx']); stopRace(); toast(T('🏁 You left the race', '🏁 आपने रेस छोड़ दी', '🏁 റേസിൽ നിന്ന് പുറത്തായി')); return; }
    const left = RACE.at - now(); ECON.fuel = 100; if (left > 0) { car.v = 0; const c = left > 3000 ? '' : String(Math.ceil(left / 1000)); if (c !== RACE.cnt) { RACE.cnt = c; big.textContent = c; if (c) blip(520); } banner(T('🏁 One lap around the mall. Drive through the golden gates!', '🏁 मॉल का एक चक्कर। सुनहरे गेट से निकलो!', '🏁 മാളിന് ചുറ്റും ഒരു റൗണ്ട്. സ്വർണ ഗേറ്റിലൂടെ പോകൂ!')); return; }
    if (RACE.cnt !== 'GO') { RACE.cnt = 'GO'; big.textContent = 'GO!'; blip(1040); setTimeout(() => { if (big.textContent === 'GO!') big.textContent = ''; }, 900); banner(''); }
    if (-left > 150000) { stopRace(); return; }
    const c = CP[RACE.cp]; if (c && Math.hypot(car.pos.x - c[0], car.pos.z - c[1]) < 22) { sendPos(true); if (!RACE.solo) send(['c', RACE.cp]); RACE.cp++; blip(900); setGate(); if (RACE.cp >= CP.length && RACE.solo) finish(1, now() - RACE.at, 1); }
  }
  /* ---------- 🎉 Mall Party: every day 8:00-8:30 PM India time on the dance floor in front of the mall ---------- */
  const istMin = () => { const d = new Date(now() + 19800000); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const forced = (TEST || location.hostname === 'localhost') && Q.get('party') === '1', partyOn = () => forced || (istMin() >= 1200 && istMin() < 1230);
  const COL = ['#ff5fa8', '#7fd8ff', '#b79bff', '#ffd45e', '#7be0b0', '#ff9e6d'], c3 = new THREE.Color(), tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1.88, 0.12, 1.88), new THREE.MeshBasicMaterial(), 96); { const m = new THREE.Matrix4(); for (let i = 0; i < 96; i++) { m.makeTranslation(FLOOR.x - 7 + (i % 8) * 2, 0.2, FLOOR.z - 11 + Math.floor(i / 8) * 2); tiles.setMatrixAt(i, m); tiles.setColorAt(i, c3.set(COL[(i + Math.floor(i / 8)) % 6]).lerp(new THREE.Color('#ffffff'), 0.5)); } tiles.computeBoundingSphere(); scene.add(tiles); }
  const dj = new THREE.Group(), beams = []; let ball; {
    const b = new Batch(), S = (x, y, z, r, c, sy = 1) => b.sph(x, y, z, r, c, sy); b.box(0, 0.4, 0, 7, 0.8, 11, '#ffffff'); b.box(0, 0.86, 0, 6.6, 0.12, 10.6, '#ffc3de'); b.box(1.9, 2, 0, 1.4, 2.2, 5, '#ff5fa8'); b.box(1.9, 3.15, 0, 1.7, 0.2, 5.4, '#ffffff'); for (const k of [-1, 1]) { b.add(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 18), '#3a2a4a', 1.9, 3.32, k * 1.5, 1, 1, 1); b.box(0.6, 3, k * 4.3, 2, 4.2, 1.9, '#6d4bb8'); for (const y of [2, 3.9]) b.add(new THREE.CylinderGeometry(0.72, 0.72, 0.2, 18), '#ffd9ec', 1.62, y, k * 4.3, 1, 1, 1, 0, 0, Math.PI / 2); }
    S(-0.4, 2.2, 0, 1.15, '#ffffff'); S(-0.2, 3.9, 0, 1, '#ffffff'); for (const k of [-1, 1]) { S(-0.3, 5.4, k * 0.42, 0.3, '#ffffff', 2.6); S(-0.12, 5.4, k * 0.42, 0.17, '#ffb3d1', 3); S(0.72, 4.1, k * 0.36, 0.12, '#3a1a30'); S(-0.2, 4, k * 1, 0.34, '#ff4fa3'); } b.box(-0.3, 4.85, 0, 0.25, 0.22, 2, '#ff4fa3');
    const mesh = new THREE.Mesh(b.geo(), LAMBERT); mesh.castShadow = mesh.receiveShadow = true; dj.add(mesh); dj.position.set(DJ.x, 0, DJ.z); scene.add(dj); G.addCol(DJ.x, DJ.z, 7, 11);
    ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 2), new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#c9b6ff', emissiveIntensity: 0.5, flatShading: true })); ball.position.set(1.5, 11, 0); dj.add(ball); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 12), matOf('#ffffff')); rod.position.set(-2.6, 6, 0); const bar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 0.2), matOf('#ffffff')); bar.position.set(-0.6, 12.5, 0); dj.add(rod, bar);
    for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(2.4, 24, 14, 1, true).translate(0, -12, 0), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COL[i], transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.set(DJ.x + 1.5, 11, DJ.z); m.visible = false; scene.add(m); beams.push(m); }
  }
  let beat = -1, danceT = 0, danced = 0, wasOn = false, mus = { n: 0, s: 0 };
  const MEL = [0, 4, 7, 12, 7, 4, 9, 7, 5, 9, 12, 9, 7, 4, 2, 4], BAS = [0, 0, 5, 7];
  function partyMusic(k) { const c = SND.ctx, E = 60 / 124 / 2; if (mus.n < c.currentTime - 0.4) mus.n = c.currentTime + 0.05; while (mus.n < c.currentTime + 0.25) { const s = mus.s % 64, t = mus.n, b = BAS[Math.floor(s / 16)], f = m => 440 * 2 ** ((m - 69) / 12); if (s % 2 === 0) G.tone(150, t, 0.16, 'sine', 0.34 * k, SND.master, 45); if (s % 2) G.tone(f(36 + b), t, E * 0.9, 'triangle', 0.2 * k, SND.master); const n = MEL[(s + (s >> 5) * 3) % 16]; if (s % 4 !== 3) G.tone(f(72 + b + n - (n > 9 ? 12 : 0)), t, E * 0.8, 'square', 0.028 * k, SND.master); if (s % 8 === 4) for (const h of [0, 4, 7]) G.tone(f(60 + b + h), t, E * 2.5, 'sawtooth', 0.02 * k, SND.master); mus.n += E; mus.s++; } }
  function partyTick(dt, t) {
    const on = partyOn(), pos = player.drive ? car.pos : player.pos, d = Math.hypot(pos.x - FLOOR.x, pos.z - FLOOR.z);
    if (on !== wasOn) { wasOn = on; window.__party = on; if (on) { danced = 0; ask(T('🎉 MALL PARTY is on! Double coins for 30 minutes', '🎉 मॉल पार्टी शुरू! 30 मिनट डबल कॉइन', '🎉 മാൾ പാർട്ടി തുടങ്ങി! 30 മിനിറ്റ് ഇരട്ടി കോയിൻ'), T('Go to the dance floor', 'डांस फ्लोर पर चलो', 'ഡാൻസ് ഫ്ലോറിലേക്ക്'), goParty); } }
    ball.rotation.y += dt * (on ? 1.6 : 0.3); beams.forEach((m, i) => { m.visible = on && d < 260; m.material.opacity = 0.05 + 0.13 * (1 - G.light()); if (m.visible) m.rotation.set(Math.sin(t * 0.9 + i * 1.05) * 0.95, 0, 0.55 + Math.cos(t * 0.7 + i * 2.1) * 0.6); });
    if (on && d < 260) { const b = Math.floor(t * 124 / 60); if (b !== beat) { beat = b; for (let i = 0; i < 96; i++) tiles.setColorAt(i, c3.set(COL[(i * 7 + b * 5 + ((i >> 3) * b) % 3) % 6])); tiles.instanceColor.needsUpdate = true; } dj.children[0].position.y = Math.abs(Math.sin(t * 124 / 60 * Math.PI)) * 0.12; }
    window.__partyNear = on && d < 110; try { if (window.__partyNear && SND.ctx && SND.on && SND.ctx.state === 'running') partyMusic(Math.pow(1 - d / 110, 1.4)); } catch (e) { }
    if (on && !player.drive && Math.abs(pos.x - FLOOR.x) < 8.5 && Math.abs(pos.z - FLOOR.z) < 12.5) { if (!LOCAL.mv && !moving) { LOCAL.mv = 'dance'; LOCAL.mvT = 1.5; } if ((danceT += dt) > 20 && danced < 15) { danceT = 0; danced++; G.earn(5, T('Party dancing 💃', 'पार्टी डांस 💃', 'പാർട്ടി ഡാൻസ് 💃')); } }
  }
  function goParty() { close(); if (RACE.on) return; G.teleport(3, 298, 0, 270); cam.dist = 18; cam.pitch = 0.3; if (!partyOn()) toast(T('🎉 The Mall Party is here every day at 8 PM', '🎉 मॉल पार्टी यहाँ रोज़ रात 8 बजे', '🎉 മാൾ പാർട്ടി ഇവിടെ എന്നും രാത്രി 8 മണിക്ക്')); }
  { const tl = document.querySelector('#playSheet .tiles'); if (tl) { const a = mk('button', 'btn'), b = mk('button', 'btn'); a.id = 'bRace'; b.id = 'bParty'; a.onclick = joinRace; b.onclick = goParty; tl.append(a, b); } }
  function texts() { const a = $('bRace'), b = $('bParty'); if (a) a.textContent = T('🏁 Car race', '🏁 कार रेस', '🏁 കാർ റേസ്'); if (b) b.textContent = T('🎉 Party 8 PM', '🎉 पार्टी 8 PM', '🎉 പാർട്ടി 8 PM'); pill(); }
  /* ---------- every frame ---------- */
  let moving = false, px = 0, pz = 0, spun = 0;
  function sendPos(force) {
    const v = player.drive ? car.pos : player.pos, f = (player.drive ? 1 : 0) | (player.run ? 2 : 0) | (player.home === true || player.home === 'villa' || G.away() ? 4 : 0) | (player.bus || player.boat ? 8 : 0), r = player.drive ? car.h : player.mesh.rotation.y - spun, s = [v.x.toFixed(1), player.pos.y.toFixed(1), v.z.toFixed(1), Math.atan2(Math.sin(r), Math.cos(r)).toFixed(2), f]; const k = s.join();
    if (f & 4) { if (lastS !== 'home') { lastS = 'home'; send(['p', 0, 0, 231, 0, 4]); } return; } // homes are private: nobody sees where you are
    if (k === lastS && !force) return; lastS = k; send(['p', +s[0], +s[1], +s[2], +s[3], f]);
  }
  function tick(dt, nowS) {
    const pos = player.drive ? car.pos : player.pos; moving = Math.hypot(pos.x - px, pos.z - pz) > dt * 0.6; px = pos.x; pz = pos.z;
    if (up && (sendT += dt) > (player.drive ? 0.2 : 0.25)) { sendT = 0; sendPos(); const l = lookArr().join('.') + myStore(); if (l !== lastLook) { if (l.split(/[a-z_]/i)[0] !== lastLook.split(/[a-z_]/i)[0]) send(['l', lookArr()]); send(['n', myStore()]); lastLook = l; } }
    raceTick(); partyTick(dt, nowS);
    // my own bubble, emoji and dance
    LOCAL.g.position.set(pos.x, player.drive ? 1 : player.pos.y, pos.z); LOCAL.g.visible = !player.bus; if (moving && LOCAL.mv === 'dance') LOCAL.mvT = 0.001; const base = player.mesh.rotation.y - spun; spun = 0; animate(LOCAL, dt, nowS, player.drive ? [] : player.arms, (y, r) => { player.mesh.position.y += y; spun = r; }); player.mesh.rotation.y = base + spun;
    // the others: glide to their newest position
    for (const p of P.values()) {
      const [x, y, z, r, f] = p.t, away = (f & 4) || HID.has(p.k), far = Math.hypot(x - p.x, z - p.z); if (far > 40 || !p.live) { p.x = x; p.y = y; p.z = z; p.r = r; p.live = true; } const k = Math.min(1, dt * ((f & 1) ? 6 : 7)), ox = p.x, oz = p.z; p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.z += (z - p.z) * k; p.r += Math.atan2(Math.sin(r - p.r), Math.cos(r - p.r)) * k;
      const D = Math.hypot(p.x - pos.x, p.z - pos.z); p.g.visible = p.seen && !away && D < 260; if (!p.g.visible) continue; p.g.position.set(p.x, p.y, p.z); const v = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001), drive = f & 1, sw = drive ? 0 : Math.min(1, v / 5); p.w += dt * (v > 12 ? 14 : 9); const a = Math.sin(p.w) * 0.7 * sw; p.legs[0].rotation.x = a; p.legs[1].rotation.x = -a; p.arm.rotation.x = -a; let dy = Math.abs(Math.sin(p.w)) * 0.12 * sw, dr = 0;
      if (drive && !p.veh) { p.veh = G.vehicle(p.look[5], LOOK.top[p.look[2] % LOOK.top.length]); p.g.add(p.veh); } const kind = p.look[5]; if (p.veh) { p.veh.visible = !!drive; p.veh.rotation.y = p.r; } const seated = drive && !kind; animate(p, dt, nowS, [p.arm], (yy, rr) => { dy += yy; dr = rr; });
      for (const o of [p.body, p.arm, ...p.legs]) o.visible = !seated; const lift = drive ? 0.55 : 0, cr = Math.cos(p.r + dr), sr = Math.sin(p.r + dr); p.body.position.y = dy + lift; p.body.rotation.y = p.r + dr; p.arm.position.set(0.72 * cr, 2 + dy + lift, -0.72 * sr); p.arm.rotation.y = p.r + dr; p.arm.rotation.order = 'YXZ'; p.legs.forEach((l, i) => { const q = i ? 0.25 : -0.25; l.position.set(q * cr, 0.95 + dy + lift, -q * sr); l.rotation.order = 'YXZ'; l.rotation.y = p.r + dr; });
      if (p.tag) { p.tag.visible = D < 90; const s = Math.max(1, D / 26); p.tag.scale.set(5 * s, 0.94 * s, 1); }
    }
  }
  texts(); if (!TEST || true) connect(); window.__multi = { P, RACE, car, CP, ME, say, joinRace, goParty, openLive, get up() { return up; }, get id() { return myId; } };
  return { tick, tap, texts, onMap: (c, toM) => { for (const p of shown()) if (p.seen && !(p.t[4] & 4)) { c.fillStyle = FR[p.k] ? '#ff2d8f' : '#7e57c2'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(toM(p.x), toM(p.z), 5.5, 0, 7); c.fill(); c.stroke(); } } };
}
