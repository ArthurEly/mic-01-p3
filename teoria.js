'use strict';
// ============================================================================
// MIC 01 (P3) — Trilha teórica passo a passo
// Motor de "palcos" (canvas + passos) e as cenas animadas de cada capítulo.
// Cada .stage no HTML aponta para uma cena (data-scene); cada .step traz em
// data-set os parâmetros-alvo e o motor interpola suavemente até eles.
// Os números são qualitativos: servem para mostrar tendências, não para cálculo.
// ============================================================================

const TAU = Math.PI * 2;
const C = {
  bg: '#0b1120', panel: 'rgba(21,31,50,0.88)', axis: '#64748b',
  text: '#e2e8f0', muted: '#94a3b8', dim: '#475569',
  blue: '#38bdf8', green: '#34d399', amber: '#facc15', rose: '#fb7185', purple: '#c084fc', orange: '#fb923c',
  e: '#7dd3fc', h: '#fda4af',
  pReg: '#14324a', nReg: '#2b313d', npReg: '#3b4352', ppReg: '#1f557c', intr: '#232b3a', dep: '#0a0f1c',
  metal: '#7c8799'
};

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace(/^-(0,0+)$/, '$1');
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- desenho
function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
}

// Texto com subscrito _{..} e sobrescrito ^{..}; o.bg desenha uma "pílula" atrás.
function T(c, s, x, y, o = {}) {
  const size = o.size || 13, segs = [];
  let buf = '';
  for (let i = 0; i < s.length;) {
    const ch = s[i];
    if ((ch === '_' || ch === '^') && s[i + 1] === '{') {
      if (buf) { segs.push({ t: buf, k: 0 }); buf = ''; }
      const j = s.indexOf('}', i);
      segs.push({ t: s.slice(i + 2, j), k: ch === '_' ? 1 : 2 });
      i = j + 1;
    } else { buf += ch; i++; }
  }
  if (buf) segs.push({ t: buf, k: 0 });
  const font = g => `${o.bold ? 700 : 500} ${g.k ? Math.round(size * 0.72) : size}px Inter, system-ui, sans-serif`;
  let tw = 0;
  for (const g of segs) { c.font = font(g); g.w = c.measureText(g.t).width; tw += g.w; }
  let x0 = o.align === 'center' ? x - tw / 2 : o.align === 'right' ? x - tw : x;
  if (o.bg) {
    c.fillStyle = o.bg; rr(c, x0 - 7, y - size * 0.8, tw + 14, size * 1.6, 7); c.fill();
    if (o.border) { c.strokeStyle = o.border; c.lineWidth = 1.2; c.stroke(); }
  }
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = o.color || C.text;
  for (const g of segs) {
    c.font = font(g);
    c.fillText(g.t, x0, y + (g.k === 1 ? size * 0.32 : g.k === 2 ? -size * 0.38 : 0));
    x0 += g.w;
  }
  return tw;
}

function arrow(c, x1, y1, x2, y2, col, w = 2, hd = 8) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(a) * hd * 0.7, y2 - Math.sin(a) * hd * 0.7); c.stroke();
  c.beginPath(); c.moveTo(x2, y2);
  c.lineTo(x2 - hd * Math.cos(a - 0.45), y2 - hd * Math.sin(a - 0.45));
  c.lineTo(x2 - hd * Math.cos(a + 0.45), y2 - hd * Math.sin(a + 0.45));
  c.closePath(); c.fill();
}
function darrow(c, x1, y1, x2, y2, col, w = 1.5) { arrow(c, (x1 + x2) / 2, (y1 + y2) / 2, x1, y1, col, w, 7); arrow(c, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2, col, w, 7); }

function el(c, x, y, r = 3, a = 1) { if (a <= 0.01) return; c.globalAlpha = a; c.fillStyle = C.e; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
function ho(c, x, y, r = 3, a = 1) { if (a <= 0.01) return; c.globalAlpha = a; c.strokeStyle = C.h; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalAlpha = 1; }
function ion(c, x, y, plus, a = 1) {
  if (a <= 0.01) return;
  c.globalAlpha = a; c.strokeStyle = plus ? '#fca5a5' : '#93c5fd'; c.lineWidth = 1.2;
  c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.moveTo(x - 2.5, y); c.lineTo(x + 2.5, y);
  if (plus) { c.moveTo(x, y - 2.5); c.lineTo(x, y + 2.5); }
  c.stroke(); c.globalAlpha = 1;
}
function flash(c, x, y, life, col = C.amber) {
  c.globalAlpha = clamp(life * 2, 0, 1); c.strokeStyle = col; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, Math.max(0.5, 3 + (0.5 - life) * 18), 0, TAU); c.stroke(); c.globalAlpha = 1;
}
function wave(c, x1, y1, x2, y2, col, amp = 4, wl = 10, ph = 0, w = 2, head = true) {
  const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
  c.save(); c.translate(x1, y1); c.rotate(a); c.strokeStyle = col; c.lineWidth = w; c.beginPath();
  for (let s = 0; s <= L; s += 1.5) {
    const env = Math.min(1, s / 6, (L - s) / 6);
    const yy = Math.sin(s / wl * TAU - ph) * amp * env;
    s ? c.lineTo(s, yy) : c.moveTo(s, yy);
  }
  c.stroke();
  if (head) { c.fillStyle = col; c.beginPath(); c.moveTo(L + 6, 0); c.lineTo(L - 2, -4); c.lineTo(L - 2, 4); c.fill(); }
  c.restore();
}
function glowPt(c, x, y, col, r = 5) {
  c.save(); c.shadowColor = col; c.shadowBlur = 14; c.fillStyle = col;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
}
function panel(c, x, y, w, h, title) {
  c.fillStyle = C.panel; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = '#26324a'; c.lineWidth = 1; c.stroke();
  if (title) T(c, title, x + 12, y + 15, { size: 12.5, bold: true, color: C.muted });
}
function ground(c, x, y, col = C.muted) {
  c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
  c.moveTo(x - 10, y); c.lineTo(x + 10, y); c.moveTo(x - 6, y + 4); c.lineTo(x + 6, y + 4); c.moveTo(x - 2, y + 8); c.lineTo(x + 2, y + 8); c.stroke();
}
function polyPos(pts, s) { // posição ao longo de uma poligonal, s em [0,1]
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let d = clamp(s, 0, 1) * L;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? d / seg[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; }
    d -= seg[i];
  }
  return pts[pts.length - 1];
}
function line(c, pts, col, w = 2, dash) {
  c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath();
  pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); c.setLineDash([]);
}

// ---------------------------------------------------------------- gráficos
function plot(c, b, xr, yr, o = {}) {
  const X = v => b.x + (v - xr[0]) / (xr[1] - xr[0]) * b.w;
  const Y = v => b.y + b.h - (v - yr[0]) / (yr[1] - yr[0]) * b.h;
  if (!o.nobg) panel(c, b.x - 42, b.y - 34, b.w + 60, b.h + 68);
  if (o.title) T(c, o.title, b.x - 30, b.y - 18, { size: 12.5, bold: true, color: C.text });
  const x0 = X(clamp(0, xr[0], xr[1])), y0 = Y(clamp(0, yr[0], yr[1]));
  c.strokeStyle = C.axis; c.lineWidth = 1.2; c.beginPath();
  c.moveTo(b.x, y0); c.lineTo(b.x + b.w, y0); c.moveTo(x0, b.y + b.h); c.lineTo(x0, b.y); c.stroke();
  arrow(c, b.x + b.w - 2, y0, b.x + b.w + 6, y0, C.axis, 1.2, 6);
  arrow(c, x0, b.y + 2, x0, b.y - 6, C.axis, 1.2, 6);
  (o.xt || []).forEach(v => { c.strokeStyle = C.axis; c.beginPath(); c.moveTo(X(v), y0 - 3); c.lineTo(X(v), y0 + 3); c.stroke(); T(c, String(v).replace('.', ','), X(v), y0 + 11, { align: 'center', size: 10, color: C.dim }); });
  if (o.xl) T(c, o.xl, b.x + b.w + 4, y0 + 24, { align: 'right', size: 11.5, color: C.muted });
  if (o.yl) T(c, o.yl, x0 + 8, b.y - 4, { size: 11.5, color: C.muted });
  return { X, Y, b };
}
function clip(c, b, fn) { c.save(); c.beginPath(); c.rect(b.x - 3, b.y - 8, b.w + 10, b.h + 11); c.clip(); fn(); c.restore(); }
function curve(c, P, f, x1, x2, col, w = 2, dash = null, n = 100) {
  c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath();
  for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, y = f(x); i ? c.lineTo(P.X(x), P.Y(y)) : c.moveTo(P.X(x), P.Y(y)); }
  c.stroke(); c.setLineDash([]);
}
function pill(c, s, x, y, col, align = 'left', size = 12.5) {
  return T(c, s, x, y, { size, bold: true, color: col, bg: 'rgba(15,23,42,0.92)', border: col, align });
}

// ============================================================================
// MOTOR DOS PALCOS
// ============================================================================
const SCENES = {};
const STAGES = [];

class Stage {
  constructor(root) {
    this.root = root; this.S = SCENES[root.dataset.scene];
    this.cv = root.querySelector('canvas'); this.ctx = this.cv.getContext('2d');
    this.W = this.S.w || 960; this.H = this.S.h || 560;
    this.cv.style.aspectRatio = `${this.W} / ${this.H}`;
    this.p = { ...this.S.params }; this.tg = { ...this.S.params };
    this.st = this.S.init ? this.S.init(this) : {};
    this.t = 0; this.idx = 0; this.visible = false;
    this.steps = [...root.querySelectorAll('.step')];
    this.ins = [...root.querySelectorAll('input[data-p]')];
    this.ins.forEach(i => i.addEventListener('input', () => {
      const k = i.dataset.p; this.tg[k] = +i.value;
      if (this.S.discrete && this.S.discrete.includes(k)) this.p[k] = +i.value;
      this.labels();
    }));
    root.querySelectorAll('[data-set-btn]').forEach(b => b.addEventListener('click', () => {
      const set = JSON.parse(b.dataset.setBtn); Object.assign(this.tg, set); this.syncInputs();
    }));
    this.dots = root.querySelector('.dots');
    if (this.dots) this.steps.forEach((s, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.title = s.querySelector('h4') ? s.querySelector('h4').textContent : `Passo ${i + 1}`;
      b.setAttribute('aria-label', `Passo ${i + 1}: ${b.title}`);
      b.addEventListener('click', () => this.go(i)); this.dots.appendChild(b);
    });
    const prev = root.querySelector('.prev'), next = root.querySelector('.next');
    if (prev) prev.addEventListener('click', () => this.go(this.idx - 1));
    if (next) next.addEventListener('click', () => this.go(this.idx + 1));
    this.prevB = prev; this.nextB = next; this.counter = root.querySelector('.counter');
    this.resize();
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(this.cv);
    this.go(0, true);
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    this.cv.width = Math.max(2, Math.round(r.width * d));
    this.cv.height = Math.max(2, Math.round(r.width * this.H / this.W * d));
  }
  go(i, snap) {
    if (!this.steps.length) return;
    i = clamp(i, 0, this.steps.length - 1); this.idx = i;
    this.steps.forEach((s, k) => s.classList.toggle('active', k === i));
    if (this.dots) [...this.dots.children].forEach((b, k) => { b.classList.toggle('active', k === i); b.classList.toggle('seen', k < i); });
    if (this.counter) this.counter.textContent = `Passo ${i + 1} de ${this.steps.length}`;
    if (this.prevB) this.prevB.disabled = i === 0;
    if (this.nextB) this.nextB.disabled = i === this.steps.length - 1;
    const set = JSON.parse(this.steps[i].dataset.set || '{}');
    Object.assign(this.tg, set);
    if (this.S.discrete) this.S.discrete.forEach(k => { if (k in set) this.p[k] = set[k]; });
    if (snap) Object.assign(this.p, this.tg);
    this.syncInputs();
    if (this.S.onStep) this.S.onStep(this, set);
  }
  syncInputs() { this.ins.forEach(inp => { if (inp.dataset.p in this.tg) inp.value = this.tg[inp.dataset.p]; }); this.labels(); }
  labels() {
    this.root.querySelectorAll('[data-v]').forEach(e => {
      const k = e.dataset.v, v = this.tg[k];
      e.textContent = this.S.fmt && this.S.fmt[k] ? this.S.fmt[k](v) : fmt(v, 2);
    });
  }
  frame(dt) {
    const a = 1 - Math.exp(-dt * (this.S.speed || 3.2));
    for (const k in this.tg) this.p[k] += (this.tg[k] - this.p[k]) * a;
    this.t += dt;
    const c = this.ctx;
    c.setTransform(this.cv.width / this.W, 0, 0, this.cv.height / this.H, 0, 0);
    c.fillStyle = C.bg; c.fillRect(0, 0, this.W, this.H);
    this.S.draw(c, this.p, this.st, dt, this);
  }
}

function initStages() {
  document.querySelectorAll('.stage').forEach(r => { if (SCENES[r.dataset.scene]) STAGES.push(new Stage(r)); });
  const io = new IntersectionObserver(es => es.forEach(e => {
    const s = STAGES.find(x => x.root === e.target); if (s) s.visible = e.isIntersecting;
  }), { rootMargin: '120px' });
  STAGES.forEach(s => io.observe(s.root));

  // Setas do teclado avançam o palco que está no meio da tela.
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const mid = innerHeight / 2;
    const s = STAGES.find(x => { const r = x.root.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
    if (!s) return;
    e.preventDefault(); s.go(s.idx + (e.key === 'ArrowRight' ? 1 : -1));
  });

  // Modo captura (#shot=cena:passo): mostra só um palco, já "aquecido". Usado para conferir as cenas.
  const m = location.hash.match(/^#shot=(\w+):(\d+)/);
  if (m) {
    const s = STAGES.find(x => x.root.dataset.scene === m[1]);
    if (s) {
      document.body.classList.add('shot'); document.body.prepend(s.root); s.resize();
      s.go(+m[2] - 1, true); s.visible = true;
      for (let i = 0; i < 240; i++) s.frame(1 / 60);
    }
  }

  let last = performance.now();
  const tick = now => {
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now; // o timestamp do rAF pode vir antes de "last"
    for (const s of STAGES) if (s.visible) s.frame(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // Destaque do capítulo atual na navegação.
  const links = [...document.querySelectorAll('.chap-nav a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const so = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => so.observe(s));
}
document.addEventListener('DOMContentLoaded', initStages);

// ============================================================================
// JUNÇÃO PN genérica (usada nos fundamentos e na fotônica)
// ============================================================================
function makeCarriers(seed) {
  const R = rng(seed), mk = n => Array.from({ length: n }, () => ({ u: R(), w: R(), ph: R() * TAU }));
  return { nE: mk(64), pH: mk(64), iE: mk(8), iH: mk(8), R };
}
// Desenha blocos N|P, depleção, íons, portadores e o diagrama de bandas.
function pnView(c, cr, o) {
  const { X0, X1, M, Y0, Y1, EcN, G = 80, t } = o;
  const dop = o.dop ?? 1, j = o.join ?? 1, sep = (1 - j) * 34, joined = j > 0.97;
  const Vbi = 0.8, v = Math.min(o.v, 0.74);
  const wd = joined ? (o.wd0 || 110) * dop * Math.sqrt(Math.max(0.03, (Vbi - v) / Vbi)) : 0;
  const xl = M - wd / 2, xr = M + wd / 2;
  const nX = u => X0 - sep + u * (M - X0), pX = u => M + sep + u * (X1 - M);
  const yIn = w => Y0 + 12 + w * (Y1 - Y0 - 24);
  const depA = x => (x > xl && x < xr) ? 0 : clamp(Math.min(Math.abs(x - xl), Math.abs(x - xr)) / 7, 0, 1);
  const jig = (q, a = 2.5) => [Math.sin(t * 2.1 + q.ph) * a, Math.cos(t * 1.7 + q.ph * 1.3) * a];

  // blocos
  const rad = 2 + 8 * (1 - j);
  c.fillStyle = C.intr; rr(c, X0 - sep, Y0, M - X0, Y1 - Y0, rad); c.fill(); rr(c, M + sep, Y0, X1 - M, Y1 - Y0, rad); c.fill();
  c.globalAlpha = dop; c.fillStyle = C.nReg; rr(c, X0 - sep, Y0, M - X0, Y1 - Y0, rad); c.fill();
  c.fillStyle = C.pReg; rr(c, M + sep, Y0, X1 - M, Y1 - Y0, rad); c.fill(); c.globalAlpha = 1;
  if (wd > 1) {
    c.fillStyle = 'rgba(10,15,28,0.82)'; c.fillRect(xl, Y0, wd, Y1 - Y0);
    c.strokeStyle = 'rgba(148,163,184,0.6)'; c.setLineDash([4, 4]); c.lineWidth = 1;
    c.beginPath(); c.moveTo(xl, Y0); c.lineTo(xl, Y1); c.moveTo(xr, Y0); c.lineTo(xr, Y1); c.stroke(); c.setLineDash([]);
  }
  // íons fixos (só "aparecem" de verdade dentro da depleção)
  if (dop > 0.05 && o.ions !== false) {
    for (let gx = X0 + 11; gx < M - 4; gx += 22) for (let gy = Y0 + 14; gy < Y1 - 6; gy += 26) {
      const x = gx - sep; ion(c, x, gy, true, dop * ((x > xl && x < xr) ? 0.95 : 0.13));
    }
    for (let gx = M + 11; gx < X1 - 4; gx += 22) for (let gy = Y0 + 14; gy < Y1 - 6; gy += 26) {
      const x = gx + sep; ion(c, x, gy, false, dop * ((x > xl && x < xr) ? 0.95 : 0.13));
    }
  }
  // portadores livres
  cr.nE.forEach(q => { const x = nX(q.u), [dx, dy] = jig(q); el(c, x + dx, yIn(q.w) + dy, 3, dop * depA(x)); });
  cr.pH.forEach(q => { const x = pX(q.u), [dx, dy] = jig(q); ho(c, x + dx, yIn(q.w) + dy, 3.2, dop * depA(x)); });
  const ia = 1 - 0.75 * dop;
  cr.iE.forEach((q, i) => { const x = i % 2 ? pX(q.u) : nX(q.u), [dx, dy] = jig(q); el(c, x + dx, yIn(q.w) + dy, 3, ia * depA(x)); });
  cr.iH.forEach((q, i) => { const x = i % 2 ? nX(q.w) : pX(q.w), [dx, dy] = jig(q); ho(c, x + dx, yIn(q.u) + dy, 3.2, ia * depA(x)); });
  if (wd > 26 && o.field !== false) { arrow(c, xl + 6, Y1 - 12, xr - 6, Y1 - 12, C.amber, 1.6, 7); T(c, 'campo E', M, Y1 - 26, { align: 'center', size: 10.5, color: C.amber, bg: 'rgba(10,15,28,0.9)' }); }

  // bandas
  const off = lerp(G / 2, 10, dop), B0 = G - 2 * off;
  const B = j * (v >= 0 ? B0 * (1 - v / Vbi) : B0 + 24 * (-v));
  const EcP = EcN - B;
  const Ec = x => { if (!joined || wd < 1) return x < M ? EcN : EcP; if (x <= xl) return EcN; if (x >= xr) return EcP; return lerp(EcN, EcP, sm((x - xl) / (xr - xl))); };
  const Ev = x => Ec(x) + G;
  const segs = joined ? [[X0, X1]] : [[X0 - sep, M - sep], [M + sep, X1 + sep]];
  for (const [a, b] of segs) {
    c.fillStyle = 'rgba(56,189,248,0.07)'; c.beginPath();
    for (let x = a; x <= b; x += 3) c.lineTo(x, Ec(x)); for (let x = b; x >= a; x -= 3) c.lineTo(x, Ev(x)); c.closePath(); c.fill();
    c.lineWidth = 2.6; c.strokeStyle = C.blue; c.beginPath(); for (let x = a; x <= b; x += 3) x === a ? c.moveTo(x, Ec(x)) : c.lineTo(x, Ec(x)); c.stroke();
    c.strokeStyle = C.purple; c.beginPath(); for (let x = a; x <= b; x += 3) x === a ? c.moveTo(x, Ev(x)) : c.lineTo(x, Ev(x)); c.stroke();
  }
  const EfN = EcN + off, EfP = EcP + G - off;
  c.strokeStyle = C.amber; c.lineWidth = 1.4; c.setLineDash([6, 5]); c.beginPath();
  c.moveTo(X0 - sep, EfN); c.lineTo(joined ? xl : M - sep, EfN); c.moveTo(joined ? xr : M + sep, EfP); c.lineTo(X1 + sep, EfP); c.stroke(); c.setLineDash([]);
  if (o.bandLabels !== false) {
    T(c, 'E_{C}', X0 - sep - 6, EcN, { align: 'right', size: 12, color: C.blue, bold: true });
    T(c, 'E_{V}', X0 - sep - 6, EcN + G, { align: 'right', size: 12, color: C.purple, bold: true });
    T(c, 'E_{F}', X1 + sep + 6, EfP, { size: 12, color: C.amber, bold: true });
  }
  // portadores nas bandas
  cr.nE.slice(0, Math.round(6 + 14 * dop)).forEach(q => { const x = nX(q.u), [dx] = jig(q, 2); el(c, x + dx, Ec(x) - 5 - q.w * 11, 2.6, depA(x) * (0.35 + 0.65 * dop)); });
  cr.pH.slice(0, Math.round(6 + 14 * dop)).forEach(q => { const x = pX(q.u), [dx] = jig(q, 2); ho(c, x + dx, Ev(x) + 5 + q.w * 11, 2.8, depA(x) * (0.35 + 0.65 * dop)); });
  cr.iE.slice(0, 4).forEach((q, i) => { const x = i % 2 ? pX(q.u) : nX(q.u); el(c, x, Ec(x) - 5 - q.w * 6, 2.6, ia * depA(x)); });
  cr.iH.slice(0, 4).forEach((q, i) => { const x = i % 2 ? nX(q.w) : pX(q.w); ho(c, x, Ev(x) + 5 + q.u * 6, 2.8, ia * depA(x)); });
  return { xl, xr, wd, Ec, Ev, yIn, EcN, EcP, B, B0, joined, v, EfN, EfP, sep };
}

// partículas de fluxo de uma junção (injeção direta + fuga reversa)
function pnFlows(st, g, v, dt, rateScale = 1, recRange = 170) {
  const R = st.R;
  if (g.joined) {
    if (v > 0.2) st.acc += dt * rateScale * clamp(45 * Math.exp((v - 0.66) / 0.05), 0, 40);
    if (v < -0.15) st.acc2 += dt * 1.1;
  }
  while (st.acc >= 1) {
    st.acc--;
    st.flow.push({ k: 'e', x: g.xl - 30 - R() * 40, y: R(), vx: 75 + R() * 30, end: g.xr + 10 + R() * recRange, rec: true });
    st.flow.push({ k: 'h', x: g.xr + 30 + R() * 40, y: R(), vx: -(75 + R() * 30), end: g.xl - 10 - R() * recRange, rec: true });
  }
  while (st.acc2 >= 1) {
    st.acc2--;
    st.flow.push({ k: 'e', x: g.xr + 6 + R() * 50, y: R(), vx: -170, end: g.xl - 40, rec: false });
    st.flow.push({ k: 'h', x: g.xl - 6 - R() * 50, y: R(), vx: 170, end: g.xr + 40, rec: false });
  }
  for (const f of st.flow) {
    f.x += f.vx * dt;
    if ((f.vx > 0 && f.x > f.end) || (f.vx < 0 && f.x < f.end)) { f.dead = true; if (f.rec && f.k === 'e') st.fl.push({ x: f.x, y: f.y, life: 0.5 }); }
  }
  st.flow = g.joined ? st.flow.filter(f => !f.dead) : [];
  st.fl.forEach(f => f.life -= dt); st.fl = st.fl.filter(f => f.life > 0);
}
function drawFlows(c, st, g) {
  for (const f of st.flow) {
    if (f.k === 'e') { el(c, f.x, g.yIn(f.y), 3.3); el(c, f.x, g.Ec(f.x) - 6 - f.y * 6, 3); }
    else { ho(c, f.x, g.yIn(f.y), 3.4); ho(c, f.x, g.Ev(f.x) + 6 + f.y * 6, 3); }
  }
  for (const f of st.fl) {
    flash(c, f.x, g.yIn(f.y), f.life);
    c.globalAlpha = clamp(f.life * 2, 0, 1); c.strokeStyle = C.amber; c.lineWidth = 2;
    c.beginPath(); c.moveTo(f.x, g.Ec(f.x) - 4); c.lineTo(f.x, g.Ev(f.x) + 4); c.stroke(); c.globalAlpha = 1;
  }
}

// ============================================================================
// CENA 1 — Fundamentos: bandas, dopagem, junção PN
// ============================================================================
SCENES.pn = {
  h: 540,
  params: { dop: 0, join: 0, v: 0, gap: 0 },
  fmt: { v: v => (v > 0 ? '+' : '') + fmt(v, 2) },
  init() { return { ...makeCarriers(11), flow: [], fl: [], acc: 0, acc2: 0 }; },
  draw(c, p, st, dt, S) {
    const X0 = 80, X1 = 880, M = 480, Y0 = 66, Y1 = 204, EcN = 386, G = 80;
    const v = Math.min(p.v, 0.74);
    const g = pnView(c, st, { X0, X1, M, Y0, Y1, EcN, G, t: S.t, dop: p.dop, join: p.join, v });
    pnFlows(st, g, v, dt);
    drawFlows(c, st, g);

    // títulos dos blocos
    const dopd = p.dop > 0.5;
    T(c, dopd ? 'Tipo N — sobram elétrons livres' : 'Silício puro (intrínseco)', X0 - g.sep, Y0 - 14, { size: 13, bold: true, color: dopd ? C.e : C.muted });
    T(c, dopd ? 'Tipo P — sobram lacunas' : 'Silício puro (intrínseco)', X1 + g.sep, Y0 - 14, { size: 13, bold: true, color: dopd ? C.h : C.muted, align: 'right' });
    if (g.wd > 40) T(c, 'região de depleção', M, Y0 + 10, { align: 'center', size: 11, color: C.muted, bg: 'rgba(10,15,28,0.9)' });

    // status: polarização e corrente
    if (g.joined && p.dop > 0.5) {
      const st0 = v > 0.05 ? ['direta', C.green] : v < -0.05 ? ['reversa', C.rose] : ['sem polarização', C.muted];
      pill(c, `V = ${(v > 0 ? '+' : '') + fmt(v)} V  •  ${st0[0]}`, X0, 24, st0[1]);
      const I = v >= 0 ? Math.log10(1 + Math.exp(v / 0.05)) / 6.6 : 0.025;
      T(c, 'corrente:', 620, 24, { size: 12, color: C.muted });
      c.fillStyle = '#1e293b'; rr(c, 685, 17, 190, 14, 7); c.fill();
      c.fillStyle = v > 0.05 ? C.green : v < -0.05 ? C.rose : C.dim; rr(c, 685, 17, Math.max(4, 190 * clamp(I - 0.105, 0, 1)), 14, 7); c.fill();
      T(c, v > 0.45 ? 'grande' : v > 0.25 ? 'crescendo' : v < -0.05 ? 'só fuga (minúscula)' : '≈ 0', 880, 24, { size: 11, color: C.muted, align: 'right' });
    }
    // anotações nas bandas
    T(c, 'Diagrama de bandas  (para cima = mais energia para o elétron)', X0 - g.sep, 236, { size: 12, color: C.muted, bold: true });
    if (g.joined && p.dop > 0.5 && g.B > 10) {
      const bx = g.xr + 44;
      c.strokeStyle = 'rgba(56,189,248,0.5)'; c.setLineDash([3, 4]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(g.xl - 20, g.EcN); c.lineTo(bx + 8, g.EcN); c.stroke(); c.setLineDash([]);
      darrow(c, bx, g.EcN - 2, bx, g.EcP + 2, C.green, 1.6);
      T(c, v > 0.05 ? 'barreira menor' : v < -0.05 ? 'barreira maior' : 'barreira de potencial', bx + 10, (g.EcN + g.EcP) / 2, { size: 12, color: C.green, bold: true });
    }
    if (p.gap > 0.02) {
      c.globalAlpha = p.gap; const gx = X0 + 40 - g.sep;
      darrow(c, gx, EcN + 3, gx, EcN + G - 3, C.amber, 1.6);
      T(c, 'E_{g} — gap: nenhum estado permitido', gx + 10, EcN + G / 2, { size: 12, color: C.amber, bold: true, bg: 'rgba(11,17,32,0.85)' });
      T(c, 'banda de condução (elétrons livres)', X0 + 120 - g.sep, EcN - 28, { size: 11, color: C.blue });
      T(c, 'banda de valência (lacunas)', X0 + 120 - g.sep, EcN + G + 30, { size: 11, color: C.purple });
      c.globalAlpha = 1;
    }
    // legenda
    const ly = 520;
    el(c, X0, ly, 3.3); T(c, 'elétron livre', X0 + 9, ly, { size: 11, color: C.muted });
    ho(c, X0 + 105, ly, 3.4); T(c, 'lacuna', X0 + 114, ly, { size: 11, color: C.muted });
    ion(c, X0 + 180, ly, true); T(c, 'íon doador fixo (+)', X0 + 190, ly, { size: 11, color: C.muted });
    ion(c, X0 + 320, ly, false); T(c, 'íon aceitador fixo (−)', X0 + 330, ly, { size: 11, color: C.muted });
    c.strokeStyle = C.amber; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(X0 + 475, ly); c.lineTo(X0 + 500, ly); c.stroke(); c.setLineDash([]);
    T(c, 'nível de Fermi', X0 + 506, ly, { size: 11, color: C.muted });
    c.globalAlpha = 0.9; c.strokeStyle = C.amber; c.lineWidth = 2; c.beginPath(); c.arc(X0 + 610, ly, 5, 0, TAU); c.stroke(); c.globalAlpha = 1;
    T(c, 'recombinação', X0 + 620, ly, { size: 11, color: C.muted });
  }
};

// ============================================================================
// CENA 2 — Capacitor MOS → MOSFET (canal, triodo, pinch-off, saturação...)
// ============================================================================
const MOS = {
  VT: vsb => 1.0 + 0.45 * (Math.sqrt(0.7 + vsb) - Math.sqrt(0.7)),
  id(vgs, vds, p) {
    const vov = vgs - MOS.VT(p.vsb); if (vov <= 0 || vds <= 0) return 0;
    const lam = 0.02 + 0.07 * p.clm;
    const L = vds < vov ? vov * vds - vds * vds / 2 : 0.5 * vov * vov * (1 + lam * (vds - vov));
    const E = 1.4, vd = vov * E / (vov + E), f = x => (vov * x - x * x / 2) / (1 + x / E);
    const Sh = vds < vd ? f(vds) : f(vd) * (1 + lam * (vds - vd));
    return lerp(L, Sh, p.vsat);
  },
  vdsat(vgs, p) { const vov = vgs - MOS.VT(p.vsb); if (vov <= 0) return 0; const E = 1.4; return lerp(vov, vov * E / (vov + E), p.vsat); }
};
// Perfil do canal (canal longo): carga Q e potencial V ao longo de x ∈ [0,1].
function chan(xn, vov, vds, clm) {
  if (vov <= 0) return { Q: 0, V: 0, xp: 0 };
  if (vds < vov) { const V = vov - Math.sqrt(Math.max(0, vov * vov - xn * (2 * vov * vds - vds * vds))); return { Q: vov - V, V, xp: 1 }; }
  const dL = Math.min(0.24, (0.035 + 0.05 * clm) * (vds - vov)), xp = 1 - dL;
  if (xn < xp) { const V = vov * (1 - Math.sqrt(Math.max(0, 1 - xn / xp))); return { Q: vov - V, V, xp }; }
  return { Q: 0, V: dL < 1e-4 ? vds : vov + (vds - vov) * (xn - xp) / dL, xp };
}

SCENES.mosfet = {
  h: 560,
  params: { show: 0, vgs: 0, vds: 0, vsb: 0, vsat: 0, clm: 0 },
  fmt: {},
  init() {
    const R = rng(5);
    return {
      R, parts: [], acc: 0,
      holes: Array.from({ length: 125 }, () => ({ x: 34 + R() * 512, y: 156 + R() * 168, ph: R() * TAU })),
      ions: Array.from({ length: 110 }, () => ({ x: 163 + R() * 254, y: 154 + R() * 120 })),
      wE: Array.from({ length: 30 }, () => ({ u: R(), w: R(), ph: R() * TAU })),
      pool: Array.from({ length: 26 }, () => ({ u: R(), w: R(), ph: R() * TAU })),
      inv: Array.from({ length: 60 }, () => ({ u: R(), w: R(), ph: R() * TAU }))
    };
  },
  draw(c, p, st, dt, S) {
    const t = S.t, sh = sm(p.show), on = p.show > 0.5, R = st.R;
    const VT = MOS.VT(p.vsb), vov = p.vgs - VT, vds = on ? p.vds : 0;
    const id = on ? MOS.id(p.vgs, vds, p) : 0, vdsat = MOS.vdsat(p.vgs, p);
    const XS = 160, XD = 420, L = XD - XS, YS = 150;
    const vsatOn = p.vsat > 0.5; // canal curto: a velocidade limita antes do pinch-off
    const prof = xn => on ? chan(xn, vov, vsatOn ? Math.min(vds, vov * 0.97) : vds, p.clm) : { Q: Math.max(vov, 0), V: 0, xp: 1 };
    const xp = prof(0.5).xp;
    const thick = Q => Q > 0 ? 1.5 + 4.2 * Q : 0;
    const depth = xn => {
      if (p.vgs <= 0) return 0;
      const s = Math.min(1, p.vgs / VT), V = vov > 0 ? prof(xn).V : 0;
      return 36 * Math.sqrt((0.7 + p.vsb + V) / 0.7) * Math.sqrt(s);
    };
    const tS = 7 * Math.sqrt((0.7 + p.vsb) / 0.7) * sh, tD = 7 * Math.sqrt((0.7 + p.vsb + vds) / 0.7) * sh;

    // ---------- corte transversal ----------
    c.fillStyle = C.pReg; rr(c, 30, YS, 520, 180, 8); c.fill();
    // depleção sob a porta e em volta das ilhas
    c.fillStyle = C.dep; c.beginPath(); c.moveTo(XS, YS);
    for (let i = 0; i <= 52; i++) { const xn = i / 52; c.lineTo(XS + xn * L, YS + depth(xn)); }
    c.lineTo(XD, YS); c.closePath(); c.fill();
    const well = (x0, dir, e) => { // dir=+1 fonte (ilha à esquerda), -1 dreno
      c.beginPath();
      if (dir > 0) { c.moveTo(30, YS); c.lineTo(160 + e, YS); c.lineTo(160 + e, 180); c.quadraticCurveTo(160 + e, 205 + e, 135, 205 + e); c.lineTo(30, 205 + e); }
      else { c.moveTo(550, YS); c.lineTo(420 - e, YS); c.lineTo(420 - e, 180); c.quadraticCurveTo(420 - e, 205 + e, 445, 205 + e); c.lineTo(550, 205 + e); }
      c.closePath();
    };
    c.globalAlpha = sh; c.fillStyle = C.dep; well(0, 1, tS); c.fill(); well(0, -1, tD); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(148,163,184,0.55)'; c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath();
    for (let i = 0; i <= 52; i++) { const xn = i / 52, y = YS + depth(xn); i ? c.lineTo(XS + xn * L, y) : c.moveTo(XS, y); }
    c.stroke(); c.setLineDash([]);
    // íons aceitadores expostos
    for (const q of st.ions) { const xn = (q.x - XS) / L; if (q.y - YS < depth(xn) - 2) { c.fillStyle = '#93c5fd'; c.fillRect(q.x - 2.5, q.y - 0.7, 5, 1.6); } }
    // lacunas do substrato
    for (const q of st.holes) {
      const x = q.x + Math.sin(t * 2 + q.ph) * 2.5, y = q.y + Math.cos(t * 1.6 + q.ph) * 2.5;
      if (x > XS - 2 && x < XD + 2 && y < YS + depth((x - XS) / L) + 4) continue;
      let a = 1;
      if (x < 160 + tS + 4 && y < 205 + tS + 4) a = 1 - sh;
      if (x > 420 - tD - 4 && y < 205 + tD + 4) a = 1 - sh;
      ho(c, x, y, 2.8, a * 0.85);
    }
    if (p.vgs < -0.05) { const n = Math.round(Math.min(1, -p.vgs / 2) * 28); for (let i = 0; i < n; i++) ho(c, XS + (i + 0.5) / n * L + Math.sin(t * 3 + i) * 1.5, YS + 4 + (i % 2) * 4, 2.8); }
    // ilhas N+ (fonte e dreno)
    c.globalAlpha = sh; c.fillStyle = C.npReg; well(0, 1, 0); c.fill(); well(0, -1, 0); c.fill();
    st.wE.forEach(q => { el(c, 36 + q.u * 116 + Math.sin(t * 2 + q.ph) * 1.5, 156 + q.w * 44, 2.3, 0.85 * sh); el(c, 428 + q.u * 116 + Math.cos(t * 2 + q.ph) * 1.5, 156 + q.w * 44, 2.3, 0.85 * sh); });
    T(c, 'N⁺', 95, 190, { align: 'center', size: 15, bold: true, color: '#cbd5e1' }); T(c, 'N⁺', 485, 190, { align: 'center', size: 15, bold: true, color: '#cbd5e1' });
    T(c, 'fonte', 95, 172, { align: 'center', size: 11, color: C.muted }); T(c, 'dreno', 485, 172, { align: 'center', size: 11, color: C.muted });
    c.globalAlpha = 1;
    // canal de inversão
    if (vov > 0) {
      const xe = on ? xp : 1;
      c.fillStyle = 'rgba(56,189,248,0.42)'; c.beginPath(); c.moveTo(XS, YS);
      for (let i = 0; i <= 60; i++) { const xn = i / 60 * xe; c.lineTo(XS + xn * L, YS + thick(prof(xn).Q)); }
      c.lineTo(XS + xe * L, YS); c.closePath(); c.fill();
      if (!on) st.inv.forEach(q => { const n = q.u, th = thick(vov); el(c, XS + n * L + Math.sin(t * 2 + q.ph) * 1.5, YS + 1.5 + q.w * Math.max(th - 3, 1), 2.1, 0.9); });
    }
    // elétrons fluindo
    if (on && id > 0.004) st.acc += dt * 9 * id;
    while (st.acc >= 1) { st.acc--; st.parts.push({ x: -0.3 + R() * 0.06, lane: R() }); }
    for (const q of st.parts) {
      let sp;
      if (q.x < 0) sp = 0.1 + 0.04 * id; else if (q.x > 1) sp = 0.12 + 0.05 * id;
      else { const Q = prof(q.x).Q; sp = clamp(0.42 * id / Math.max(Q, 0.06), 0.01, 2.4); }
      if (id <= 0.004) sp = 0;
      q.x += sp * dt;
    }
    st.parts = on ? st.parts.filter(q => q.x < 1.3) : [];
    const pPos = q => {
      const px = XS + q.x * L; let py;
      if (q.x < 0) py = lerp(YS + 3 + q.lane * 8, YS + 8 + q.lane * 40, sm(-q.x / 0.2));
      else if (q.x > 1) py = lerp(YS + 3 + q.lane * 8, YS + 8 + q.lane * 40, sm((q.x - 1) / 0.2));
      else { const th = thick(prof(q.x).Q); py = YS + 1.5 + q.lane * Math.max(th - 3, 2); }
      return [px, py];
    };
    for (const q of st.parts) { const [x, y] = pPos(q); const fast = (q.x > xp || (vsatOn && vds >= vdsat && q.x > 0.78)) && q.x <= 1; c.fillStyle = fast ? '#fde68a' : C.e; c.beginPath(); c.arc(x, y, fast ? 2.8 : 2.4, 0, TAU); c.fill(); }
    // óxido e porta
    c.fillStyle = '#cbd5e1'; c.fillRect(150, 141, 280, 9);
    c.fillStyle = C.metal; rr(c, 150, 104, 280, 37, 4); c.fill();
    T(c, 'porta', 290, 121, { align: 'center', size: 12, color: '#0f172a', bold: true });
    T(c, 'óxido', 146, 146, { align: 'right', size: 10.5, color: '#cbd5e1' });
    const nq = Math.round(clamp(Math.abs(p.vgs), 0, 5) * 2.6);
    for (let i = 0; i < nq; i++) T(c, p.vgs > 0 ? '+' : '−', 160 + (i + 0.5) / nq * 260, 134, { align: 'center', size: 13, bold: true, color: p.vgs > 0 ? '#b45309' : '#1d4ed8' });
    // terminais
    const term = (x, y0, lab, a) => { c.globalAlpha = a; c.strokeStyle = '#94a3b8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, 82); c.stroke(); c.fillStyle = C.bg; c.beginPath(); c.arc(x, 77, 5, 0, TAU); c.fill(); c.stroke(); T(c, lab, x - 12, 77, { align: 'right', size: 13, bold: true, color: C.text }); c.globalAlpha = 1; };
    term(290, 104, 'G', 1); term(95, YS, 'S', sh); term(485, YS, 'D', sh);
    pill(c, (on ? 'V_{GS}' : 'V_{G}') + ` = ${fmt(p.vgs)} V`, 290, 48, C.amber, 'center');
    c.globalAlpha = sh; pill(c, 'S = 0 V', 95, 48, C.muted, 'center'); pill(c, `V_{DS} = ${fmt(p.vds)} V`, 485, 48, C.blue, 'center'); c.globalAlpha = 1;
    T(c, 'substrato P (corpo)', 40, 318, { size: 11.5, color: C.muted });
    T(c, `B (corpo): V_{SB} = ${fmt(p.vsb)} V`, 540, 318, { size: 11.5, color: p.vsb > 0.05 ? C.purple : C.muted, align: 'right', bold: p.vsb > 0.05 });
    // pinch-off
    if (on && vov > 0 && vsatOn && vds >= vdsat) T(c, 'velocidade máxima atingida perto do dreno', XS + 0.62 * L, YS + 92, { size: 11, bold: true, color: '#fde68a', align: 'center', bg: 'rgba(10,15,28,0.9)' });
    if (on && vov > 0 && !vsatOn && vds >= vov - 0.02) {
      const px = XS + xp * L;
      c.strokeStyle = C.rose; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px, YS + 3); c.lineTo(px - 40, YS + 78); c.stroke();
      glowPt(c, px, YS + 2, C.rose, 3.5);
      T(c, 'ponto de pinch-off', px - 44, YS + 88, { size: 11.5, bold: true, color: C.rose, align: 'center', bg: 'rgba(10,15,28,0.9)' });
      if (XD - px > 10) T(c, 'aqui cai V_{DS} − V_{DS,sat}', px + (XD - px) / 2 + 10, YS + 118, { size: 10.5, color: '#fda4af', align: 'center', bg: 'rgba(10,15,28,0.9)' });
    }
    // rótulo da região
    let reg, rc;
    if (!on) { if (p.vgs < -0.05) { reg = 'ACUMULAÇÃO: lacunas grudam na superfície'; rc = C.rose; } else if (p.vgs <= 0.05) { reg = 'BANDA PLANA (V_{G} ≈ V_{FB} ≈ 0): substrato neutro'; rc = C.muted; } else if (p.vgs < VT - 0.02) { reg = 'DEPLEÇÃO: superfície sem portadores'; rc = C.purple; } else { reg = 'INVERSÃO: camada de elétrons na superfície'; rc = C.blue; } }
    else if (vov <= 0) { reg = 'CORTE: sem canal → I_{D} ≈ 0'; rc = C.muted; }
    else if (vds < vdsat - 0.01) { reg = 'TRIODO (LINEAR): canal contínuo'; rc = C.green; }
    else if (vsatOn) { reg = 'SATURAÇÃO DE VELOCIDADE: sem pinch-off'; rc = C.amber; }
    else { reg = 'SATURAÇÃO: canal estrangulado'; rc = C.amber; }
    pill(c, reg, 30, 16, rc, 'left', 13);

    // ---------- perfil de energia fonte → dreno ----------
    panel(c, 30, 352, 520, 198, 'Energia do elétron na superfície: fonte → canal → dreno');
    if (on || sh > 0.05) {
      c.globalAlpha = sh;
      const ys = 470, K = 14, Ed = ys + vds * K;
      const chanE = xn => vov > 0 ? ys - 4 + prof(xn).V * K : ys - clamp(1.0 - 0.95 * p.vgs / VT, 0.06, 1.35) * 62;
      const E = x => {
        if (x <= 150) return ys; if (x < 172) return lerp(ys, chanE(0), sm((x - 150) / 22));
        if (x <= 410) return chanE((x - XS) / L); if (x < 432) return lerp(chanE((410 - XS) / L), Ed, sm((x - 410) / 22)); return Ed;
      };
      c.strokeStyle = C.blue; c.lineWidth = 2.6; c.beginPath(); for (let x = 36; x <= 544; x += 3) x === 36 ? c.moveTo(x, E(x)) : c.lineTo(x, E(x)); c.stroke();
      T(c, 'E_{C}', 40, ys + 14, { size: 11.5, color: C.blue, bold: true });
      st.pool.forEach(q => { el(c, 38 + q.u * 108 + Math.sin(t * 2 + q.ph) * 2, ys - 4 - q.w * 13, 2.4, 0.9); el(c, 434 + q.u * 108 + Math.cos(t * 2 + q.ph) * 2, Ed - 4 - q.w * 13, 2.4, 0.9); });
      for (const q of st.parts) { const [x] = pPos(q); const fast = q.x > xp && q.x <= 1; c.fillStyle = fast ? '#fde68a' : C.e; c.beginPath(); c.arc(x, E(x) - 4 - q.lane * 5, 2.5, 0, TAU); c.fill(); }
      if (vov <= 0) T(c, 'barreira alta: os elétrons da fonte não passam', 290, chanE(0.5) - 15, { align: 'center', size: 11.5, color: C.rose, bold: true });
      else T(c, 'a porta "abaixou" a barreira: elétrons passam', 290, Math.min(ys, chanE(0.3)) - 24, { align: 'center', size: 11.5, color: C.green, bold: true });
      if (vds > 0.25) { darrow(c, 547, ys, 547, Ed, C.blue, 1.3); T(c, 'qV_{DS}', 541, (ys + Ed) / 2, { size: 11, color: C.blue, align: 'right', bg: 'rgba(15,23,42,0.85)' }); }
      c.globalAlpha = 1;
    }
    if (sh < 0.95) { c.globalAlpha = 1 - sh; T(c, 'Aparece quando adicionarmos fonte e dreno (passo 5).', 290, 450, { align: 'center', size: 12, color: C.dim }); c.globalAlpha = 1; }

    // ---------- gráfico 1: C–V (capacitor) ou I_D × V_DS ----------
    const b1 = { x: 650, y: 58, w: 270, h: 210 };
    if (sh < 0.98) {
      c.globalAlpha = 1 - sh;
      const P = plot(c, b1, [-3, 5], [0, 1.15], { title: 'Capacitância × V_{G} (revisão da P2)', xl: 'V_{G}', yl: 'C/C_{ox}', xt: [-2, 0, 2, 4] });
      const cHF = v => v < 0 ? 1 : v < VT ? 1 / Math.sqrt(1 + 4.5 * v / VT) * 1 + 0 : 1 / Math.sqrt(5.5);
      const cLF = v => v < VT ? cHF(v) : lerp(1 / Math.sqrt(5.5), 1, sm((v - VT) / 1.2));
      clip(c, b1, () => { curve(c, P, cLF, -3, 5, C.green, 2.2); curve(c, P, cHF, -3, 5, C.blue, 2, [6, 4]); });
      T(c, 'baixa freq.', P.X(3.6), P.Y(0.92), { size: 10.5, color: C.green }); T(c, 'alta freq.', P.X(3.4), P.Y(0.33), { size: 10.5, color: C.blue });
      T(c, 'acumulação', P.X(-1.8), P.Y(1.08), { size: 10, color: C.rose, align: 'center' });
      glowPt(c, P.X(clamp(p.vgs, -3, 5)), P.Y(cLF(clamp(p.vgs, -3, 5))), C.amber);
      c.globalAlpha = 1;
    }
    if (sh > 0.02) {
      c.globalAlpha = sh;
      const P = plot(c, b1, [0, 5.2], [0, 9.5], { title: `I_{D} × V_{DS}     I_{D} = ${fmt(id)} mA`, xl: 'V_{DS} (V)', yl: 'I_{D}', xt: [1, 2, 3, 4, 5] });
      const pp = { vsb: p.vsb, vsat: p.vsat, clm: p.clm };
      clip(c, b1, () => {
        // regiões
        c.fillStyle = 'rgba(52,211,153,0.07)'; c.beginPath(); c.moveTo(P.X(0), P.Y(0));
        for (let vg = VT; vg <= 6.2; vg += 0.05) { const vd = MOS.vdsat(vg, pp); c.lineTo(P.X(vd), P.Y(MOS.id(vg, vd, pp))); }
        c.lineTo(P.X(0), P.Y(9.5)); c.closePath(); c.fill();
        [2, 3, 4, 5].forEach(vg => curve(c, P, x => MOS.id(vg, x, pp), 0, 5.2, 'rgba(148,163,184,0.35)', 1.3));
        if (vov > 0) curve(c, P, x => MOS.id(p.vgs, x, pp), 0, 5.2, C.blue, 2.6);
        c.setLineDash([5, 4]); c.strokeStyle = C.amber; c.lineWidth = 1.6; c.beginPath();
        for (let vg = VT; vg <= 6.2; vg += 0.05) { const vd = MOS.vdsat(vg, pp), y = MOS.id(vg, vd, pp); vg === VT ? c.moveTo(P.X(vd), P.Y(y)) : c.lineTo(P.X(vd), P.Y(y)); }
        c.stroke(); c.setLineDash([]);
      });
      T(c, 'triodo', P.X(0.25), P.Y(8.8), { size: 11, color: C.green, bold: true });
      T(c, 'saturação', P.X(3.7), P.Y(8.8), { size: 11, color: C.amber, bold: true });
      T(c, 'V_{DS} = V_{DS,sat}', P.X(2.1), P.Y(6.4), { size: 10, color: C.amber });
      [2, 3, 4, 5].forEach(vg => { const y = MOS.id(vg, 5.2, pp); if (y > 0.2 && y < 9.4) T(c, `${vg} V`, P.X(5.2) + 4, P.Y(y), { size: 9.5, color: C.dim }); });
      glowPt(c, P.X(clamp(vds, 0, 5.2)), P.Y(clamp(id, 0, 9.5)), C.amber);
      if (vov <= 0) T(c, 'corte: I_{D} ≈ 0 em todo o eixo', P.X(2.6), P.Y(0.7), { size: 10.5, color: C.muted, align: 'center' });

      // ---------- gráfico 2: I_D × V_GS ----------
      const b2 = { x: 650, y: 344, w: 270, h: 168 };
      const vdsUse = Math.max(vds, 0.05);
      const P2 = plot(c, b2, [0, 5.2], [0, 9.5], { title: `I_{D} × V_{GS}   (V_{DS} = ${fmt(vdsUse, 1)} V)`, xl: 'V_{GS} (V)', yl: 'I_{D}', xt: [1, 2, 3, 4, 5] });
      clip(c, b2, () => {
        if (p.vsb > 0.05) curve(c, P2, x => MOS.id(x, vdsUse, { ...pp, vsb: 0 }), 0, 5.2, 'rgba(148,163,184,0.55)', 1.5, [5, 4]);
        curve(c, P2, x => MOS.id(x, vdsUse, pp), 0, 5.2, C.green, 2.4);
      });
      c.strokeStyle = C.purple; c.setLineDash([3, 3]); c.lineWidth = 1.2; c.beginPath(); c.moveTo(P2.X(VT), P2.Y(0)); c.lineTo(P2.X(VT), P2.Y(5)); c.stroke(); c.setLineDash([]);
      T(c, `V_{T} = ${fmt(VT)} V`, P2.X(VT) + 4, P2.Y(5.6), { size: 10.5, color: C.purple, bold: true });
      if (p.vsb > 0.05) T(c, 'tracejado: V_{SB} = 0', P2.X(0.15), P2.Y(8.6), { size: 9.5, color: C.muted });
      glowPt(c, P2.X(clamp(p.vgs, 0, 5.2)), P2.Y(clamp(MOS.id(p.vgs, vdsUse, pp), 0, 9.5)), C.amber);
      c.globalAlpha = 1;
    }
  }
};

// ============================================================================
// CENA 3 — Tipos de MOSFET (NMOS/PMOS, enriquecimento/depleção)
// ============================================================================
const KINDS = [
  { n: 'NMOS de enriquecimento', sub: 'P', sd: 'N⁺', car: 'e', VT: 1.0, s: 1, lo: -2.5, hi: 4, on0: false },
  { n: 'PMOS de enriquecimento', sub: 'N', sd: 'P⁺', car: 'h', VT: -1.0, s: -1, lo: -4, hi: 2.5, on0: false },
  { n: 'NMOS de depleção', sub: 'P', sd: 'N⁺', car: 'e', VT: -1.5, s: 1, lo: -3, hi: 3.5, on0: true },
  { n: 'PMOS de depleção', sub: 'N', sd: 'P⁺', car: 'h', VT: 1.5, s: -1, lo: -3.5, hi: 3, on0: true }
];
SCENES.mostypes = {
  h: 470, discrete: ['kind'],
  params: { kind: 0 },
  init() { const R = rng(9); return { R, parts: [], acc: 0, sub: Array.from({ length: 70 }, () => ({ x: 64 + R() * 432, y: 186 + R() * 120, ph: R() * TAU })) }; },
  draw(c, p, st, dt, S) {
    const k = KINDS[Math.round(p.kind)], t = S.t, R = st.R;
    const ph = (t % 8) / 8, tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    const vg = lerp(k.lo, k.hi, sm(tri));
    const ov = k.s * (vg - k.VT), I = ov > 0 ? ov * ov : 0;
    const isN = k.car === 'e';
    // corte transversal
    const YS = 180;
    c.fillStyle = k.sub === 'P' ? C.pReg : C.nReg; rr(c, 60, YS, 440, 140, 8); c.fill();
    st.sub.forEach(q => { const x = q.x + Math.sin(t * 2 + q.ph) * 2, y = q.y + Math.cos(t * 1.7 + q.ph) * 2; k.sub === 'P' ? ho(c, x, y, 2.6, 0.6) : el(c, x, y, 2.4, 0.6); });
    c.fillStyle = isN ? C.npReg : C.ppReg;
    rr(c, 60, YS, 120, 50, 8); c.fill(); rr(c, 380, YS, 120, 50, 8); c.fill();
    T(c, k.sd, 120, YS + 30, { align: 'center', size: 15, bold: true, color: '#e2e8f0' }); T(c, k.sd, 440, YS + 30, { align: 'center', size: 15, bold: true, color: '#e2e8f0' });
    T(c, 'fonte', 120, YS + 12, { align: 'center', size: 10.5, color: C.muted }); T(c, 'dreno', 440, YS + 12, { align: 'center', size: 10.5, color: C.muted });
    if (k.on0) { c.strokeStyle = isN ? C.e : C.h; c.setLineDash([3, 3]); c.strokeRect(180, YS + 1, 200, 10); c.setLineDash([]); T(c, 'canal implantado de fábrica', 280, YS + 40, { align: 'center', size: 10.5, color: isN ? C.e : C.h }); }
    const th = ov > 0 ? 2 + 3 * ov : 0;
    if (th > 0) { c.fillStyle = isN ? 'rgba(56,189,248,0.45)' : 'rgba(251,113,133,0.45)'; c.fillRect(180, YS, 200, th); }
    c.fillStyle = '#cbd5e1'; c.fillRect(176, YS - 9, 208, 9); c.fillStyle = C.metal; rr(c, 176, YS - 42, 208, 33, 4); c.fill();
    T(c, 'porta', 280, YS - 25, { align: 'center', size: 12, bold: true, color: '#0f172a' });
    T(c, `substrato ${k.sub}`, 70, 308, { size: 11.5, color: C.muted });
    // portadores fluindo fonte → dreno
    if (I > 0.01) st.acc += dt * 3.2 * I;
    while (st.acc >= 1) { st.acc--; st.parts.push({ x: 180, lane: R() }); }
    st.parts.forEach(q => q.x += dt * (35 + 22 * Math.sqrt(I)));
    st.parts = st.parts.filter(q => q.x < 380 && I > 0.01);
    st.parts.forEach(q => { const y = YS + 1.5 + q.lane * Math.max(th - 3, 1); isN ? el(c, q.x, y, 2.4) : ho(c, q.x, y, 2.4); });
    pill(c, `V_{GS} = ${fmt(vg, 1)} V`, 280, 96, C.amber, 'center');
    T(c, I > 0.01 ? (isN ? 'canal de ELÉTRONS: conduz' : 'canal de LACUNAS: conduz') : 'sem canal: desligado', 280, 122, { align: 'center', size: 12.5, bold: true, color: I > 0.01 ? C.green : C.muted });
    pill(c, k.n.toUpperCase(), 60, 28, isN ? C.blue : C.rose, 'left', 14);
    T(c, k.on0 ? 'normalmente LIGADO (conduz com V_{GS} = 0)' : 'normalmente DESLIGADO (precisa de V_{GS} para ligar)', 60, 62, { size: 12.5, color: k.on0 ? C.green : C.muted, bold: true });
    // curva de transferência
    const b = { x: 610, y: 70, w: 300, h: 250 };
    const P = plot(c, b, [-4, 4], [0, 20], { title: '|I_{D}| × V_{GS}', xl: 'V_{GS} (V)', yl: '|I_{D}|', xt: [-4, -2, 0, 2, 4] });
    const f = x => { const o = k.s * (x - k.VT); return o > 0 ? o * o : 0; };
    clip(c, b, () => curve(c, P, f, -4, 4, isN ? C.blue : C.rose, 2.6));
    c.strokeStyle = C.purple; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(P.X(k.VT), P.Y(0)); c.lineTo(P.X(k.VT), P.Y(14)); c.stroke(); c.setLineDash([]);
    T(c, `V_{T} = ${fmt(k.VT, 1)} V`, P.X(k.VT), P.Y(15.5), { align: 'center', size: 11, bold: true, color: C.purple });
    c.strokeStyle = 'rgba(250,204,21,0.6)'; c.beginPath(); c.moveTo(P.X(0), P.Y(0)); c.lineTo(P.X(0), P.Y(20)); c.stroke();
    glowPt(c, P.X(0), P.Y(f(0)), C.amber, 4); T(c, 'V_{GS} = 0', P.X(0) + 5, P.Y(19), { size: 10.5, color: C.amber });
    glowPt(c, P.X(vg), P.Y(Math.min(f(vg), 20)), isN ? C.blue : C.rose);
    T(c, isN ? 'NMOS: elétrons; V_{GS} positivo atrai elétrons.' : 'PMOS: lacunas; V_{GS} negativo atrai lacunas.', 60, 360, { size: 12.5, color: C.text });
    T(c, k.on0 ? 'Depleção: o canal já existe; a porta pode "esvaziá-lo" para desligar.' : 'Enriquecimento: o canal não existe; a porta precisa "criá-lo" (inversão).', 60, 386, { size: 12.5, color: C.text });
    T(c, 'A curva anda: a varredura de V_{GS} é automática. Use Próximo → para trocar o tipo.', 60, 430, { size: 11.5, color: C.dim });
  }
};

// ============================================================================
// CENA 4 — Inversor CMOS
// ============================================================================
SCENES.cmos = {
  h: 540,
  params: { vin: 0, auto: 0 },
  fmt: { vin: v => fmt(v, 2) },
  init() { return { vout: 1, hist: [], parts: [], acc: [0, 0, 0], ta: 0, R: rng(3), il: 0 }; },
  draw(c, p, st, dt, S) {
    const R = st.R;
    st.ta += dt;
    const ph = st.ta % 4;
    const vinA = sm((ph - 0.5) / 0.3) - sm((ph - 2.5) / 0.3);
    const vin = p.auto > 0.5 ? vinA : p.vin;
    const vtc = x => 1 / (1 + Math.exp((x - 0.5) / 0.035));
    const old = st.vout; st.vout += (vtc(vin) - st.vout) * (1 - Math.exp(-dt / 0.09));
    const il = (st.vout - old) / Math.max(dt, 1e-3) * 0.12;
    st.il = lerp(st.il, il, 0.5);
    const nOn = clamp((vin - 0.3) / 0.35, 0, 1), pOn = clamp((0.7 - vin) / 0.35, 0, 1);
    const isc = Math.pow(Math.max(0, Math.min(vin - 0.3, 0.7 - vin)), 2) * 18;
    st.hist.push([vin, st.vout, st.il + 0 * isc]); if (st.hist.length > 320) st.hist.shift();

    // esquemático
    const xT = 240, yO = 245;
    line(c, [[150, 54], [330, 54]], C.rose, 3); T(c, 'V_{DD} = 1 V', 340, 54, { size: 12.5, bold: true, color: C.rose });
    line(c, [[xT, 54], [xT, 110]], '#94a3b8'); line(c, [[xT, 190], [xT, 300]], '#94a3b8'); line(c, [[xT, 380], [xT, 430]], '#94a3b8'); ground(c, xT, 432);
    const tbox = (y, name, on, col) => {
      c.fillStyle = '#111a2c'; rr(c, 190, y, 100, 80, 10); c.fill(); c.strokeStyle = on > 0.5 ? col : '#334155'; c.lineWidth = 2; c.stroke();
      T(c, name, 200, y + 14, { size: 11.5, bold: true, color: col });
      c.globalAlpha = 0.15 + 0.85 * on; c.fillStyle = col; c.save(); c.shadowColor = col; c.shadowBlur = 12 * on; c.fillRect(xT - 4, y + 22, 8, 50); c.restore(); c.globalAlpha = 1;
      if (on < 0.5) { c.strokeStyle = C.dim; c.lineWidth = 2; c.beginPath(); c.moveTo(xT - 9, y + 38); c.lineTo(xT + 9, y + 56); c.moveTo(xT + 9, y + 38); c.lineTo(xT - 9, y + 56); c.stroke(); }
      T(c, on > 0.5 ? 'LIGADO' : 'DESLIGADO', 300, y + 40, { size: 12, bold: true, color: on > 0.5 ? C.green : C.dim });
      T(c, on > 0.5 ? '(chave fechada)' : '(chave aberta)', 300, y + 58, { size: 10.5, color: C.muted });
    };
    tbox(110, 'PMOS', pOn, C.rose); tbox(300, 'NMOS', nOn, C.blue);
    line(c, [[70, yO], [150, yO], [150, 150], [190, 150]], '#94a3b8'); line(c, [[150, yO], [150, 340], [190, 340]], '#94a3b8');
    c.fillStyle = C.amber; c.beginPath(); c.arc(70, yO, 5, 0, TAU); c.fill();
    pill(c, `V_{IN} = ${fmt(vin, 2)} V`, 66, yO - 26, C.amber, 'center');
    line(c, [[xT, yO], [400, yO], [400, 300]], '#94a3b8');
    c.fillStyle = C.blue; c.beginPath(); c.arc(xT, yO, 4, 0, TAU); c.fill();
    c.strokeStyle = '#94a3b8'; c.lineWidth = 3; c.beginPath(); c.moveTo(385, 300); c.lineTo(415, 300); c.moveTo(385, 310); c.lineTo(415, 310); c.stroke();
    line(c, [[400, 310], [400, 430]], '#94a3b8'); ground(c, 400, 432);
    T(c, 'C_{L}', 422, 305, { size: 12, color: C.muted, bold: true }); T(c, '(próximas portas)', 422, 322, { size: 10, color: C.dim });
    pill(c, `V_{OUT} = ${fmt(st.vout, 2)} V`, 330, yO - 24, C.blue, 'left');
    // partículas de corrente
    const paths = [[[xT, 54], [xT, yO], [400, yO], [400, 300]], [[400, 300], [400, yO], [xT, yO], [xT, 432]], [[xT, 54], [xT, 432]]];
    const rates = [Math.max(0, st.il) * 60, Math.max(0, -st.il) * 60, isc * 40];
    rates.forEach((r, i) => { st.acc[i] += r * dt; while (st.acc[i] >= 1) { st.acc[i]--; st.parts.push({ path: i, s: 0 }); } });
    st.parts.forEach(q => q.s += dt * 0.9); st.parts = st.parts.filter(q => q.s < 1);
    st.parts.forEach(q => { const [x, y] = polyPos(paths[q.path], q.s); c.fillStyle = q.path === 2 ? C.rose : C.amber; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); });
    T(c, '● corrente (carga/descarga de C_{L})', 40, 470, { size: 11, color: C.amber }); T(c, '● corrente de curto V_{DD}→terra (só na transição)', 40, 490, { size: 11, color: C.rose });
    const msg = vin < 0.3 ? 'Entrada 0 → PMOS liga, NMOS desliga → saída = 1' : vin > 0.7 ? 'Entrada 1 → NMOS liga, PMOS desliga → saída = 0' : 'Transição: os dois conduzem um pouco ao mesmo tempo';
    T(c, msg, 40, 520, { size: 12.5, bold: true, color: C.text });

    // curva de transferência
    const b = { x: 560, y: 60, w: 340, h: 170 };
    const P = plot(c, b, [0, 1.05], [0, 1.1], { title: 'Curva de transferência do inversor', xl: 'V_{IN}', yl: 'V_{OUT}', xt: [0.5, 1] });
    clip(c, b, () => { curve(c, P, vtc, 0, 1.05, C.blue, 2.6); curve(c, P, x => Math.pow(Math.max(0, Math.min(x - 0.3, 0.7 - x)), 2) * 22, 0, 1.05, C.rose, 1.6, [5, 4]); });
    T(c, 'corrente de curto', P.X(0.62), P.Y(0.5), { size: 10, color: C.rose });
    glowPt(c, P.X(vin), P.Y(vtc(vin)), C.amber);
    // formas de onda
    const b2 = { x: 560, y: 300, w: 340, h: 200 };
    panel(c, b2.x - 42, b2.y - 34, b2.w + 60, b2.h + 64, 'Formas de onda no tempo (ligue o modo automático)');
    const tr = (k, y0, hgt, col, lab, sc = 1, mid = false) => {
      T(c, lab, b2.x - 30, y0 - hgt / 2, { size: 11, color: col, bold: true });
      c.strokeStyle = '#26324a'; c.beginPath(); c.moveTo(b2.x + 20, mid ? y0 - hgt / 2 : y0); c.lineTo(b2.x + b2.w, mid ? y0 - hgt / 2 : y0); c.stroke();
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
      st.hist.forEach((h, i) => { const x = b2.x + 20 + i / 320 * (b2.w - 20); const y = mid ? y0 - hgt / 2 - clamp(h[k] * sc, -1, 1) * hgt / 2 : y0 - h[k] * hgt; i ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.stroke();
    };
    tr(0, b2.y + 50, 44, C.amber, 'V_{IN}'); tr(1, b2.y + 115, 44, C.blue, 'V_{OUT}'); tr(2, b2.y + 200, 70, C.rose, 'I_{L}', 1.0, true);
  }
};

// ============================================================================
// CENA 5 — TBJ por dentro (bandas, injeção, cachoeira, modos)
// ============================================================================
const BJ = { vt: 0.045, af: 0.99, ar: 0.5 };
function bjtI(vbe, vcb) {
  const IF = Math.exp((vbe - 0.7) / BJ.vt), IR = Math.exp((-vcb - 0.7) / BJ.vt);
  const ic = BJ.af * IF - IR, ie = IF - BJ.ar * IR;
  return { IF, IR, ic, ie, ib: ie - ic };
}
SCENES.bjt = {
  h: 600,
  params: { vbe: 0, vcb: 0, hl: 0 },
  fmt: {},
  init() {
    const R = rng(21), mk = n => Array.from({ length: n }, () => ({ u: R(), w: R(), ph: R() * TAU, r: R() }));
    return { R, eE: mk(70), bH: mk(20), cE: mk(55), bN: mk(40), flow: [], fl: [], a: [0, 0, 0, 0] };
  },
  draw(c, p, st, dt, S) {
    const t = S.t, R = st.R, vbe = p.vbe, vcb = p.vcb;
    const I = bjtI(vbe, vcb);
    const XE0 = 50, XB0 = 330, XC0 = 440, XC1 = 910, Y0 = 62, Y1 = 186;
    const wEB = 18 * Math.sqrt(Math.max(0.04, (0.9 - vbe) / 0.9)), wBC = 20 * Math.sqrt(Math.max(0.04, (0.75 + vcb) / 0.75));
    const e0 = XB0 - 0.12 * wEB, e1 = XB0 + 0.88 * wEB, c0 = XC0 - 0.3 * wBC, c1 = XC0 + 0.7 * wBC;
    const b0 = e1, b1 = c0;
    const yIn = w => Y0 + 12 + w * (Y1 - Y0 - 24);
    const outDep = x => !((x > e0 && x < e1) || (x > c0 && x < c1));

    // blocos
    c.fillStyle = C.npReg; rr(c, XE0, Y0, XB0 - XE0, Y1 - Y0, 8); c.fill();
    c.fillStyle = C.pReg; c.fillRect(XB0, Y0, XC0 - XB0, Y1 - Y0);
    c.fillStyle = C.nReg; rr(c, XC0, Y0, XC1 - XC0, Y1 - Y0, 8); c.fill();
    c.fillStyle = 'rgba(10,15,28,0.8)'; c.fillRect(e0, Y0, e1 - e0, Y1 - Y0); c.fillRect(c0, Y0, c1 - c0, Y1 - Y0);
    T(c, 'EMISSOR  N⁺', (XE0 + XB0) / 2, Y0 - 13, { align: 'center', size: 13, bold: true, color: C.e });
    T(c, 'BASE  P', (XB0 + XC0) / 2, Y0 - 13, { align: 'center', size: 13, bold: true, color: C.h });
    T(c, 'COLETOR  N', (XC0 + XC1) / 2, Y0 - 13, { align: 'center', size: 13, bold: true, color: C.e });
    T(c, 'muito dopado', (XE0 + XB0) / 2, Y1 + 12, { align: 'center', size: 10.5, color: C.dim });
    T(c, 'fina, pouco dopada', (XB0 + XC0) / 2, Y1 + 12, { align: 'center', size: 10.5, color: C.dim });
    T(c, 'o menos dopado, largo', (XC0 + XC1) / 2, Y1 + 12, { align: 'center', size: 10.5, color: C.dim });
    // majoritários
    st.eE.forEach(q => { const x = XE0 + 6 + q.u * (e0 - XE0 - 8), y = yIn(q.w); el(c, x + Math.sin(t * 2 + q.ph) * 2, y + Math.cos(t * 2 + q.ph) * 2, 2.4, 0.8); });
    st.bH.forEach(q => { const x = b0 + 3 + q.u * Math.max(1, b1 - b0 - 6), y = yIn(q.w); ho(c, x + Math.sin(t * 2 + q.ph) * 1.5, y + Math.cos(t * 2 + q.ph) * 2, 2.8, 0.85); });
    st.cE.forEach(q => { const x = c1 + 4 + q.u * (XC1 - c1 - 10), y = yIn(q.w); el(c, x + Math.sin(t * 2 + q.ph) * 2, y + Math.cos(t * 2 + q.ph) * 2, 2.4, 0.55); });
    // perfil de minoritários na base (densidade de pontos ∝ n(x))
    const n0 = Math.min(I.IF, 2.5), nW = Math.min(I.IR, 2.5), nAt = x => lerp(n0, nW, clamp((x - b0) / Math.max(1, b1 - b0), 0, 1));
    st.bN.forEach(q => { const x = b0 + q.u * (b1 - b0); if (q.r < nAt(x) / 1.4) el(c, x, yIn(q.w), 2.2, 0.75); });

    // terminais e tensões
    line(c, [[XE0, 124], [24, 124]], '#94a3b8'); T(c, 'E', 16, 124, { size: 13, bold: true, align: 'right' });
    line(c, [[XC1, 124], [936, 124]], '#94a3b8'); T(c, 'C', 944, 124, { size: 13, bold: true });
    line(c, [[385, Y1], [385, 212]], '#94a3b8'); T(c, 'B', 395, 210, { size: 13, bold: true });
    const beS = vbe > 0.05 ? ['direta', C.green] : vbe < -0.05 ? ['reversa', C.rose] : ['sem polarização', C.muted];
    const bcS = vcb > 0.02 ? ['reversa', C.rose] : vcb < -0.02 ? ['direta', C.green] : ['no limite', C.amber];
    pill(c, `V_{BE} = ${fmt(vbe)} V → junção BE ${beS[0]}`, 50, 20, beS[1]);
    pill(c, `V_{CB} = ${fmt(vcb)} V → junção BC ${bcS[0]}`, 910, 20, bcS[1], 'right');

    // bandas
    const EcE = 318, G = 46;
    const hEB = vbe >= 0 ? 72 * (0.9 - vbe) / 0.9 : 72 + 14 * (-vbe);
    const EcB = EcE - hEB, hBC = vcb >= 0 ? 52 + 10 * vcb : 52 * (0.75 + vcb) / 0.75, EcC = EcB + hBC;
    const Ec = x => x <= e0 ? EcE : x < e1 ? lerp(EcE, EcB, sm((x - e0) / (e1 - e0))) : x <= c0 ? EcB : x < c1 ? lerp(EcB, EcC, sm((x - c0) / (c1 - c0))) : EcC;
    const Ev = x => Ec(x) + G;
    c.fillStyle = 'rgba(56,189,248,0.06)'; c.beginPath(); for (let x = XE0; x <= XC1; x += 3) c.lineTo(x, Ec(x)); for (let x = XC1; x >= XE0; x -= 3) c.lineTo(x, Ev(x)); c.closePath(); c.fill();
    c.lineWidth = 2.6; c.strokeStyle = C.blue; c.beginPath(); for (let x = XE0; x <= XC1; x += 3) x === XE0 ? c.moveTo(x, Ec(x)) : c.lineTo(x, Ec(x)); c.stroke();
    c.strokeStyle = C.purple; c.beginPath(); for (let x = XE0; x <= XC1; x += 3) x === XE0 ? c.moveTo(x, Ev(x)) : c.lineTo(x, Ev(x)); c.stroke();
    T(c, 'E_{C}', XE0 - 6, EcE, { align: 'right', size: 11.5, bold: true, color: C.blue }); T(c, 'E_{V}', XE0 - 6, EcE + G, { align: 'right', size: 11.5, bold: true, color: C.purple });
    if (p.hl < 0.5) T(c, 'Diagrama de bandas', XE0, 232, { size: 12, bold: true, color: C.muted });
    st.eE.slice(0, 16).forEach(q => el(c, XE0 + 6 + q.u * (e0 - XE0 - 10) + Math.sin(t * 2 + q.ph) * 2, EcE - 4 - q.w * 11, 2.4, 0.85));
    st.bH.slice(0, 8).forEach(q => ho(c, b0 + 3 + q.u * Math.max(1, b1 - b0 - 6), EcB + G + 5 + q.w * 9, 2.6, 0.85));
    st.cE.slice(0, 16).forEach(q => el(c, c1 + 6 + q.u * (XC1 - c1 - 12) + Math.sin(t * 2 + q.ph) * 2, EcC - 4 - q.w * 11, 2.4, 0.6));
    st.bN.forEach(q => { const x = b0 + q.u * (b1 - b0); if (q.r < nAt(x) / 1.4) el(c, x, EcB - 4 - q.w * 9, 2.1, 0.75); });
    // anotações de barreira
    if (hEB > 6) { c.strokeStyle = 'rgba(52,211,153,0.5)'; c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath(); c.moveTo(XB0 - 60, EcE); c.lineTo(XB0 - 18, EcE); c.stroke(); c.setLineDash([]); darrow(c, XB0 - 24, EcE - 2, XB0 - 24, EcB + 2, C.green, 1.3); T(c, 'barreira E–B', XB0 - 30, (EcE + EcB) / 2 - 2, { align: 'right', size: 11, bold: true, color: C.green }); T(c, vbe > 0.3 ? '(V_{BE} direta abaixa)' : vbe < -0.05 ? '(BE reversa: alta)' : '(sem polarização)', XB0 - 30, (EcE + EcB) / 2 + 12, { align: 'right', size: 10, color: C.green }); }
    if (hBC > 12) T(c, vcb > 0.1 ? '"cachoeira" B–C: quem chega, cai' : 'degrau B–C pequeno', c1 + 14, (EcB + EcC) / 2, { size: 11.5, bold: true, color: vcb > 0.1 ? C.blue : C.amber });

    // ---- partículas
    const spawn = (i, r, fn) => { st.a[i] += r * dt; while (st.a[i] >= 1) { st.a[i]--; fn(); } };
    spawn(0, 26 * Math.min(I.IF, 2.5), () => st.flow.push({ k: 'e', d: 1, x: e0 - 50 - R() * 30, y: R(), rec: R() < 0.07 ? b0 + R() * (b1 - b0) : null }));
    spawn(1, 26 * Math.min(I.IR, 2.5), () => st.flow.push({ k: 'e', d: -1, x: c1 + 50 + R() * 30, y: R(), rec: R() < 0.2 ? b0 + R() * (b1 - b0) : null }));
    spawn(2, 26 * Math.min(I.IF, 2.5) * 0.06, () => st.flow.push({ k: 'h', d: -1, x: b0 + 4, y: R(), rec: e0 - 20 - R() * 90 }));
    spawn(3, vcb > 0.3 && I.IF < 0.05 ? 0.8 : 0, () => st.flow.push({ k: 'h', d: -1, x: c1 + 10 + R() * 40, y: R(), rec: b1 - 6, leak: true }));
    for (const f of st.flow) {
      let v;
      const x = f.x;
      if (f.k === 'e') {
        if (x < e0 || x > c1) v = 95; else if (x < e1 || x > c0) v = f.d > 0 && x > c0 ? 300 : 210; else v = 42;
        if (x > e1 && x < c0) f.y = clamp(f.y + (R() - 0.5) * dt * 4, 0, 1);
        f.x += f.d * v * dt;
        if (f.rec !== null && ((f.d > 0 && f.x > f.rec) || (f.d < 0 && f.x < f.rec))) { f.dead = true; st.fl.push({ x: f.x, y: f.y, life: 0.5 }); }
        if (f.x > XC1 - 4 || f.x < XE0 + 4) f.dead = true;
      } else {
        f.x += f.d * (f.leak ? 160 : 70) * dt;
        if (f.x < f.rec) { f.dead = true; if (!f.leak) st.fl.push({ x: f.x, y: f.y, life: 0.5 }); }
      }
    }
    st.flow = st.flow.filter(f => !f.dead); st.fl.forEach(f => f.life -= dt); st.fl = st.fl.filter(f => f.life > 0);
    const hlA = p.hl > 0.5;
    for (const f of st.flow) {
      if (f.k === 'e') { const col = f.d < 0 ? C.orange : C.e; c.fillStyle = col; c.beginPath(); c.arc(f.x, yIn(f.y), 3.1, 0, TAU); c.fill(); c.beginPath(); c.arc(f.x, Ec(f.x) - 5 - f.y * 6, 2.8, 0, TAU); c.fill(); }
      else { const r = hlA ? 4.5 : 3.2; ho(c, f.x, yIn(f.y), r); ho(c, f.x, Ev(f.x) + 5 + f.y * 6, r); }
    }
    for (const f of st.fl) {
      flash(c, f.x, yIn(f.y), f.life, hlA ? C.rose : C.amber);
      c.globalAlpha = clamp(f.life * 2, 0, 1); c.strokeStyle = C.amber; c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, Ec(f.x) - 4); c.lineTo(f.x, Ev(f.x) + 4); c.stroke(); c.globalAlpha = 1;
    }
    if (hlA) {
      T(c, 'recombinação na base → parte de I_{B}', 352, 228, { size: 11.5, bold: true, color: C.rose, bg: 'rgba(15,23,42,0.92)' });
      T(c, 'lacunas injetadas no emissor → parte de I_{B}', 322, 228, { align: 'right', size: 11.5, bold: true, color: C.h, bg: 'rgba(15,23,42,0.92)' });
    }

    // ---- painel: perfil de minoritários
    const bp = { x: 84, y: 500, w: 300, h: 58 };
    const P = plot(c, bp, [0, 1], [0, 1.6], { title: 'Elétrons (minoritários) na base', xl: 'posição na base', yl: 'n' });
    clip(c, bp, () => {
      c.fillStyle = 'rgba(56,189,248,0.22)'; c.beginPath(); c.moveTo(P.X(0), P.Y(0)); c.lineTo(P.X(0), P.Y(Math.min(n0, 1.55))); c.lineTo(P.X(1), P.Y(Math.min(nW, 1.55))); c.lineTo(P.X(1), P.Y(0)); c.closePath(); c.fill();
      line(c, [[P.X(0), P.Y(Math.min(n0, 1.55))], [P.X(1), P.Y(Math.min(nW, 1.55))]], C.blue, 2.4);
    });
    T(c, 'lado E', P.X(0), bp.y + bp.h + 12, { size: 10, color: C.dim, align: 'center' }); T(c, 'lado C', P.X(1), bp.y + bp.h + 12, { size: 10, color: C.dim, align: 'center' });
    if (n0 > 0.05 || nW > 0.05) T(c, nW > 0.08 ? (n0 > 0.08 ? 'trapézio: base "inundada"' : 'invertido: injeção pelo coletor') : 'triângulo: inclinação ∝ I_{C}', P.X(0.55), P.Y(1.42), { size: 10.5, bold: true, color: nW > 0.08 ? C.rose : C.blue, align: 'center' });

    // ---- painel: quadro dos modos
    const qx = 486, qy = 468, qw = 220, qh = 120;
    panel(c, qx - 10, qy - 4, qw + 20, qh + 14);
    const mx = sm((vbe + 0.25) / 0.5), my = sm((-vcb + 0.25) / 0.5);
    const cells = [['ativo inverso', 0, 0], ['saturação', 1, 0], ['corte', 0, 1], ['ativo direto', 1, 1]];
    cells.forEach(([n, i, j]) => {
      const act = (mx > 0.5) === (i === 1) && (my > 0.5) === (j === 0);
      c.fillStyle = act ? 'rgba(56,189,248,0.25)' : 'rgba(30,41,59,0.7)'; rr(c, qx + 30 + i * 95, qy + 10 + j * 50, 90, 46, 6); c.fill();
      if (act) { c.strokeStyle = C.blue; c.lineWidth = 1.5; c.stroke(); }
      T(c, n, qx + 75 + i * 95, qy + 33 + j * 50, { align: 'center', size: 11.5, bold: act, color: act ? C.text : C.muted });
    });
    T(c, 'BC direta', qx + 27, qy + 33, { align: 'right', size: 9.5, color: C.dim }); T(c, 'BC reversa', qx + 27, qy + 83, { align: 'right', size: 9.5, color: C.dim });
    T(c, 'BE reversa', qx + 75, qy + 114, { align: 'center', size: 9.5, color: C.dim }); T(c, 'BE direta', qx + 170, qy + 114, { align: 'center', size: 9.5, color: C.dim });
    glowPt(c, qx + 30 + 5 + mx * 175, qy + 10 + 5 + (1 - my) * 86, C.amber, 4);

    // ---- painel: correntes
    const ix = 730; panel(c, ix - 12, 464, 222, 128, 'Correntes (unid. arbitrárias)');
    const bar = (y, lab, v, col, sc = 1) => {
      T(c, lab, ix, y, { size: 11.5, bold: true, color: col });
      c.fillStyle = '#1e293b'; rr(c, ix + 34, y - 6, 150, 12, 6); c.fill();
      c.fillStyle = col; rr(c, ix + 34, y - 6, Math.max(2, 150 * clamp(Math.abs(v) * sc / 2.6, 0, 1)), 12, 6); c.fill();
    };
    const ibSc = I.IR > 0.03 ? 1 : 10;
    bar(500, 'I_{E}', I.ie, C.e); bar(522, 'I_{C}', I.ic, C.blue); bar(544, 'I_{B}', I.ib, C.rose, ibSc);
    T(c, ibSc > 1 ? '×10' : '×1', ix + 190, 544, { size: 9.5, color: C.dim });
    const beta = I.ib > 1e-3 ? I.ic / I.ib : 0;
    let msg = 'I_{C} ≈ 0';
    if (I.IF > 0.03 && I.IR < 0.02) msg = `I_{C}/I_{B} ≈ ${fmt(beta, 0)} = β`;
    else if (I.IF > 0.03) msg = `I_{C}/I_{B} ≈ ${fmt(Math.max(beta, 0), 1)} (< β)`;
    else if (I.IR > 0.03) msg = `invertido: ganho ≈ ${fmt(Math.abs(I.ie) / Math.max(I.ib, 1e-3), 1)}`;
    T(c, msg, ix, 572, { size: 12, bold: true, color: C.amber });
  }
};

// ============================================================================
// CENA 6 — TBJ no circuito: do ativo à saturação (o que acontece com V_CB)
// ============================================================================
function ceSolve(ib) { // emissor comum: VCC = 5 V, RC = 1 kΩ, β = 100 (ib em µA, ic em mA)
  const ica = 0.1 * ib, f = v => ica * (1 - Math.exp(-v / 0.12)) * (1 + v / 80);
  let lo = 0, hi = 5;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (5 - f(m) - m > 0) ? lo = m : hi = m; }
  const vce = (lo + hi) / 2, ic = f(vce);
  const vbe = ib < 0.05 ? 0.45 : 0.6 + 0.026 * Math.log(Math.max(ib, 0.05));
  return { vce, ic, vbe, vcb: vce - vbe };
}
SCENES.bjtcirc = {
  h: 600,
  params: { ib: 0 },
  fmt: { ib: v => fmt(v, 0) },
  init() { return { pc: [], pb: [], ac: 0, ab: 0 }; },
  draw(c, p, st, dt, S) {
    const s = ceSolve(p.ib), ib = p.ib;
    const mode = ib < 0.3 ? 'corte' : s.vcb > 0.06 ? 'ativa' : s.vcb > -0.06 ? 'limite' : 'saturação';
    const mc = { corte: C.muted, ativa: C.green, limite: C.amber, 'saturação': C.rose }[mode];
    // --- esquemático
    const xC = 280;
    line(c, [[200, 56], [360, 56]], C.rose, 3); T(c, 'V_{CC} = 5 V', 368, 56, { size: 12.5, bold: true, color: C.rose });
    line(c, [[xC, 56], [xC, 80]], '#94a3b8');
    c.strokeStyle = '#94a3b8'; c.lineWidth = 2; c.beginPath(); c.moveTo(xC, 80);
    for (let i = 0; i < 6; i++) { c.lineTo(xC + (i % 2 ? -10 : 10), 88 + i * 12); } c.lineTo(xC, 160); c.stroke();
    T(c, 'R_{C} = 1 kΩ', xC + 18, 120, { size: 12, color: C.muted });
    pill(c, `queda em R_{C} = ${fmt(s.ic, 2)} V`, xC + 18, 144, C.purple, 'left', 11);
    line(c, [[xC, 160], [xC, 205]], '#94a3b8');
    // transistor
    c.strokeStyle = '#cbd5e1'; c.lineWidth = 3; c.beginPath(); c.moveTo(xC - 40, 215); c.lineTo(xC - 40, 285); c.stroke();
    line(c, [[xC - 40, 232], [xC, 205]], '#cbd5e1', 2.4); line(c, [[xC - 40, 268], [xC, 298]], '#cbd5e1', 2.4);
    arrow(c, xC - 20, 283, xC, 298, '#cbd5e1', 2.4, 9);
    c.strokeStyle = '#334155'; c.lineWidth = 1.5; c.beginPath(); c.arc(xC - 25, 251, 48, 0, TAU); c.stroke();
    line(c, [[xC, 298], [xC, 380]], '#94a3b8'); ground(c, xC, 382);
    line(c, [[80, 250], [xC - 40, 250]], '#94a3b8');
    c.strokeStyle = C.amber; c.lineWidth = 2; c.beginPath(); c.arc(120, 250, 15, 0, TAU); c.stroke(); arrow(c, 110, 250, 132, 250, C.amber, 2, 7);
    line(c, [[105, 250], [80, 250], [80, 380]], '#94a3b8'); ground(c, 80, 382);
    pill(c, `I_{B} = ${fmt(ib, 0)} µA`, 120, 222, C.amber, 'center');
    T(c, 'C', xC + 10, 198, { size: 13, bold: true }); T(c, 'B', xC - 54, 236, { size: 13, bold: true }); T(c, 'E', xC + 10, 306, { size: 13, bold: true });
    pill(c, `I_{C} = ${fmt(s.ic, 2)} mA`, xC + 36, 180, C.blue, 'left');
    // correntes animadas
    const pc = [[xC, 56], [xC, 205], [xC - 40, 232], [xC - 40, 268], [xC, 298], [xC, 380]], pb = [[80, 380], [80, 250], [xC - 40, 250], [xC - 40, 268], [xC, 298], [xC, 380]];
    st.ac += dt * s.ic * 5; st.ab += dt * ib * 0.12;
    while (st.ac >= 1) { st.ac--; st.pc.push(0); } while (st.ab >= 1) { st.ab--; st.pb.push(0); }
    st.pc = st.pc.map(v => v + dt * 0.35).filter(v => v < 1); st.pb = st.pb.map(v => v + dt * 0.35).filter(v => v < 1);
    st.pc.forEach(v => { const [x, y] = polyPos(pc, v); c.fillStyle = C.blue; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); });
    st.pb.forEach(v => { const [x, y] = polyPos(pb, v); c.fillStyle = C.amber; c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fill(); });

    // --- escada de tensões (o coração da cena)
    const lx = 450, ly0 = 400, k = 64; // 0 V em y=400, 5 V em y=80
    panel(c, lx - 20, 50, 160, 380, 'Tensões nos nós');
    c.strokeStyle = C.axis; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, ly0); c.lineTo(lx, ly0 - 5 * k - 6); c.stroke();
    [0, 1, 2, 3, 4, 5].forEach(v => { T(c, `${v} V`, lx - 4, ly0 - v * k, { align: 'right', size: 9.5, color: C.dim }); c.strokeStyle = '#1e293b'; c.beginPath(); c.moveTo(lx, ly0 - v * k); c.lineTo(lx + 120, ly0 - v * k); c.stroke(); });
    const lvl = (v, lab, col, x0) => { const y = ly0 - v * k; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(lx + x0, y); c.lineTo(lx + x0 + 44, y); c.stroke(); T(c, lab, lx + x0 + 22, y - 11, { align: 'center', size: 11, bold: true, color: col }); return y; };
    lvl(0, 'E', C.muted, 8);
    const yB = lvl(s.vbe, 'B', C.amber, 8);
    const yC = lvl(s.vce, 'C', C.blue, 70);
    if (Math.abs(yC - yB) > 6) arrow(c, lx + 62, yB, lx + 62, yC, mc, 2, 7);
    T(c, `V_{CB} = ${(s.vcb > 0 ? '+' : '') + fmt(s.vcb, 2)} V`, lx + 60, 448, { align: 'center', size: 14, bold: true, color: mc });
    T(c, s.vcb > 0.06 ? 'C acima de B → BC reversa' : s.vcb > -0.06 ? 'C no nível de B → limite' : 'C abaixo de B → BC direta', lx + 60, 470, { align: 'center', size: 11.5, color: mc, bold: true });

    // --- curvas de saída com reta de carga
    const b = { x: 660, y: 74, w: 260, h: 290 };
    const P = plot(c, b, [0, 5.3], [0, 6.4], { title: 'I_{C} × V_{CE} (curvas por I_{B})', xl: 'V_{CE} (V)', yl: 'I_{C} (mA)', xt: [1, 2, 3, 4, 5] });
    clip(c, b, () => {
      c.fillStyle = 'rgba(251,113,133,0.10)'; c.fillRect(P.X(0), P.Y(6.4), P.X(0.68) - P.X(0), P.Y(0) - P.Y(6.4));
      [10, 20, 30, 40, 50, 60].forEach(i => curve(c, P, v => 0.1 * i * (1 - Math.exp(-v / 0.12)) * (1 + v / 80), 0, 5.3, 'rgba(148,163,184,0.4)', 1.3));
      line(c, [[P.X(0), P.Y(5)], [P.X(5), P.Y(0)]], C.purple, 1.8);
      c.strokeStyle = C.amber; c.setLineDash([5, 4]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(P.X(0.68), P.Y(0)); c.lineTo(P.X(0.72), P.Y(6.4)); c.stroke(); c.setLineDash([]);
    });
    [10, 20, 30, 40, 50, 60].forEach(i => T(c, `${i} µA`, P.X(5.3) + 4, P.Y(0.1 * i * 1.06), { size: 9, color: C.dim }));
    T(c, 'V_{CB} = 0', P.X(0.8), P.Y(6.1), { size: 10.5, color: C.amber, bold: true });
    T(c, 'saturação', P.X(0.05), P.Y(-0.55), { size: 10, color: C.rose, bold: true });
    T(c, 'ativa', P.X(2.6), P.Y(-0.55), { size: 10, color: C.green, bold: true });
    T(c, 'reta de carga (R_{C})', P.X(2.3), P.Y(3.2), { size: 10, color: C.purple });
    glowPt(c, P.X(s.vce), P.Y(s.ic), mc, 6);

    // --- painel de status
    panel(c, 30, 498, 900, 92);
    pill(c, `REGIÃO: ${mode.toUpperCase()}`, 50, 524, mc, 'left', 14);
    const beta = ib > 0.3 ? s.ic * 1000 / ib : 0;
    T(c, `V_{BE} = ${fmt(s.vbe)} V   •   V_{CE} = ${fmt(s.vce)} V   •   I_{C}/I_{B} = ${ib > 0.3 ? fmt(beta, 0) : '—'}  (β do transistor = 100)`, 50, 560, { size: 12.5, color: C.text });
    const txt = { corte: 'Sem I_{B}: nada é injetado. I_{C} ≈ 0, toda a tensão fica em V_{CE}.', ativa: 'I_{C} = β·I_{B}. Mais I_{C} → mais queda em R_{C} → C desce.', limite: 'V_{CE} = V_{BE}: coletor e base no mesmo potencial (V_{CB} = 0).', 'saturação': 'R_{C} limita I_{C}; o excesso de I_{B} só enche a base de carga.' }[mode];
    T(c, txt, 380, 524, { size: 12, color: mc, bold: true });
  }
};

// ============================================================================
// CENA 7 — Luz e gap: cor, direto × indireto
// ============================================================================
function wl2rgb(l) {
  if (l > 750) return '#b91c1c';
  if (l < 380) return '#8b5cf6';
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = -(l - 440) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = -(l - 510) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = -(l - 645) / 65; } else r = 1;
  const f = l < 420 ? 0.4 + 0.6 * (l - 380) / 40 : l > 700 ? 0.4 + 0.6 * (750 - l) / 50 : 1;
  const k = v => Math.round(255 * Math.pow(v * f, 0.8));
  return `rgb(${k(r)},${k(g)},${k(b)})`;
}
SCENES.photon = {
  h: 540,
  params: { eg: 1.42, ind: 0 },
  fmt: { eg: v => fmt(v, 2) },
  draw(c, p, st, dt, S) {
    const t = S.t, lam = 1240 / p.eg, col = wl2rgb(lam), ind = p.ind > 0.5;
    // diagrama E–k
    panel(c, 24, 30, 430, 490, 'Energia × momento do elétron (E–k)');
    const kx = 240, gap = p.eg * 68, Ecy = 285 - gap / 2, Evy = 285 + gap / 2, a = 0.0065, k0 = p.ind * 95;
    c.save(); c.beginPath(); c.rect(26, 48, 426, 470); c.clip();
    c.lineWidth = 2.6; c.strokeStyle = C.blue; c.beginPath();
    for (let k = -170; k <= 170; k += 3) { const y = Ecy - a * (k - k0) * (k - k0); k === -170 ? c.moveTo(kx + k, y) : c.lineTo(kx + k, y); } c.stroke();
    c.strokeStyle = C.purple; c.beginPath();
    for (let k = -170; k <= 170; k += 3) { const y = Evy + a * k * k; k === -170 ? c.moveTo(kx + k, y) : c.lineTo(kx + k, y); } c.stroke(); c.restore();
    T(c, 'banda de condução', kx - 160, Ecy - 110 > 60 ? Ecy - 100 : 70, { size: 11, color: C.blue }); T(c, 'banda de valência', kx - 160, Math.min(Evy + 100, 495), { size: 11, color: C.purple });
    darrow(c, 60, Ecy, 60, Evy, C.amber, 1.4); T(c, `E_{g} = ${fmt(p.eg)} eV`, 68, 285, { size: 12, bold: true, color: C.amber });
    T(c, 'momento k →', kx + 120, 510, { size: 10.5, color: C.dim });
    // ciclo de recombinação
    const cyc = 2.6, n = Math.floor(t / cyc), ph = (t % cyc) / cyc;
    const ex = kx + k0, drop = sm((ph - 0.25) / 0.25);
    const exs = lerp(ex, kx, drop), eys = lerp(Ecy - 4, Evy, drop);
    if (ph < 0.5) el(c, exs, eys, 5); else { el(c, ex, Ecy - 4, 5, sm((ph - 0.8) / 0.2)); }
    ho(c, kx, Evy + 5, 5, ph < 0.5 ? 1 : sm((ph - 0.8) / 0.2));
    if (ph > 0.25 && ph < 0.5) { c.strokeStyle = 'rgba(250,204,21,0.6)'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(ex, Ecy); c.lineTo(kx, Evy); c.stroke(); c.setLineDash([]); }
    const emits = !ind || n % 5 === 0;
    if (ph > 0.45) {
      const q = (ph - 0.45) / 0.55;
      if (emits) wave(c, kx + 10, 285, kx + 10 + q * 190, 285 - q * 60, col, 5, 13, t * 18, 2.5);
      if (ind) { c.globalAlpha = 1 - q; for (let i = 0; i < 5; i++) wave(c, kx - 20 + i * 10, Evy + 30, kx - 20 + i * 10 + 8, Evy + 60, C.orange, 3, 5, t * 20 + i, 1.5, false); T(c, 'fônon (vibração da rede)', kx - 90, Evy + 75, { size: 11, color: C.orange, bold: true }); c.globalAlpha = 1; }
    }
    pill(c, ind ? 'GAP INDIRETO: mínimo e máximo em k diferentes' : 'GAP DIRETO: transição vertical, emite fóton', 34, 488, ind ? C.orange : C.green, 'left', 11.5);
    // espectro
    const sx = 500, sw = 420, sy = 104, L0 = 300, L1 = 1300, X = l => sx + (l - L0) / (L1 - L0) * sw;
    panel(c, 478, 30, 462, 230, 'Comprimento de onda emitido (λ ≈ 1240 / E_{g} nm)');
    for (let l = L0; l <= L1; l += 2) { c.fillStyle = l < 380 || l > 750 ? (l < 380 ? 'rgba(139,92,246,0.25)' : 'rgba(185,28,28,0.25)') : wl2rgb(l); c.fillRect(X(l), sy, 2.2, 34); }
    T(c, 'UV', X(330), sy + 50, { align: 'center', size: 10.5, color: C.purple }); T(c, 'visível', X(565), sy + 50, { align: 'center', size: 10.5, color: C.text }); T(c, 'infravermelho (invisível)', X(1030), sy + 50, { align: 'center', size: 10.5, color: '#f87171' });
    [400, 500, 600, 700, 800, 1000, 1200].forEach(l => { c.fillStyle = C.dim; c.fillRect(X(l), sy + 34, 1, 5); T(c, String(l), X(l), sy + 64, { align: 'center', size: 9.5, color: C.dim }); });
    const mats = [['Si (ind.)', 1.12, 0], ['GaAs', 1.42, 1], ['InP', 1.34, 0], ['GaP (ind.)', 2.26, 0], ['GaN', 3.4, 0], ['AlGaAs', 1.8, 1], ['InGaN', 2.7, 1]];
    mats.forEach(([nm, e, row]) => { const l = 1240 / e; c.fillStyle = C.muted; c.beginPath(); c.arc(X(l), sy - 6, 2.5, 0, TAU); c.fill(); T(c, nm, X(l), sy - 15 - row * 13, { align: 'center', size: 9.5, color: C.muted }); });
    const mxp = X(clamp(lam, L0, L1));
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(mxp, sy + 36); c.lineTo(mxp - 7, sy + 50); c.lineTo(mxp + 7, sy + 50); c.fill();
    pill(c, `λ ≈ ${Math.round(lam)} nm`, clamp(mxp, 560, 880), sy + 104, col === '#b91c1c' ? '#f87171' : col, 'center');
    T(c, lam > 750 ? 'infravermelho: invisível ao olho' : lam < 380 ? 'ultravioleta: invisível ao olho' : 'luz visível', clamp(mxp, 560, 880), sy + 134, { align: 'center', size: 11.5, color: C.muted });
    // brilho e onda
    panel(c, 478, 280, 462, 240, 'O fóton emitido');
    c.save(); c.shadowColor = col; c.shadowBlur = 40; c.fillStyle = col; c.beginPath(); c.arc(570, 400, 42, 0, TAU); c.fill(); c.restore();
    T(c, 'E_{fóton} ≈ E_{g}', 570, 470, { align: 'center', size: 12, bold: true, color: C.text });
    const wlp = clamp(lam / 17, 14, 80);
    wave(c, 640, 400, 920, 400, col, 16, wlp, t * 8, 3, false);
    T(c, 'gap maior → fóton mais energético → λ menor (mais azul)', 640, 456, { size: 11.5, color: C.muted });
    T(c, 'gap menor → λ maior (vermelho, infravermelho)', 640, 476, { size: 11.5, color: C.muted });
  }
};

// ============================================================================
// CENA 8 — LED, fotodetector e célula solar (a mesma junção, três papéis)
// ============================================================================
SCENES.optodev = {
  h: 560, discrete: ['m'],
  params: { m: 0, light: 0.6 },
  fmt: { light: v => Math.round(v * 100) + '%' },
  init() { return { ...makeCarriers(31), flow: [], fl: [], acc: 0, acc2: 0, ph: [], gen: [], ag: 0, out: [] }; },
  draw(c, p, st, dt, S) {
    const m = Math.round(p.m), t = S.t, R = st.R, L = m === 0 ? 0 : p.light;
    const Id = v => 2e-4 * (Math.exp(v / 0.07) - 1), IL = 0.95 * L, Itot = v => Id(v) - IL;
    let v = m === 0 ? 0.6 : m === 1 ? -2 : 0;
    if (m === 2) { let best = 0, bv = 0; for (let x = 0; x < 0.65; x += 0.005) { const pw = -x * Itot(x); if (pw > best) { best = pw; bv = x; } } v = bv; }
    const X0 = 60, X1 = 560, M = 310, Y0 = 70, Y1 = 196;
    const g = pnView(c, st, { X0, X1, M, Y0, Y1, EcN: 380, G: 80, t, v, wd0: 90, bandLabels: true, field: m !== 0 });
    T(c, 'N', X0 + 12, Y0 + 14, { size: 14, bold: true, color: C.e }); T(c, 'P', X1 - 22, Y0 + 14, { size: 14, bold: true, color: C.h });
    // LED: injeção + recombinação radiativa
    if (m === 0) {
      pnFlows(st, g, v, dt, 0.8, 70);
      st.fl.forEach(f => { if (!f.done) { f.done = true; st.ph.push({ x: f.x, y: g.yIn(f.y), a: -Math.PI / 2 + (R() - 0.5) * 1.4, s: 0 }); } });
      drawFlows(c, st, g);
    } else { st.flow = []; st.fl = []; }
    c.save(); c.beginPath(); c.rect(0, 46, 600, 520); c.clip();
    st.ph.forEach(q => q.s += dt * 160); st.ph = st.ph.filter(q => q.s < 140);
    st.ph.forEach(q => { const x2 = q.x + Math.cos(q.a) * q.s, y2 = q.y + Math.sin(q.a) * q.s; wave(c, x2 - Math.cos(q.a) * 26, y2 - Math.sin(q.a) * 26, x2, y2, C.orange, 3, 8, t * 20, 2); });
    // PD / solar: fótons entram, geram pares, o campo separa
    if (m > 0) {
      st.ag += dt * 14 * L;
      while (st.ag >= 1) { st.ag--; const x = lerp(g.xl - 8, g.xr + 8, R()), yy = Y0 + 20 + R() * (Y1 - Y0 - 40); st.out.push({ x, y: yy, s: 0 }); }
      st.out.forEach(q => q.s += dt * 2.2);
      st.out.filter(q => q.s >= 1).forEach(q => { st.gen.push({ k: 'e', x: q.x, y: (q.y - Y0 - 12) / (Y1 - Y0 - 24) }, { k: 'h', x: q.x, y: (q.y - Y0 - 12) / (Y1 - Y0 - 24) }); st.fl.push({ x: q.x, y: (q.y - Y0 - 12) / (Y1 - Y0 - 24), life: 0.35 }); });
      st.out = st.out.filter(q => q.s < 1);
      st.out.forEach(q => wave(c, q.x, lerp(8, q.y, q.s) - 30, q.x, lerp(8, q.y, q.s), C.amber, 3, 8, t * 20, 2));
      st.gen.forEach(q => { const inD = q.x > g.xl && q.x < g.xr; q.x += (q.k === 'e' ? -1 : 1) * (inD ? 150 : 90) * dt; });
      st.gen = st.gen.filter(q => q.x > X0 + 4 && q.x < X1 - 4);
      st.gen.forEach(q => { if (q.k === 'e') { el(c, q.x, g.yIn(q.y), 3.2); el(c, q.x, g.Ec(q.x) - 6, 3); } else { ho(c, q.x, g.yIn(q.y), 3.3); ho(c, q.x, g.Ev(q.x) + 6, 3); } });
      st.fl.forEach(f => { f.life -= dt; flash(c, f.x, g.yIn(f.y), f.life, '#fde68a'); }); st.fl = st.fl.filter(f => f.life > 0);
    }
    c.restore();
    T(c, 'Diagrama de bandas', X0, 246, { size: 12, bold: true, color: C.muted });
    const names = ['LED: polarização DIRETA → recombinação emite luz', 'FOTODETECTOR: polarização REVERSA → luz gera corrente', 'CÉLULA SOLAR: sem fonte → luz gera corrente e tensão'];
    pill(c, names[m], X0, 26, [C.orange, C.purple, C.amber][m], 'left', 13);
    pill(c, `V = ${(v > 0 ? '+' : '') + fmt(v)} V`, X1, 26, C.muted, 'right', 12);
    // curva I–V
    const b = { x: 660, y: 72, w: 260, h: 230 };
    const P = plot(c, b, [-3, 1], [-1.3, 1.3], { title: 'Curva I × V da junção', xl: 'V', yl: 'I', xt: [-2, -1, 1] });
    const q = [[0, 1, C.orange, 'LED'], [-3, -1.3, C.purple, 'fotodetector'], [0, -1.3, C.amber, 'célula solar']];
    clip(c, b, () => {
      const box = [[P.X(0), P.Y(1.3), P.X(1) - P.X(0), P.Y(0) - P.Y(1.3)], [P.X(-3), P.Y(0), P.X(0) - P.X(-3), P.Y(-1.3) - P.Y(0)], [P.X(0), P.Y(0), P.X(1) - P.X(0), P.Y(-1.3) - P.Y(0)]];
      box.forEach((bb, i) => { c.fillStyle = q[i][2]; c.globalAlpha = i === m ? 0.22 : 0.06; c.fillRect(...bb); c.globalAlpha = 1; });
      curve(c, P, Id, -3, 1, 'rgba(148,163,184,0.7)', 1.6, [5, 4]);
      if (m > 0) curve(c, P, Itot, -3, 1, C.blue, 2.4);
    });
    T(c, 'LED', P.X(0.5), P.Y(1.15), { align: 'center', size: 10.5, bold: true, color: C.orange });
    T(c, 'fotodetector', P.X(-1.5), P.Y(-1.12), { align: 'center', size: 10.5, bold: true, color: C.purple });
    T(c, 'solar', P.X(0.5), P.Y(-1.12), { align: 'center', size: 10.5, bold: true, color: C.amber });
    T(c, 'tracejado: no escuro', P.X(-2.9), P.Y(1.15), { size: 9.5, color: C.dim });
    const Iop = m === 0 ? Math.min(Id(v), 1.25) : Itot(v);
    glowPt(c, P.X(v), P.Y(clamp(Iop, -1.25, 1.25)), [C.orange, C.purple, C.amber][m]);
    // fluxo de energia
    panel(c, 618, 380, 322, 166, 'Para onde vai a energia?');
    const flow = [['energia elétrica', 'luz'], ['luz', 'sinal elétrico (I ∝ luz)'], ['luz', 'energia elétrica entregue']][m];
    pill(c, flow[0], 640, 432, m === 0 ? C.green : C.amber); arrow(c, 640 + 14 + c.measureText(flow[0]).width + 20, 432, 640 + c.measureText(flow[0]).width + 70, 432, C.text, 2);
    pill(c, flow[1], 640 + c.measureText(flow[0]).width + 84, 432, m === 0 ? C.orange : C.green);
    const tip = ['Operação no 1º quadrante: V > 0 e I > 0 (consome energia).', 'Operação no 3º quadrante: V < 0, corrente reversa ∝ luz.', `4º quadrante: V > 0 e I < 0 → entrega P = ${fmt(-v * Itot(v), 2)} (u.a.)`][m];
    T(c, tip, 632, 480, { size: 11, color: C.muted });
    T(c, m === 0 ? 'Fóton com energia ≈ E_{g} do material.' : 'Fóton precisa ter energia ≥ E_{g} para criar o par.', 632, 504, { size: 11, color: C.muted });
  }
};

// ============================================================================
// CENA 9 — LASER
// ============================================================================
SCENES.laser = {
  h: 560,
  params: { cur: 0.2, stim: 0 },
  fmt: { cur: v => Math.round(v * 100) + '%' },
  init() { return { R: rng(4), sp: [], a: 0 }; },
  draw(c, p, st, dt, S) {
    const t = S.t, R = st.R, th = 0.5, above = Math.max(0, p.cur - th) / (1 - th);
    // cavidade
    const x0 = 90, x1 = 870, yA = 150;
    c.fillStyle = '#3b2f4a'; c.fillRect(x0, 70, x1 - x0, 64); c.fillStyle = '#1d4a5e'; c.fillRect(x0, 166, x1 - x0, 64);
    c.fillStyle = '#5b3d1a'; c.fillRect(x0, 134, x1 - x0, 32);
    T(c, 'p-AlGaAs (gap maior: confina)', x0 + 10, 88, { size: 11.5, color: '#e9d5ff' });
    T(c, '↓ camada ativa GaAs (gap menor): os pares se recombinam aqui', x0 + 10, 122, { size: 11.5, bold: true, color: '#fde68a' });
    T(c, 'n-AlGaAs (gap maior: confina)', x0 + 10, 212, { size: 11.5, color: '#bae6fd' });
    c.fillStyle = '#e2e8f0'; c.fillRect(x0 - 12, 60, 10, 180); c.globalAlpha = 0.6; c.fillRect(x1 + 2, 60, 10, 180); c.globalAlpha = 1;
    T(c, 'espelho', x0 - 7, 252, { align: 'center', size: 10.5, color: C.muted }); T(c, 'espelho parcial', x1 + 7, 252, { align: 'center', size: 10.5, color: C.muted });
    // emissão espontânea
    st.a += dt * 18 * p.cur * (1 - above * 0.6);
    while (st.a >= 1) { st.a--; const an = R() * TAU; st.sp.push({ x: x0 + 20 + R() * (x1 - x0 - 40), y: yA + (R() - 0.5) * 20, an, s: 0, h: 20 + R() * 40 }); }
    st.sp.forEach(q => q.s += dt * 90); st.sp = st.sp.filter(q => q.s < 70);
    st.sp.forEach(q => { c.globalAlpha = 1 - q.s / 70; wave(c, q.x + Math.cos(q.an) * q.s, q.y + Math.sin(q.an) * q.s * 0.5, q.x + Math.cos(q.an) * (q.s + 22), q.y + Math.sin(q.an) * (q.s + 22) * 0.5, `hsl(${q.h},95%,62%)`, 2.5, 6, t * 15 + q.h, 1.6, false); c.globalAlpha = 1; });
    // onda estimulada (coerente)
    if (above > 0.01) {
      const amp = 4 + 11 * above;
      for (let k = -1; k <= 1; k++) { c.globalAlpha = 0.35 + 0.65 * above; wave(c, x0 + 4, yA + k * 6, x1 - 4, yA + k * 6, '#f43f5e', amp * (k ? 0.5 : 1), 26, t * 14, k ? 1.4 : 2.6, false); }
      c.globalAlpha = 1;
      c.save(); c.shadowColor = '#f43f5e'; c.shadowBlur = 20; wave(c, x1 + 14, yA, 945, yA, '#f43f5e', amp * 0.8, 26, t * 14, 3, true); c.restore();
      T(c, 'feixe: uma cor, em fase, numa direção', 940, 112, { align: 'right', size: 11.5, bold: true, color: '#fda4af' });
    }
    pill(c, above > 0.01 ? 'ACIMA DO LIMIAR: emissão estimulada domina → LASER' : 'ABAIXO DO LIMIAR: emissão espontânea (como um LED)', 90, 28, above > 0.01 ? C.rose : C.orange, 'left', 13);
    // painel de bandas (inversão de população)
    panel(c, 30, 290, 430, 256, 'Bandas na camada ativa');
    const bx0 = 60, bx1 = 430, wA = 140, wB = 290;
    const EcO = 360, EcW = 395, EvO = 500, EvW = 470;
    const EcX = x => x > wA && x < wB ? EcW : EcO, EvX = x => x > wA && x < wB ? EvW : EvO;
    c.strokeStyle = C.blue; c.lineWidth = 2.4; c.beginPath(); c.moveTo(bx0, EcO); c.lineTo(wA, EcO); c.lineTo(wA, EcW); c.lineTo(wB, EcW); c.lineTo(wB, EcO); c.lineTo(bx1, EcO); c.stroke();
    c.strokeStyle = C.purple; c.beginPath(); c.moveTo(bx0, EvO); c.lineTo(wA, EvO); c.lineTo(wA, EvW); c.lineTo(wB, EvW); c.lineTo(wB, EvO); c.lineTo(bx1, EvO); c.stroke();
    T(c, 'n-AlGaAs', 100, 525, { align: 'center', size: 10, color: C.dim }); T(c, 'GaAs', 215, 525, { align: 'center', size: 10, color: C.amber }); T(c, 'p-AlGaAs', 360, 525, { align: 'center', size: 10, color: C.dim });
    const ne = Math.round(3 + 22 * p.cur);
    for (let i = 0; i < ne; i++) { const x = wA + 8 + ((i * 37) % 130), y = EcW - 5 - ((i * 13) % 4) * 4 - 0 * Math.sin(t + i); el(c, x + Math.sin(t * 2 + i) * 1.5, y, 2.6); ho(c, x + 4 + Math.cos(t * 2 + i) * 1.5, EvW + 5 + ((i * 7) % 4) * 4, 2.8); }
    const fill = 34 * Math.min(p.cur, th + 0.1); // acima do limiar os quase-níveis praticamente travam
    c.strokeStyle = C.amber; c.setLineDash([5, 4]); c.lineWidth = 1.4; c.beginPath(); c.moveTo(wA, EcW + 14 - fill); c.lineTo(wB, EcW + 14 - fill); c.moveTo(wA, EvW - 14 + fill); c.lineTo(wB, EvW - 14 + fill); c.stroke(); c.setLineDash([]);
    T(c, 'E_{FN}', wB + 6, EcW + 14 - fill, { size: 10.5, color: C.amber }); T(c, 'E_{FP}', wB + 6, EvW - 14 + fill, { size: 10.5, color: C.amber });
    T(c, above > 0.01 ? 'E_{FN} − E_{FP} > hν: inversão de população' : 'sem inversão: a absorção vence a emissão estimulada', 245, 324, { align: 'center', size: 11, bold: true, color: above > 0.01 ? C.green : C.muted });
    // vinheta: emissão estimulada
    if (p.stim > 0.5) {
      const ph = (t % 3) / 3, x = 215;
      wave(c, 60 + ph * 140, 430, 90 + ph * 140, 430, '#f43f5e', 5, 12, t * 20, 2.2);
      if (ph > 0.5) { wave(c, x + (ph - 0.5) * 300 - 20, 424, x + (ph - 0.5) * 300 + 10, 424, '#f43f5e', 5, 12, t * 20, 2.2); wave(c, x + (ph - 0.5) * 300 - 20, 438, x + (ph - 0.5) * 300 + 10, 438, '#f43f5e', 5, 12, t * 20, 2.2); }
      T(c, '1 fóton entra → 2 fótons idênticos saem', 245, 458, { align: 'center', size: 11, bold: true, color: '#fda4af' });
    }
    // L–I e espectro
    const b = { x: 540, y: 340, w: 170, h: 170 };
    const P = plot(c, b, [0, 1], [0, 1], { title: 'Luz × corrente', xl: 'I', yl: 'luz' });
    const LI = x => x < th ? 0.08 * x / th : 0.08 + (x - th) / (1 - th) * 0.9;
    clip(c, b, () => curve(c, P, LI, 0, 1, C.rose, 2.4));
    T(c, 'I_{limiar}', P.X(th), P.Y(0) + 24, { align: 'center', size: 10, color: C.amber });
    c.strokeStyle = C.amber; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(P.X(th), P.Y(0)); c.lineTo(P.X(th), P.Y(0.5)); c.stroke(); c.setLineDash([]);
    glowPt(c, P.X(p.cur), P.Y(LI(p.cur)), C.amber);
    const b2 = { x: 790, y: 340, w: 130, h: 170 };
    const P2 = plot(c, b2, [-1, 1], [0, 1], { title: 'Espectro', xl: 'λ', yl: '' });
    const wid = lerp(0.45, 0.03, sm(above * 3)), hgt = 0.15 + 0.8 * Math.max(p.cur * 0.4, above);
    clip(c, b2, () => curve(c, P2, x => hgt * Math.exp(-x * x / (2 * wid * wid)), -1, 1, C.rose, 2.2, null, 160));
    T(c, above > 0.01 ? 'linha estreita' : 'faixa larga', P2.X(0), P2.Y(0) + 24, { align: 'center', size: 10, color: C.muted });
  }
};

// ============================================================================
// CENA 10 — MOSFET × TBJ: os dois controlam uma barreira
// ============================================================================
SCENES.compare = {
  h: 560,
  params: { c: 0 },
  fmt: { c: v => Math.round(v * 100) + '%' },
  init() { return { R: rng(8), m: [], b: [], am: 0, ab: 0, ib: [], aib: 0 }; },
  draw(c, p, st, dt, S) {
    const t = S.t, R = st.R, k = p.c;
    const Im = k > 0.3 ? Math.pow((k - 0.3) / 0.7, 2) : 0, Ib = Math.exp((k - 1) * 7) - Math.exp(-7);
    const side = (x0, name, col, Icur, barrierH, arr, accKey, mos) => {
      panel(c, x0, 30, 430, 300, name);
      const ys = 250, X = [x0 + 30, x0 + 150, x0 + 280, x0 + 400];
      const E = x => { if (x < X[1] - 12) return ys; if (x < X[1] + 12) return lerp(ys, ys - barrierH, sm((x - X[1] + 12) / 24)); if (x < X[2] - 12) return ys - barrierH; if (x < X[2] + 12) return lerp(ys - barrierH, ys + 50, sm((x - X[2] + 12) / 24)); return ys + 50; };
      c.strokeStyle = C.blue; c.lineWidth = 2.6; c.beginPath(); for (let x = X[0]; x <= X[3]; x += 3) x === X[0] ? c.moveTo(x, E(x)) : c.lineTo(x, E(x)); c.stroke();
      for (let i = 0; i < 22; i++) el(c, X[0] + 6 + (i * 53 % 110) + Math.sin(t * 2 + i) * 2, ys - 4 - (i % 4) * 4, 2.4, 0.85);
      st[accKey] += dt * 30 * Icur;
      while (st[accKey] >= 1) { st[accKey]--; arr.push({ x: X[1] - 20, y: R() }); }
      arr.forEach(q => q.x += dt * 120); const keep = arr.filter(q => q.x < X[3]); arr.length = 0; arr.push(...keep);
      arr.forEach(q => el(c, q.x, E(q.x) - 5 - q.y * 6, 2.6));
      T(c, mos ? 'fonte' : 'emissor', (X[0] + X[1]) / 2, ys + 62, { align: 'center', size: 11, color: C.muted });
      T(c, mos ? 'canal (sob a porta)' : 'base', (X[1] + X[2]) / 2, ys + 62, { align: 'center', size: 11, color: C.muted });
      T(c, mos ? 'dreno' : 'coletor', (X[2] + X[3]) / 2, ys + 80, { align: 'center', size: 11, color: C.muted });
      if (mos) {
        c.fillStyle = C.metal; rr(c, X[1] + 4, 66, X[2] - X[1] - 8, 26, 4); c.fill(); c.fillStyle = '#cbd5e1'; c.fillRect(X[1] + 4, 92, X[2] - X[1] - 8, 6);
        T(c, `porta: V_{GS}`, (X[1] + X[2]) / 2, 79, { align: 'center', size: 11.5, bold: true, color: '#0f172a' });
        T(c, 'óxido isolante: I_{G} = 0', (X[1] + X[2]) / 2, 112, { align: 'center', size: 11.5, bold: true, color: C.green });
        for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(250,204,21,0.35)'; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(X[1] + 30 + i * 28, 100); c.lineTo(X[1] + 30 + i * 28, ys - barrierH - 10); c.stroke(); c.setLineDash([]); }
        T(c, 'controle pelo CAMPO (capacitivo)', (X[1] + X[2]) / 2, 136, { align: 'center', size: 11, color: C.amber });
      } else {
        line(c, [[(X[1] + X[2]) / 2, 70], [(X[1] + X[2]) / 2, ys - barrierH - 14]], '#94a3b8');
        T(c, 'base: V_{BE}', (X[1] + X[2]) / 2, 60, { align: 'center', size: 11.5, bold: true, color: C.text });
        st.aib += dt * 8 * Ib; while (st.aib >= 1) { st.aib--; st.ib.push(0); }
        st.ib = st.ib.map(v => v + dt * 0.8).filter(v => v < 1);
        st.ib.forEach(v => ho(c, (X[1] + X[2]) / 2, lerp(72, ys - barrierH - 16, v), 3.2));
        T(c, 'I_{B} ≠ 0 (lacunas entram pela base)', (X[1] + X[2]) / 2 + 8, 112, { size: 11.5, bold: true, color: C.rose });
        T(c, 'controle por INJEÇÃO direta', (X[1] + X[2]) / 2 + 8, 136, { size: 11, color: C.amber });
      }
    };
    side(20, 'MOSFET', C.blue, Im * 1.6, 80 * (1 - k) + 4, st.m, 'am', true);
    side(510, 'TBJ', C.rose, Ib * 1.6, 80 * (1 - k) + 4, st.b, 'ab', false);
    const b = { x: 110, y: 400, w: 380, h: 120 };
    const P = plot(c, b, [0, 1], [0, 1.05], { title: 'Corrente de saída × "quanto apertei o controle"', xl: 'controle (V_{GS} ou V_{BE})', yl: 'I' });
    clip(c, b, () => { curve(c, P, x => x > 0.3 ? Math.pow((x - 0.3) / 0.7, 2) : 0, 0, 1, C.blue, 2.4); curve(c, P, x => Math.exp((x - 1) * 7) - Math.exp(-7), 0, 1, C.rose, 2.4); });
    glowPt(c, P.X(k), P.Y(Im), C.blue, 4); glowPt(c, P.X(k), P.Y(Ib), C.rose, 4);
    T(c, 'MOSFET: ~quadrática', P.X(0.05), P.Y(0.92), { size: 11, bold: true, color: C.blue }); T(c, 'TBJ: exponencial', P.X(0.05), P.Y(0.75), { size: 11, bold: true, color: C.rose });
    T(c, '(normalizadas no topo: compare a inclinação no mesmo nível de I)', P.X(0.05), P.Y(0.58), { size: 10, color: C.muted });
    panel(c, 560, 366, 380, 176, 'A mesma ideia nos dois');
    ['Nos dois, a corrente é de elétrons que', 'passam por cima de uma BARREIRA de energia.', 'Quem controla a altura da barreira', 'controla a corrente.', '', 'Diferença: COMO a barreira é abaixada', 'e quanto isso "custa" na entrada.'].forEach((s, i) => T(c, s, 576, 400 + i * 19, { size: 12, color: i < 4 ? C.text : C.muted, bold: i === 1 || i === 3 }));
  }
};

// ============================================================================
// CENA 11 — Dopagem: difusão × implantação iônica
// ============================================================================
SCENES.dop = {
  h: 380, discrete: ['mode'],
  params: { mode: 0, ann: 0 },
  fmt: { ann: v => Math.round(v * 100) + '%' },
  init() { return { R: rng(13), at: [], a: 0 }; },
  draw(c, p, st, dt, S) {
    const R = st.R, imp = Math.round(p.mode) === 1, t = S.t;
    // corte
    panel(c, 20, 20, 420, 340, imp ? 'Implantação iônica (íons acelerados)' : 'Difusão térmica (forno a ~1000 °C)');
    const top = 110, x0 = 40, x1 = 420;
    c.fillStyle = C.nReg; c.fillRect(x0, top, x1 - x0, 230);
    c.fillStyle = '#94a3b8'; c.fillRect(x0, top - 10, 110, 10); c.fillRect(x1 - 110, top - 10, 110, 10);
    T(c, 'máscara', x0 + 55, top - 22, { align: 'center', size: 10.5, color: C.muted }); T(c, 'janela', 230, top - 22, { align: 'center', size: 10.5, color: C.amber });
    T(c, 'silício tipo N (fundo N_{D})', x0 + 8, 330, { size: 10.5, color: C.muted });
    st.a += dt * 10;
    while (st.a >= 1) { st.a--; st.at.push({ x: 160 + R() * 140, y: imp ? 30 : top - 4, vy: imp ? 420 : 0, stop: imp ? top + 50 + (R() + R() + R() - 1.5) * 26 : 0, life: 0 }); }
    const Dt = 0.15 + p.ann;
    st.at.forEach(q => {
      q.life += dt;
      if (imp && q.vy > 0) { q.y += q.vy * dt; if (q.y > q.stop) { q.vy = 0; q.y = q.stop; } }
      if (!imp || q.vy === 0) { const s = (imp ? 18 : 28) * Math.sqrt(Dt) * dt * 3; q.x += (R() - 0.5) * s * 2; q.y += (R() - 0.5) * s * 2 + (imp ? 0 : s * 0.25); q.y = Math.max(top + 1, q.y); }
    });
    st.at = st.at.filter(q => q.life < 6 && q.y < top + 225);
    st.at.forEach(q => { c.fillStyle = C.h; c.beginPath(); c.arc(q.x, q.y, 2.4, 0, TAU); c.fill(); if (imp && q.vy > 0) { c.strokeStyle = 'rgba(253,164,175,0.4)'; c.beginPath(); c.moveTo(q.x, q.y - 14); c.lineTo(q.x, q.y); c.stroke(); } });
    // perfil
    const b = { x: 520, y: 60, w: 380, h: 250 };
    const P = plot(c, b, [0, 4], [14, 19.5], { title: 'Perfil de dopagem × profundidade (escala log)', xl: 'profundidade (µm)', yl: 'log N (cm^{-3})', xt: [1, 2, 3, 4] });
    const prof = x => {
      if (imp) { const Rp = 0.6, s2 = 0.09 + 0.5 * p.ann; return 18.6 - 0.5 * Math.log10(s2 / 0.09) - (x - Rp) * (x - Rp) / (2 * s2) * 0.4343; }
      const D = 0.15 + 0.6 * p.ann; return 18.8 - 0.5 * Math.log10(D / 0.15) - x * x / (4 * D) * 0.4343;
    };
    clip(c, b, () => { c.strokeStyle = 'rgba(148,163,184,0.8)'; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(P.X(0), P.Y(16)); c.lineTo(P.X(4), P.Y(16)); c.stroke(); c.setLineDash([]); curve(c, P, prof, 0, 4, C.rose, 2.6); });
    T(c, 'N_{D} (fundo)', P.X(3.3), P.Y(16) - 10, { size: 10.5, color: C.muted });
    T(c, 'N_{A}(x)', P.X(imp ? 0.75 : 0.25), P.Y(19.1), { size: 11, bold: true, color: C.rose });
    let xj = null; for (let x = imp ? 0.6 : 0; x <= 4; x += 0.005) if (prof(x) < 16) { xj = x; break; }
    if (xj !== null) { glowPt(c, P.X(xj), P.Y(16), C.amber, 4.5); T(c, `x_{j} ≈ ${fmt(xj, 1)} µm (junção)`, P.X(xj) + (xj > 2.6 ? -8 : 8), P.Y(16) + 16, { size: 11, bold: true, color: C.amber, align: xj > 2.6 ? 'right' : 'left' }); }
    T(c, imp ? 'pico abaixo da superfície; recozimento espalha e ativa' : 'máximo na superfície; tempo/temperatura aprofundam', b.x - 30, 355, { size: 11.5, color: C.muted });
  }
};
