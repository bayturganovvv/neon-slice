/* Neon Slice 50/50 — o'yin + 3D fon + jonli onlayn + 1-martalik demo himoyasi */
(() => {
'use strict';

const GAME_ID = 'slice';
const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const FONT = '"Avenir Next","Segoe UI",Roboto,"Helvetica Neue",system-ui,sans-serif';

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* private mode */ } }
};

const isStandalone = () => window.DemoGate ? (window.DemoGate.isStandalone() || window.DemoGate.isGameInstalled(GAME_ID)) : (
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
  window.navigator.standalone === true
);
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ======================================================================
   Audio: Web Audio API bilan sintez qilinadi (offline)
   ====================================================================== */
const sfx = (() => {
  let ac = null, master = null, noiseBuf = null;
  let muted = store.get('ns_muted', '0') === '1';
  const PENTA = [0, 2, 4, 7, 9];

  function init() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 6;
      comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
    return ac;
  }
  function unlock() {
    const a = init();
    if (a && a.state !== 'running') { try { a.resume().catch(() => {}); } catch (e) { /* ignore */ } }
  }
  function setMuted(m) {
    muted = !!m;
    store.set('ns_muted', muted ? '1' : '0');
    if (master) master.gain.value = muted ? 0 : 0.85;
  }
  const isMuted = () => muted;

  function tone(type, f0, f1, dur, peak, delay, attack) {
    if (!ac || muted) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + (attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, peak, ftype, f0, f1, q, delay) {
    if (!ac || muted || !noiseBuf) return;
    const t = ac.currentTime + (delay || 0);
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.05);
  }

  return {
    unlock, setMuted, isMuted,
    slice() {
      noise(0.11, 0.28, 'bandpass', 3400, 7800, 9, 0);
      tone('sine', 2950, 2860, 0.24, 0.14, 0.03, 0.002);
      tone('sine', 4420, 4300, 0.16, 0.07, 0.035, 0.002);
    },
    cleave() {
      tone('sine', 3300, 3100, 0.14, 0.08, 0.01, 0.002);
      tone('triangle', 5100, 4700, 0.11, 0.04, 0.04, 0.002);
    },
    shatter() {
      noise(0.08, 0.34, 'highpass', 3200, 1800, 1.2, 0);
      noise(0.18, 0.22, 'bandpass', 4800, 2200, 2.5, 0.03);
      for (let i = 0; i < 18; i++) {
        const f = rand(2200, 9200);
        const delay = i < 5 ? rand(0, 0.06) : rand(0.05, 0.42);
        tone(i % 2 ? 'sine' : 'triangle', f, f * rand(0.75, 0.96), rand(0.09, 0.28), rand(0.03, 0.08), delay, 0.001);
      }
    },
    ping(n) {
      const idx = Math.max(0, n - 1);
      const semi = PENTA[idx % 5] + 12 * (1 + Math.min(Math.floor(idx / 5), 2));
      const f = 261.63 * Math.pow(2, semi / 12);
      tone('sine', f, f, 0.55, 0.28, 0.02, 0.005);
      tone('triangle', f * 2, f * 2, 0.35, 0.08, 0.02, 0.005);
      tone('sine', f, f, 0.5, 0.11, 0.2, 0.005);
    },
    bass() {
      tone('sine', 150, 36, 0.75, 0.85, 0, 0.006);
      tone('triangle', 300, 72, 0.5, 0.2, 0, 0.006);
      noise(0.12, 0.3, 'lowpass', 400, 80, 0.7, 0);
    },
    fail() { tone('sine', 165, 58, 0.34, 0.24, 0, 0.008); },
    boom() { noise(0.55, 0.7, 'lowpass', 900, 60, 0.7, 0); tone('sine', 120, 30, 0.6, 0.8, 0, 0.005); },
    miss() { tone('sine', 300, 180, 0.12, 0.12, 0, 0.004); },
    tick() { tone('sine', 1300, 1300, 0.035, 0.1, 0, 0.002); }
  };
})();

/* ======================================================================
   Geometriya
   ====================================================================== */
function polyInfo(p) {
  let a = 0, cx = 0, cy = 0;
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const q = p[(i + 1) % n];
    const c = p[i].x * q.y - q.x * p[i].y;
    a += c; cx += (p[i].x + q.x) * c; cy += (p[i].y + q.y) * c;
  }
  a *= 0.5;
  if (Math.abs(a) < 1e-9) {
    let sx = 0, sy = 0;
    for (let i = 0; i < n; i++) { sx += p[i].x; sy += p[i].y; }
    return { area: 0, cx: n ? sx / n : 0, cy: n ? sy / n : 0 };
  }
  return { area: Math.abs(a), cx: cx / (6 * a), cy: cy / (6 * a) };
}

function clipHalf(pts, p0, n, keepPositive) {
  const out = [];
  const len = pts.length;
  for (let i = 0; i < len; i++) {
    const a = pts[i], b = pts[(i + 1) % len];
    const sa = (a.x - p0.x) * n.x + (a.y - p0.y) * n.y;
    const sb = (b.x - p0.x) * n.x + (b.y - p0.y) * n.y;
    const ia = keepPositive ? sa >= 0 : sa <= 0;
    const ib = keepPositive ? sb >= 0 : sb <= 0;
    if (ia) out.push({ x: a.x, y: a.y });
    if (ia !== ib) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

function ngon(n, rot) {
  const a = [];
  for (let i = 0; i < n; i++) { const t = rot + i * TAU / n; a.push([Math.cos(t), Math.sin(t)]); }
  return a;
}
function normalizeShape(raw) {
  const P = raw.map((q) => ({ x: q[0], y: q[1] }));
  const info = polyInfo(P);
  let m = 0;
  const centered = P.map((p) => { const x = p.x - info.cx, y = p.y - info.cy; m = Math.max(m, Math.hypot(x, y)); return { x, y }; });
  return centered.map((p) => ({ x: p.x / m, y: p.y / m }));
}
const SHAPES = [
  ngon(3, -Math.PI / 2),
  ngon(4, Math.PI / 4),
  [[-1, -0.62], [1, -0.62], [1, 0.62], [-1, 0.62]],
  ngon(5, -Math.PI / 2),
  ngon(6, 0),
  ngon(8, Math.PI / 8),
  ngon(36, 0),
  [[0, -1.15], [0.72, 0], [0, 1.15], [-0.72, 0]],
  [[-0.62, -0.8], [0.62, -0.8], [1, 0.8], [-1, 0.8]],
  [[-1, -0.6], [0.55, -0.6], [1, 0.6], [-0.55, 0.6]]
].map(normalizeShape);

const HUES = [185, 320, 95, 45, 265, 160, 10];

/* ======================================================================
   DOM
   ====================================================================== */
const canvas = $('game');
const ctx = canvas.getContext('2d');
const body = document.body;
const el = {
  menu: $('menu'), over: $('over'), pause: $('pause'),
  downloadScreen: $('downloadScreen'), dlBadge: $('dlBadge'), dlDesc: $('dlDesc'),
  btnDlDownload: $('btnDlDownload'), btnDlPlay: $('btnDlPlay'),
  installProg: $('installProg'), iosGuide: $('iosGuide'), manualGuide: $('manualGuide'), installed: $('installed'),
  hudStreak: $('hudStreak'), hudLevel: $('hudLevel'), hudAcc: $('hudAcc'), hudBest: $('hudBest'), hudTol: $('hudTol'),
  callout: $('callout'), cMain: $('cMain'), cSub: $('cSub'), flash: $('flash'), toast: $('toast'),
  menuBest: $('menuBest'), menuDemoBadge: $('menuDemoBadge'), menuLockedBox: $('menuLockedBox'),
  overScore: $('overScore'), overBest: $('overBest'), overAcc: $('overAcc'),
  overPerfect: $('overPerfect'), overKicker: $('overKicker'), overLockedBox: $('overLockedBox'),
  barFill: $('barFill'), barTitle: $('barTitle'),
  btnPlay: $('btnPlay'), btnInstall: $('btnInstall'), btnMenuInstallBig: $('btnMenuInstallBig'),
  btnRestart: $('btnRestart'), btnOverInstallBig: $('btnOverInstallBig'), btnOverHub: $('btnOverHub'),
  btnShare: $('btnShare'), btnMenu: $('btnMenu'), btnResume: $('btnResume'),
  btnIosOk: $('btnIosOk'), btnManualOk: $('btnManualOk'), btnInstalledOk: $('btnInstalledOk'),
  stage: $('stage'), card3d: $('card3d')
};

let W = 360, H = 640, DPR = 1;

/* ======================================================================
   O'yin holati
   ====================================================================== */
const MIN_SWIPE = 28;
const BOMB_R = 15;

let state = 'menu';
let paused = false;
let shape = null;
let bombs = [];
let chunks = [];
let particles = [];
let laser = null;
let pending = null;
let lastShape = -1;
let streak = 0, accSum = 0, accCount = 0, perfects = 0;
let best = parseInt(store.get('ns_best', '0'), 10) || 0;
let bestAtStart = best;
let lastLevel = 1;
let hitStop = 0, slowT = 0, slowDur = 0.5;
let shake = 0;
let lastHint = 0;
const swipe = { id: null, active: false, x0: 0, y0: 0, x1: 0, y1: 0 };

const levelOf = (s) => 1 + Math.floor(s / 3);

function levelParams(L) {
  return {
    tol: Math.max(1.5, Math.round((6 - 0.35 * (L - 1)) * 10) / 10),
    time: Math.max(3.2, 8 - 0.4 * (L - 1)),
    moveF: L < 2 ? 0 : Math.min(1, (L - 1) / 4),
    mvSpd: 0.9 + 0.11 * L,
    rotSpd: L < 3 ? 0 : 0.45 + 0.07 * (L - 3),
    surge: L >= 4,
    bombs: L < 5 ? 0 : (L < 8 ? 1 : (L < 12 ? 2 : 3))
  };
}

function resize() {
  const vh = window.visualViewport ? Math.min(window.innerHeight, window.visualViewport.height) : window.innerHeight;
  document.documentElement.style.setProperty('--app-h', Math.round(vh) + 'px');
  const app = $('app');
  const r = app.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layoutShape();
}
function layoutShape() {
  if (!shape) return;
  const s = shape;
  s.R = Math.min(W * 0.26, H * 0.21);
  s.cx0 = W / 2;
  s.cy0 = H * 0.5;
  s.amp = clamp(W / 2 - s.R - 10, 0, W * 0.3) * s.P.moveF;
}

/* ---------- HUD ---------- */
const T = (k, v) => I18N.t(k, v);
const needText = (tol) => T('need', { a: (50 - tol).toFixed(1), b: (50 + tol).toFixed(1) });
function accuracyText() { return accCount ? (accSum / accCount).toFixed(1) + '%' : '–'; }
function updateHUD(pulse) {
  el.hudStreak.textContent = streak;
  el.hudLevel.textContent = levelOf(streak);
  el.hudAcc.textContent = accuracyText();
  el.hudBest.textContent = best;
  const P = levelParams(levelOf(streak));
  el.hudTol.textContent = needText(P.tol);
  $('hudLvlPre').textContent = T('hud.lvlPre');
  $('hudLvlSuf').textContent = T('hud.lvlSuf');
  if (pulse) { el.hudStreak.classList.remove('pulse'); void el.hudStreak.offsetWidth; el.hudStreak.classList.add('pulse'); }
}
function showCallout(main, sub, cls) {
  el.cMain.textContent = main;
  el.cSub.textContent = sub || '';
  el.callout.className = 'callout z-[6] ' + cls;
  void el.callout.offsetWidth;
  el.callout.classList.add('pop');
}
function doFlash() { el.flash.classList.remove('on'); void el.flash.offsetWidth; el.flash.classList.add('on'); }
let toastTimer = 0;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2600);
}
function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ignore */ } }

/* ======================================================================
   1-Martalik Demo UI Yangilash
   ====================================================================== */
function refreshDemoGateUI() {
  const canPlay = window.DemoGate ? window.DemoGate.canPlay(GAME_ID) : true;
  const standalone = isStandalone();

  // Menu
  if (standalone) {
    el.menuDemoBadge.hidden = true;
    el.menuLockedBox.hidden = true;
    el.btnPlay.hidden = false;
    el.btnMenuInstallBig.hidden = true;
    el.btnInstall.hidden = true;
  } else if (canPlay) {
    el.menuDemoBadge.hidden = false;
    el.menuDemoBadge.textContent = T('demo.badgeLeft');
    el.menuLockedBox.hidden = true;
    el.btnPlay.hidden = false;
    el.btnMenuInstallBig.hidden = true;
    el.btnInstall.hidden = false;
  } else {
    el.menuDemoBadge.hidden = false;
    el.menuDemoBadge.textContent = T('demo.badgeUsed');
    el.menuLockedBox.hidden = false;
    el.btnPlay.hidden = true;
    el.btnMenuInstallBig.hidden = false;
    el.btnInstall.hidden = true;
  }

  // Download screen (?download=1 or post-demo lock)
  if (el.dlBadge && el.dlDesc && el.btnDlDownload && el.btnDlPlay) {
    if (standalone) {
      el.dlBadge.textContent = T('dl.installedBadge');
      el.dlBadge.className = 'inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-emerald-400/50 bg-emerald-500/20 text-emerald-300 mb-2';
      el.dlDesc.textContent = T('dl.installedDesc');
      el.btnDlDownload.hidden = true;
      el.btnDlPlay.hidden = false;
    } else {
      el.dlBadge.textContent = T('dl.badge');
      el.dlBadge.className = 'inline-block px-3 py-1 rounded-full text-xs font-extrabold border border-sky-400/40 bg-sky-500/15 text-sky-200 mb-2';
      el.dlDesc.textContent = T('dl.readyDesc');
      el.btnDlDownload.hidden = false;
      el.btnDlPlay.hidden = true;
    }
  }

  // Game Over
  if (standalone || canPlay) {
    el.overLockedBox.hidden = true;
    el.btnRestart.hidden = false;
    el.btnOverInstallBig.hidden = true;
    el.btnMenu.hidden = false;
    el.btnOverHub.hidden = true;
  } else {
    el.overLockedBox.hidden = false;
    el.btnRestart.hidden = true;
    el.btnOverInstallBig.hidden = false;
    el.btnMenu.hidden = true;
    el.btnOverHub.hidden = false;
  }
}

/* ======================================================================
   Shakl yaratish va yangilash
   ====================================================================== */
function spawnShape() {
  const L = levelOf(streak);
  const P = levelParams(L);
  let idx;
  do { idx = (Math.random() * SHAPES.length) | 0; } while (idx === lastShape && SHAPES.length > 1);
  lastShape = idx;
  const hue = HUES[(streak + ((Math.random() * 3) | 0)) % HUES.length];
  if (window.BG3D) window.BG3D.setTheme(hue, 320);
  shape = {
    local: SHAPES[idx], P, L, hue,
    phX: rand(0, TAU), phY: rand(0, TAU),
    rot: rand(0, TAU), rotDir: Math.random() < 0.5 ? -1 : 1,
    speedMul: 1, speedTarget: 1, surgeIn: rand(1.2, 2.6), surgeLeft: 0,
    timeLeft: P.time, timeMax: P.time, lastTick: 99,
    x: W / 2, y: H / 2, R: 80, cx0: W / 2, cy0: H / 2, amp: 0, scaleIn: 0
  };
  bombs = [];
  for (let i = 0; i < P.bombs; i++) {
    bombs.push({ ph: rand(0, TAU), spd: rand(0.8, 1.2) * (i % 2 ? -1 : 1) * (0.9 + 0.05 * L), row: i === 1 ? 1 : -1 });
  }
  layoutShape();
  stepShapePos(0);
  state = 'play';
  if (L !== lastLevel) {
    lastLevel = L;
    showCallout(T('c.level', { n: L }), needText(P.tol), 'info');
  }
  updateHUD(false);
}

function stepShapePos(dt) {
  const s = shape;
  s.phX += dt * s.P.mvSpd * s.speedMul;
  s.phY += dt * 1.3 * s.speedMul;
  s.x = s.cx0 + s.amp * Math.sin(s.phX);
  s.y = s.cy0 + (s.L < 2 ? 6 : 10) * Math.sin(s.phY);
  s.rot += s.rotDir * s.P.rotSpd * s.speedMul * dt;
}

function worldVerts(s) {
  const sc = s.R * easeOutBack(clamp(s.scaleIn, 0, 1));
  const c = Math.cos(s.rot), sn = Math.sin(s.rot);
  return s.local.map((p) => ({ x: s.x + (p.x * c - p.y * sn) * sc, y: s.y + (p.x * sn + p.y * c) * sc }));
}
function bombPos(b) {
  return { x: W / 2 + (W / 2 - 24) * Math.sin(b.ph), y: shape ? shape.cy0 + b.row * shape.R * 1.45 : H / 2 };
}

function updateShape(dt) {
  const s = shape;
  s.scaleIn = Math.min(1, s.scaleIn + dt / 0.22);
  if (s.P.surge) {
    if (s.surgeLeft > 0) {
      s.surgeLeft -= dt;
      if (s.surgeLeft <= 0) { s.speedTarget = 1; s.surgeIn = rand(1.4, 3); }
    } else {
      s.surgeIn -= dt;
      if (s.surgeIn <= 0) { s.surgeLeft = rand(0.7, 1.1); s.speedTarget = rand(1.8, 2.2); }
    }
  }
  s.speedMul += (s.speedTarget - s.speedMul) * Math.min(1, dt * 6);
  stepShapePos(dt);
  for (const b of bombs) b.ph += dt * b.spd * s.speedMul * 0.9;

  if (s.scaleIn >= 1) s.timeLeft -= dt;
  if (s.timeLeft < 2.5) {
    const k = Math.ceil(s.timeLeft * 2);
    if (k !== s.lastTick && s.timeLeft > 0) { s.lastTick = k; sfx.tick(); }
  }
  if (s.timeLeft <= 0) failTimeout();
}

/* ======================================================================
   Kesish
   ====================================================================== */
function lineInfo(x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  const ux = dx / len, uy = dy / len;
  return { ux, uy, n: { x: -uy, y: ux }, p0: { x: x0, y: y0 }, len };
}
function distToLine(li, px, py) {
  return Math.abs(li.ux * (py - li.p0.y) - li.uy * (px - li.p0.x));
}
function aimEval(x0, y0, x1, y1) {
  const li = lineInfo(x0, y0, x1, y1);
  if (!li || !shape) return { cuts: false, bomb: false, li: null };
  let pos = false, neg = false;
  for (const v of worldVerts(shape)) {
    const sd = (v.x - li.p0.x) * li.n.x + (v.y - li.p0.y) * li.n.y;
    if (sd > 0.5) pos = true;
    if (sd < -0.5) neg = true;
  }
  let bomb = null;
  for (const b of bombs) {
    const bp = bombPos(b);
    if (distToLine(li, bp.x, bp.y) < BOMB_R + 3) { bomb = bp; break; }
  }
  return { cuts: pos && neg, bomb, li };
}

function emit(x, y, vx, vy, life, size, hue, light) {
  if (particles.length > 420) particles.shift();
  particles.push({ x, y, vx, vy, life: 0, max: life, size, hue, light: light || 62 });
}
function rainbowBurst(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(120, 540);
    emit(x, y, Math.cos(a) * sp, Math.sin(a) * sp, rand(0.7, 1.3), rand(3, 6.5), (a / TAU * 360 + rand(-20, 20) + 360) % 360, 62);
  }
}
function addChunk(pts, dirX, dirY, speed, hue, label, labelColor, spin) {
  const info = polyInfo(pts);
  if (info.area < 1) return;
  chunks.push({
    cx: info.cx, cy: info.cy,
    rel: pts.map((p) => ({ x: p.x - info.cx, y: p.y - info.cy })),
    vx: dirX * speed, vy: dirY * speed - 30,
    rot: 0, vr: spin, age: 0, alpha: 1, hue, label, labelColor, size: Math.sqrt(info.area)
  });
}

function missFeedback() {
  sfx.miss();
  const now = performance.now();
  if (now - lastHint > 700) { lastHint = now; showCallout(T('hint.cut'), '', 'hint'); }
}

function fireCut(x0, y0, x1, y1) {
  if (state !== 'play' || !shape) return;
  const li = lineInfo(x0, y0, x1, y1);
  if (!li || li.len < MIN_SWIPE) return;
  const s = shape;
  const verts = worldVerts(s);
  const A = clipHalf(verts, li.p0, li.n, true);
  const B = clipHalf(verts, li.p0, li.n, false);
  const iA = polyInfo(A), iB = polyInfo(B);
  const total = iA.area + iB.area;
  if (total <= 0 || iA.area < total * 0.004 || iB.area < total * 0.004) { missFeedback(); return; }

  const pa = Math.round(iA.area / total * 1000) / 10;
  const pb = Math.round((100 - pa) * 10) / 10;
  const small = Math.min(pa, pb);
  const la = pa.toFixed(1), lb = pb.toFixed(1);
  const req = Math.round((50 - s.P.tol) * 10) / 10;

  let bombHit = null;
  for (const b of bombs) {
    const bp = bombPos(b);
    if (distToLine(li, bp.x, bp.y) < BOMB_R + 3) { bombHit = bp; break; }
  }

  let outcome;
  if (bombHit) outcome = 'bomb';
  else if (small >= req - 1e-9) outcome = small >= 49.0 - 1e-9 ? 'perfect' : 'good';
  else outcome = 'fail';

  const ends = [];
  for (const v of A) {
    if (Math.abs((v.x - li.p0.x) * li.n.x + (v.y - li.p0.y) * li.n.y) < 1e-3) ends.push(v);
  }
  const e1 = ends.length >= 2 ? ends[0] : { x: s.x, y: s.y };
  const e2 = ends.length >= 2 ? ends[ends.length - 1] : { x: s.x, y: s.y };
  const labelCol = outcome === 'fail' || outcome === 'bomb' ? '#FF3B4E' : (outcome === 'perfect' ? '#FFFFFF' : '#C9FBFF');
  const sp = outcome === 'perfect' ? 260 : (outcome === 'good' ? 170 : 120);
  const nx = li.n.x, ny = li.n.y;
  addChunk(A, nx, ny, sp, s.hue, la, labelCol, rand(-0.9, 0.9));
  addChunk(B, -nx, -ny, sp, s.hue, lb, labelCol, rand(-0.9, 0.9));
  for (let i = 0; i < 26; i++) {
    const t = Math.random();
    const px = e1.x + (e2.x - e1.x) * t, py = e1.y + (e2.y - e1.y) * t;
    const side = Math.random() < 0.5 ? 1 : -1;
    emit(px, py, nx * side * rand(40, 260) + rand(-60, 60), ny * side * rand(40, 260) + rand(-60, 60), rand(0.35, 0.8), rand(2, 4), s.hue, 75);
  }

  laser = { x0, y0, ux: li.ux, uy: li.uy, t: 0 };
  sfx.slice();
  state = 'resolve';
  shape = null;
  bombs = [];
  swipe.active = false; swipe.id = null;

  if (outcome === 'bomb') {
    for (let i = 0; i < 70; i++) {
      const a = rand(0, TAU), v = rand(80, 420);
      emit(bombHit.x, bombHit.y, Math.cos(a) * v, Math.sin(a) * v, rand(0.5, 1.1), rand(3, 6), rand(0, 30), 58);
    }
    sfx.boom(); sfx.shatter();
    shake = 16; vibrate(90);
    if (window.BG3D) window.BG3D.pulse(0, 0.9);
    showCallout(T('c.bomb'), T('c.bombSub'), 'fail');
    pending = { t: 1.05, fn: () => endGame(T('k.bomb')) };
    return;
  }

  if (outcome === 'fail') {
    sfx.shatter(); sfx.fail();
    shake = 11; vibrate(70);
    if (window.BG3D) window.BG3D.pulse(350, 0.7);
    const close = (req - small) <= 3.0;
    showCallout(T(close ? 'c.close' : 'c.fail', { p: small.toFixed(1) }),
      T('c.req', { p: req.toFixed(1) }), close ? 'close' : 'fail');
    pending = { t: 1.05, fn: () => endGame(close ? T('k.close') : T('k.fail')) };
    return;
  }

  streak += 1;
  const acc = 100 - (50 - small) * 2;
  accSum += acc; accCount += 1;
  if (streak > best) { best = streak; store.set('ns_best', best); }
  sfx.cleave(); sfx.ping(streak);

  if (outcome === 'perfect') {
    perfects += 1;
    sfx.bass();
    hitStop = 40; slowDur = 0.55; slowT = 0.55;
    shake = 15;
    rainbowBurst((e1.x + e2.x) / 2, (e1.y + e2.y) / 2, 140);
    doFlash(); vibrate([30, 40, 30]);
    if (window.BG3D) window.BG3D.pulse(s.hue, 1.0);
    showCallout(T('c.perfect'), la + ' | ' + lb, 'perfect');
  } else {
    shake = 6; vibrate(15);
    if (window.BG3D) window.BG3D.pulse(s.hue, 0.55);
    const words = [T('c.w1'), T('c.w2'), T('c.w3')];
    showCallout(words[(streak - 1) % words.length], la + ' | ' + lb, 'good');
  }
  updateHUD(true);
  pending = { t: outcome === 'perfect' ? 1.15 : 0.8, fn: spawnShape };
}

function failTimeout() {
  const s = shape;
  if (!s) return;
  const v = worldVerts(s);
  addChunk(v, 0, -1, 70, s.hue, '', '#FF3B4E', rand(-1, 1));
  sfx.fail();
  shake = 9; vibrate(70);
  state = 'resolve';
  shape = null; bombs = [];
  swipe.active = false; swipe.id = null;
  showCallout(T('c.time'), T('c.timeSub'), 'fail');
  pending = { t: 1.0, fn: () => endGame(T('k.time')) };
}

/* ======================================================================
   O'yinni boshlash va tugatish
   ====================================================================== */
function showOnly(name) {
  ['menu', 'over', 'pause', 'installProg', 'installed', 'downloadScreen'].forEach((k) => {
    if (k !== name && el[k]) el[k].classList.remove('show');
  });
  if (name && el[name]) el[name].classList.add('show');
}

function startGame() {
  if (window.DemoGate && !window.DemoGate.canPlay(GAME_ID)) {
    refreshDemoGateUI();
    triggerInstallFlow();
    return;
  }
  if (window.DemoGate) window.DemoGate.consumeDemo(GAME_ID);
  sfx.unlock();
  requestWake();
  tryLockOrientation();
  streak = 0; accSum = 0; accCount = 0; perfects = 0;
  bestAtStart = best;
  lastLevel = 1;
  chunks = []; particles = []; bombs = []; laser = null; pending = null; shape = null;
  hitStop = 0; slowT = 0; shake = 0; paused = false;
  swipe.id = null; swipe.active = false;
  el.callout.className = 'callout z-[6]';
  showOnly(null);
  body.classList.add('playing');
  updateHUD(false);
  spawnShape();
  if (best === 0) showCallout(T('hint.first'), '', 'hint');
}

function endGame(kicker) {
  state = 'over';
  pending = null;
  body.classList.remove('playing');
  const record = streak > bestAtStart && streak > 0;
  el.overKicker.textContent = record ? T('k.record') : kicker;
  el.overKicker.classList.toggle('record', record);
  el.overScore.textContent = streak;
  el.overBest.textContent = best;
  el.overAcc.textContent = accuracyText();
  el.overPerfect.textContent = perfects;
  refreshDemoGateUI();
  showOnly('over');
}

function goMenu() {
  state = 'menu';
  pending = null; shape = null; bombs = []; chunks = []; particles = [];
  body.classList.remove('playing');
  el.menuBest.textContent = best;
  refreshDemoGateUI();
  showOnly('menu');
}

/* ======================================================================
   Yangilash (har kadr)
   ====================================================================== */
function update(rdt) {
  if (paused) return;
  if (pending) {
    pending.t -= rdt;
    if (pending.t <= 0) { const f = pending.fn; pending = null; f(); }
  }
  let ts = 1;
  if (hitStop > 0) { hitStop -= rdt * 1000; ts = 0; }
  else if (slowT > 0) {
    slowT -= rdt;
    const k = clamp(1 - slowT / slowDur, 0, 1);
    ts = 0.22 + 0.78 * k * k;
  }
  const dt = rdt * ts;

  shake *= Math.exp(-rdt * 9);
  if (shake < 0.1) shake = 0;
  if (laser) { laser.t += rdt; if (laser.t > 0.25) laser = null; }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.max) { particles.splice(i, 1); continue; }
    const drag = Math.pow(0.12, dt);
    p.vx *= drag; p.vy = p.vy * drag + 260 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  for (let i = chunks.length - 1; i >= 0; i--) {
    const c = chunks[i];
    c.age += dt;
    c.vy += 520 * dt;
    c.cx += c.vx * dt; c.cy += c.vy * dt;
    c.rot += c.vr * dt;
    c.alpha = 1 - clamp((c.age - 0.7) / 0.7, 0, 1);
    if (c.alpha <= 0) chunks.splice(i, 1);
  }
  if (state === 'play' && shape) updateShape(dt);
}

/* ======================================================================
   Chizish (shaffof fon — 3D animatsiya orqadan ko'rinadi)
   ====================================================================== */
function pathPoly(pts, ox, oy) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x - ox, pts[0].y - oy);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x - ox, pts[i].y - oy);
  ctx.closePath();
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.clearRect(0, 0, W, H);

  if (state === 'play' || state === 'resolve') {
    const hue = shape ? shape.hue : 260;
    const g = ctx.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, Math.max(W, H) * 0.65);
    g.addColorStop(0, 'hsla(' + hue + ',100%,50%,0.12)');
    g.addColorStop(1, 'rgba(7,7,13,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.save();
  if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));
  drawChunks();
  drawShape();
  drawBombs();
  drawParticles();
  drawLaser();
  drawAim();
  ctx.restore();
  drawTimerBar();
}

function drawShape() {
  if (!shape || state !== 'play') return;
  const s = shape;
  const v = worldVerts(s);
  pathPoly(v, 0, 0);
  const gr = ctx.createLinearGradient(s.x - s.R, s.y - s.R, s.x + s.R, s.y + s.R);
  gr.addColorStop(0, 'hsla(' + s.hue + ',100%,60%,0.34)');
  gr.addColorStop(1, 'hsla(' + ((s.hue + 50) % 360) + ',100%,55%,0.12)');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = s.speedMul > 1.4 ? 5 : 3.2;
  ctx.strokeStyle = 'hsl(' + s.hue + ',100%,68%)';
  ctx.shadowColor = 'hsl(' + s.hue + ',100%,60%)';
  ctx.shadowBlur = (s.speedMul > 1.4 ? 30 : 18) * DPR;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawChunks() {
  for (const c of chunks) {
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.translate(c.cx, c.cy);
    ctx.rotate(c.rot);
    pathPoly(c.rel, 0, 0);
    ctx.fillStyle = 'hsla(' + c.hue + ',100%,60%,0.24)';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'hsl(' + c.hue + ',100%,68%)';
    ctx.shadowColor = 'hsl(' + c.hue + ',100%,60%)';
    ctx.shadowBlur = 14 * DPR;
    ctx.stroke();
    ctx.restore();
  }
  for (const c of chunks) {
    if (!c.label) continue;
    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.font = '800 ' + clamp(c.size * 0.3, 18, 28) + 'px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelColor;
    ctx.shadowColor = c.labelColor;
    ctx.shadowBlur = 10 * DPR;
    ctx.fillText(c.label + '%', c.cx, c.cy);
    ctx.restore();
  }
}

function drawBombs() {
  if (!bombs.length || !shape) return;
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 120);
  for (const b of bombs) {
    const p = bombPos(b);
    ctx.save();
    ctx.shadowColor = '#FF3B4E';
    ctx.shadowBlur = (12 + pulse * 10) * DPR;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FF3B4E';
    ctx.fillStyle = 'rgba(255,59,78,0.22)';
    ctx.beginPath(); ctx.arc(p.x, p.y, BOMB_R, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p.x - 5.5, p.y - 5.5); ctx.lineTo(p.x + 5.5, p.y + 5.5);
    ctx.moveTo(p.x + 5.5, p.y - 5.5); ctx.lineTo(p.x - 5.5, p.y + 5.5);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles() {
  if (!particles.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of particles) {
    const a = 1 - p.life / p.max;
    ctx.fillStyle = 'hsla(' + p.hue + ',100%,' + p.light + '%,' + a.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size / 2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawLaser() {
  if (!laser) return;
  const a = 1 - laser.t / 0.25;
  const L = Math.max(W, H) * 2;
  const ax = laser.x0 - laser.ux * L, ay = laser.y0 - laser.uy * L;
  const bx = laser.x0 + laser.ux * L, by = laser.y0 + laser.uy * L;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(25,242,255,' + (a * 0.55).toFixed(3) + ')';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.restore();
}

function drawAim() {
  if (!swipe.active || swipe.id === null || state !== 'play') return;
  const { x0, y0, x1, y1 } = swipe;
  ctx.save();
  ctx.lineCap = 'round';
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  let col = 'rgba(180,255,255,0.95)';
  if (len >= MIN_SWIPE) {
    const ev = aimEval(x0, y0, x1, y1);
    if (ev.bomb) col = 'rgba(255,59,78,0.98)';
    else if (!ev.cuts) col = 'rgba(180,255,255,0.3)';
    const L = Math.max(W, H) * 2;
    const ux = dx / len, uy = dy / len;
    ctx.strokeStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 14 * DPR;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x0 - ux * L, y0 - uy * L);
    ctx.lineTo(x0 + ux * L, y0 + uy * L);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(x0, y0, 6, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x1, y1, 9, 0, TAU);
  ctx.lineWidth = 2.4; ctx.strokeStyle = col; ctx.stroke();
  ctx.restore();
}

function drawTimerBar() {
  if (state !== 'play' || !shape) return;
  const r = clamp(shape.timeLeft / shape.timeMax, 0, 1);
  const wMax = W * 0.72;
  const y = H - 24;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.moveTo(W / 2 - wMax / 2, y); ctx.lineTo(W / 2 + wMax / 2, y); ctx.stroke();
  const col2 = r > 0.35 ? 'hsl(' + shape.hue + ',100%,62%)' : '#FF3B4E';
  ctx.strokeStyle = col2;
  ctx.shadowColor = col2;
  ctx.shadowBlur = 10 * DPR;
  ctx.beginPath(); ctx.moveTo(W / 2 - wMax * r / 2, y); ctx.lineTo(W / 2 + wMax * r / 2, y); ctx.stroke();
  ctx.restore();
}

/* ======================================================================
   Kiritish
   ====================================================================== */
function toLocal(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function cancelSwipe() { swipe.id = null; swipe.active = false; }

canvas.addEventListener('pointerdown', (e) => {
  sfx.unlock();
  if (!e.isPrimary) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (state !== 'play' || paused) return;
  const p = toLocal(e);
  swipe.id = e.pointerId; swipe.active = true;
  swipe.x0 = swipe.x1 = p.x; swipe.y0 = swipe.y1 = p.y;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (!swipe.active || e.pointerId !== swipe.id) return;
  const p = toLocal(e);
  swipe.x1 = p.x; swipe.y1 = p.y;
  e.preventDefault();
});
canvas.addEventListener('pointerup', (e) => {
  if (!swipe.active || e.pointerId !== swipe.id) return;
  const p = toLocal(e);
  swipe.x1 = p.x; swipe.y1 = p.y;
  const { x0, y0, x1, y1 } = swipe;
  cancelSwipe();
  try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (state !== 'play' || paused) return;
  if (Math.hypot(x1 - x0, y1 - y0) >= MIN_SWIPE) fireCut(x0, y0, x1, y1);
  else {
    const now = performance.now();
    if (now - lastHint > 1500) { lastHint = now; showCallout(T('hint.swipe'), '', 'hint'); }
  }
  e.preventDefault();
});
canvas.addEventListener('pointercancel', (e) => { if (e.pointerId === swipe.id) cancelSwipe(); });
canvas.addEventListener('lostpointercapture', (e) => { if (e.pointerId === swipe.id) cancelSwipe(); });

document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
['gesturestart', 'gesturechange', 'gestureend'].forEach((n) =>
  document.addEventListener(n, (e) => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (e) => {
  if (e.target && e.target.closest && e.target.closest('.screen, dialog')) return;
  e.preventDefault();
}, { passive: false });
document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

/* ======================================================================
   Wake Lock & Pauza
   ====================================================================== */
let wakeLock = null;
async function requestWake() {
  try {
    if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { wakeLock = null; }
}
function tryLockOrientation() {
  try {
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => {});
  } catch (e) { /* ignore */ }
}
function pauseGame() {
  if (paused || (state !== 'play' && state !== 'resolve')) return;
  paused = true;
  cancelSwipe();
  el.pause.classList.add('show');
}
function resumeGame() {
  if (!paused) return;
  paused = false;
  skipDt = true;
  el.pause.classList.remove('show');
  requestWake();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelSwipe(); pauseGame(); }
  else if (state === 'play' || state === 'resolve') requestWake();
});
window.addEventListener('pagehide', () => { cancelSwipe(); pauseGame(); });

/* ======================================================================
   Menyu & Tugmalar
   ====================================================================== */
let lastUi = 0;
function onTap(node, fn) {
  if (!node) return;
  let down = null, doneAt = -1e9;
  const fire = () => {
    const now = performance.now();
    if (now - lastUi < 220) return;
    lastUi = now;
    fn();
  };
  node.addEventListener('pointerdown', (e) => { if (e.isPrimary) down = { x: e.clientX, y: e.clientY }; });
  node.addEventListener('pointercancel', () => { down = null; });
  node.addEventListener('pointerup', (e) => {
    if (!down || !e.isPrimary) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved > 28) return;
    doneAt = performance.now();
    fire();
  });
  node.addEventListener('click', () => { if (performance.now() - doneAt < 700) return; fire(); });
}

function applyMuteClass() { body.classList.toggle('muted', sfx.isMuted()); }
document.querySelectorAll('[data-sound]').forEach((b) => {
  b.addEventListener('click', () => { sfx.unlock(); sfx.setMuted(!sfx.isMuted()); applyMuteClass(); });
});
applyMuteClass();

document.querySelectorAll('[data-lang]').forEach((b) => {
  onTap(b, () => I18N.set(b.getAttribute('data-lang')));
});
I18N.apply();
I18N.onChange(() => {
  updateHUD(false);
  if (state === 'over') el.overKicker.textContent = T('over.kicker');
  refreshDemoGateUI();
  if (window.Presence && lastPresenceSnap) renderPresence(lastPresenceSnap);
});

onTap(el.btnPlay, startGame);
onTap(el.btnRestart, startGame);
onTap(el.btnMenu, goMenu);
onTap(el.btnResume, resumeGame);
onTap(el.btnIosOk, () => el.iosGuide.close());
onTap(el.btnManualOk, () => el.manualGuide.close());
onTap(el.btnInstalledOk, () => showOnly(state === 'over' ? 'over' : 'menu'));
onTap(el.btnShare, shareScore);

// Light-dismiss fallback for Safari on <dialog closedby="any">
if (!('closedBy' in HTMLDialogElement.prototype)) {
  [el.iosGuide, el.manualGuide].forEach((dlg) => {
    if (!dlg) return;
    const outside = (e) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOut = false;
    dlg.addEventListener('pointerdown', (e) => { pressedOut = outside(e); });
    dlg.addEventListener('pointerup', (e) => { if (pressedOut && outside(e)) dlg.close(); });
  });
}

async function shareScore() {
  const url = location.href.split('#')[0].split('?')[0];
  const text = T('share.text', { n: streak, best: best });
  try {
    if (navigator.share) { await navigator.share({ title: 'Neon Slice 50/50', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const full = text + ' ' + url;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(full);
      toast(T('toast.copied'));
      return;
    }
  } catch (e) { /* fallback */ }
  toast(T('toast.copyFail'));
}

/* 3D tilt (menyudagi karta) */
function tilt(e) {
  const r = el.card3d.getBoundingClientRect();
  const px = (e.clientX - (r.left + r.width / 2)) / r.width;
  const py = (e.clientY - (r.top + r.height / 2)) / r.height;
  el.card3d.style.setProperty('--ry', clamp(px * 22, -24, 24).toFixed(1) + 'deg');
  el.card3d.style.setProperty('--rx', clamp(-py * 22, -24, 24).toFixed(1) + 'deg');
}
function untilt() { el.card3d.style.setProperty('--ry', '0deg'); el.card3d.style.setProperty('--rx', '0deg'); }
el.stage.addEventListener('pointermove', tilt);
['pointerleave', 'pointerup', 'pointercancel'].forEach((n) => el.stage.addEventListener(n, untilt));

/* ======================================================================
   Jonli Onlayn (Yashil indikator)
   ====================================================================== */
let lastPresenceSnap = null;
function renderPresence(snap) {
  lastPresenceSnap = snap;
  document.querySelectorAll('[data-online-pill]').forEach((pill) => {
    const txt = pill.querySelector('[data-online-text]');
    if (!snap.online) {
      pill.classList.add('is-offline');
      if (txt) txt.textContent = T('presence.offline');
    } else {
      pill.classList.remove('is-offline');
      if (txt) txt.textContent = T('presence.inGame', { n: snap.roomCount, total: snap.total });
    }
  });
}
if (window.Presence) {
  const p = window.Presence.create({ room: GAME_ID });
  p.subscribe(renderPresence);
}

/* ======================================================================
   O'rnatish (PWA)
   ====================================================================== */
let deferredPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  refreshDemoGateUI();
});
window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  el.installProg.classList.remove('show');
  if (!(el.downloadScreen && el.downloadScreen.classList.contains('show'))) {
    showOnly('installed');
  }
  refreshDemoGateUI();
});
try {
  const mq = window.matchMedia('(display-mode: standalone)');
  const onChange = () => { refreshDemoGateUI(); if (isStandalone()) tryLockOrientation(); };
  if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
} catch (e) { /* ignore */ }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function animateBar(ms) {
  const t0 = performance.now();
  el.barFill.style.width = '0%';
  el.barTitle.textContent = T('bar.load');
  for (;;) {
    const k = clamp((performance.now() - t0) / ms, 0, 1);
    el.barFill.style.width = (k * 100).toFixed(0) + '%';
    if (k > 0.5) el.barTitle.textContent = T('bar.install');
    if (k >= 1) break;
    await sleep(40);
  }
}
async function runInstall() {
  const dp = deferredPrompt;
  showOnly('installProg');
  await animateBar(900);
  el.installProg.classList.remove('show');
  if (state === 'over') el.over.classList.add('show'); else el.menu.classList.add('show');
  try {
    await dp.prompt();
    await dp.userChoice;
  } catch (e) {
    toast(T('toast.installFail'));
  }
  deferredPrompt = null;
}
function triggerInstallFlow(skipConfirm) {
  if (isStandalone()) return;
  if (window.InstallUI) {
    window.InstallUI.start({
      appId: GAME_ID,
      title: 'Neon Slice 50/50',
      skipConfirm: !!skipConfirm,
      onInstalled: () => { refreshDemoGateUI(); }
    });
    return;
  }
  if (deferredPrompt) runInstall();
  else if (isIOS && el.iosGuide && el.iosGuide.showModal) el.iosGuide.showModal();
  else if (el.manualGuide && el.manualGuide.showModal) el.manualGuide.showModal();
  else toast(T('toast.installManual'));
}
onTap(el.btnInstall, () => triggerInstallFlow(false));
onTap(el.btnMenuInstallBig, () => triggerInstallFlow(false));
onTap(el.btnOverInstallBig, () => triggerInstallFlow(false));
onTap(el.btnDlDownload, () => triggerInstallFlow(true));
onTap(el.btnDlPlay, startGame);

/* ======================================================================
   Asosiy sikl
   ====================================================================== */
let lastT = 0;
let skipDt = false;
function frame(t) {
  requestAnimationFrame(frame);
  let rdt = (t - lastT) / 1000;
  lastT = t;
  if (skipDt || !(rdt > 0)) { rdt = 0; skipDt = false; }
  rdt = Math.min(rdt, 0.05);
  try { update(rdt); render(); } catch (err) { if (window.console) console.error(err); }
}

function boot() {
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
  el.menuBest.textContent = best;
  refreshDemoGateUI();
  if (window.DemoGate) {
    window.DemoGate.syncDemoUsed(GAME_ID).then((used) => { if (used) refreshDemoGateUI(); });
  }
  if (isStandalone()) { body.classList.add('standalone'); tryLockOrientation(); }
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
  const wantDownload = /[?&](download|autoinstall)=1/.test(location.search);
  const canPlay = window.DemoGate ? window.DemoGate.canPlay(GAME_ID) : true;
  if (wantDownload || (!isStandalone() && !canPlay)) {
    showOnly('downloadScreen');
  }
  if (/[?&]test=1/.test(location.search)) {
    window.__ns = {
      state: () => state, paused: () => paused,
      shape: () => (shape ? { verts: worldVerts(shape), x: shape.x, y: shape.y, time: shape.timeLeft, L: shape.L, tol: shape.P.tol } : null),
      streak: () => streak, best: () => best, size: () => ({ W, H }),
      bombs: () => bombs.map(bombPos),
      freeze: () => { if (shape) { shape.P.rotSpd = 0; shape.amp = 0; shape.timeLeft = 999; shape.timeMax = 999; } },
      expire: () => { if (shape) shape.timeLeft = 0.01; }
    };
  }
}
boot();
})();
