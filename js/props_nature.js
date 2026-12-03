// ---------- trees, plants, water life ----------

// ----- trees -----
def('oak', 9, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.4);
  shadowE(c, 24 * s, 7 * s);
  trunkP(c, s, '#6b4a2e', 32, 4.5);
  line(c, '#6b4a2e', 3 * s, [0, -26 * s, -10 * s, -38 * s]);
  lumpy(c, sw, -56 * s, 26 * s, d.b.leaf);
});

def('birch', 7, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.4), col = shade(d.b.leaf2, 0.1);
  shadowE(c, 18 * s, 5 * s);
  birchTrunk(c, s, 44);
  circ(c, sw - 9 * s, -54 * s, 14 * s, shade(col, -0.12));
  circ(c, sw + 9 * s, -52 * s, 14 * s, shade(col, -0.12));
  circ(c, sw, -64 * s, 16 * s, col);
  circ(c, sw - 4 * s, -69 * s, 8 * s, shade(col, 0.2));
});

def('yellowbirch', 7, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.4), col = '#e8c43a';
  shadowE(c, 18 * s, 5 * s);
  birchTrunk(c, s, 44);
  circ(c, sw - 9 * s, -54 * s, 14 * s, shade(col, -0.14));
  circ(c, sw + 9 * s, -52 * s, 14 * s, shade(col, -0.14));
  circ(c, sw, -64 * s, 16 * s, col);
  circ(c, sw - 4 * s, -69 * s, 8 * s, shade(col, 0.25));
});

def('appletree', 9, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.2);
  shadowE(c, 22 * s, 7 * s);
  trunkP(c, s, '#6b4a2e', 28, 4.5);
  lumpy(c, sw, -52 * s, 24 * s, d.b.leaf2);
  for (let i = 0; i < 7; i++) {
    circ(c, sw + (hash(d.v * 10 + i) - 0.5) * 38 * s, -52 * s + (hash(d.v * 7 + i * 3) - 0.5) * 30 * s, 2.8 * s, '#d63a35');
  }
});

def('willow', 9, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.6);
  shadowE(c, 28 * s, 8 * s);
  trunkP(c, s, '#5f4a36', 34, 5);
  const col = shade(d.b.leaf2, 0.08);
  elp(c, sw, -56 * s, 28 * s, 16 * s, shade(col, -0.1));
  elp(c, sw, -60 * s, 22 * s, 12 * s, col);
  for (let i = 0; i < 11; i++) {
    const x = (-26 + i * 5.2) * s, len = (30 + hash(d.v * 9 + i) * 20) * s, w = Math.sin(t * 1.3 + i * 0.7 + d.v * 10) * 3 * s;
    curve(c, i % 2 ? shade(col, 0.1) : col, 2.2 * s, x + sw, -54 * s, x + w * 0.4 + sw, -54 * s + len * 0.5, x + w + sw, -54 * s + len);
  }
});

def('pine', 7, (c, d, t) => { shadowE(c, 18 * d.s, 5 * d.s); pineP(c, d, t, d.b.leaf, 4, 20, false, false); });
def('tallpine', 7, (c, d, t) => { shadowE(c, 16 * d.s, 5 * d.s); pineP(c, d, t, shade(d.b.leaf, -0.05), 6, 17, false, false); });
def('snowpine', 7, (c, d, t) => { shadowE(c, 18 * d.s, 5 * d.s); pineP(c, d, t, '#3f6f6a', 4, 20, true, false); });
def('glasspine', 7, (c, d, t) => { shadowE(c, 18 * d.s, 5 * d.s); pineP(c, d, t, d.b.leaf, 5, 19, false, true); });

def('deadtree', 6, (c, d, t) => {
  const s = d.s, col = '#6a5a4e';
  shadowE(c, 16 * s, 5 * s);
  trunkP(c, s, col, 44, 3.4);
  line(c, col, 3 * s, [0, -30 * s, -14 * s, -46 * s]); line(c, col, 2.2 * s, [-14 * s, -46 * s, -20 * s, -54 * s]);
  line(c, col, 2.6 * s, [0, -38 * s, 14 * s, -54 * s]); line(c, col, 2 * s, [14 * s, -54 * s, 12 * s, -64 * s]);
  line(c, col, 2 * s, [-6 * s, -20 * s, -16 * s, -26 * s]);
});

def('charredtree', 6, (c, d, t) => {
  const s = d.s, col = '#231418', glow = 0.5 + 0.5 * Math.sin(t * 2.4 + d.v * 20);
  shadowE(c, 16 * s, 5 * s);
  trunkP(c, s, col, 42, 3.6);
  line(c, col, 3 * s, [0, -28 * s, -13 * s, -44 * s]); line(c, col, 2.4 * s, [0, -36 * s, 13 * s, -52 * s]);
  line(c, `rgba(255,120,50,${0.4 + 0.5 * glow})`, 1.4 * s, [-1 * s, -4 * s, 1 * s, -16 * s, -1 * s, -30 * s]);
  line(c, `rgba(255,160,70,${0.3 + 0.5 * glow})`, 1.1 * s, [-12 * s, -43 * s, -6 * s, -34 * s]);
  addLight(d.x, d.y - 20 * s, 50, '255,110,40', 0.35);
});

def('palm', 6, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 2);
  shadowE(c, 22 * s, 6 * s);
  curve(c, '#8a6a4a', 6 * s, 0, 0, -6 * s, -34 * s, 10 * s + sw * 0.3, -62 * s);
  curve(c, '#a5855f', 2 * s, -2 * s, 0, -8 * s, -34 * s, 8 * s + sw * 0.3, -62 * s);
  const tx = 10 * s + sw * 0.3, ty = -62 * s;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + i * (Math.PI / 6) + Math.sin(t * 1.5 + i) * 0.04;
    const ex = tx + Math.cos(a) * 34 * s, ey = ty + Math.sin(a) * 16 * s + 14 * s;
    curve(c, i % 2 ? d.b.leaf : shade(d.b.leaf, -0.12), 4.5 * s, tx, ty, tx + Math.cos(a) * 18 * s, ty - 10 * s, ex, ey);
  }
  circ(c, tx - 2 * s, ty + 4 * s, 3 * s, '#6a4a2a'); circ(c, tx + 3 * s, ty + 5 * s, 3 * s, '#6a4a2a');
});

def('mangrove', 8, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.2);
  shadowE(c, 26 * s, 7 * s);
  for (let i = -3; i <= 3; i++) curve(c, '#5a4a3a', 2.6 * s, i * 3 * s, -22 * s, i * 8 * s, -8 * s, i * 11 * s, 0);
  trunkP(c, s, '#5a4a3a', 24, 4);
  lumpy(c, sw, -44 * s, 23 * s, d.b.leaf2);
});

def('maple', 9, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.3);
  shadowE(c, 24 * s, 7 * s);
  trunkP(c, s, '#5e3d26', 32, 4.5);
  lumpy(c, sw, -56 * s, 26 * s, d.b.leaf);
  for (let i = 0; i < 6; i++) circ(c, sw + (hash(d.v * 10 + i) - 0.5) * 36 * s, -56 * s + (hash(d.v * 7 + i * 3) - 0.5) * 30 * s, 5 * s, d.b.leaf2);
});

def('redmaple', 9, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.3);
  shadowE(c, 24 * s, 7 * s);
  trunkP(c, s, '#4a2f20', 32, 4.5);
  lumpy(c, sw, -56 * s, 26 * s, d.b.leaf2);
  for (let i = 0; i < 4; i++) circ(c, sw + (hash(d.v * 12 + i) - 0.5) * 34 * s, -56 * s + (hash(d.v * 5 + i * 3) - 0.5) * 28 * s, 4.5 * s, '#e0602a');
});

def('cherry', 9, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1.2);
  shadowE(c, 26 * s, 7 * s);
  trunkP(c, s, '#5a3d33', 28, 4.2);
  line(c, '#5a3d33', 3.4 * s, [0, -24 * s, -14 * s, -40 * s]); line(c, '#5a3d33', 3 * s, [0, -26 * s, 14 * s, -42 * s]);
  lumpy(c, sw, -54 * s, 27 * s, d.b.leaf);
  for (let i = 0; i < 9; i++) circ(c, sw + (hash(d.v * 8 + i) - 0.5) * 44 * s, -54 * s + (hash(d.v * 4 + i * 5) - 0.5) * 34 * s, 2.6 * s, i % 3 ? '#fff0f5' : '#e98bb0');
  for (let i = 0; i < 3; i++) {   // falling petals
    const k = (t * 0.35 + d.v * 5 + i * 0.33) % 1;
    elp(c, (i - 1) * 14 * s + Math.sin(k * 8 + i) * 6 * s, -30 * s + k * 30 * s, 2.4, 1.3, `rgba(255,205,225,${1 - k})`, k * 6);
  }
});

def('bamboo', 5, (c, d, t) => {
  const s = d.s;
  shadowE(c, 18 * s, 5 * s);
  for (let i = 0; i < 5; i++) {
    const x = (-12 + i * 6) * s, h = (50 + hash(d.v * 9 + i) * 34) * s, w = Math.sin(t * 1.3 + i + d.v * 9) * 2.4 * s;
    const col = i % 2 ? '#78b25a' : '#5f9e48';
    line(c, col, 3.6 * s, [x, 0, x + w * 0.4, -h * 0.5, x + w, -h]);
    for (let n = 1; n < 5; n++) line(c, shade(col, -0.25), 1.4 * s, [x - 2.2 * s + w * (n / 5) * 0.8, -h * n / 5, x + 2.2 * s + w * (n / 5) * 0.8, -h * n / 5]);
    elp(c, x + w + 5 * s, -h + 2 * s, 8 * s, 2.2 * s, shade(col, 0.1), -0.5);
    elp(c, x + w - 5 * s, -h + 6 * s, 8 * s, 2.2 * s, shade(col, -0.05), 0.5);
  }
});

def('acacia', 7, (c, d, t) => {
  const s = d.s, sw = sway(d, t, 1);
  shadowE(c, 32 * s, 8 * s);
  curve(c, '#7a5a3a', 5 * s, 0, 0, -4 * s, -24 * s, 2 * s, -40 * s);
  line(c, '#7a5a3a', 3 * s, [2 * s, -38 * s, -18 * s, -52 * s]); line(c, '#7a5a3a', 3 * s, [2 * s, -38 * s, 22 * s, -54 * s]);
  elp(c, sw, -56 * s, 38 * s, 10 * s, shade(d.b.leaf2, -0.18));
  elp(c, sw, -60 * s, 34 * s, 9 * s, d.b.leaf2);
  elp(c, sw - 6 * s, -64 * s, 20 * s, 5 * s, shade(d.b.leaf2, 0.2));
});

// ----- plants -----
def('bush', 0, (c, d, t) => {
  const s = d.s;
  shadowE(c, 15 * s, 4 * s);
  lumpy(c, sway(d, t, 0.8), -11 * s, 13 * s, d.b.leaf2);
});

def('berrybush', 0, (c, d, t) => {
  const s = d.s;
  shadowE(c, 15 * s, 4 * s);
  lumpy(c, 0, -11 * s, 13 * s, d.b.leaf);
  for (let i = 0; i < 6; i++) circ(c, (hash(d.v * 6 + i) - 0.5) * 22 * s, -11 * s + (hash(d.v * 3 + i * 7) - 0.5) * 14 * s, 2 * s, i % 2 ? '#c8264a' : '#7a2a8a');
});

def('snowbush', 0, (c, d, t) => {
  const s = d.s;
  shadowE(c, 15 * s, 4 * s);
  lumpy(c, 0, -10 * s, 12 * s, '#4a7a6a');
  elp(c, 0, -19 * s, 11 * s, 4.5 * s, '#fbfdff'); elp(c, -6 * s, -15 * s, 5 * s, 3 * s, '#f0f8fc');
});

def('icebush', 0, (c, d, t) => {
  const s = d.s;
  shadowE(c, 14 * s, 4 * s);
  for (let i = -2; i <= 2; i++) {
    const h = (14 + hash(d.v * 7 + i) * 12) * s;
    poly(c, i % 2 ? 'rgba(190,235,250,.9)' : 'rgba(150,210,235,.9)', [i * 4.5 * s - 3 * s, 0, i * 4.5 * s + 3 * s, 0, i * 4.5 * s + i * 0.6 * s, -h]);
    line(c, 'rgba(255,255,255,.6)', 1 * s, [i * 4.5 * s - 1 * s, -2 * s, i * 4.5 * s + i * 0.4 * s, -h + 3 * s]);
  }
});

def('fern', 0, (c, d, t) => {
  const s = d.s;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 6), len = (20 + (i % 2) * 6) * s, w = Math.sin(t * 1.4 + i + d.v * 9) * 2 * s;
    curve(c, i % 2 ? d.b.leaf : shade(d.b.leaf2, -0.12), 2.4 * s, 0, 0, Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.9 - 4 * s, Math.cos(a) * len + w, Math.sin(a) * len * 0.8);
  }
});

def('tallgrass', 0, (c, d, t) => {
  const s = d.s;
  for (let i = -4; i <= 4; i++) {
    const h = (14 + hash(d.v * 9 + i) * 14) * s, w = Math.sin(t * 1.6 + i * 0.8 + d.v * 12) * 3 * s;
    line(c, i % 2 ? shade(d.b.leaf2, -0.1) : d.b.leaf, 1.9 * s, [i * 2.8 * s, 0, i * 3.2 * s + w * 0.4, -h * 0.55, i * 3.4 * s + w, -h]);
  }
});

def('flowers', 0, (c, d, t) => {
  const s = d.s;
  for (let i = 0; i < 6; i++) {
    const x = (hash(d.v * 7 + i) - 0.5) * 30 * s, y = (hash(d.v * 5 + i * 3) - 0.5) * 8 * s, h = (9 + hash(d.v * 3 + i) * 7) * s;
    const col = FLOWER_COLS[Math.floor(hash(d.v * 11 + i) * FLOWER_COLS.length) % FLOWER_COLS.length], w = Math.sin(t * 1.5 + i) * 1.2;
    line(c, shade(d.b.leaf, -0.1), 1.4, [x, y, x + w, y - h]);
    for (let k = 0; k < 5; k++) { const a = k * 1.2566; circ(c, x + w + Math.cos(a) * 2.6 * s, y - h + Math.sin(a) * 2.6 * s, 2 * s, col); }
    circ(c, x + w, y - h, 1.6 * s, '#ffd34d');
  }
});

def('sunflower', 0, (c, d, t) => {
  const s = d.s;
  for (let i = -1; i <= 1; i++) {
    const x = i * 11 * s, h = (34 + hash(d.v * 5 + i) * 12) * s, w = Math.sin(t * 1.1 + i + d.v * 7) * 1.5 * s;
    line(c, '#4f8f45', 2.6 * s, [x, 0, x + w, -h]);
    elp(c, x + 5 * s, -h * 0.45, 6 * s, 2.4 * s, '#5fa04f', -0.6);
    for (let k = 0; k < 12; k++) { const a = k * 0.5236; elp(c, x + w + Math.cos(a) * 7 * s, -h + Math.sin(a) * 7 * s, 4.2 * s, 2 * s, '#f6c93a', a); }
    circ(c, x + w, -h, 4.6 * s, '#6b3f1d'); circ(c, x + w - 1 * s, -h - 1 * s, 2 * s, '#8a5a2d');
  }
});

def('tulips', 0, (c, d, t) => {
  const s = d.s, cols = ['#e2475f', '#f6d65a', '#ff8a5c', '#c46ae0'];
  for (let i = 0; i < 5; i++) {
    const x = (-12 + i * 6) * s, h = (14 + hash(d.v * 5 + i) * 8) * s, w = Math.sin(t * 1.3 + i) * 1.2, col = cols[(i + Math.floor(d.v * 4)) % 4];
    line(c, '#4f8f45', 1.6 * s, [x, 0, x + w, -h]);
    poly(c, shade(col, -0.12), [x + w - 4 * s, -h - 6 * s, x + w - 2 * s, -h + 1 * s, x + w + 2 * s, -h + 1 * s, x + w + 4 * s, -h - 6 * s]);
    poly(c, col, [x + w - 3 * s, -h - 7 * s, x + w - 1 * s, -h - 2 * s, x + w + 1 * s, -h - 2 * s, x + w + 3 * s, -h - 7 * s, x + w, -h - 5 * s]);
  }
});

def('peony', 0, (c, d, t) => {
  const s = d.s;
  lumpy(c, 0, -8 * s, 10 * s, '#4f8f45');
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 9 * s, y = -16 * s - (i % 2) * 5 * s;
    circ(c, x, y, 6.5 * s, '#e98bb0'); circ(c, x, y, 4.6 * s, '#f6b3cb'); circ(c, x, y, 2.4 * s, '#fbd4e2'); circ(c, x, y, 1 * s, '#ffe9a0');
  }
});

def('cactus', 6, (c, d, t) => {
  const s = d.s, col = d.b.leaf, hi = shade(col, 0.18), dk = shade(col, -0.18);
  shadowE(c, 14 * s, 4 * s);
  rct(c, -5 * s, -44 * s, 10 * s, 44 * s, col); rct(c, -5 * s, -44 * s, 3 * s, 44 * s, hi); circ(c, 0, -44 * s, 5 * s, col); circ(c, -1 * s, -45 * s, 2.5 * s, hi);
  rct(c, -16 * s, -26 * s, 12 * s, 5 * s, col); rct(c, -16 * s, -38 * s, 5 * s, 17 * s, col); circ(c, -13.5 * s, -38 * s, 2.5 * s, col);
  rct(c, 4 * s, -20 * s, 12 * s, 5 * s, col); rct(c, 11 * s, -32 * s, 5 * s, 17 * s, col); circ(c, 13.5 * s, -32 * s, 2.5 * s, col);
  rct(c, 3 * s, -44 * s, 2 * s, 44 * s, dk);
  circ(c, 0, -49 * s, 2.4 * s, '#f06a8a');
});

def('barrelcactus', 5, (c, d, t) => {
  const s = d.s, col = d.b.leaf;
  shadowE(c, 13 * s, 4 * s);
  elp(c, 0, -10 * s, 11 * s, 11 * s, shade(col, -0.1)); elp(c, -2 * s, -11 * s, 8 * s, 10 * s, col);
  for (let i = -2; i <= 2; i++) line(c, shade(col, -0.28), 1.2 * s, [i * 3.4 * s, -1 * s, i * 2.6 * s, -20 * s]);
  for (let i = -1; i <= 1; i++) circ(c, i * 4 * s, -14 * s, 0.9 * s, '#f6e8b0');
  circ(c, 0, -21 * s, 3 * s, '#f6c93a'); circ(c, 0, -21 * s, 1.5 * s, '#f06a2a');
});

def('agave', 0, (c, d, t) => {
  const s = d.s;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 8), len = (22 + (i % 3) * 4) * s;
    poly(c, i % 2 ? '#7fa06a' : '#6a8e5a', [-3 * s, 0, 3 * s, 0, Math.cos(a) * len, Math.sin(a) * len * 0.9]);
  }
  poly(c, '#97b684', [-2 * s, 0, 2 * s, 0, 0, -26 * s]);
});

def('drybush', 0, (c, d, t) => {
  const s = d.s, col = '#8a6a44';
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / 7), len = (14 + hash(d.v * 7 + i) * 10) * s;
    line(c, i % 2 ? col : '#a58459', 1.5 * s, [0, 0, Math.cos(a) * len * 0.6, Math.sin(a) * len * 0.6 - 2 * s, Math.cos(a) * len, Math.sin(a) * len]);
  }
});

def('tumbleweed', 0, (c, d, t) => {
  const s = d.s, r = 11 * s, a0 = t * 0.4 + d.v * 6;
  shadowE(c, r, 3 * s);
  c.save(); c.translate(0, -r); c.rotate(a0);
  for (let i = 0; i < 7; i++) { const a = i * 0.9; line(c, i % 2 ? '#a58459' : '#8a6a44', 1.3, [Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * r * 0.8, -Math.sin(a) * r * 0.8]); }
  c.strokeStyle = '#8a6a44'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r * 0.75, 0, 6.28); c.stroke();
  c.restore();
});

def('reeds', 0, (c, d, t) => {
  const s = d.s;
  c.strokeStyle = d.b.leaf; c.lineWidth = 2; c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 3.8 * s, w = Math.sin(t * 1.3 + d.v * 10 + i) * 3.2, h = (28 + i % 3 * 6) * s;
    c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + w * 0.4, -h * 0.7, x + w, -h); c.stroke();
  }
});

def('cattail', 0, (c, d, t) => {
  const s = d.s;
  for (let i = -2; i <= 2; i++) {
    const x = i * 4.4 * s, h = (30 + hash(d.v * 7 + i) * 12) * s, w = Math.sin(t * 1.2 + d.v * 10 + i) * 2.4;
    line(c, '#6a9a50', 1.8, [x, 0, x + w * 0.5, -h * 0.6, x + w, -h]);
    if (i % 2 === 0) { elp(c, x + w, -h + 1, 2.2 * s, 5.5 * s, '#6b4226'); line(c, '#c6b36a', 1, [x + w, -h - 6 * s, x + w, -h - 11 * s]); }
  }
});

def('mushroom', 0, (c, d, t) => {
  const s = d.s;
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 9 * s, k = (i === 1 ? 1 : 0.7) * s;
    rct(c, x - 2 * k, -9 * k, 4 * k, 9 * k, '#f3ead6');
    elp(c, x, -10 * k, 8 * k, 6 * k, '#d8443a'); rct(c, x - 8 * k, -10 * k, 16 * k, 2 * k, '#f3ead6');
    circ(c, x - 3 * k, -12 * k, 1.5 * k, '#fff'); circ(c, x + 3 * k, -13 * k, 1.2 * k, '#fff');
  }
});

def('glowshroom', 0, (c, d, t) => {
  const s = d.s, p = 0.6 + 0.4 * Math.sin(t * 2 + d.v * 20);
  circ(c, 0, -8 * s, 18 * s, `rgba(90,200,255,${0.1 * p})`);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 8 * s, k = (i === 1 ? 1 : 0.7) * s;
    rct(c, x - 1.8 * k, -9 * k, 3.6 * k, 9 * k, '#cdeef5');
    elp(c, x, -10 * k, 7.5 * k, 5.5 * k, `rgba(90,200,255,${0.75 + 0.25 * p})`); circ(c, x - 2 * k, -12 * k, 1.4 * k, '#fff');
  }
  addLight(d.x, d.y - 8 * s, 55, '90,200,255', 0.4 * p);
});

def('pumpkin', 0, (c, d, t) => {
  const s = d.s;
  shadowE(c, 16 * s, 4 * s);
  for (let i = 0; i < 2; i++) {
    const x = (i ? 9 : -7) * s, k = (i ? 0.75 : 1) * s;
    elp(c, x, -8 * k, 11 * k, 9 * k, '#d9731f'); elp(c, x - 4 * k, -8 * k, 5 * k, 9 * k, '#e8892f'); elp(c, x + 4 * k, -8 * k, 5 * k, 9 * k, '#c4601a');
    rct(c, x - 1.4 * k, -19 * k, 3 * k, 5 * k, '#5a7a2a');
  }
});

def('leafpile', 0, (c, d, t) => {
  const s = d.s, cols = ['#d9822b', '#c2452b', '#e0a93b', '#a8501f'];
  elp(c, 0, -3 * s, 18 * s, 7 * s, shade('#a8501f', -0.1));
  for (let i = 0; i < 16; i++) elp(c, (hash(d.v * 9 + i) - 0.5) * 28 * s, -4 * s - hash(d.v * 5 + i * 3) * 9 * s, 3.4 * s, 1.8 * s, cols[i % 4], hash(d.v * 3 + i) * 3);
});

def('petalpile', 0, (c, d, t) => {
  const s = d.s;
  elp(c, 0, -3 * s, 17 * s, 6 * s, '#f6b3cb');
  for (let i = 0; i < 18; i++) elp(c, (hash(d.v * 9 + i) - 0.5) * 28 * s, -4 * s - hash(d.v * 5 + i * 3) * 8 * s, 2.6 * s, 1.4 * s, i % 3 ? '#ffd3e2' : '#fff0f5', hash(d.v * 3 + i) * 3);
});

// ----- water life -----
def('lilypad', 0, (c, d, t) => {
  const s = d.s, b = Math.sin(t * 1.2 + d.v * 12) * 0.8;
  for (let i = 0; i < 2; i++) {
    const x = (i ? 9 : -6) * s, y = (i ? 4 : -2) * s + b, r = (i ? 7 : 10) * s;
    c.fillStyle = i ? '#5fb06a' : '#4f9f5a';
    c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, 0.35 + i, 5.9 + i); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; c.stroke();
  }
  if (d.v > 0.55) { circ(c, -6 * s, -4 * s + b, 3 * s, '#fbb6d2'); circ(c, -6 * s, -4 * s + b, 1.4 * s, '#ffe08a'); }
});

def('lotus', 0, (c, d, t) => {
  const s = d.s, b = Math.sin(t * 1.1 + d.v * 12) * 0.8;
  c.fillStyle = '#4f9f5a'; c.beginPath(); c.moveTo(-8 * s, 3 * s + b); c.arc(-8 * s, 3 * s + b, 10 * s, 0.4, 5.9); c.closePath(); c.fill();
  c.fillStyle = '#5fb06a'; c.beginPath(); c.moveTo(10 * s, 5 * s + b); c.arc(10 * s, 5 * s + b, 7 * s, 1.2, 6.5); c.closePath(); c.fill();
  for (let i = -2; i <= 2; i++) elp(c, i * 3.2 * s, -4 * s + b - Math.abs(i) * 0.6 * s, 2.8 * s, 6.5 * s, i % 2 ? '#f6b3cb' : '#e98bb0', i * 0.35);
  elp(c, 0, -4 * s + b, 2.2 * s, 5.5 * s, '#fbd4e2'); circ(c, 0, -3 * s + b, 1.8 * s, '#ffd34d');
});

def('wrock', 0, (c, d, t) => {
  const s = d.s, a = 0.35 + 0.2 * Math.sin(t * 2 + d.v * 9);
  c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 1, 15 * s, 5 * s, 0, 0, 6.28); c.stroke();
  elp(c, 0, -3 * s, 10 * s, 7 * s, '#7d8590'); elp(c, -2 * s, -5 * s, 7 * s, 5 * s, '#9aa3ad'); elp(c, -4 * s, -7 * s, 3 * s, 1.8 * s, 'rgba(255,255,255,.4)');
});

def('ripple', 0, (c, d, t) => {
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.5 + d.v * 3 + i * 0.5) % 1;
    c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(0, 0, 4 + k * 16 * d.s, 2 + k * 7 * d.s, 0, 0, 6.28); c.stroke();
  }
});

def('duck', 0, (c, d, t) => {
  const s = d.s, bob = Math.sin(t * 1.6 + d.v * 10) * 1.2, dir = d.v > 0.5 ? 1 : -1;
  const k = (t * 0.6 + d.v) % 1;
  c.strokeStyle = `rgba(255,255,255,${0.4 * (1 - k)})`; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 2, 8 + k * 10, 3 + k * 4, 0, 0, 6.28); c.stroke();
  c.save(); c.scale(dir, 1); c.translate(0, bob);
  elp(c, 0, -4 * s, 9 * s, 6 * s, '#f4f1e8'); elp(c, -2 * s, -5 * s, 5 * s, 3 * s, '#e0dccf'); poly(c, '#f4f1e8', [-8 * s, -6 * s, -13 * s, -9 * s, -8 * s, -3 * s]);
  circ(c, 7 * s, -11 * s, 4.4 * s, '#2f6a4a'); poly(c, '#f2a23a', [10 * s, -11 * s, 15 * s, -10 * s, 10 * s, -8.5 * s]); circ(c, 8 * s, -12 * s, 0.9 * s, '#111');
  c.restore();
});

def('iceflow', 0, (c, d, t) => {
  const s = d.s, b = Math.sin(t * 0.8 + d.v * 12) * 0.9;
  c.save(); c.translate(0, b);
  poly(c, 'rgba(200,235,248,.95)', [-16 * s, 0, -9 * s, -7 * s, 8 * s, -8 * s, 17 * s, -1 * s, 10 * s, 6 * s, -7 * s, 7 * s]);
  poly(c, 'rgba(255,255,255,.85)', [-12 * s, -1 * s, -7 * s, -5 * s, 6 * s, -6 * s, 11 * s, -1 * s, 0, 2 * s]);
  line(c, 'rgba(120,180,210,.6)', 1, [-4 * s, 0, 2 * s, -3 * s, 6 * s, 2 * s]);
  c.restore();
});
