// ---------- shared state ----------
const DPR = Math.min(2, window.devicePixelRatio || 1);
let W = 0, H = 0, ZOOM = 1;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let gameRenderer = null;
const series = {};
const ALL = [];                 // every body, interleaved across both series
let totalTraits = 0;
let player = null, npcs = [];
const found = new Set();
const keys = new Set();
let camX = 0, camY = 0, time = 0, last = 0, running = false;
let nightLevel = 0, twilight = 0, dayTime = 0.45, rainLevel = 0;   // dayTime 0..1, 0.5 is noon
let touchVec = null, playerToken = 0, previewToken = 0;
const sel = { idx: 0, traitIdx: 0 };   // traitIdx 0 = no trait, n = traits[n-1]
let cards = [];
const pv = { built: null };
const lights = [];                      // night glows collected while drawing a frame

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = n => { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const cap = s => s[0].toUpperCase() + s.slice(1);
const prettyTrait = t => t.replace(/^(chikn|roostr)_/, '').replace(/_/g, ' ');
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const lerp = (a, b, t) => a + (b - a) * t;
const setStatus = msg => { $('status').textContent = msg; };

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => t.classList.remove('show'), 2400);
}

function resize() {
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ZOOM = clamp(H / 640, 0.9, 1.5);
}

// ---------- colour + drawing primitives ----------
// shade(col, a): a in -1..1, negative darkens, positive lightens.
// Accepts #rrggbb or the rgb(r,g,b) strings that shade() itself returns, so calls can be chained.
const _shade = new Map();
function shade(col, a) {
  const k = col + a;
  let r = _shade.get(k);
  if (r) return r;
  let R, G, Bl;
  if (col[0] === '#') { const n = parseInt(col.slice(1), 16); R = n >> 16; G = (n >> 8) & 255; Bl = n & 255; }
  else { const m = col.match(/\d+/g); R = +m[0]; G = +m[1]; Bl = +m[2]; }
  if (a >= 0) { R += (255 - R) * a; G += (255 - G) * a; Bl += (255 - Bl) * a; }
  else { R *= 1 + a; G *= 1 + a; Bl *= 1 + a; }
  r = `rgb(${R | 0},${G | 0},${Bl | 0})`;
  _shade.set(k, r);
  return r;
}

function circ(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, 6.2832); c.fill(); }
function elp(c, x, y, rx, ry, f, rot) { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, 6.2832); c.fill(); }
function rct(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(x, y, w, h); }
function poly(c, f, pts) {
  c.fillStyle = f; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}
function line(c, col, w, pts) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
function curve(c, col, w, x0, y0, cx, cy, x1, y1) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
}
function shadowE(c, rx, ry, a) { elp(c, 0, 0, rx, ry, `rgba(0,0,0,${a === undefined ? 0.2 : a})`); }

// Registers a night glow. Only kept once it is getting dark.
function addLight(x, y, r, rgb, a) {
  if (nightLevel > 0.1) lights.push({ x, y, r, rgb, a: a === undefined ? 0.6 : a });
}
