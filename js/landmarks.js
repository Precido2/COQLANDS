// ---------- landmarks ----------
// Big set-pieces, one every few cells. Each is built from depth-sorted `parts`, so a coq can walk
// behind the back of a barn and in front of its door. `ground` draws flat things under everything.
const LM = {};
function lm(id, fw, fd, make) { LM[id] = { id, fw, fd, make }; }

function makeLandmark(id, x, y, seed, b) {
  const d = LM[id];
  if (!d) return null;
  const L = { kind: 'lm', id, x, y, fw: d.fw, fd: d.fd, seed, b, rects: [], circles: [], parts: [], ground: null, r: k => hash(seed + k * 31.7) };
  d.make(L);
  return L;
}
const lmPart = (L, dx, dy, draw) => L.parts.push({ dx, dy, draw });
const lmRect = (L, dx, dy, w, d) => L.rects.push({ x: L.x + dx, y: L.y + dy, w, d });
const lmCircle = (L, dx, dy, r) => L.circles.push({ x: L.x + dx, y: L.y + dy, r });
function useProp(c, id, L, dx, dy, s, t) {
  c.save(); c.translate(dx, dy);
  PROP_DEFS[id].draw(c, { s, v: L.r(40), b: L.b, x: L.x + dx, y: L.y + dy }, t);
  c.restore();
}
const pick = (L, k, arr) => arr[Math.floor(L.r(k) * arr.length) % arr.length];

// ----- windmill -----
lm('windmill', 90, 34, L => {
  const roofc = pick(L, 1, ROOFCOL);
  lmRect(L, 0, 0, 54, 22);
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 44, 10);
    poly(c, '#eadcc0', [-28, 0, -17, -98, 17, -98, 28, 0]);
    poly(c, '#d4c09a', [5, 0, 28, 0, 17, -98, 8, -98]);
    for (let i = 1; i < 6; i++) { const y = -i * 16, hw = 28 - 11 * (-y / 98); line(c, 'rgba(90,60,30,.18)', 1, [-hw, y, hw, y]); }
    poly(c, roofc, [-22, -96, 0, -128, 22, -96]); poly(c, shade(roofc, -0.22), [0, -128, 22, -96, 4, -96]);
    rct(c, -7, -26, 14, 26, '#5a3a22'); circ(c, 4, -13, 1.3, '#ffd76a');
    rct(c, -6.5, -66, 13, 15, '#fbf7ee'); rct(c, -5, -64.5, 10, 12, nightLevel > 0.3 ? '#ffd873' : '#9fd3ef');
    const rot = t * 0.7;
    c.save(); c.translate(0, -108);
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(rot + i * Math.PI / 2);
      rct(c, 4, -2, 72, 4, '#6b4a2e'); rct(c, 14, -17, 56, 15, '#f4ecd8');
      for (let k = 0; k < 5; k++) rct(c, 14 + k * 11, -17, 1.4, 15, 'rgba(90,60,30,.4)');
      rct(c, 14, -10, 56, 1.4, 'rgba(90,60,30,.4)'); rct(c, 14, -17, 56, 1.6, '#8a6a4a'); rct(c, 14, -3, 56, 1.6, '#8a6a4a');
      c.restore();
    }
    c.restore();
    circ(c, 0, -108, 6.5, '#4a3424'); circ(c, 0, -108, 2.4, '#8a6a4a');
    if (nightLevel > 0.3) addLight(L.x, L.y - 58, 80, '255,216,115', 0.45);
  });
});

// ----- well -----
lm('well', 56, 30, L => {
  lmCircle(L, 0, -6, 17);
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 26, 7);
    elp(c, 0, -2, 17, 6.4, '#868c94'); rct(c, -17, -16, 34, 14, '#9aa0a8'); rct(c, -17, -16, 11, 14, '#b0b6be');
    line(c, 'rgba(0,0,0,.16)', 1, [-17, -9, 17, -9]); line(c, 'rgba(0,0,0,.14)', 1, [-4, -16, -4, -9]); line(c, 'rgba(0,0,0,.14)', 1, [8, -9, 8, -2]);
    elp(c, 0, -16, 17, 6.4, '#bcc2ca'); elp(c, 0, -16, 12.6, 4.6, '#1f3a52'); elp(c, -2, -16.4, 7, 2, 'rgba(120,190,230,.45)');
    rct(c, -19, -48, 3.4, 34, '#6b4a2e'); rct(c, 15.6, -48, 3.4, 34, '#6b4a2e');
    poly(c, '#b4533d', [-26, -45, 0, -62, 26, -45]); poly(c, '#8e3b4a', [0, -62, 26, -45, 3, -45]); rct(c, -3, -49, 6, 4, '#6b4a2e');
    line(c, '#c9b17a', 1.4, [0, -48, 0, -28 + Math.sin(t * 1.6) * 1.2]); rct(c, -4, -28 + Math.sin(t * 1.6) * 1.2, 8, 7, '#8a5a30');
  });
});

// ----- stone circle -----
lm('stonecircle', 190, 130, L => {
  const cy = -64;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n + 0.3, dx = Math.cos(a) * 66, dy = cy + Math.sin(a) * 38, h = 34 + L.r(10 + i) * 26;
    lmCircle(L, dx, dy, 8);
    lmPart(L, dx, dy, c => {
      shadowE(c, 11, 3.4);
      poly(c, '#8a9099', [-9, 0, -7, -h * 0.85, -2, -h, 5, -h * 0.9, 9, 0]);
      poly(c, '#a6adb6', [-7, -h * 0.85, -2, -h, 1, -h * 0.5, -4, -2]);
      elp(c, 0, -1, 9, 3.2, '#5f8f4a'); elp(c, 3, -h * 0.55, 3, 5, 'rgba(95,143,74,.55)');
      line(c, 'rgba(0,0,0,.2)', 1, [2, -h * 0.8, 3, -h * 0.4]);
    });
  }
  lmPart(L, 0, cy + 6, (c, t) => { // altar stone
    shadowE(c, 18, 5);
    poly(c, '#7d838c', [-16, 0, -13, -11, 13, -11, 16, 0]); elp(c, 0, -11, 13, 4.4, '#a6adb6');
    const g = 0.5 + 0.5 * Math.sin(t * 2);
    circ(c, 0, -12, 3.2, nightLevel > 0.3 ? `rgba(130,230,255,${0.6 + 0.4 * g})` : '#7ec8f0');
  });
  L.ground = (c, t) => {
    elp(c, 0, cy, 84, 48, 'rgba(60,100,50,.25)');
    const g = 0.4 + 0.3 * Math.sin(t * 1.4);
    c.strokeStyle = nightLevel > 0.3 ? `rgba(130,230,255,${0.5 + g * 0.5})` : 'rgba(250,250,240,.4)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, cy, 52, 30, 0, 0, 6.2832); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i * 0.5236; circ(c, Math.cos(a) * 52, cy + Math.sin(a) * 30, 2.2, c.strokeStyle); }
    if (nightLevel > 0.3) addLight(L.x, L.y + cy, 120, '130,230,255', 0.45);
  };
});

// ----- campsite -----
lm('campsite', 130, 76, L => {
  const tc = pick(L, 1, ['#d9531f', '#3d6aa8', '#3e7a5a', '#c4803a']);
  lmCircle(L, -38, -10, 20); lmCircle(L, 26, -6, 10);
  lmPart(L, -38, 0, c => {
    shadowE(c, 34, 8);
    poly(c, shade(tc, -0.18), [-34, 0, 0, -50, 0, 0]); poly(c, tc, [0, 0, 0, -50, 34, 0]);
    poly(c, '#2a2118', [-8, 0, 0, -26, 8, 0]); poly(c, shade(tc, 0.2), [-3, 0, 0, -22, 3, 0]);
    line(c, '#6b4a2e', 2, [0, -50, 0, -58]); poly(c, '#e2475f', [0, -58, 12, -55, 0, -52]);
    line(c, shade(tc, 0.3), 1.6, [-17, -2, 0, -48]); line(c, shade(tc, -0.3), 1.6, [17, -2, 0, -48]);
  });
  lmPart(L, 26, -2, (c, t) => {
    const f = 0.8 + 0.2 * Math.sin(t * 12), fl = Math.sin(t * 7) * 2;
    shadowE(c, 18, 5);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; elp(c, Math.cos(a) * 11, Math.sin(a) * 4.4 - 2, 3.4, 2.6, '#8a8f98'); }
    line(c, '#5a3a22', 4, [-8, -3, 8, -7]); line(c, '#6b4a2e', 4, [-8, -7, 8, -3]);
    poly(c, 'rgba(255,110,40,.95)', [-9, -5, 9, -5, fl, -32 * f]); poly(c, 'rgba(255,200,90,.95)', [-5, -5, 5, -5, fl * 0.6, -22 * f]);
    for (let i = 0; i < 4; i++) { const k = (t * 0.7 + i * 0.25) % 1; circ(c, Math.sin(k * 7 + i) * 6, -30 - k * 40, 2 + k * 5, `rgba(220,220,220,${0.35 * (1 - k)})`); }
    for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i * 0.33) % 1; circ(c, Math.sin(k * 11 + i * 2) * 7, -14 - k * 34, 1.2, `rgba(255,200,100,${1 - k})`); }
    addLight(L.x + 26, L.y - 14, 150, '255,150,60', 0.75 * f);
    circ(c, 0, -10, 20, 'rgba(255,150,60,.06)');
  });
  lmPart(L, 52, 10, c => { // log seat
    shadowE(c, 14, 3.6); rct(c, -12, -9, 24, 9, '#6b4a2e'); rct(c, -12, -9, 24, 3, '#85603d'); elp(c, 12, -4.5, 3, 4.5, '#c9a572');
  });
  lmPart(L, 16, 16, c => { shadowE(c, 14, 3.6); rct(c, -12, -9, 24, 9, '#6b4a2e'); rct(c, -12, -9, 24, 3, '#85603d'); elp(c, -12, -4.5, 3, 4.5, '#c9a572'); });
});

// ----- watchtower -----
lm('watchtower', 70, 40, L => {
  lmRect(L, 0, 0, 40, 16);
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 30, 8);
    for (const x of [-18, 18]) { line(c, '#6b4a2e', 5, [x, 0, x * 0.7, -76]); }
    line(c, '#85603d', 3, [-18, -4, 12.6, -42]); line(c, '#85603d', 3, [18, -4, -12.6, -42]);
    line(c, '#85603d', 3, [-14, -40, 12, -74]); line(c, '#85603d', 3, [14, -40, -12, -74]);
    rct(c, -17, -80, 34, 6, '#a07844'); rct(c, -17, -80, 34, 2, '#c49660');
    for (let i = 0; i < 5; i++) rct(c, -16 + i * 7.6, -96, 2.6, 16, '#8a5a30'); rct(c, -17, -94, 34, 3, '#8a5a30');
    for (const x of [-16, 15]) rct(c, x, -112, 2.6, 32, '#6b4a2e');
    poly(c, '#b4533d', [-24, -110, 0, -130, 24, -110]); poly(c, '#8e3b4a', [0, -130, 24, -110, 3, -110]);
    line(c, '#3a2a1a', 1.2, [0, -130, 0, -142]); poly(c, '#d9a62a', [0, -142, 12 + Math.sin(t * 4) * 2, -139, 0, -136]);
    if (nightLevel > 0.3) { circ(c, 0, -100, 4, '#ffd873'); addLight(L.x, L.y - 100, 100, '255,210,120', 0.5); }
  });
});

// ----- shrine gate -----
lm('shrine', 140, 34, L => {
  lmCircle(L, -38, -4, 8); lmCircle(L, 38, -4, 8);
  lmPart(L, 0, 0, c => {
    shadowE(c, 54, 8);
    for (const x of [-38, 38]) { rct(c, x - 5.5, -84, 11, 84, '#c83a2a'); rct(c, x - 5.5, -84, 3.6, 84, '#e0584a'); rct(c, x - 7.5, -8, 15, 8, '#2a2a2a'); }
    rct(c, -52, -70, 104, 6, '#c83a2a'); rct(c, -52, -70, 104, 2, '#e0584a');
    poly(c, '#22262e', [-62, -90, 62, -90, 56, -82, -56, -82]); poly(c, '#c83a2a', [-58, -86, 58, -86, 54, -80, -54, -80]);
    poly(c, '#22262e', [-66, -96, -56, -90, 56, -90, 66, -96, 58, -100, -58, -100]);
    rct(c, -6, -80, 12, 12, '#2a2a2a'); rct(c, -4.5, -78.5, 9, 9, '#e0b83c');
  });
  for (const x of [-64, 64]) lmPart(L, x, 8, (c, t) => useProp(c, 'lantern', L, 0, 0, 1, t));
});

// ----- ancient tree -----
lm('ancienttree', 160, 60, L => {
  lmCircle(L, 0, -8, 24);
  lmPart(L, 0, 0, (c, t) => {
    const col = L.b.leaf, sw = Math.sin(t * 0.8) * 2;
    shadowE(c, 70, 14);
    for (let i = -3; i <= 3; i++) if (i) poly(c, '#5a3d28', [i * 14, 2, i * 7, -30, i * 4, -40, i * 9, 2]);
    poly(c, '#6b4a2e', [-30, 0, -20, -34, -14, -120, 14, -120, 20, -34, 30, 0]);
    poly(c, '#85603d', [-26, 0, -19, -34, -13, -118, -3, -118, -6, -30, -10, 0]);
    line(c, 'rgba(0,0,0,.2)', 1.6, [8, -4, 11, -50, 8, -100]); line(c, 'rgba(0,0,0,.2)', 1.6, [-2, -10, 0, -60]);
    line(c, '#6b4a2e', 10, [-10, -100, -50, -140]); line(c, '#6b4a2e', 10, [10, -100, 52, -138]);
    lumpy(c, -52 + sw, -150, 44, shade(col, -0.08)); lumpy(c, 54 + sw, -148, 42, shade(col, -0.08));
    lumpy(c, sw, -174, 56, col); lumpy(c, -26 + sw, -140, 38, shade(col, 0.06)); lumpy(c, 28 + sw, -138, 36, shade(col, 0.06));
    for (let i = 0; i < 14; i++) {
      const x = (hash(L.seed + i * 3) - 0.5) * 140, y = -120 - hash(L.seed + i * 5) * 76, g = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i * 2));
      circ(c, x + sw, y, 1.8, nightLevel > 0.3 ? `rgba(255,236,150,${g})` : 'rgba(255,255,255,.22)');
    }
    const lit = nightLevel > 0.3;
    c.fillStyle = lit ? '#ffd873' : '#2a1a10'; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-8, -22); c.quadraticCurveTo(0, -34, 8, -22); c.lineTo(8, 0); c.closePath(); c.fill();
    if (lit) addLight(L.x, L.y - 80, 160, '255,214,140', 0.55);
    for (let i = 0; i < 6; i++) { const x = -44 + i * 17 + sw, h = 16 + hash(L.seed + i) * 20; curve(c, '#4f8f45', 1.8, x, -132, x + Math.sin(t + i) * 2, -132 + h * 0.5, x + Math.sin(t + i) * 3, -132 + h); }
  });
});

// ----- obelisk -----
lm('obelisk', 60, 34, L => {
  lmCircle(L, 0, -6, 14);
  lmPart(L, 0, 0, (c, t) => {
    const p = 0.5 + 0.5 * Math.sin(t * 1.6), night = nightLevel > 0.3;
    const rune = night ? `rgba(120,230,255,${0.65 + 0.35 * p})` : 'rgba(110,190,230,.75)';
    shadowE(c, 28, 7);
    rct(c, -20, -6, 40, 6, '#7d838c'); rct(c, -15, -12, 30, 6, '#8d939c');
    poly(c, '#6f757e', [-11, -12, -7, -130, 0, -142, 0, -12]); poly(c, '#8d939c', [0, -12, 0, -142, 7, -130, 11, -12]);
    for (let i = 0; i < 6; i++) { const y = -28 - i * 17; rct(c, -3, y, 6, 2.4, rune); if (i % 2) rct(c, -1, y + 5, 2.4, 6, rune); }
    const fy = -160 + Math.sin(t * 1.4) * 4;
    c.save(); c.translate(0, fy); poly(c, '#7fd6ee', [0, -12, 8, 0, 0, 12, -8, 0]); poly(c, '#d6f6ff', [0, -12, 8, 0, 0, 0]); c.restore();
    addLight(L.x, L.y + fy, 120, '120,225,255', night ? 0.65 : 0.12 + 0.1 * p);
  });
});

// ----- market stall -----
lm('marketstall', 110, 44, L => {
  const a = pick(L, 1, ['#d9531f', '#3d6aa8', '#3e7a5a', '#8e3b4a']), goods = pick(L, 2, ['#e2475f', '#f6c93a', '#7fc060', '#e8892f']);
  lmRect(L, 0, 0, 86, 20);
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 50, 8);
    rct(c, -42, -50, 3.4, 50, '#6b4a2e'); rct(c, 38.6, -50, 3.4, 50, '#6b4a2e');
    rct(c, -40, -28, 80, 28, '#a87a48'); rct(c, -40, -28, 80, 4, '#c49660'); rct(c, -40, -12, 80, 2, 'rgba(0,0,0,.15)');
    for (let i = 0; i < 8; i++) { const x = -42 + i * 10.5; circ(c, x + 5, -33, 4.6, goods); circ(c, x + 3.6, -34.6, 1.4, 'rgba(255,255,255,.4)'); }
    for (let i = 0; i < 8; i++) { const x = -46 + i * 11.5, w = Math.sin(t * 1.6 + i) * 0.8; poly(c, i % 2 ? '#fbf7ee' : a, [x, -62, x + 11.5, -62, x + 11.5 + w, -48, x + w, -48]); }
    for (let i = 0; i < 8; i++) { const x = -46 + i * 11.5; elp(c, x + 5.75, -48, 5.75, 3, i % 2 ? '#fbf7ee' : a); }
    rct(c, -46, -64, 92, 3, shade(a, -0.2));
    rct(c, -16, -44, 32, 11, '#f4ecd8'); line(c, 'rgba(60,40,20,.5)', 1.2, [-11, -40, 11, -40]); line(c, 'rgba(60,40,20,.5)', 1.2, [-8, -36.5, 8, -36.5]);
    if (nightLevel > 0.3) { circ(c, -36, -46, 3, '#ffd873'); circ(c, 36, -46, 3, '#ffd873'); addLight(L.x, L.y - 40, 110, '255,210,120', 0.5); }
  });
  lmPart(L, 58, 6, (c, t) => useProp(c, 'barrel', L, 0, 0, 0.9, t));
  lmPart(L, -58, 6, (c, t) => useProp(c, 'crate', L, 0, 0, 0.85, t));
});

// ----- barn -----
lm('barn', 180, 70, L => {
  lmRect(L, -22, 0, 116, 36); lmCircle(L, 62, -12, 16);
  lmPart(L, -22, 0, c => {
    shadowE(c, 70, 12);
    rct(c, -56, -62, 112, 62, '#a8342a'); rct(c, -56, -62, 38, 62, 'rgba(0,0,0,.1)');
    for (let i = 0; i < 9; i++) rct(c, -56 + i * 12.5, -62, 1.4, 62, 'rgba(0,0,0,.18)');
    poly(c, '#7a2a22', [-60, -60, -44, -96, 44, -96, 60, -60]); poly(c, '#5a1e18', [-60, -60, -44, -96, -38, -92, -54, -60]);
    rct(c, -62, -62, 124, 3, '#fbf7ee'); poly(c, '#a8342a', [-44, -94, 0, -108, 44, -94, 44, -96, -44, -96]);
    rct(c, -17, -42, 34, 42, '#fbf7ee'); c.strokeStyle = '#a8342a'; c.lineWidth = 3.4; c.strokeRect(-14.5, -39.5, 29, 39.5);
    line(c, '#a8342a', 3.4, [-14, -39, 14, 0]); line(c, '#a8342a', 3.4, [14, -39, -14, 0]);
    rct(c, -9, -78, 18, 17, '#fbf7ee'); rct(c, -6.6, -75.6, 13.2, 12.6, nightLevel > 0.3 ? '#ffd873' : '#2a1a10');
    rct(c, -2, -75.6, 4, 12.6, '#fbf7ee');
    if (nightLevel > 0.3) addLight(L.x - 22, L.y - 66, 90, '255,210,120', 0.4);
  });
  lmPart(L, 62, 0, c => {
    shadowE(c, 22, 6);
    rct(c, -15, -80, 30, 80, '#c9ced6'); rct(c, -15, -80, 10, 80, '#e0e4ea'); rct(c, 5, -80, 10, 80, 'rgba(0,0,0,.1)');
    for (let i = 1; i < 6; i++) rct(c, -15, -i * 13, 30, 1.4, 'rgba(0,0,0,.16)');
    c.fillStyle = '#9aa0a8'; c.beginPath(); c.ellipse(0, -80, 15, 14, 0, Math.PI, 0); c.fill(); rct(c, -2, -98, 4, 6, '#7a8088');
  });
});

// ----- fountain -----
lm('fountain', 100, 64, L => {
  lmCircle(L, 0, -16, 30);
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 46, 12);
    elp(c, 0, -4, 42, 17, '#9aa0a8'); elp(c, 0, -10, 42, 17, '#bcc2ca'); elp(c, 0, -10, 36, 13.6, '#5aa7cf');
    const sh = 0.2 + 0.15 * Math.sin(t * 2); elp(c, -8, -11, 18, 4, `rgba(255,255,255,${sh + 0.2})`);
    rct(c, -5, -46, 10, 36, '#b8bec6'); rct(c, -5, -46, 3, 36, '#d0d6de');
    elp(c, 0, -46, 20, 7.4, '#a9afb8'); elp(c, 0, -48, 20, 7.4, '#cdd3db'); elp(c, 0, -48, 16, 5.4, '#5aa7cf');
    rct(c, -3, -70, 6, 22, '#b8bec6'); elp(c, 0, -70, 9, 3.4, '#cdd3db');
    for (let j = 0; j < 8; j++) {
      const a = j * 0.7854;
      for (let k = 0; k < 5; k++) { const u = (t * 0.9 + k * 0.2 + j * 0.05) % 1; circ(c, Math.cos(a) * u * 26, -48 - Math.sin(u * 3.14) * 16 + u * u * 10 - 4 + Math.sin(a) * u * 4, 1.5 * (1 - u * 0.4), `rgba(210,240,255,${0.9 - u * 0.5})`); }
    }
    for (let k = 0; k < 6; k++) { const u = (t * 1.2 + k * 0.17) % 1; circ(c, Math.sin(k * 2) * 2, -74 - u * 12 + u * u * 22, 1.8, `rgba(220,245,255,${1 - u * 0.6})`); }
  });
});

// ----- coq statue -----
lm('coqstatue', 80, 44, L => {
  lmCircle(L, 0, -8, 18);
  lmPart(L, 0, 0, (c, t) => {
    const gold = '#e8b92c', dk = '#b88a14', lt = '#ffe27a';
    shadowE(c, 34, 8);
    rct(c, -24, -10, 48, 10, '#b8b1a2'); rct(c, -18, -26, 36, 16, '#cdc7b8'); rct(c, -22, -31, 44, 5, '#d8d2c4'); rct(c, -18, -26, 7, 16, 'rgba(255,255,255,.2)');
    for (let i = 0; i < 3; i++) curve(c, i === 1 ? gold : dk, 6 - i, -10, -52, -38 - i * 2, -56 - i * 12, -34 + i * 3, -92 + i * 12);
    rct(c, -4, -42, 3.4, 11, dk); rct(c, 4, -42, 3.4, 11, dk);
    elp(c, 0, -52, 16, 12, gold); elp(c, 5, -49, 10, 9, lt); elp(c, -3, -53, 10, 6.4, dk, -0.4);
    elp(c, 9, -62, 6.4, 10, gold, 0.3); circ(c, 12, -72, 6.6, gold);
    for (let i = 0; i < 3; i++) circ(c, 9 + i * 3, -79 - (i === 1 ? 2 : 0), 3, '#c8402a');
    poly(c, dk, [17, -72, 25, -70, 17, -67]); circ(c, 14, -73, 1.2, '#2a2118'); elp(c, 17, -65, 2.4, 3.6, '#c8402a');
    const k = (t * 0.4) % 1;
    if (k < 0.6) { const gk = k / 0.6, a = Math.sin(gk * 3.14); c.fillStyle = `rgba(255,255,255,${a})`; circ(c, -8 + gk * 24, -56 - gk * 8, 2.6 * a, `rgba(255,255,255,${a})`); }
    if (nightLevel > 0.3) addLight(L.x, L.y - 50, 90, '255,220,120', 0.3);
  });
});

// ----- crystal spire -----
lm('crystalspire', 110, 54, L => {
  lmCircle(L, 0, -8, 22);
  const kind = L.b.id;
  const A = kind === 'ember' ? '#ff6a3d' : kind === 'frost' ? '#9fd8f5' : '#6fd6e8', Bc = kind === 'ember' ? '#ffc2e0' : '#e6fbff';
  lmPart(L, 0, 0, (c, t) => {
    const p = 0.6 + 0.4 * Math.sin(t * 1.5 + L.seed);
    circ(c, 0, -50, 70, kind === 'ember' ? `rgba(255,110,60,${0.08 * p})` : `rgba(120,220,245,${0.08 * p})`);
    shadowE(c, 40, 9);
    const defs = [[-26, 70, 12, A], [22, 58, 11, Bc], [-6, 120, 16, A], [10, 86, 12, Bc], [38, 38, 9, A], [-40, 40, 9, Bc]];
    for (const [x, h, w, col] of defs) {
      poly(c, shade(col, -0.22), [x - w, 0, x - w * 0.5, -h * 0.82, x, -h, x, 0]);
      poly(c, col, [x, 0, x, -h, x + w * 0.5, -h * 0.82, x + w, 0]);
      line(c, 'rgba(255,255,255,.55)', 1.6, [x - w * 0.25, -h * 0.8, x - w * 0.4, -h * 0.2]);
    }
    addLight(L.x, L.y - 60, 140, kind === 'ember' ? '255,110,60' : '120,220,245', 0.55 * p);
  });
});

// ----- giant mushroom -----
lm('giantmushroom', 120, 54, L => {
  lmCircle(L, 0, -8, 14);
  const capc = { lagoon: '#7a4aa8', glass: '#3d7ad0', blossom: '#e07aa0' }[L.b.id] || '#d8443a';
  lmPart(L, 0, 0, (c, t) => {
    const night = nightLevel > 0.3, p = 0.6 + 0.4 * Math.sin(t * 1.4 + L.seed);
    shadowE(c, 40, 9);
    poly(c, '#e8dcc0', [-12, 0, -8, -70, 8, -70, 12, 0]); poly(c, '#f6eedb', [-12, 0, -8, -70, -2, -70, -4, 0]);
    elp(c, 0, -72, 62, 34, 'rgba(0,0,0,.2)'); c.fillStyle = shade(capc, -0.2); c.beginPath(); c.ellipse(0, -72, 62, 34, 0, Math.PI, 0); c.fill();
    c.fillStyle = capc; c.beginPath(); c.ellipse(-4, -74, 56, 30, 0, Math.PI, 0); c.fill();
    elp(c, -22, -98, 20, 7, 'rgba(255,255,255,.2)', -0.4);
    for (const [x, y, r] of [[-30, -86, 6], [-8, -98, 7], [18, -92, 6], [34, -78, 5], [-44, -76, 4], [4, -80, 4]]) circ(c, x, y, r, night ? `rgba(255,255,255,${0.7 + 0.3 * p})` : '#fbf7ee');
    rct(c, -62, -73, 124, 3, shade(capc, -0.3));
    c.fillStyle = night ? '#ffd873' : '#3a2a1a'; c.beginPath(); c.moveTo(-5, 0); c.lineTo(-5, -14); c.quadraticCurveTo(0, -22, 5, -14); c.lineTo(5, 0); c.closePath(); c.fill();
    addLight(L.x, L.y - 70, 150, L.b.id === 'glass' ? '110,170,255' : L.b.id === 'lagoon' ? '190,130,255' : '255,150,190', night ? 0.55 * p : 0.08);
  });
});

// ----- totem -----
lm('totem', 50, 28, L => {
  lmCircle(L, 0, -5, 10);
  const cols = [pick(L, 1, ['#c83a2a', '#d9531f']), pick(L, 2, ['#2f8f8a', '#3d6aa8']), '#e0b83c', '#f4ecd8'];
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 18, 5);
    for (let i = 0; i < 4; i++) {
      const y = -i * 26;
      rct(c, -10, y - 26, 20, 26, cols[i]); rct(c, -10, y - 26, 6, 26, 'rgba(255,255,255,.18)'); rct(c, 4, y - 26, 6, 26, 'rgba(0,0,0,.14)');
      rct(c, -7, y - 20, 5, 4, '#2a2118'); rct(c, 2, y - 20, 5, 4, '#2a2118'); rct(c, -5, y - 8, 10, 4, '#2a2118');
      if (i % 2) { rct(c, -3, y - 14, 6, 4, '#f4ecd8'); }
    }
    poly(c, '#c83a2a', [-26, -66, -10, -60, -10, -48, -26, -54]); poly(c, '#c83a2a', [26, -66, 10, -60, 10, -48, 26, -54]);
    poly(c, '#e0b83c', [-8, -104, 0, -116, 8, -104]);
    if (nightLevel > 0.3) addLight(L.x, L.y - 50, 60, '255,190,100', 0.25);
  });
});

// ----- farm plot -----
lm('farmplot', 200, 120, L => {
  const crop = pick(L, 1, ['wheat', 'carrot', 'cabbage', 'corn']);
  L.ground = (c, t) => {
    rct(c, -90, -104, 180, 104, '#6b4a2e'); rct(c, -90, -104, 180, 4, '#7a5636'); rct(c, -90, -4, 180, 4, '#5a3d24');
    for (let r = 0; r < 6; r++) {
      const y = -92 + r * 16;
      rct(c, -86, y + 6, 172, 3, '#58381f');
      for (let i = 0; i < 14; i++) {
        const x = -80 + i * 12.6, w = Math.sin(t * 1.5 + i * 0.6 + r) * 1.6;
        switch (crop) {
          case 'wheat':
            line(c, '#d9b441', 1.8, [x, y + 6, x + w, y - 10]); line(c, '#e8c85a', 1.8, [x + 3, y + 6, x + 3 + w, y - 8]);
            elp(c, x + w, y - 12, 2, 4.4, '#e8c85a'); elp(c, x + 3 + w, y - 10, 2, 4, '#d9b441'); break;
          case 'carrot':
            for (let k = 0; k < 3; k++) line(c, '#4f9f4a', 1.6, [x, y + 5, x + (k - 1) * 3 + w, y - 5]);
            elp(c, x, y + 5, 3, 1.8, '#e8892f'); break;
          case 'cabbage':
            circ(c, x, y + 1, 5.6, '#6fb04f'); circ(c, x - 1, y, 3.8, '#8ac860'); circ(c, x, y - 1, 1.8, '#a8dc7a'); break;
          case 'corn':
            line(c, '#4f9f4a', 2.2, [x, y + 6, x + w, y - 16]); elp(c, x + w + 3, y - 8, 1.8, 4.4, '#e8c85a'); poly(c, '#6fb04f', [x + w, y - 4, x + w - 7, y - 8, x + w - 6, y - 5]); break;
        }
      }
    }
  };
  lmPart(L, 104, 0, (c, t) => useProp(c, 'scarecrow', L, 0, 0, 1, t));
});

// ----- ruined arch -----
lm('ruinarch', 130, 40, L => {
  lmCircle(L, -42, -6, 10); lmCircle(L, 42, -6, 8);
  lmPart(L, 0, 0, c => {
    const stone = '#b8b1a2', lt = '#cdc7b8', dk = '#8f897c';
    shadowE(c, 56, 8);
    rct(c, -52, -92, 20, 92, stone); rct(c, -52, -92, 7, 92, lt); rct(c, -55, -8, 26, 8, dk); rct(c, -54, -98, 24, 8, dk);
    rct(c, 32, -46, 20, 46, stone); rct(c, 32, -46, 7, 46, lt); rct(c, 29, -8, 26, 8, dk);
    poly(c, stone, [32, -46, 36, -52, 42, -48, 46, -54, 52, -46]);
    c.strokeStyle = stone; c.lineWidth = 17; c.lineCap = 'butt'; c.beginPath(); c.arc(0, -52, 32, Math.PI * 1.02, Math.PI * 1.62); c.stroke();
    c.strokeStyle = lt; c.lineWidth = 5; c.beginPath(); c.arc(0, -52, 38, Math.PI * 1.04, Math.PI * 1.6); c.stroke();
    for (let i = 0; i < 4; i++) line(c, 'rgba(0,0,0,.15)', 1, [-52, -20 - i * 20, -32, -20 - i * 20]);
    for (let i = 0; i < 6; i++) { const x = -50 + i * 3.6; curve(c, '#4f8f45', 2.2, x, -92, x - 2, -78, x, -60 + i * 4); }
    curve(c, '#4f8f45', 2.2, 36, -46, 40, -30, 38, -14);
    elp(c, 14, -3, 10, 4.6, dk); elp(c, -8, -2, 7, 3.4, stone); elp(c, 24, -2, 6, 3, dk);
  });
});

// ----- igloo -----
lm('igloo', 110, 52, L => {
  lmRect(L, 0, 0, 84, 26);
  lmPart(L, 0, 0, c => {
    shadowE(c, 52, 9);
    c.fillStyle = '#dcebf2'; c.beginPath(); c.ellipse(0, 0, 44, 42, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#f4fafc'; c.beginPath(); c.ellipse(-6, -2, 36, 38, 0, Math.PI, 0); c.fill();
    c.save(); c.beginPath(); c.ellipse(0, 0, 44, 42, 0, Math.PI, 0); c.clip();
    for (let r = 1; r < 5; r++) { const y = -r * 9; line(c, 'rgba(120,170,200,.4)', 1.2, [-46, y, 46, y]); for (let k = 0; k < 8; k++) { const x = -44 + k * 12 + (r % 2) * 6; line(c, 'rgba(120,170,200,.4)', 1.2, [x, y, x, y + 9]); } }
    c.restore();
    c.fillStyle = '#d6e6ee'; c.beginPath(); c.ellipse(0, 4, 20, 14, 0, Math.PI, 0); c.fill(); rct(c, -20, 0, 40, 6, '#d6e6ee');
    c.fillStyle = nightLevel > 0.3 ? '#ffb85a' : '#1d2a38'; c.beginPath(); c.ellipse(0, 4, 13, 12, 0, Math.PI, 0); c.fill(); rct(c, -13, 3, 26, 3, nightLevel > 0.3 ? '#ffb85a' : '#1d2a38');
    elp(c, -48, 0, 14, 4, '#ffffff'); elp(c, 50, 1, 12, 3.4, '#ffffff');
    if (nightLevel > 0.3) addLight(L.x, L.y - 6, 90, '255,180,90', 0.55);
  });
});

// ----- lighthouse -----
lm('lighthouse', 80, 44, L => {
  lmRect(L, 0, 0, 40, 20);
  lmPart(L, 0, 0, (c, t) => {
    const night = nightLevel > 0.3;
    shadowE(c, 34, 8);
    poly(c, '#f4f0e8', [-20, 0, -12, -150, 12, -150, 20, 0]);
    for (let i = 0; i < 4; i++) { const y0 = -i * 38 - 6, y1 = y0 - 19, h0 = 20 - 8 * (-y0 / 150), h1 = 20 - 8 * (-y1 / 150); poly(c, '#c83a2a', [-h0, y0, h0, y0, h1, y1, -h1, y1]); }
    poly(c, 'rgba(0,0,0,.12)', [4, 0, 20, 0, 12, -150, 5, -150]);
    rct(c, -17, -154, 34, 6, '#3a424e'); rct(c, -17, -156, 34, 2, '#5a626e');
    rct(c, -10, -176, 20, 22, night ? '#fff3b0' : 'rgba(190,225,240,.85)'); rct(c, -10, -176, 20, 22, 'rgba(255,255,255,.1)');
    line(c, '#3a424e', 2, [-10, -176, -10, -154]); line(c, '#3a424e', 2, [10, -176, 10, -154]); line(c, '#3a424e', 2, [0, -176, 0, -154]);
    poly(c, '#c83a2a', [-14, -176, 0, -194, 14, -176]); circ(c, 0, -196, 2.2, '#3a424e');
    rct(c, -5, -22, 10, 22, '#5a3a22'); rct(c, -3, -100, 6, 9, night ? '#ffd873' : '#2a3a4a');
    if (night) {
      c.save(); c.translate(0, -165); c.rotate(t * 0.9);
      const g = c.createLinearGradient(0, 0, 220, 0); g.addColorStop(0, 'rgba(255,245,170,.5)'); g.addColorStop(1, 'rgba(255,245,170,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(220, -26); c.lineTo(220, 26); c.closePath(); c.fill();
      c.rotate(Math.PI); c.beginPath(); c.moveTo(0, 0); c.lineTo(220, -26); c.lineTo(220, 26); c.closePath(); c.fill();
      c.restore();
      addLight(L.x, L.y - 165, 150, '255,240,160', 0.6);
    }
  });
});

// ----- caravan -----
lm('caravan', 140, 56, L => {
  const canopy = pick(L, 1, ['#f4ecd8', '#e8d6b0', '#d9c49f']), trim = pick(L, 2, ['#c83a2a', '#3d6aa8', '#2f8f8a']);
  lmRect(L, 0, 0, 100, 22);
  lmPart(L, 0, 0, (c, t) => {
    shadowE(c, 58, 9);
    rct(c, -46, -34, 92, 24, '#8a5a30'); rct(c, -46, -34, 92, 4, '#a87a48'); rct(c, -46, -14, 92, 3, 'rgba(0,0,0,.2)');
    for (let i = 0; i < 6; i++) rct(c, -44 + i * 15, -32, 1.4, 20, 'rgba(0,0,0,.15)');
    c.fillStyle = canopy; c.beginPath(); c.moveTo(-46, -34); c.quadraticCurveTo(-46, -78, 0, -80); c.quadraticCurveTo(46, -78, 46, -34); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.1)'; c.beginPath(); c.moveTo(10, -34); c.quadraticCurveTo(30, -70, 0, -80); c.quadraticCurveTo(46, -78, 46, -34); c.closePath(); c.fill();
    for (let i = 0; i < 4; i++) { const x = -34 + i * 23; line(c, 'rgba(90,60,30,.35)', 1.4, [x, -36, x * 0.7, -76]); }
    rct(c, -46, -37, 92, 4, trim);
    c.fillStyle = '#3a2a1a'; c.beginPath(); c.ellipse(46, -40, 6, 22, 0, 0, 6.28); c.fill();
    for (const x of [-30, 28]) {
      circ(c, x, -14, 16, '#4a3424'); circ(c, x, -14, 12.4, '#6b4a2e'); circ(c, x, -14, 3.4, '#3a2a1a');
      for (let k = 0; k < 8; k++) { const a = k * 0.785; line(c, '#4a3424', 2, [x, -14, x + Math.cos(a) * 12.4, -14 + Math.sin(a) * 12.4]); }
    }
    line(c, '#6b4a2e', 3.6, [-46, -20, -78, -10]); line(c, '#6b4a2e', 3.6, [-46, -16, -78, -6]);
    elp(c, 58, -5, 12, 3, '#9a7a3a');
    if (nightLevel > 0.3) { line(c, '#3a424e', 1.2, [50, -34, 50, -22]); rct(c, 47, -24, 6, 8, '#ffd873'); addLight(L.x + 50, L.y - 20, 100, '255,210,120', 0.55); }
  });
  lmPart(L, 64, 6, (c, t) => useProp(c, 'crate', L, 0, 0, 0.7, t));
});

// ----- giant bones -----
lm('bones', 150, 56, L => {
  lmPart(L, 0, 0, c => {
    const bn = '#eae3d2', sh = '#cfc7b2';
    elp(c, 0, 0, 62, 10, 'rgba(0,0,0,.16)');
    line(c, bn, 7, [-60, -6, 60, -6]);
    for (let i = -3; i <= 3; i++) { const x = i * 14; c.strokeStyle = bn; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, -6); c.quadraticCurveTo(x - 8, -52, x + 12, -40); c.stroke(); c.strokeStyle = sh; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 2, -8); c.quadraticCurveTo(x - 4, -46, x + 12, -38); c.stroke(); }
    c.fillStyle = bn; c.beginPath(); c.ellipse(78, -12, 20, 14, 0.1, 0, 6.28); c.fill(); rct(c, 78, -10, 22, 10, bn);
    circ(c, 82, -16, 5, '#3a3228'); circ(c, 70, -16, 4, '#3a3228');
    for (let i = 0; i < 5; i++) rct(c, 80 + i * 4, -2, 2.2, 5, '#fff');
    poly(c, bn, [66, -22, 62, -40, 72, -24]); poly(c, bn, [86, -22, 92, -40, 82, -24]);
  });
});

// ----- geyser -----
lm('geyser', 90, 54, L => {
  const hot = L.b.id === 'ember';
  L.ground = (c, t) => {
    elp(c, 0, -22, 40, 17, hot ? '#2c1a1f' : '#cfe6ee'); elp(c, 0, -22, 34, 13.6, hot ? '#7a3a2a' : '#8fd0e6'); elp(c, 0, -22, 26, 9.6, hot ? '#d9531f' : '#5fb6d6');
    elp(c, 0, -22, 14, 5, hot ? '#ffd27a' : '#d6f6ff');
    for (let i = 0; i < 10; i++) { const a = i * 0.628; elp(c, Math.cos(a) * 39, -22 + Math.sin(a) * 16, 5, 3.4, hot ? '#3b2a30' : '#e6f0f4'); }
    if (hot) addLight(L.x, L.y - 22, 110, '255,120,50', 0.45);
  };
  lmPart(L, 0, -22, (c, t) => {
    const ph = (t * 0.22 + L.seed * 0.01) % 1, power = ph < 0.45 ? Math.sin(ph / 0.45 * 3.14) : 0;
    for (let i = 0; i < 10; i++) {
      const k = (t * 0.6 + i * 0.1) % 1, h = (20 + power * 90) * k, x = Math.sin(k * 5 + i) * (4 + k * 14 + power * 6);
      circ(c, x, -6 - h, 4 + k * (12 + power * 10), `rgba(245,250,255,${(0.5 + power * 0.2) * (1 - k)})`);
    }
    if (power > 0.2) for (let i = 0; i < 6; i++) { const k = (t * 1.4 + i * 0.17) % 1; circ(c, (i - 2.5) * 3, -10 - k * power * 100, 1.8, `rgba(220,240,255,${1 - k})`); }
  });
});
