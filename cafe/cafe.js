/* ================= ☕🎮 KAWAII GAME CAFÉ =================
   A small arcade inside KAWAII MALL: pick a game, play a few minutes, earn a few coins.
   Loaded only when a player opens the café, and borrows the city's renderer (the city sleeps meanwhile).
   Coins are capped per day so the café never breaks the 1 Lakh Race.
   Game 1: 🍬 BALL SMASH — throw candy balls at towers of cute toys (teddies, gifts, cupcakes, jelly jars). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as CANNON from './cannon-es.js';

const DAILY_CAP = 600;           // café coins per day (all café games together)
const SITE = 'kawaiimallcity.com';
const PAGE = '@kawaaii_mall';

/* ---------- Ball Smash level designs ----------
   Each picture is drawn with letters, bottom row last. '.' = empty.
   Every block must stand on a block below it (or on the board), so towers never fall on their own.
   t teddy • k pink bunny • m mint kitty • g pink gift • h heart gift • y yellow gift • b blue gift
   c cupcake • j jelly jar • s golden star (bonus) • e dark eye • p pink nose */
const DESIGNS = [
  { name: ['Teddy Wall', 'टेडी दीवार'], art: ['ttttt', 'gkgkg', 'ttttt', 'gkgkg'] },
  { name: ['Twin Towers', 'जुड़वाँ टावर'], art: ['ccc..jjj', 'yyy..bbb', 'ttt..ggg', 'yyy..bbb', 'ttt..ggg'] },
  { name: ['Bunny Face', 'बनी चेहरा'], art: ['.k...k.', '.k...k.', 'kkkkkkk', 'kekkkek', 'kkkpkkk', 'kkkkkkk'] },
  { name: ['Cupcake Pyramid', 'कपकेक पिरामिड'], art: ['...s...', '..ccc..', '.ggggg.', 'ttttttt'] },
  { name: ['Kitty Cat', 'किटी बिल्ली'], art: ['m.....m', 'mm...mm', 'mmmmmmm', 'memmmem', 'mmmpmmm', 'mmmmmmm'] },
  { name: ['Love Heart', 'दिल'], art: ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', 'thhhhht', 'tthhhtt', 'ttthttt'] },
  { name: ['Candy Castle', 'कैंडी किला'], art: ['j.j...j.j', 'jjj...jjj', 'ggg.s.ggg', 'ggggggggg', 'ttttttttt'] },
  { name: ['Jelly Wall', 'जेली दीवार'], art: ['jjjjjjjj', 'bbbbbbbb', 'jjjjjjjj', 'kkkkkkkk', 'jjjjjjjj', 'gggggggg', 'tttttttt'] },
  { name: ['Birthday Cake', 'बर्थडे केक'], art: ['...s...', '..ccc..', '.kkkkk.', 'jjjjjjj', 'hhhhhhh', 'ggggggg'] },
  { name: ['Rainbow Tower', 'रेनबो टावर'], art: ['.ss.', 'hhhh', 'yyyy', 'mmmm', 'bbbb', 'kkkk', 'jjjj', 'tttt'] },
];
const S = 0.8, PT = 1.2; // block size, board top height

export function createCafe(ctx) {
  const { renderer, T, ECON: E } = ctx;
  const el = id => document.getElementById(id);
  const fmt = n => Math.round(n).toLocaleString('en-IN');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const todayLeft = () => { if (E.cafeDay !== dayIST()) { E.cafeDay = dayIST(); E.cafeToday = 0; } return Math.max(0, DAILY_CAP - (E.cafeToday || 0)); };
  const me = () => (E.me || '').replace(/^@/, '');

  /* ---------- challenge from a friend's link ---------- */
  const q = new URLSearchParams(location.search);
  let CH = null; { const g = q.get('game'), lv = parseInt(q.get(g === 'ballsmash' ? 'lv' : 'sc'), 10); if ((g === 'ballsmash' || g === 'jellystack' || g === 'drift') && lv > 0 && lv < 10000) CH = { g, lv, by: (q.get('by') || '').replace(/[^\w.]/g, '').slice(0, 30) }; }

  /* ---------- UI ---------- */
  const css = document.createElement('style'); css.textContent = `
.cafeing .hud,.cafeing .sheet,.cafeing #loading,.cafeing #fade,.cafeing #rush{display:none!important}
#cafe{position:fixed;inset:0;z-index:61;display:none;font-family:'Baloo 2','Noto Sans Devanagari',system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden}
.cafeing #cafe{display:block}
#cafe button{font-family:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer}
#cHub{position:absolute;inset:0;overflow-y:auto;touch-action:pan-y;padding:calc(14px + env(safe-area-inset-top)) 14px 90px;background:radial-gradient(circle at 20% 10%,rgba(255,255,255,.55) 0 2px,transparent 3px) 0 0/34px 34px,linear-gradient(180deg,#ffb3d9 0%,#ffd6ec 40%,#d9c9ff 100%)}
#cHub .ctop{display:flex;justify-content:space-between;align-items:center;gap:8px}
.cpill{background:rgba(255,255,255,.92);color:#e0328a;font-weight:800;border-radius:999px;padding:7px 14px;font-size:15px;border:0;box-shadow:0 4px 0 #ffb3d9}
#cHub .clogo{text-align:center;font-weight:800;font-size:min(13vw,62px);line-height:.95;margin-top:14px;text-shadow:0 5px 0 #e0328a,0 14px 30px rgba(160,0,90,.35);animation:cbob 2.6s ease-in-out infinite}
#cHub .clogo small{display:block;font-size:.5em;color:#fff06a;letter-spacing:3px;text-shadow:0 3px 0 #ff7a00,0 8px 18px rgba(160,60,0,.35)}
#cHub .csub{text-align:center;font-weight:800;color:#a0136a;font-size:15px;margin:10px auto 4px;max-width:440px}
#cHub .cmeter{max-width:440px;margin:6px auto 14px;background:rgba(255,255,255,.7);border-radius:999px;height:12px;overflow:hidden}
#cHub .cmeter i{display:block;height:100%;background:linear-gradient(90deg,#ffd54a,#ff9f1a);border-radius:999px}
#cHub .cch{display:none;max-width:440px;margin:0 auto 12px;background:#fff06a;color:#7a3a00;font-weight:800;border-radius:16px;padding:8px 14px;text-align:center;box-shadow:0 4px 0 #e0b000}
.cgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:460px;margin:0 auto}
.ccard{position:relative;border:0;border-radius:24px;padding:12px 10px 12px;text-align:center;color:#3a1030;background:#fff;box-shadow:0 7px 0 rgba(160,0,90,.25),0 14px 26px rgba(160,0,90,.2);min-height:168px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;transition:transform .1s}
.ccard:active{transform:translateY(4px) scale(.98)}
.ccard .art{width:100%;height:84px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:46px;margin-bottom:6px;text-shadow:0 4px 8px rgba(0,0,0,.15)}
.ccard b{font-size:18px;line-height:1.1}
.ccard small{font-size:12.5px;color:#8a3a6a;font-weight:700;line-height:1.2;margin-top:2px}
.ccard .tag{position:absolute;top:-8px;right:-4px;font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px;background:#ff3d95;color:#fff;box-shadow:0 3px 0 #c2207a}
.ccard.soon{filter:saturate(.55)}
.ccard.soon .tag{background:#9b8cff;box-shadow:0 3px 0 #6c5ce7}
.cnote{text-align:center;color:#a0136a;font-weight:700;font-size:13px;margin:16px auto 0;max-width:420px}
#cGame{position:absolute;inset:0;display:none}
#cHudG{position:absolute;left:0;right:0;top:calc(10px + env(safe-area-inset-top));display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}
#cHudG .lv{font-weight:800;font-size:20px;background:rgba(255,255,255,.92);color:#e0328a;border-radius:999px;padding:3px 18px;box-shadow:0 4px 0 #ffb3d9}
#cHudG .lv small{color:#8a3a6a;font-size:13px;margin-left:6px}
#cHudG .bar{width:min(62vw,300px);height:14px;border-radius:999px;background:rgba(255,255,255,.75);overflow:hidden;box-shadow:inset 0 2px 4px rgba(0,0,0,.1)}
#cHudG .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff7dbb,#ff3d95);border-radius:999px;transition:width .25s}
#cBalls{position:absolute;right:12px;top:calc(10px + env(safe-area-inset-top));background:#ff3d95;color:#fff;font-weight:800;font-size:22px;border-radius:18px;padding:4px 12px;box-shadow:0 5px 0 #c2207a;text-align:center;line-height:1.05;pointer-events:none}
#cBalls small{display:block;font-size:11px;opacity:.9}
#cX{position:absolute;left:12px;top:calc(10px + env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#e0328a;font-size:20px;font-weight:800;box-shadow:0 4px 0 #ffb3d9}
#cBig{position:absolute;left:0;right:0;top:30%;text-align:center;font-weight:800;font-size:min(11vw,52px);pointer-events:none;text-shadow:0 4px 0 #e0328a,0 10px 24px rgba(160,0,90,.45);opacity:0}
#cBig.go{animation:cpop 1s ease-out forwards}
#cHand{position:absolute;left:50%;top:44%;transform:translateX(-50%);font-weight:800;font-size:22px;text-align:center;pointer-events:none;display:none;text-shadow:0 3px 0 #e0328a}
#cHand span{display:block;font-size:56px;animation:ctap 1s ease-in-out infinite}
#cEnd{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(255,95,168,.28);padding:16px}
#cEnd .card{background:#fff;color:#3a1030;border-radius:30px;padding:16px 20px 18px;width:min(90vw,370px);text-align:center;box-shadow:0 12px 0 #ffb3d9,0 26px 50px rgba(160,0,90,.4);animation:ccard .5s cubic-bezier(.2,1.5,.4,1)}
#cEnd .stars{font-size:46px;letter-spacing:6px;line-height:1.1}
#cEnd .stars span{display:inline-block;filter:grayscale(1) opacity(.25);transform:scale(.8)}
#cEnd .stars span.on{filter:none;animation:cstar .45s cubic-bezier(.2,1.8,.4,1) forwards}
#cEnd h3{margin:2px 0 0;font-size:24px;color:#e0328a;line-height:1.1}
#cEnd .num{font-weight:800;font-size:46px;line-height:1.05;color:#3a1030}
#cEnd .co{font-weight:800;font-size:18px;color:#b8860b;min-height:24px}
#cEnd .sub{font-size:13.5px;color:#8a3a6a;font-weight:700}
.cbtn{border:0;font-weight:800;border-radius:999px;color:#fff;background:linear-gradient(180deg,#ff7dbb,#ff3d95);box-shadow:0 6px 0 #c2207a,0 12px 24px rgba(160,0,90,.3);padding:11px 30px;font-size:22px;margin-top:12px}
.cbtn:active{transform:translateY(4px);box-shadow:0 2px 0 #c2207a}
.cbtn.ig{background:linear-gradient(45deg,#feda75,#fa7e1e 25%,#d62976 55%,#962fbf 80%,#4f5bd5);box-shadow:0 5px 0 #8a1f6e,0 10px 22px rgba(120,0,90,.3);font-size:16px;padding:10px 16px}
.cbtn.alt{background:#fff;color:#e0328a;box-shadow:0 5px 0 #ffb3d9,0 10px 22px rgba(160,0,90,.2);font-size:16px;padding:10px 16px;border:2px solid #ffd6ea}
.cbtn.gold{background:linear-gradient(180deg,#ffe066,#ffb300);color:#7a4a00;box-shadow:0 5px 0 #c98600;font-size:16px;padding:10px 18px}
#cEnd .row2{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
#cEnd .tip{font-size:12px;color:#8a3a6a;margin-top:8px;font-weight:700}
.clink{margin-top:12px;font-weight:800;font-size:17px;color:#fff;background:none;border:0;text-decoration:underline;text-shadow:0 2px 0 #e0328a}
#pgCafe{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(6px + env(safe-area-inset-bottom));width:320px;max-width:96vw;min-height:50px;display:none;justify-content:center;z-index:3}
#cToast{position:absolute;left:50%;bottom:calc(70px + env(safe-area-inset-bottom));transform:translateX(-50%);background:rgba(58,16,48,.9);color:#fff;font-weight:700;padding:9px 16px;border-radius:16px;font-size:14px;max-width:90vw;text-align:center;opacity:0;transition:opacity .3s;pointer-events:none;z-index:4}
#cPic{position:absolute;inset:0;z-index:5;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(58,16,48,.92);padding:14px;touch-action:auto;-webkit-user-select:auto;user-select:auto}
#cPic img{max-height:62vh;max-width:88vw;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.4);-webkit-touch-callout:default;pointer-events:auto}
#cPic p{color:#fff;font-weight:800;text-align:center;font-size:17px;margin:12px 6px 4px;line-height:1.3}
#cPic small{color:#ffd6ea;font-weight:700;text-align:center;font-size:13px}
@keyframes cbob{50%{transform:translateY(-6px)}}
@keyframes cpop{0%{opacity:0;transform:scale(.4)}20%{opacity:1;transform:scale(1.15)}35%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}
@keyframes ctap{50%{transform:translateY(12px) scale(.9)}}
@keyframes ccard{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes cstar{0%{transform:scale(.3)}100%{transform:scale(1)}}`;
  document.head.appendChild(css);

  const ui = document.createElement('div'); ui.id = 'cafe'; ui.innerHTML = `
<div id="cHub"><div class="ctop"><button class="cpill" id="cBack"></button><div class="cpill" id="cWal"></div></div>
<div class="clogo">KAWAII<small>GAME CAFÉ</small></div><div class="csub" id="cSub"></div><div class="cmeter"><i id="cMeter"></i></div>
<div class="cch" id="cCh"></div><div class="cgrid" id="cGrid"></div><div class="cnote" id="cNote"></div></div>
<div id="cGame"><div id="cHudG"><div class="lv" id="cLv"></div><div class="bar"><i id="cBar"></i></div></div><div id="cBalls"></div><button id="cX">✕</button>
<div id="cBig"></div><div id="cHand"><span>👆</span><b id="cHandT"></b></div>
<div id="cEnd"><div class="card"><div class="stars" id="cStars"><span>⭐</span><span>⭐</span><span>⭐</span></div><h3 id="cEt"></h3><div class="num" id="cNum"></div><div class="sub" id="cEs"></div><div class="co" id="cCo"></div>
<button class="cbtn" id="cMain"></button><div class="row2"><button class="cbtn gold" id="cMore"></button></div>
<div class="row2"><button class="cbtn ig" id="cStory"></button><button class="cbtn alt" id="cDare"></button></div><div class="tip" id="cTip"></div></div>
<button class="clink" id="cMenu"></button></div></div>
<div id="pgCafe"></div><div id="cToast"></div><div id="cPic"><img id="cPicImg" alt="Kawaii Ball Smash"><p id="cPicT"></p><small id="cPicS"></small><button class="cbtn ig" id="cPicChrome"></button><a class="cbtn alt" id="cPicDl" style="text-decoration:none"></a><button class="clink" id="cPicX"></button></div>`;
  document.body.appendChild(ui);
  let toastT = 0; const toast = t => { const x = el('cToast'); x.textContent = t; x.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => x.style.opacity = 0, 2600); };

  /* ---------- sound (own tiny synth on the city's audio context) ---------- */
  const A = () => { try { ctx.initSound && ctx.initSound(); } catch (e) { } const s = ctx.SND; return s && s.on && s.ctx && s.ctx.state === 'running' ? s : null; };
  function beep(f0, f1, dur, type = 'sine', vol = 0.2, delay = 0) {
    const s = A(); if (!s) return; const c = s.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(s.master || c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, vol = 0.25) {
    const s = A(); if (!s) return; const c = s.ctx, t = c.currentTime, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); src.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(s.master || c.destination); src.start(t);
  }
  const sThrow = () => { beep(260, 620, 0.16, 'triangle', 0.12); noise(0.12, 2500, 0.08); };
  const sHit = v => { noise(0.1, 600 + v * 60, Math.min(0.35, 0.06 + v * 0.02)); };
  const sPop = n => beep(520 * Math.pow(2, Math.min(n, 12) / 12), 1400, 0.14, 'sine', 0.14);
  const sWin = () => [0, 4, 7, 12].forEach((k, i) => beep(523 * Math.pow(2, k / 12), 0, 0.3, 'triangle', 0.16, i * 0.11));
  const sLose = () => [7, 4, 0].forEach((k, i) => beep(392 * Math.pow(2, k / 12), 0, 0.3, 'triangle', 0.12, i * 0.14));
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };

  /* ---------- textures ---------- */
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  function cuteFace(g, w, h, o = {}) {
    const cx = w / 2, cy = h * (o.y || 0.56);
    if (o.muzzle) { g.fillStyle = o.muzzle; g.beginPath(); g.ellipse(cx, cy + h * 0.1, w * 0.22, h * 0.15, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#2b1426'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * w * 0.2, cy - h * 0.04, w * 0.065, h * 0.085, 0, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * w * 0.2 + w * 0.02, cy - h * 0.07, w * 0.025, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,90,150,.55)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * w * 0.31, cy + h * 0.07, w * 0.07, h * 0.045, 0, 0, Math.PI * 2); g.fill(); }
    if (o.nose) { g.fillStyle = o.nose; g.beginPath(); g.ellipse(cx, cy + h * 0.05, w * 0.045, h * 0.035, 0, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#2b1426'; g.lineWidth = w * 0.022; g.lineCap = 'round'; g.beginPath(); g.arc(cx - w * 0.035, cy + h * 0.09, w * 0.035, 0.1 * Math.PI, 0.9 * Math.PI); g.arc(cx + w * 0.035, cy + h * 0.09, w * 0.035, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
  }
  const D = 256;
  const decals = {
    t: canvasTex(D, D, (g, w, h) => { g.fillStyle = '#a8673b'; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * w * 0.33, h * 0.16, w * 0.12, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#f3b5c8'; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * w * 0.33, h * 0.16, w * 0.06, 0, Math.PI * 2); g.fill(); } cuteFace(g, w, h, { muzzle: '#f2d2a9', nose: '#4a2410' }); }),
    k: canvasTex(D, D, (g, w, h) => cuteFace(g, w, h, { nose: '#ff6fa8' })),
    m: canvasTex(D, D, (g, w, h) => { cuteFace(g, w, h, { nose: '#ff8fb8' }); g.strokeStyle = '#3a8f74'; g.lineWidth = 5; for (const s of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * w * 0.12, h * 0.64 + k * 6); g.lineTo(w / 2 + s * w * 0.42, h * 0.6 + k * 16); g.stroke(); } }),
    g: canvasTex(D, D, (g, w, h) => { g.fillStyle = '#fff6b0'; g.fillRect(w * 0.43, 0, w * 0.14, h); g.fillRect(0, h * 0.43, w, h * 0.14); g.fillStyle = '#ffe14d'; g.beginPath(); g.ellipse(w * 0.36, h * 0.42, w * 0.12, h * 0.08, -0.5, 0, Math.PI * 2); g.ellipse(w * 0.64, h * 0.42, w * 0.12, h * 0.08, 0.5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(w / 2, h / 2, w * 0.06, 0, Math.PI * 2); g.fill(); }),
    h: canvasTex(D, D, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); const x = w / 2, y = h * 0.36, r = w * 0.17; g.moveTo(x, y + r * 2.1); g.bezierCurveTo(x - r * 2.6, y + r * 0.6, x - r * 1.3, y - r * 1.3, x, y); g.bezierCurveTo(x + r * 1.3, y - r * 1.3, x + r * 2.6, y + r * 0.6, x, y + r * 2.1); g.fill(); }),
    s: canvasTex(D, D, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? w * 0.17 : w * 0.38; g.lineTo(w / 2 + Math.cos(a) * r, h * 0.53 + Math.sin(a) * r); } g.closePath(); g.fill(); cuteFace(g, w, h, { y: 0.6 }); }),
    j: canvasTex(D, D, (g, w, h) => cuteFace(g, w, h, { y: 0.6 })),
    c: canvasTex(D, D, (g, w, h) => { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 10; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w * (0.1 + i * 0.16), 0); g.lineTo(w * (0.1 + i * 0.16), h); g.stroke(); } }),
  };
  decals.y = decals.g; decals.b = decals.g;
  const COLORS = { t: '#c98b5a', k: '#ffb3d1', m: '#8fe3c3', g: '#ff6fb0', h: '#ff4f7b', y: '#ffd34d', b: '#7fc8ff', c: '#ff9ec7', j: '#b79bff', s: '#ffc21a', e: '#3a2140', p: '#ff6fa8' };
  const candyTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff4f9e'; g.lineWidth = 14; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 22, 0); g.lineTo(i * 22 + 70, h); g.stroke(); } });
  const starTex = canvasTex(64, 64, (g, w, h) => { const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32); grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.3, 'rgba(255,240,150,.9)'); grd.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = grd; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 31; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.closePath(); g.fill(); });

  /* ================= BALL SMASH ================= */
  let built = false, scene, cam, world, board, boardBody, pole, cannon, barrel, raf = 0, lastT = 0, t = 0;
  let blocks = [], balls = [], sparks = [], level = 1, ballsLeft = 0, ballsStart = 0, total = 0, off = 0, phase = 'off', lastShot = -9, idleT = 0, score = 0, recent = [], chain = 0, endT = 0, won = false, gotCoins = 0, extraUsed = false, shake = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hitP = new THREE.Vector3(), muzzle = new THREE.Vector3(), tmp = new THREE.Vector3();
  const geo = {}, mats = {};

  function build() {
    built = true;
    scene = new THREE.Scene();
    scene.background = canvasTex(4, 256, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#8fd8ff'); grd.addColorStop(0.55, '#d8f0ff'); grd.addColorStop(0.75, '#ffe3f1'); grd.addColorStop(1, '#ffc9e3'); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
    scene.fog = new THREE.Fog(0xffe3f1, 40, 90);
    cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffc2e0, 1.25));
    const sun = new THREE.DirectionalLight(0xfff4e8, 1.7); sun.position.set(6, 14, 10); scene.add(sun);
    if (renderer.shadowMap.enabled) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -4, near: 1, far: 40 }); sun.shadow.bias = -0.0008; }
    // candy floor with polka dots
    const floorTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffd3e8'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9f4'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 12, 0, Math.PI * 2); g.fill(); } });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(30, 30);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    // decor: lollipop trees, clouds, a café sign
    const stick = new THREE.CylinderGeometry(0.12, 0.12, 4, 8), pop = new THREE.SphereGeometry(1.2, 20, 14);
    [['#ff6fb0', -11, -8], ['#7fc8ff', 12, -9], ['#ffd34d', -16, -16], ['#8fe3c3', 17, -15], ['#b79bff', -7, -20], ['#ff9ec7', 8, -22]].forEach(([c, x, z]) => {
      const s = new THREE.Mesh(stick, new THREE.MeshStandardMaterial({ color: '#fff' })); s.position.set(x, 2, z); scene.add(s);
      const p = new THREE.Mesh(pop, new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); p.position.set(x, 4.6, z); p.scale.z = 0.45; scene.add(p);
    });
    const cloudM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 }), cs = new THREE.SphereGeometry(1, 14, 10);
    [[-14, 17, -40], [10, 20, -45], [26, 15, -48], [-30, 13, -45]].forEach(([x, y, z]) => { for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(cs, cloudM); m.position.set(x + i * 2.2 - 3, y + (i % 2) * 0.8, z); m.scale.setScalar(2 + (i % 2)); scene.add(m); } });
    // the board the toys stand on
    board = new THREE.Mesh(new RoundedBoxGeometry(1, 0.3, 1, 3, 0.1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); board.castShadow = board.receiveShadow = true; scene.add(board);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1.01), new THREE.MeshStandardMaterial({ color: '#ff6fb0' })); stripe.position.y = -0.02; stripe.scale.set(1.01, 1, 1); board.add(stripe);
    pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, PT - 0.3, 14), new THREE.MeshStandardMaterial({ color: '#ff9ec7' })); pole.position.y = (PT - 0.3) / 2; pole.castShadow = true; scene.add(pole);
    // cute cannon
    cannon = new THREE.Group(); cannon.scale.setScalar(0.72); scene.add(cannon);
    const cBody = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14), new THREE.MeshStandardMaterial({ color: '#ff6fb0', roughness: 0.35 })); cBody.scale.y = 0.8; cannon.add(cBody);
    barrel = new THREE.Group(); barrel.position.y = 0.25; cannon.add(barrel);
    const bTube = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1.7, 18, 1, true), new THREE.MeshStandardMaterial({ color: '#7fc8ff', roughness: 0.35, side: THREE.DoubleSide })); bTube.rotation.x = -Math.PI / 2; bTube.position.z = -0.75; barrel.add(bTube);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 10, 24), new THREE.MeshStandardMaterial({ color: '#ffd34d' })); rim.position.z = -1.6; barrel.add(rim);
    const wheel = new THREE.TorusGeometry(0.35, 0.13, 10, 20), wm = new THREE.MeshStandardMaterial({ color: '#ffd34d' }); for (const s of [-1, 1]) { const w = new THREE.Mesh(wheel, wm); w.rotation.y = Math.PI / 2; w.position.set(s * 0.8, -0.3, 0.1); cannon.add(w); }
    // shared toy geometries and materials
    geo.box = new RoundedBoxGeometry(S * 0.98, S * 0.98, S * 0.98, 3, 0.11); geo.decal = new THREE.PlaneGeometry(S * 0.9, S * 0.9);
    geo.cup = new THREE.CylinderGeometry(S * 0.44, S * 0.34, S * 0.5, 18); geo.frost = new THREE.SphereGeometry(S * 0.46, 18, 12); geo.cherry = new THREE.SphereGeometry(S * 0.11, 10, 8);
    geo.jar = new THREE.CylinderGeometry(S * 0.44, S * 0.44, S * 0.8, 20); geo.lid = new THREE.CylinderGeometry(S * 0.47, S * 0.47, S * 0.16, 20);
    geo.ball = new THREE.SphereGeometry(0.42, 22, 16);
    for (const k in COLORS) mats[k] = new THREE.MeshStandardMaterial({ color: COLORS[k], roughness: 0.45 });
    mats.s.metalness = 0.3; mats.s.emissive = new THREE.Color('#ff9900'); mats.s.emissiveIntensity = 0.25;
    mats.jar = new THREE.MeshStandardMaterial({ color: COLORS.j, roughness: 0.15, transparent: true, opacity: 0.85 }); mats.lid = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
    mats.frost = new THREE.MeshStandardMaterial({ color: '#fff3f8', roughness: 0.6 }); mats.cherry = new THREE.MeshStandardMaterial({ color: '#ff2a55', roughness: 0.25 });
    for (const k in decals) mats['d' + k] = new THREE.MeshBasicMaterial({ map: decals[k], transparent: true, depthWrite: false });
    mats.balls = ['#ff4f9e', '#4fb6ff', '#ffb31a', '#8a6bff', '#2ec99a'].map(c => new THREE.MeshStandardMaterial({ map: candyTex, color: c, roughness: 0.25 }));
    for (let i = 0; i < 40; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); sp.visible = false; scene.add(sp); sparks.push({ sp, v: new THREE.Vector3(), life: 0 }); }
    // physics
    world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0), allowSleep: true });
    world.broadphase = new CANNON.SAPBroadphase(world); world.solver.iterations = 12; world.defaultContactMaterial.friction = 0.45; world.defaultContactMaterial.restitution = 0.08;
    const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(ground);
    boardBody = new CANNON.Body({ mass: 0 }); world.addBody(boardBody);
  }

  function toyMesh(k) {
    const g = new THREE.Group();
    if (k === 'c') { const cup = new THREE.Mesh(geo.cup, mats.c); cup.position.y = -S * 0.22; const fr = new THREE.Mesh(geo.frost, mats.frost); fr.scale.y = 0.7; fr.position.y = S * 0.1; const ch = new THREE.Mesh(geo.cherry, mats.cherry); ch.position.y = S * 0.42; g.add(cup, fr, ch); [cup, fr].forEach(m => m.castShadow = true); const d = new THREE.Mesh(geo.decal, mats.dj); d.scale.set(0.8, 0.8, 1); d.position.set(0, -S * 0.12, S * 0.45); g.add(d); return g; }
    if (k === 'j') { const jar = new THREE.Mesh(geo.jar, mats.jar); jar.position.y = -S * 0.06; const lid = new THREE.Mesh(geo.lid, mats.lid); lid.position.y = S * 0.38; jar.castShadow = true; g.add(jar, lid); const d = new THREE.Mesh(geo.decal, mats.dj); d.scale.set(0.85, 0.85, 1); d.position.set(0, -S * 0.06, S * 0.445); g.add(d); return g; }
    const b = new THREE.Mesh(geo.box, mats[k]); b.castShadow = true; b.receiveShadow = true; g.add(b);
    if (decals[k]) { const d = new THREE.Mesh(geo.decal, mats['d' + k]); d.position.z = S * 0.495; g.add(d); if ('gyb'.includes(k)) { const d2 = d.clone(); d2.rotation.x = -Math.PI / 2; d2.position.set(0, S * 0.495, 0); g.add(d2); } }
    return g;
  }

  function clearLevel() {
    for (const b of blocks) { scene.remove(b.mesh); world.removeBody(b.body); }
    for (const b of balls) { scene.remove(b.mesh); world.removeBody(b.body); }
    blocks = []; balls = [];
  }
  function design(n) { const d = DESIGNS[(n - 1) % DESIGNS.length], layers = 1 + Math.floor((n - 1) / DESIGNS.length); return { d, layers: Math.min(layers, 3) }; }
  function setupLevel(n) {
    level = n; clearLevel();
    const { d, layers } = design(n), rows = d.art.length, cols = Math.max(...d.art.map(r => r.length));
    const W = cols * S + 0.7, Dp = layers * S + 0.7;
    board.scale.set(W, 1, Dp); board.position.set(0, PT - 0.15, 0); pole.scale.set(Math.max(1, W / 5), 1, Math.max(1, W / 5));
    boardBody.shapes.length = 0; boardBody.shapeOffsets.length = 0; boardBody.shapeOrientations.length = 0; boardBody.addShape(new CANNON.Box(new CANNON.Vec3(W / 2, 0.15, Dp / 2))); boardBody.position.set(0, PT - 0.15, 0); boardBody.aabbNeedsUpdate = true; boardBody.updateBoundingRadius();
    const half = new CANNON.Vec3(S / 2 * 0.999, S / 2 * 0.999, S / 2 * 0.999);
    for (let li = 0; li < layers; li++) for (let r = 0; r < rows; r++) {
      const line = d.art[r], row = rows - 1 - r;
      for (let c = 0; c < line.length; c++) {
        const k = line[c]; if (k === '.') continue;
        const x = (c - (cols - 1) / 2) * S, y = PT + S / 2 + row * S, z = (li - (layers - 1) / 2) * S;
        const body = new CANNON.Body({ mass: k === 's' ? 0.8 : 1, shape: new CANNON.Box(half), position: new CANNON.Vec3(x, y, z), allowSleep: true, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.35, linearDamping: 0.04, angularDamping: 0.08 });
        world.addBody(body); body.sleep();
        const mesh = toyMesh(k); mesh.position.set(x, y, z); scene.add(mesh);
        blocks.push({ k, body, mesh, off: false });
      }
    }
    total = blocks.length; off = 0; score = 0; chain = 0; recent = []; extraUsed = false; won = false; idleT = 0;
    ballsStart = ballsLeft = Math.max(8, Math.min(32, Math.round(total * 0.3) + 5)) + (n <= 3 ? 3 : 0);
    fitCamera(cols * S, rows * S);
    hud(); el('cLv').innerHTML = T('LEVEL ', 'लेवल ') + n + '<small>' + T(d.name[0], d.name[1]) + '</small>';
  }
  function fitCamera(w, h) {
    const portrait = innerHeight > innerWidth; cam.aspect = innerWidth / innerHeight; cam.fov = portrait ? 62 : 46; cam.updateProjectionMatrix();
    const vf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), hf = vf * cam.aspect, cy = PT + h / 2;
    const dist = Math.max(portrait ? 9 : 11, (h / 2 + 2.6) / vf, (w / 2 + 0.6) / hf);
    cam.position.set(0, cy + 0.9, dist); cam.lookAt(0, cy - (portrait ? 1.5 : 0.9), 0); cam.updateMatrixWorld();
    // cannon sits low in the picture, between the player and the tower
    ndc.set(0, portrait ? -0.66 : -0.62); ray.setFromCamera(ndc, cam); const depth = dist * 0.42; cannon.position.copy(ray.ray.at(depth, new THREE.Vector3())); cannon.scale.setScalar((portrait ? 0.085 : 0.07) * depth);
    cannon.position.x = 0; barrel.rotation.set(0.35, 0, 0);
  }
  function hud() {
    el('cBalls').innerHTML = '🍬 ' + ballsLeft + '<small>' + T('BALLS', 'बॉल') + '</small>';
    el('cBar').style.width = (total ? 100 * off / total : 0) + '%';
  }
  function big(txt) { const b = el('cBig'); b.textContent = txt; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }

  function throwAt(clientX, clientY) {
    if (phase !== 'play' || ballsLeft <= 0 || t - lastShot < 0.28) return;
    ndc.set(clientX / innerWidth * 2 - 1, -(clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(zPlane, hitP)) return; hitP.y = Math.max(hitP.y, PT + 0.25);
    lastShot = t; ballsLeft--; hud(); el('cHand').style.display = 'none';
    barrel.getWorldPosition(muzzle); tmp.copy(hitP).sub(muzzle).normalize(); muzzle.addScaledVector(tmp, 1.6);
    const d = hitP.clone().sub(muzzle), speed = 30, tt = d.length() / speed, v = d.divideScalar(tt); v.y += 0.5 * 22 * tt;
    const body = new CANNON.Body({ mass: 4, shape: new CANNON.Sphere(0.42), position: new CANNON.Vec3(muzzle.x, muzzle.y, muzzle.z), velocity: new CANNON.Vec3(v.x, v.y, v.z), linearDamping: 0.01, allowSleep: false });
    body.addEventListener('collide', e => { if (body.firstHit || e.body === boardBody) return; if (e.body.mass > 0) { body.firstHit = true; for (const b of blocks) b.body.wakeUp(); const s = Math.abs(e.contact.getImpactVelocityAlongNormal()); sHit(s); shake = Math.min(0.35, s * 0.012); buzz(12); } });
    world.addBody(body); const mesh = new THREE.Mesh(geo.ball, mats.balls[ballsLeft % mats.balls.length]); mesh.castShadow = true; scene.add(mesh);
    balls.push({ body, mesh, age: 0 }); if (balls.length > 7) { const o = balls.shift(); scene.remove(o.mesh); world.removeBody(o.body); }
    sThrow(); idleT = 0;
    // aim the barrel
    const lp = cannon.worldToLocal(hitP.clone()); barrel.rotation.set(Math.atan2(lp.y - 0.25, Math.hypot(lp.x, lp.z)) * 0.8, Math.atan2(-lp.x, -lp.z), 0);
  }

  function spark(p, n = 8) { for (let i = 0; i < n; i++) { const s = sparks.find(q => q.life <= 0); if (!s) return; s.life = rnd(0.5, 0.9); s.sp.position.copy(p); s.v.set(rnd(-4, 4), rnd(3, 8), rnd(-2, 3)); s.sp.visible = true; s.sp.scale.setScalar(rnd(0.4, 0.8)); } }

  function frameB(now) {
    if (phase === 'off') return; raf = requestAnimationFrame(frameB);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += dt;
    if (phase === 'play' || phase === 'end') world.step(1 / 60, dt, 4);
    // wake toys whose support was knocked away (sleeping bodies don't notice on their own)
    for (const a of blocks) { const ab = a.body; if (ab.sleepState !== 0 || ab.velocity.lengthSquared() < 0.5) continue; for (const b of blocks) { const bb = b.body; if (bb.sleepState !== 2) continue; const dy = bb.position.y - ab.position.y; if (dy > 0 && dy < S * 1.7 && Math.abs(bb.position.x - ab.position.x) < S * 1.15 && Math.abs(bb.position.z - ab.position.z) < S * 1.15) bb.wakeUp(); } }
    for (const b of blocks) {
      b.mesh.position.copy(b.body.position); b.mesh.quaternion.copy(b.body.quaternion);
      if (!b.off && b.body.position.y < PT - 0.35) {
        b.off = true; off++; chain++; recent.push(t); const pts = b.k === 's' ? 500 : 100; score += pts * Math.min(4, 1 + Math.floor(chain / 4)); spark(b.mesh.position, b.k === 's' ? 14 : 6); sPop(chain); if (b.k === 's') { big('⭐ +500!'); buzz(30); } hud();
      }
    }
    recent = recent.filter(x => t - x < 1.4); if (recent.length >= 6 && phase === 'play') { big(T('SUPER SMASH! 💥', 'सुपर स्मैश! 💥')); recent = []; }
    for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; b.age += dt; b.mesh.position.copy(b.body.position); b.mesh.quaternion.copy(b.body.quaternion); if (b.body.position.y < -3 || b.age > 7) { scene.remove(b.mesh); world.removeBody(b.body); balls.splice(i, 1); } }
    for (const s of sparks) if (s.life > 0) { s.life -= dt; s.v.y -= 14 * dt; s.sp.position.addScaledVector(s.v, dt); s.sp.material.opacity = Math.min(1, s.life * 2); s.sp.material.rotation += dt * 4; if (s.life <= 0) s.sp.visible = false; }
    // win / lose
    if (phase === 'play') {
      const moving = blocks.some(b => !b.off && b.body.sleepState === 0 && b.body.velocity.lengthSquared() > 0.3) || balls.some(b => b.age < 1.6);
      if (off >= total) { endT += dt; if (endT > 0.5) finish(true); }
      else if (ballsLeft <= 0) { idleT += moving ? 0 : dt; if (idleT > 1.1 || t - lastShot > 6) finish(false); }
      if (!moving && t - lastShot > 1.6) chain = 0;
    }
    // camera, cannon bob
    shake *= Math.pow(0.02, dt); cam.position.x = (Math.random() - 0.5) * shake;
    cannon.children[0].scale.y = 0.8 - Math.max(0, 0.12 - (t - lastShot)) * 1.2;
    renderer.render(scene, cam);
  }

  function finish(win) {
    phase = 'end'; won = win; endT = 0;
    const used = ballsStart - ballsLeft, stars = win ? (used <= ballsStart * 0.5 ? 3 : used <= ballsStart * 0.75 ? 2 : 1) : 0;
    if (win) { score += ballsLeft * 300; E.bsLevel = Math.max(E.bsLevel || 1, level + 1); sWin(); buzz([40, 30, 80]); for (let i = 0; i < 5; i++) setTimeout(() => spark(new THREE.Vector3(rnd(-3, 3), PT + rnd(2, 6), 0), 10), i * 160); }
    else sLose();
    E.bsBest = Math.max(E.bsBest || 0, win ? level : 0); E.bsPlays = (E.bsPlays || 0) + 1;
    gotCoins = 0; const left = todayLeft();
    if (win) { gotCoins = Math.min(left, Math.min(60, 10 + level * 3 + stars * 5)); if (gotCoins > 0) { E.cafeToday = (E.cafeToday || 0) + gotCoins; ctx.earn(gotCoins); } else ctx.saveEcon && ctx.saveEcon(true); try { ctx.missionTick && ctx.missionTick('cafe'); } catch (e) { } }
    else ctx.saveEcon && ctx.saveEcon(true);
    setTimeout(() => showEnd(stars), win ? 900 : 300);
  }
  function showEnd(stars) {
    if (phase !== 'end') return;
    el('cEnd').style.display = 'flex';
    [...el('cStars').children].forEach((s, i) => { s.classList.remove('on'); if (i < stars) setTimeout(() => { s.classList.add('on'); beep(660 * Math.pow(2, i * 4 / 12), 0, 0.2, 'triangle', 0.14); }, 300 + i * 250); });
    el('cStars').style.display = won ? '' : 'none';
    el('cEt').textContent = won ? T('LEVEL ' + level + ' CLEARED! 🎉', 'लेवल ' + level + ' पूरा! 🎉') : T('Out of candy balls! 🍬', 'कैंडी बॉल ख़त्म! 🍬');
    el('cNum').textContent = won ? fmt(score) : Math.round(100 * off / total) + '%';
    el('cEs').textContent = won ? T('score', 'स्कोर') : T(`smashed ${off} of ${total} toys`, `${total} में से ${off} खिलौने गिराए`);
    const beat = won && CH && CH.g === 'ballsmash' && level > CH.lv ? T(' • You beat ', ' • आपने हराया ') + (CH.by ? '@' + CH.by : T('your friend', 'दोस्त को')) + '! 🏆' : '';
    el('cCo').textContent = won ? (gotCoins > 0 ? '🪙 +' + gotCoins + T(' coins', ' कॉइन') : T('☕ Today’s café coins done — play for fun!', '☕ आज के कैफ़े कॉइन पूरे — मज़े के लिए खेलो!')) + beat : '';
    el('cMain').textContent = won ? T('▶ NEXT LEVEL', '▶ अगला लेवल') : T('↻ TRY AGAIN', '↻ फिर से');
    el('cMore').style.display = !won && !extraUsed ? '' : 'none'; el('cMore').textContent = T('🎬 +5 balls & keep going', '🎬 +5 बॉल, खेल जारी');
    el('cStory').textContent = T('📸 Instagram Story', '📸 Instagram स्टोरी'); el('cDare').textContent = T('🏆 Challenge a friend', '🏆 दोस्त को चैलेंज');
    el('cTip').textContent = T('Story tip: add a 🔗 Link sticker with ' + SITE, 'स्टोरी टिप: 🔗 Link स्टिकर में ' + SITE + ' डालो');
    el('cMenu').textContent = T('☕ Café menu', '☕ कैफ़े मेन्यू');
    try { ctx.afterBreak && ctx.afterBreak(); } catch (e) { }
  }

  function startLevel(n) {
    el('cEnd').style.display = 'none'; setupLevel(n); phase = 'play'; lastShot = -9; t = 0; endT = 0;
    el('cHand').style.display = (E.bsPlays || 0) === 0 && n === 1 ? 'block' : 'none'; el('cHandT').textContent = T('Tap the toys to throw!', 'खिलौनों पर टैप करो!');
    big(T('SMASH! 🍬', 'स्मैश! 🍬'));
  }
  function playBallSmash(n) {
    stopAll(); cur = 'bs'; el('cBar').parentNode.style.display = ''; if (!built) build(); showScreen('game'); lastT = performance.now(); cancelAnimationFrame(raf); phase = 'play';
    startLevel(n || E.bsLevel || 1); raf = requestAnimationFrame(frameB);
  }

  /* ================= 🍮 JELLY STACK =================
     Cake and jelly layers slide in; tap to drop. Whatever hangs over the edge gets sliced off and falls.
     Land it perfectly and the layer wobbles happily; 3 perfects in a row make the tower wider again. */
  const SK = { built: false, scene: null, cam: null, layers: [], bits: [], cur: null, axis: 'x', dir: 1, speed: 3.2, hgt: 0.55, n: 0, combo: 0, best: 0, phase: 'off', camY: 0, raf: 0, t: 0, over: false, coins: 0, wob: [] };
  const STACK_COLS = ['#ff8fc1', '#ffb36b', '#ffe066', '#8fe3c3', '#7fc8ff', '#b79bff', '#ff9ec7', '#ffd1e8'];
  let cur = 'bs';
  function stackBuild() {
    SK.built = true; const s = SK.scene = new THREE.Scene();
    s.background = canvasTex(4, 256, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#b7a2ff'); grd.addColorStop(0.5, '#ffc9e3'); grd.addColorStop(1, '#ffe9d1'); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
    SK.cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 300);
    s.add(new THREE.HemisphereLight(0xffffff, 0xffc2e0, 1.3)); const sun = new THREE.DirectionalLight(0xfff4e8, 1.5); sun.position.set(-6, 12, 9); s.add(sun); SK.sun = sun; s.add(sun.target);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.2, 0.3, 48), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })); plate.position.y = -0.15 - 2.2; s.add(plate);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 6, 24), new THREE.MeshStandardMaterial({ color: '#ff9ec7', roughness: 0.4 })); stand.position.y = -5.5; s.add(stand);
    SK.geo = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);
    SK.face = new THREE.MeshBasicMaterial({ map: decals.j, transparent: true, depthWrite: false }); SK.faceG = new THREE.PlaneGeometry(1, 1);
    SK.sprinkle = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.03, 0.12, 2, 6), new THREE.MeshStandardMaterial({ color: '#ffffff' }), 600); SK.sprinkle.count = 0; s.add(SK.sprinkle); SK.spN = 0;
    for (let i = 0; i < 30; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); sp.visible = false; s.add(sp); SK.bits.push({ sp, v: new THREE.Vector3(), life: 0, star: true }); }
  }
  const layerMat = i => { const c = new THREE.Color(STACK_COLS[i % STACK_COLS.length]); return new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, emissive: c, emissiveIntensity: 0.06 }); };
  function slab(w, d, y, i) {
    const m = new THREE.Mesh(SK.geo, layerMat(i)); m.scale.set(w, SK.hgt, d); m.position.y = y; SK.scene.add(m);
    const f = new THREE.Mesh(SK.faceG, SK.face); f.position.z = 0.501; m.add(f); m.userData.face = f; fixFace(m); return m;
  }
  function fixFace(m) { const f = m.userData.face; if (!f) return; f.scale.set(1.1 / m.scale.x, 1.1, 1); f.visible = m.scale.x > 1.1; }
  function stackReset() {
    for (const l of SK.layers) SK.scene.remove(l.m); for (const b of SK.bits) if (!b.star) SK.scene.remove(b.sp); SK.bits = SK.bits.filter(b => b.star);
    SK.layers = []; SK.n = 0; SK.combo = 0; SK.speed = 3.2; SK.over = false; SK.camY = 0; SK.spN = 0; SK.sprinkle.count = 0; SK.wob = [];
    // a big cake base: 4 fixed layers
    for (let i = 0; i < 4; i++) { const m = slab(3, 3, -2.2 + SK.hgt / 2 + i * SK.hgt, i + 4); if (i < 3) m.userData.face.visible = false; SK.layers.push({ m, x: 0, z: 0, w: 3, d: 3, y: m.position.y }); }
    SK.top = SK.layers[SK.layers.length - 1]; spawnLayer();
  }
  function spawnLayer() {
    const p = SK.top, y = p.y + SK.hgt; SK.axis = SK.n % 2 ? 'z' : 'x'; SK.dir = 1;
    const m = slab(p.w, p.d, y, SK.n);
    const L = { m, x: p.x, z: p.z, w: p.w, d: p.d, y }; if (SK.axis === "x") L.x = p.x - 3.9; else L.z = p.z - 3.9; m.position.set(L.x, y, L.z); SK.cur = L;
  }
  function stackDrop() {
    if (SK.phase !== 'play' || !SK.cur) return; const c = SK.cur, p = SK.top, ax = SK.axis, size = ax === 'x' ? 'w' : 'd';
    el('cHand').style.display = 'none';
    let delta = c[ax] - p[ax]; const over = Math.abs(delta), keep = c[size] - over;
    if (keep <= 0.02) { // missed completely: it tumbles off
      fallBit(c.m, ax, Math.sign(delta) || 1); SK.cur = null; return stackOver();
    }
    if (over < 0.12) { // PERFECT
      c[ax] = p[ax]; SK.combo++; sPop(Math.min(12, SK.combo * 2)); buzz(15); sparkRing(c);
      if (SK.combo >= 3) { c[size] = Math.min(3, c[size] + 0.25); }
      big(SK.combo >= 2 ? T('PERFECT x', 'परफ़ेक्ट x') + SK.combo + '! ✨' : T('PERFECT! ✨', 'परफ़ेक्ट! ✨'));
    } else {
      SK.combo = 0; sHit(6);
      // slice: the hanging piece falls
      const cutW = over, sgn = Math.sign(delta), cutPos = c[ax] + sgn * (keep / 2);
      const bit = new THREE.Mesh(SK.geo, c.m.material); const sc = { x: c.w, z: c.d }; sc[ax] = cutW; bit.scale.set(sc.x, SK.hgt, sc.z);
      bit.position.set(c.x, c.y, c.z); bit.position[ax] = cutPos; SK.scene.add(bit); fallBit(bit, ax, sgn);
      c[size] = keep; c[ax] = p[ax] + delta / 2;
    }
    c.m.scale.set(c.w, SK.hgt, c.d); c.m.position.set(c.x, c.y, c.z); fixFace(c.m); SK.wob.push({ m: c.m, t: 0 });
    if (SK.top.m.userData.face) SK.top.m.userData.face.visible = false;
    sprinkles(c); SK.layers.push(c); SK.top = c; SK.n++; SK.speed = Math.min(8.5, 3.2 + SK.n * 0.12);
    hudStack(); if (SK.n % 10 === 0) big('🎂 ' + SK.n + '!');
    spawnLayer();
  }
  function fallBit(mesh, ax, sgn) { SK.bits.push({ sp: mesh, v: new THREE.Vector3(ax === 'x' ? sgn * 2 : 0, 1, ax === 'z' ? sgn * 2 : 0), spin: new THREE.Vector3(ax === 'z' ? sgn * 3 : 0, 0, ax === 'x' ? -sgn * 3 : 0), life: 3, star: false }); }
  function sparkRing(c) { for (let i = 0; i < 10; i++) { const b = SK.bits.find(q => q.star && q.life <= 0); if (!b) return; const a = i / 10 * Math.PI * 2; b.life = 0.7; b.sp.visible = true; b.sp.position.set(c.x + Math.cos(a) * c.w * 0.6, c.y + 0.3, c.z + Math.sin(a) * c.d * 0.6); b.v.set(Math.cos(a) * 3, 3, Math.sin(a) * 3); b.sp.scale.setScalar(0.5); } }
  function sprinkles(c) {
    const D = new THREE.Object3D(), col = new THREE.Color();
    for (let i = 0; i < 6 && SK.spN < 600; i++) { D.position.set(c.x + rnd(-0.45, 0.45) * c.w, c.y + SK.hgt / 2 + 0.02, c.z + rnd(-0.45, 0.45) * c.d); D.rotation.set(Math.PI / 2, 0, rnd(0, 6.3)); D.updateMatrix(); SK.sprinkle.setMatrixAt(SK.spN, D.matrix); SK.sprinkle.setColorAt(SK.spN, col.set(STACK_COLS[(i * 3 + SK.n) % STACK_COLS.length]).offsetHSL(0, 0, -0.08)); SK.spN++; }
    SK.sprinkle.count = SK.spN; SK.sprinkle.instanceMatrix.needsUpdate = true; if (SK.sprinkle.instanceColor) SK.sprinkle.instanceColor.needsUpdate = true;
  }
  function hudStack() { el('cBalls').innerHTML = '🍮 ' + SK.n + '<small>' + T('HEIGHT', 'ऊँचाई') + '</small>'; el('cLv').innerHTML = 'JELLY STACK<small>' + T('best ', 'बेस्ट ') + (E.stBest || 0) + '</small>'; }
  function stackFit() { const portrait = innerHeight > innerWidth; SK.cam.aspect = innerWidth / innerHeight; SK.cam.fov = portrait ? 52 : 38; SK.cam.updateProjectionMatrix(); }
  function frameS(now) {
    if (SK.phase === 'off') return; SK.raf = requestAnimationFrame(frameS);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; SK.t += dt;
    const c = SK.cur;
    if (c && SK.phase === 'play') { c[SK.axis] += SK.dir * SK.speed * dt; const A = SK.top[SK.axis] + 3.9; if (c[SK.axis] > A) { c[SK.axis] = A; SK.dir = -1; } if (c[SK.axis] < SK.top[SK.axis] - 3.9) { c[SK.axis] = SK.top[SK.axis] - 3.9; SK.dir = 1; } c.m.position.set(c.x, c.y, c.z); c.m.position.y = c.y + Math.sin(SK.t * 6) * 0.03; }
    if (c && SK.phase === 'title') { c.m.position.y = c.y + Math.sin(SK.t * 3) * 0.08; }
    for (const w of SK.wob) { w.t += dt; const k = Math.exp(-w.t * 6) * Math.sin(w.t * 30) * 0.12; w.m.scale.y = SK.hgt * (1 - k); } SK.wob = SK.wob.filter(w => w.t < 1);
    for (let i = SK.bits.length - 1; i >= 0; i--) { const b = SK.bits[i]; if (b.life <= 0) continue; b.life -= dt;
      if (b.star) { b.v.y -= 9 * dt; b.sp.position.addScaledVector(b.v, dt); b.sp.material.opacity = Math.min(1, b.life * 2); if (b.life <= 0) b.sp.visible = false; }
      else { b.v.y -= 20 * dt; b.sp.position.addScaledVector(b.v, dt); b.sp.rotation.x += b.spin.x * dt; b.sp.rotation.z += b.spin.z * dt; if (b.life <= 0) { SK.scene.remove(b.sp); SK.bits.splice(i, 1); } } }
    const top = SK.top ? SK.top.y : 0, target = SK.phase === 'end' ? top * 0.5 : top; SK.camY += (target - SK.camY) * Math.min(1, dt * (SK.phase === 'end' ? 1.5 : 4));
    const back = SK.phase === 'end' ? 15 + Math.max(0, top) * 0.9 : 15;
    SK.cam.position.set(back * 0.72, SK.camY + 8.5 + (SK.phase === 'end' ? top * 0.2 : 0), back * 0.72); SK.cam.lookAt(0, SK.camY - (SK.phase === 'end' ? 0 : 1.2), 0);
    SK.sun.position.set(-6, SK.camY + 12, 9); SK.sun.target.position.set(0, SK.camY, 0);
    renderer.render(SK.scene, SK.cam);
  }
  function stackOver() {
    SK.phase = 'end'; won = SK.n > 0; sLose(); buzz([30, 30, 60]);
    const nb = SK.n > (E.stBest || 0); E.stBest = Math.max(E.stBest || 0, SK.n); E.stPlays = (E.stPlays || 0) + 1;
    const left = todayLeft(); SK.coins = SK.n >= 5 ? Math.min(left, Math.min(50, Math.round(SK.n * 1.2))) : 0;
    if (SK.coins > 0) { E.cafeToday = (E.cafeToday || 0) + SK.coins; ctx.earn(SK.coins); } else ctx.saveEcon && ctx.saveEcon(true);
    try { ctx.missionTick && ctx.missionTick('cafe'); } catch (e) { }
    setTimeout(() => showEndStack(nb), 1100);
  }
  function showEndStack(nb) {
    if (SK.phase !== 'end' || cur !== 'st') return;
    el('cEnd').style.display = 'flex'; const stars = SK.n >= 40 ? 3 : SK.n >= 20 ? 2 : SK.n >= 8 ? 1 : 0;
    el('cStars').style.display = ''; [...el('cStars').children].forEach((s, i) => { s.classList.remove('on'); if (i < stars) setTimeout(() => { s.classList.add('on'); beep(660 * Math.pow(2, i * 4 / 12), 0, 0.2, 'triangle', 0.14); }, 300 + i * 250); });
    el('cEt').textContent = nb && SK.n > 0 ? T('🎉 NEW BEST TOWER!', '🎉 नया बेस्ट टावर!') : T('Tower done! 🍮', 'टावर पूरा! 🍮');
    el('cNum').textContent = SK.n; el('cEs').textContent = T('layers high • best ', 'लेयर ऊँचा • बेस्ट ') + (E.stBest || 0);
    const beat = CH && CH.g === 'jellystack' && SK.n > CH.lv ? T(' • You beat ', ' • आपने हराया ') + (CH.by ? '@' + CH.by : T('your friend', 'दोस्त को')) + '! 🏆' : '';
    el('cCo').textContent = (SK.coins > 0 ? '🪙 +' + SK.coins + T(' coins', ' कॉइन') : SK.n < 5 ? T('Stack 5+ layers to earn coins', '5+ लेयर पर कॉइन मिलेंगे') : T('☕ Today’s café coins done — play for fun!', '☕ आज के कैफ़े कॉइन पूरे — मज़े के लिए खेलो!')) + beat;
    el('cMain').textContent = T('↻ PLAY AGAIN', '↻ फिर से खेलो'); el('cMore').style.display = 'none';
    el('cStory').textContent = T('📸 Instagram Story', '📸 Instagram स्टोरी'); el('cDare').textContent = T('🏆 Challenge a friend', '🏆 दोस्त को चैलेंज');
    el('cTip').textContent = T('Story tip: add a 🔗 Link sticker with ' + SITE, 'स्टोरी टिप: 🔗 Link स्टिकर में ' + SITE + ' डालो'); el('cMenu').textContent = T('☕ Café menu', '☕ कैफ़े मेन्यू');
    try { ctx.afterBreak && ctx.afterBreak(); } catch (e) { }
  }
  function stackStart() {
    el('cEnd').style.display = 'none'; stackReset(); SK.phase = 'play'; SK.t = 0; hudStack(); el('cBar').parentNode.style.display = 'none';
    el('cHand').style.display = (E.stPlays || 0) === 0 ? 'block' : 'none'; el('cHandT').textContent = T('Tap to drop the layer!', 'लेयर गिराने के लिए टैप करो!'); big(T('STACK! 🍮', 'स्टैक! 🍮'));
  }
  function playStack() {
    stopAll(); cur = 'st'; if (!SK.built) stackBuild(); stackFit(); showScreen('game'); lastT = performance.now(); cancelAnimationFrame(SK.raf);
    stackStart(); SK.raf = requestAnimationFrame(frameS);
  }

  /* ================= 🚗 KAWAII DRIFT =================
     A cute car drives along a zig-zag candy road floating in the sky. Tap to drift round each corner;
     miss a corner and the car tumbles off. Collect lollipops for bonus points. */
  const DR = { built: false, phase: 'off', raf: 0, tiles: [], pool: [], heading: 0, pos: new THREE.Vector3(), yaw: 0, speed: 5, score: 0, turns: 0, candies: 0, t: 0, fallV: 0, coins: 0, puffs: [], gx: 0, gz: 0, dirN: 0, segLeft: 0, camT: new THREE.Vector3() };
  const DIRS = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)], TILE = 2;
  const TCOLS = ['#ffb3d1', '#ffe1a8', '#bfe9ff', '#d8c8ff', '#c9f2df'];
  function driftBuild() {
    DR.built = true; const s = DR.scene = new THREE.Scene();
    s.background = canvasTex(4, 256, (g, w, h) => { const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#ffd1e8'); grd.addColorStop(0.5, '#ffe9f4'); grd.addColorStop(1, '#bfe4ff'); g.fillStyle = grd; g.fillRect(0, 0, w, h); });
    s.fog = new THREE.Fog(0xffe9f4, 30, 60);
    DR.cam = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
    s.add(new THREE.HemisphereLight(0xffffff, 0xffc2e0, 1.3)); DR.sun = new THREE.DirectionalLight(0xfff4e8, 1.4); s.add(DR.sun, DR.sun.target);
    DR.tileG = new RoundedBoxGeometry(TILE, 0.5, TILE, 2, 0.08); DR.tileM = TCOLS.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
    DR.candyG = new THREE.SphereGeometry(0.32, 16, 12); DR.stickG = new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6); DR.candyM = ['#ff4f9e', '#4fb6ff', '#ffb31a', '#8a6bff', '#2ec99a'].map(c => new THREE.MeshStandardMaterial({ map: candyTex, color: c, roughness: 0.25 })); DR.stickM = new THREE.MeshStandardMaterial({ color: '#ffffff' });
    // the car: rounded pink body, white roof, headlight eyes, little wheels
    const car = DR.car = new THREE.Group(), body = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.55, 0.9, 3, 0.22), new THREE.MeshStandardMaterial({ color: '#ff5fa8', roughness: 0.3 }));
    body.position.y = 0.45; car.add(body);
    const roof = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.42, 0.78, 3, 0.18), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })); roof.position.set(-0.12, 0.85, 0); car.add(roof);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.26), new THREE.MeshStandardMaterial({ color: '#8fd3ff', roughness: 0.1 })); win.position.set(0.24, 0.86, 0); win.rotation.y = Math.PI / 2; car.add(win);
    const eye = new THREE.MeshBasicMaterial({ color: '#2b1426' }), shine = new THREE.MeshBasicMaterial({ color: '#ffffff' }), blush = new THREE.MeshBasicMaterial({ color: '#ff9ec7' });
    for (const z of [-0.24, 0.24]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), eye); e.position.set(0.66, 0.5, z); e.scale.x = 0.4; car.add(e); const h = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), shine); h.position.set(0.7, 0.53, z + 0.02); car.add(h); const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), blush); b.position.set(0.62, 0.38, z * 1.55); b.scale.x = 0.4; car.add(b); }
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.05, 8, 16), new THREE.MeshStandardMaterial({ color: '#ffd34d' })); bow.position.set(-0.12, 1.12, 0); bow.rotation.x = Math.PI / 2; car.add(bow);
    const wg = new THREE.CylinderGeometry(0.17, 0.17, 0.14, 14), wm = new THREE.MeshStandardMaterial({ color: '#5b3a5e' });
    for (const x of [-0.4, 0.4]) for (const z of [-0.45, 0.45]) { const w = new THREE.Mesh(wg, wm); w.rotation.x = Math.PI / 2; w.position.set(x, 0.18, z); car.add(w); }
    s.add(car);
    DR.puffG = new THREE.SphereGeometry(0.22, 10, 8); DR.puffM = ['#ffffff', '#ffd1e8', '#d8c8ff'].map(c => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.9, roughness: 1 }));
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(DR.puffG, DR.puffM[i % 3]); m.visible = false; s.add(m); DR.puffs.push({ m, life: 0, v: new THREE.Vector3() }); }
    for (let i = 0; i < 20; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false })); sp.visible = false; s.add(sp); DR.puffs.push({ m: sp, life: 0, v: new THREE.Vector3(), star: true }); }
    const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.3 }), cg = new THREE.SphereGeometry(1, 12, 8); DR.clouds = [];
    for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(cg, cm); c.scale.set(rnd(2, 4), rnd(0.8, 1.4), rnd(2, 4)); s.add(c); DR.clouds.push(c); }
  }
  function addTile(gx, gz, candy) {
    const m = new THREE.Mesh(DR.tileG, DR.tileM[(gx + gz + 50) % TCOLS.length]); const x = gx * TILE, z = gz * TILE; m.position.set(x, -4, z); DR.scene.add(m);
    const T0 = { m, x, z, y: -0.25, rise: 1, fall: 0, candy: null, idx: DR.tiles.length };
    if (candy) { const g = new THREE.Group(), b = new THREE.Mesh(DR.candyG, DR.candyM[(gx + gz + 99) % 5]), st = new THREE.Mesh(DR.stickG, DR.stickM); st.position.y = -0.35; g.add(b, st); g.position.set(x, 0.9, z); DR.scene.add(g); T0.candy = g; }
    DR.tiles.push(T0);
  }
  function extendPath(n) {
    for (let i = 0; i < n; i++) {
      if (DR.segLeft <= 0) { DR.dirN ^= 1; DR.segLeft = 1 + Math.floor(Math.random() * (DR.tiles.length < 12 ? 3 : 5)); }
      const d = DIRS[DR.dirN]; DR.gx += d.x; DR.gz += d.z; DR.segLeft--;
      addTile(DR.gx, DR.gz, DR.tiles.length > 6 && Math.random() < 0.13);
    }
  }
  function driftReset() {
    for (const t of DR.tiles) { DR.scene.remove(t.m); if (t.candy) DR.scene.remove(t.candy); } DR.tiles = [];
    // a 3x3 start pad, then the road
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) addTile(a, b, false);
    DR.tiles.forEach(t => { t.m.position.y = t.y; t.rise = 0; });
    DR.gx = 1; DR.gz = 0; DR.dirN = 0; DR.segLeft = 2; extendPath(40);
    DR.pos.set(0, 0, 0); DR.heading = 0; DR.yaw = 0; DR.speed = 4.6; DR.score = 0; DR.turns = 0; DR.candies = 0; DR.fallV = 0; DR.t = 0; DR.lastIdx = 0;
    DR.car.position.set(0, 0, 0); DR.car.rotation.set(0, 0, 0); DR.camT.set(0, 0, 0);
    for (const c of DR.clouds) c.position.set(rnd(-25, 25), rnd(-14, -8), rnd(-25, 25));
  }
  const yawOf = n => n === 0 ? 0 : Math.PI / 2; // +x faces 0, -z faces +90°
  function onRoad(p) { for (let i = Math.max(0, DR.lastIdx - 12); i < Math.min(DR.tiles.length, DR.lastIdx + 14); i++) { const t = DR.tiles[i]; if (t.fall > 0.6) continue; if (Math.abs(p.x - t.x) <= TILE / 2 + 0.12 && Math.abs(p.z - t.z) <= TILE / 2 + 0.12) { if (i > DR.lastIdx) DR.lastIdx = i; return t; } } return null; }
  function puff(star) { const p = DR.puffs.find(q => !!q.star === !!star && q.life <= 0); if (!p) return; p.life = star ? 0.7 : 0.8; p.m.visible = true; p.m.position.copy(DR.car.position).add(new THREE.Vector3(rnd(-0.3, 0.3), star ? 1 : 0.25, rnd(-0.3, 0.3))); p.v.set(rnd(-1, 1), rnd(0.5, star ? 4 : 1.5), rnd(-1, 1)); p.m.scale.setScalar(star ? 0.6 : rnd(0.7, 1.2)); }
  function driftTap() {
    if (DR.phase !== 'play') return; el('cHand').style.display = 'none';
    DR.heading ^= 1; DR.turns++; DR.score++; for (let i = 0; i < 6; i++) puff(false); beep(300, 180, 0.12, 'sawtooth', 0.05); noise(0.18, 1800, 0.07); buzz(8); hudDrift();
  }
  function hudDrift() { el('cBalls').innerHTML = '🚗 ' + DR.score + '<small>' + T('SCORE', 'स्कोर') + '</small>'; el('cLv').innerHTML = 'KAWAII DRIFT<small>' + T('best ', 'बेस्ट ') + (E.drBest || 0) + '</small>'; }
  function driftFit() { const portrait = innerHeight > innerWidth; DR.cam.aspect = innerWidth / innerHeight; DR.cam.fov = portrait ? 50 : 36; DR.cam.updateProjectionMatrix(); }
  function frameD(now) {
    if (DR.phase === 'off') return; DR.raf = requestAnimationFrame(frameD);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; DR.t += dt;
    const d = DIRS[DR.heading];
    if (DR.phase === 'play') {
      DR.speed = Math.min(10.5, 4.6 + DR.t * 0.09);
      DR.pos.addScaledVector(d, DR.speed * dt);
      const tile = onRoad(DR.pos);
      if (!tile) { DR.phase = 'fall'; DR.fallT = 0; sLose(); buzz([30, 40, 70]); }
      // lollipops
      for (let i = Math.max(0, DR.lastIdx - 2); i < Math.min(DR.tiles.length, DR.lastIdx + 3); i++) { const t = DR.tiles[i]; if (t.candy && t.candy.visible && Math.hypot(t.x - DR.pos.x, t.z - DR.pos.z) < 1.1) { t.candy.visible = false; DR.candies++; DR.score += 3; sPop(8); for (let k = 0; k < 6; k++) puff(true); big('🍭 +3'); hudDrift(); } }
      if (DR.tiles.length - DR.lastIdx < 30) extendPath(20);
      if (Math.random() < dt * 6) puff(false);
    }
    // drift: the car swings round to its new heading with a little overshoot
    const want = yawOf(DR.heading); DR.yawV = (DR.yawV || 0) + ((want - DR.yaw) * 90 - (DR.yawV || 0) * 11) * dt; DR.yaw += DR.yawV * dt;
    DR.car.position.set(DR.pos.x, DR.car.position.y, DR.pos.z); DR.car.rotation.y = DR.yaw; DR.car.rotation.x = (DR.yaw - want) * 0.25;
    if (DR.phase === 'play') DR.car.position.y = Math.abs(Math.sin(DR.t * 14)) * 0.04;
    if (DR.phase === 'fall') { DR.fallT += dt; DR.fallV -= 22 * dt; DR.pos.addScaledVector(d, DR.speed * 0.5 * dt); DR.car.position.y += DR.fallV * dt; DR.car.rotation.z += dt * 4; if (DR.fallT > 1.1) driftOver(); }
    // tiles rise in ahead and drop away behind
    for (let i = 0; i < DR.tiles.length; i++) { const t = DR.tiles[i];
      if (t.rise > 0 && i < DR.lastIdx + 22) { t.rise = Math.max(0, t.rise - dt * 3); t.m.position.y = t.y - t.rise * t.rise * 4; }
      if (i < DR.lastIdx - 3 && DR.phase !== 'off') { t.fall += dt; t.m.position.y = t.y - t.fall * t.fall * 9; if (t.candy) t.candy.position.y = t.m.position.y + 1.15; }
      if (t.candy && t.candy.visible) { t.candy.rotation.y += dt * 2; if (!t.fall) t.candy.position.y = t.m.position.y + 1.15 + Math.sin(DR.t * 3 + i) * 0.1; }
    }
    for (const p of DR.puffs) if (p.life > 0) { p.life -= dt; p.m.position.addScaledVector(p.v, dt); if (p.star) p.m.material.opacity = Math.min(1, p.life * 2); else { p.m.scale.multiplyScalar(1 + dt * 0.8); p.m.material.opacity = 0.9; } if (p.life <= 0) p.m.visible = false; }
    DR.camT.lerp(DR.pos, Math.min(1, dt * 5)); const portrait = innerHeight > innerWidth, k = portrait ? 1.15 : 1;
    DR.cam.position.set(DR.camT.x - 9 * k, 15 * k, DR.camT.z + 9 * k); DR.cam.lookAt(DR.camT.x + 2, 0, DR.camT.z - 2);
    DR.sun.position.set(DR.camT.x - 5, 12, DR.camT.z + 8); DR.sun.target.position.copy(DR.camT);
    for (const c of DR.clouds) { if (c.position.x < DR.camT.x - 30) c.position.x += 55; if (c.position.z > DR.camT.z + 30) c.position.z -= 55; }
    renderer.render(DR.scene, DR.cam);
  }
  function driftOver() {
    DR.phase = 'end'; won = DR.score > 0;
    const nb = DR.score > (E.drBest || 0); E.drBest = Math.max(E.drBest || 0, DR.score); E.drPlays = (E.drPlays || 0) + 1;
    const left = todayLeft(); DR.coins = DR.score >= 10 ? Math.min(left, Math.min(50, Math.round(DR.score * 0.8))) : 0;
    if (DR.coins > 0) { E.cafeToday = (E.cafeToday || 0) + DR.coins; ctx.earn(DR.coins); } else ctx.saveEcon && ctx.saveEcon(true);
    try { ctx.missionTick && ctx.missionTick('cafe'); } catch (e) { }
    if (cur !== 'dr') return;
    el('cEnd').style.display = 'flex'; const stars = DR.score >= 100 ? 3 : DR.score >= 50 ? 2 : DR.score >= 20 ? 1 : 0;
    el('cStars').style.display = ''; [...el('cStars').children].forEach((s, i) => { s.classList.remove('on'); if (i < stars) setTimeout(() => { s.classList.add('on'); beep(660 * Math.pow(2, i * 4 / 12), 0, 0.2, 'triangle', 0.14); }, 300 + i * 250); });
    el('cEt').textContent = nb && DR.score > 0 ? T('🎉 NEW BEST DRIFT!', '🎉 नया बेस्ट ड्रिफ़्ट!') : T('Oops, off the road! 🚗', 'उफ़, सड़क से गिर गए! 🚗');
    el('cNum').textContent = DR.score; el('cEs').textContent = T(`${DR.turns} drifts • ${DR.candies} lollipops • best `, `${DR.turns} ड्रिफ़्ट • ${DR.candies} लॉलीपॉप • बेस्ट `) + (E.drBest || 0);
    const beat = CH && CH.g === 'drift' && DR.score > CH.lv ? T(' • You beat ', ' • आपने हराया ') + (CH.by ? '@' + CH.by : T('your friend', 'दोस्त को')) + '! 🏆' : '';
    el('cCo').textContent = (DR.coins > 0 ? '🪙 +' + DR.coins + T(' coins', ' कॉइन') : DR.score < 10 ? T('Score 10+ to earn coins', '10+ स्कोर पर कॉइन मिलेंगे') : T('☕ Today’s café coins done — play for fun!', '☕ आज के कैफ़े कॉइन पूरे — मज़े के लिए खेलो!')) + beat;
    el('cMain').textContent = T('↻ DRIVE AGAIN', '↻ फिर से चलाओ'); el('cMore').style.display = 'none';
    el('cStory').textContent = T('📸 Instagram Story', '📸 Instagram स्टोरी'); el('cDare').textContent = T('🏆 Challenge a friend', '🏆 दोस्त को चैलेंज');
    el('cTip').textContent = T('Story tip: add a 🔗 Link sticker with ' + SITE, 'स्टोरी टिप: 🔗 Link स्टिकर में ' + SITE + ' डालो'); el('cMenu').textContent = T('☕ Café menu', '☕ कैफ़े मेन्यू');
    try { ctx.afterBreak && ctx.afterBreak(); } catch (e) { }
  }
  function driftStart() {
    el('cEnd').style.display = 'none'; driftReset(); DR.phase = 'play'; hudDrift(); el('cBar').parentNode.style.display = 'none';
    el('cHand').style.display = (E.drPlays || 0) === 0 ? 'block' : 'none'; el('cHandT').textContent = T('Tap to drift round the corners!', 'मोड़ पर ड्रिफ़्ट के लिए टैप करो!'); big(T('DRIVE! 🚗', 'चलो! 🚗'));
  }
  function playDrift() { stopAll(); cur = 'dr'; if (!DR.built) driftBuild(); driftFit(); showScreen('game'); lastT = performance.now(); driftStart(); DR.raf = requestAnimationFrame(frameD); }
  function stopAll() { phase = 'off'; cancelAnimationFrame(raf); SK.phase = 'off'; cancelAnimationFrame(SK.raf); DR.phase = 'off'; cancelAnimationFrame(DR.raf); }

  /* ---------- sharing: Instagram Story image + challenge link ---------- */
  function cardImage() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 1920); grd.addColorStop(0, '#ff8cc6'); grd.addColorStop(0.5, '#ffc6e2'); grd.addColorStop(1, '#c9b6ff'); g.fillStyle = grd; g.fillRect(0, 0, 1080, 1920);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 0; y < 20; y++) for (let x = 0; x < 12; x++) { g.beginPath(); g.arc(x * 96 + (y % 2) * 48 + 20, y * 100 + 30, 9, 0, Math.PI * 2); g.fill(); }
    const font = (w, s) => `${w} ${s}px 'Baloo 2','Noto Sans Devanagari',system-ui,sans-serif`;
    const text = (s, x, y, size, color, sh, w = 800) => { g.font = font(w, size); g.textAlign = 'center'; if (sh) { g.fillStyle = sh; g.fillText(s, x, y + size * 0.09); } g.fillStyle = color; g.fillText(s, x, y); };
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    text('KAWAII GAME CAFÉ', 540, 190, 104, '#ffffff', '#e0328a');
    text(cur === 'dr' ? '🚗 KAWAII DRIFT 🎀' : cur === 'st' ? '🍮 JELLY STACK 🍓' : '🍬 BALL SMASH 💥', 540, 300, 76, '#fff06a', '#ff7a00');
    // snapshot of the game
    try { if (cur === 'dr') renderer.render(DR.scene, DR.cam); else if (cur === 'st') renderer.render(SK.scene, SK.cam); else renderer.render(scene, cam); const src = renderer.domElement, sw = src.width, sh = src.height, side = Math.min(sw, sh * 0.82), sx = (sw - side) / 2, sy = Math.max(0, (sh - side) / 2 - sh * 0.04);
      g.save(); rr(110, 370, 860, 860, 60); g.fillStyle = '#fff'; g.shadowColor = 'rgba(160,0,90,.35)'; g.shadowBlur = 40; g.fill(); g.restore();
      g.save(); rr(130, 390, 820, 820, 46); g.clip(); g.drawImage(src, sx, sy, side, side, 130, 390, 820, 820); g.restore(); } catch (e) { }
    g.save(); rr(140, 1270, 800, 300, 50); g.fillStyle = '#ffffff'; g.fill(); g.restore();
    if (cur === 'dr') { text(T('I drifted to ', 'मेरा ड्रिफ़्ट स्कोर ') + DR.score + '!', 540, 1380, 76, '#e0328a'); text(DR.turns + T(' drifts • ', ' ड्रिफ़्ट • ') + DR.candies + ' 🍭', 540, 1460, 58, '#3a1030', null, 700); }
    else if (cur === 'st') { text(T('My tower: ', 'मेरा टावर: ') + SK.n + T(' layers!', ' लेयर!'), 540, 1380, 76, '#e0328a'); text(T('Best ', 'बेस्ट ') + (E.stBest || 0) + ' 🍮', 540, 1460, 58, '#3a1030', null, 700); }
    else if (won) { text(T('LEVEL ', 'लेवल ') + level + T(' CLEARED!', ' पूरा!'), 540, 1370, 82, '#e0328a'); text(T('Score ', 'स्कोर ') + fmt(score) + '  ' + '⭐'.repeat([...el('cStars').children].filter(s => s.classList.contains('on')).length || 1), 540, 1460, 58, '#3a1030', null, 700); }
    else { text(T('I smashed ', 'मैंने गिराए ') + off + '/' + total + T(' toys!', ' खिलौने!'), 540, 1380, 70, '#e0328a'); text(T('Level ', 'लेवल ') + level, 540, 1460, 58, '#3a1030', null, 700); }
    if (me()) text('@' + me(), 540, 1535, 46, '#8a3a6a', null, 700);
    text(T('Can you beat me? 🏆', 'क्या तुम मुझे हरा सकते हो? 🏆'), 540, 1680, 70, '#ffffff', '#e0328a');
    g.save(); rr(190, 1730, 700, 110, 55); g.fillStyle = '#ff3d95'; g.fill(); g.restore(); text('👉 ' + SITE, 540, 1805, 56, '#ffffff');
    text(T('Play FREE • ', 'फ़्री खेलो • ') + PAGE, 540, 1890, 40, '#6b2a5a', null, 700);
    return c;
  }
  // Instagram / Facebook's own in-app browser can't save files or open the share menu with a picture
  const UA = navigator.userAgent || '', inApp = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Line\//i.test(UA), android = /Android/i.test(UA);
  function chromeLink() { const u = new URL(location.href); u.search = '?game=' + (cur === 'dr' ? 'drift' : cur === 'st' ? 'jellystack' : 'ballsmash'); u.hash = ''; let save = ''; try { const d = { pinky_econ: localStorage.getItem('pinky_econ') || '{}' }; save = '&kmcsave=' + encodeURIComponent(btoa(encodeURIComponent(JSON.stringify(d)))); } catch (e) { } return 'intent://' + u.host + u.pathname + u.search + save + '#Intent;scheme=https;package=com.android.chrome;end'; }
  function showPicture(dataUrl) {
    el('cPicImg').src = dataUrl; el('cPic').style.display = 'flex';
    el('cPicT').textContent = T('Press and hold the picture → Save / Download image', 'फ़ोटो को दबाकर रखो → Save / Download image');
    el('cPicS').textContent = T('Then open Instagram → Your Story → pick it → add a 🔗 Link sticker: ' + SITE, 'फिर Instagram → Your Story → फ़ोटो चुनो → 🔗 Link स्टिकर: ' + SITE);
    const c = el('cPicChrome'); c.style.display = inApp && android ? '' : 'none'; c.textContent = T('🌐 Open in Chrome → share to Story in 1 tap', '🌐 Chrome में खोलो → 1 टैप में स्टोरी');
    const a = el('cPicDl'); a.href = dataUrl; a.download = 'kawaii-cafe-ball-smash.png'; a.textContent = T('⬇️ Download picture', '⬇️ फ़ोटो डाउनलोड'); a.style.display = inApp ? 'none' : '';
    el('cPicX').textContent = T('Close', 'बंद करो');
  }
  async function shareStory() {
    const c = cardImage(); try { ctx.missionTick && ctx.missionTick('share'); } catch (e) { }
    if (inApp) { showPicture(c.toDataURL('image/png')); return; }
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); if (!blob) return;
    const file = new File([blob], 'kawaii-cafe-ball-smash.png', { type: 'image/png' });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); toast(T('Pick Instagram → Story, then add a 🔗 Link sticker: ' + SITE, 'Instagram → Story चुनो, फिर 🔗 Link स्टिकर: ' + SITE)); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    showPicture(c.toDataURL('image/png')); // computer or old phone: show it with a download button
  }
  async function shareDare() {
    if (cur === 'dr') { const url = `https://${SITE}/?game=drift&sc=${DR.score}` + (me() ? '&by=' + encodeURIComponent(me()) : ''), text = T(`I scored ${DR.score} in Kawaii Drift 🚗🎀 Can you beat me?`, `मैंने Kawaii Drift में ${DR.score} स्कोर किया 🚗🎀 क्या तुम मुझे हरा सकते हो?`); try { ctx.missionTick && ctx.missionTick('share'); } catch (e) { } try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + ' ' + url); toast(T('✅ Link copied — paste it in an Instagram DM', '✅ लिंक कॉपी — Instagram DM में भेजो')); } catch (e) { prompt(T('Copy this link:', 'यह लिंक कॉपी करो:'), url); } return; }
    if (cur === 'st') { const url = `https://${SITE}/?game=jellystack&sc=${SK.n}` + (me() ? '&by=' + encodeURIComponent(me()) : ''), text = T(`I stacked ${SK.n} jelly layers in Kawaii Jelly Stack 🍮 Can you go higher?`, `मैंने Kawaii Jelly Stack में ${SK.n} लेयर जमाई 🍮 क्या तुम ऊँचा जा सकते हो?`); try { ctx.missionTick && ctx.missionTick('share'); } catch (e) { } try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + ' ' + url); toast(T('✅ Link copied — paste it in an Instagram DM', '✅ लिंक कॉपी — Instagram DM में भेजो')); } catch (e) { prompt(T('Copy this link:', 'यह लिंक कॉपी करो:'), url); } return; }
    const lv = won ? level : Math.max(1, level - 1), url = `https://${SITE}/?game=ballsmash&lv=${lv}` + (me() ? '&by=' + encodeURIComponent(me()) : '');
    const text = T(`I reached level ${lv} in Kawaii Ball Smash 🍬💥 Can you beat me?`, `मैं Kawaii Ball Smash में लेवल ${lv} तक पहुँचा 🍬💥 क्या तुम मुझे हरा सकते हो?`);
    try { ctx.missionTick && ctx.missionTick('share'); } catch (e) { }
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast(T('✅ Link copied — paste it in an Instagram DM', '✅ लिंक कॉपी — Instagram DM में भेजो')); } catch (e) { prompt(T('Copy this link:', 'यह लिंक कॉपी करो:'), url); }
  }

  /* ---------- café menu ---------- */
  const GAMES = [
    { id: 'ballsmash', name: ['Ball Smash', 'बॉल स्मैश'], d: ['Smash towers of cute toys', 'प्यारे खिलौनों के टावर गिराओ'], art: '🧸🍬', bg: 'linear-gradient(135deg,#8fd8ff,#ffc9e3)', tag: ['NEW', 'नया'] },
    { id: 'stack', name: ['Jelly Stack', 'जेली स्टैक'], d: ['Stack jellies sky-high', 'जेली ऊँची जमाओ'], art: '🍮🍓', bg: 'linear-gradient(135deg,#ffb3d1,#b79bff)', tag: ['NEW', 'नया'] },
    { id: 'rush', name: ['Sale Rush', 'सेल रश'], d: ['30-second cart smash', '30 सेकंड कार्ट स्मैश'], art: '🛒💥', bg: 'linear-gradient(135deg,#ff9ec7,#ffd34d)', tag: ['PLAY', 'खेलो'] },
    { id: 'drift', name: ['Kawaii Drift', 'कवाई ड्रिफ़्ट'], d: ['Drift a cute car in the sky', 'आसमान में प्यारी कार ड्रिफ़्ट'], art: '🚗🎀', bg: 'linear-gradient(135deg,#b79bff,#8fe3c3)', tag: ['NEW', 'नया'] },
    { id: 'puzzle', name: ['Cute Puzzle', 'क्यूट पज़ल'], d: ['Match kawaii toys', 'कवाई खिलौने मिलाओ'], art: '🧩🐰', bg: 'linear-gradient(135deg,#ffd34d,#ff9ec7)', soon: 1 },
    { id: 'doodle', name: ['Doodle Draw', 'डूडल ड्रॉ'], d: ['Draw a line, save the teddy', 'लाइन बनाओ, टेडी बचाओ'], art: '✏️🧸', bg: 'linear-gradient(135deg,#8fe3c3,#7fc8ff)', soon: 1 },
  ];
  function renderHub() {
    el('cBack').textContent = T('🏙️ City', '🏙️ शहर'); el('cWal').textContent = '🪙 ' + fmt(E.coins || 0);
    const left = todayLeft(), done = DAILY_CAP - left;
    el('cSub').textContent = T(`Play any game • earn coins • today ${done}/${DAILY_CAP} 🪙`, `कोई भी गेम खेलो • कॉइन कमाओ • आज ${done}/${DAILY_CAP} 🪙`);
    el('cMeter').style.width = (100 * done / DAILY_CAP) + '%';
    const ch = el('cCh'); if (CH) { ch.style.display = 'block'; ch.textContent = '🏆 ' + (CH.by ? '@' + CH.by : T('Your friend', 'दोस्त')) + (CH.g === 'drift' ? T(` scored ${CH.lv} in Kawaii Drift — beat it!`, ` ने Kawaii Drift में ${CH.lv} स्कोर किया — उसे हराओ!`) : CH.g === 'jellystack' ? T(` stacked ${CH.lv} jelly layers — go higher!`, ` ने ${CH.lv} जेली लेयर जमाई — और ऊँचा जाओ!`) : T(` reached Ball Smash level ${CH.lv} — beat it!`, ` Ball Smash में लेवल ${CH.lv} तक पहुँचा — उसे हराओ!`)); } else ch.style.display = 'none';
    el('cGrid').innerHTML = GAMES.map(g => `<button class="ccard${g.soon ? ' soon' : ''}" data-g="${g.id}"><span class="tag">${g.soon ? T('SOON', 'जल्द') : g.id === 'drift' && (E.drBest || 0) > 0 ? T('BEST ', 'बेस्ट ') + E.drBest : g.id === 'stack' && (E.stBest || 0) > 0 ? T('BEST ', 'बेस्ट ') + E.stBest : g.id === 'ballsmash' && (E.bsLevel || 1) > 1 ? T('LV ', 'लेवल ') + (E.bsLevel || 1) : T(g.tag[0], g.tag[1])}</span><div class="art" style="background:${g.bg}">${g.art}</div><b>${T(g.name[0], g.name[1])}</b><small>${T(g.d[0], g.d[1])}</small></button>`).join('');
    el('cNote').textContent = T(`More games are coming! Comment the game you want next on ${PAGE} 💬`, `और गेम आ रहे हैं! अगला कौन सा गेम चाहिए, ${PAGE} पर कमेंट करो 💬`);
  }
  el('cGrid').addEventListener('click', e => {
    const b = e.target.closest('.ccard'); if (!b) return; const g = GAMES.find(x => x.id === b.dataset.g); beep(880, 1320, 0.08, 'triangle', 0.1);
    if (g.soon) { toast(T(`${g.name[0]} is coming soon! Tell us in the comments on ${PAGE} 💬`, `${g.name[1]} जल्द आ रहा है! ${PAGE} पर कमेंट करो 💬`)); return; }
    if (g.id === 'rush') { close(); ctx.openRush && ctx.openRush(); return; }
    if (g.id === 'stack') return playStack();
    if (g.id === 'drift') return playDrift();
    if (g.id === 'ballsmash') playBallSmash(CH && !(E.bsPlays > 0) ? 1 : (E.bsLevel || 1));
  });

  function showScreen(s) { el('cHub').style.display = s === 'hub' ? 'block' : 'none'; el('cGame').style.display = s === 'game' ? 'block' : 'none'; if (s === 'hub') { stopAll(); el('cEnd').style.display = 'none'; renderHub(); } screen = s; }
  let screen = 'hub', isOpen = false;
  function open(game) {
    isOpen = true; window.__cafeOn = true; document.body.classList.add('cafeing'); try { ctx.closeSheets && ctx.closeSheets(); } catch (e) { }
    if (game === 'ballsmash') playBallSmash(); else if (game === 'jellystack') playStack(); else if (game === 'drift') playDrift(); else showScreen('hub');
  }
  function close() {
    isOpen = false; stopAll(); window.__cafeOn = false; document.body.classList.remove('cafeing'); el('pgCafe').style.display = 'none';
    try { ctx.onClose && ctx.onClose(); } catch (e) { }
  }

  /* ---------- input ---------- */
  el('cGame').addEventListener('pointerdown', e => { if (e.target.closest('button') || el('cEnd').style.display === 'flex') return; if (cur === 'dr') driftTap(); else if (cur === 'st') stackDrop(); else throwAt(e.clientX, e.clientY); });
  el('cX').onclick = () => showScreen('hub');
  el('cBack').onclick = close; el('cMenu').onclick = () => showScreen('hub');
  el('cMain').onclick = () => { if (cur === 'dr') driftStart(); else if (cur === 'st') { stackStart(); } else startLevel(won ? level + 1 : level); };
  el('cMore').onclick = () => { if (extraUsed) return; ctx.showRewarded && ctx.showRewarded(() => { if (extraUsed) return; extraUsed = true; ballsLeft += 5; hud(); el('cEnd').style.display = 'none'; phase = 'play'; idleT = 0; lastShot = t; }); };
  el('cStory').onclick = shareStory; el('cPicX').onclick = () => { el('cPic').style.display = 'none'; }; el('cPicChrome').onclick = () => { location.href = chromeLink(); }; el('cDare').onclick = shareDare;
  addEventListener('resize', () => { if (isOpen && cur === 'st' && SK.built) stackFit(); if (isOpen && cur === 'dr' && DR.built) driftFit(); if (isOpen && cur === 'bs' && phase !== 'off' && built) { const { d } = design(level); fitCamera(Math.max(...d.art.map(r => r.length)) * S, d.art.length * S); } });
  addEventListener('keydown', e => { if (!isOpen) return; if ((e.code === 'Space' || e.code === 'Enter') && cur === 'st' && SK.phase === 'play') { e.preventDefault(); stackDrop(); return; } if ((e.code === 'Space' || e.code === 'Enter') && cur === 'dr' && DR.phase === 'play') { e.preventDefault(); driftTap(); return; } if (e.code === 'Escape') { if (screen === 'game') showScreen('hub'); else close(); } });

  // one banner at the bottom of the café menu and the score card — never while a ball is flying
  { const B = { asked: false, empty: false }; setInterval(() => {
    const want = isOpen && (screen === 'hub' || el('cEnd').style.display === 'flex'); let Ad = null; try { Ad = ctx.pga && ctx.pga(); } catch (e) { }
    if (want && Ad && !B.asked) { B.asked = true; try { Ad.requestPageAd({ el: 'pgCafe', type: 'banner_4', sizes: [[320, 50], [300, 50], [320, 100]] }).then(b => { b && b.addEventListener && b.addEventListener('empty', () => { B.empty = true; }); }).catch(() => { B.empty = true; }); } catch (e) { B.empty = true; } }
    el('pgCafe').style.display = want && B.asked && !B.empty ? 'flex' : 'none';
  }, 700); }

  const api = { open, close, get on() { return isOpen; }, challenge: CH };
  window.__cafe = api; Object.defineProperty(api, 'state', { get: () => ({ phase, level, ballsLeft, total, off, score, screen, cur, stack: SK.n, stackPhase: SK.phase, drift: DR.phase, dscore: DR.score, dnext: DR.built && DR.phase === 'play' ? (() => { let i = DR.lastIdx; const t0 = DR.tiles[i]; return t0 && i >= 9 ? { x: DR.pos.x - t0.x, z: DR.pos.z - t0.z, h: DR.heading, nx: DR.tiles[i + 1] ? DR.tiles[i + 1].x - t0.x : 0, nz: DR.tiles[i + 1] ? DR.tiles[i + 1].z - t0.z : 0 } : null; })() : null, off: SK.cur && SK.top ? SK.cur[SK.axis] - SK.top[SK.axis] : 0 }) });
  api._throw = throwAt; api._lv = n => { el('cEnd').style.display = 'none'; startLevel(n); };
  return api;
}
