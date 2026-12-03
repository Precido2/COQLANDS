// ---------- rocks, crystals and man-made objects ----------

const rockCol = d => d.b.id === 'ember' ? '#5a4a52' : d.b.id === 'salt' ? '#ab9c86' : d.b.id === 'frost' ? '#9fb0ba' : d.b.id === 'autumn' ? '#8a7f74' : '#7d8590';

function rockShape(c, s, base) {
  shadowE(c, 14 * s, 4 * s);
  poly(c, shade(base, -0.12), [-12 * s, 0, -10 * s, -8 * s, -2 * s, -13 * s, 8 * s, -9 * s, 13 * s, 0]);
  poly(c, base, [-10 * s, -8 * s, -2 * s, -13 * s, 4 * s, -11 * s, 0, -4 * s, -8 * s, -3 * s]);
  poly(c, shade(base, 0.22), [-6 * s, -10 * s, -2 * s, -13 * s, 2 * s, -11.5 * s, -3 * s, -8 * s]);
}

def('rock', 0, (c, d) => { rockShape(c, d.s, rockCol(d)); });
def('boulder', 14, (c, d) => { const s = d.s * 1.7; rockShape(c, s, rockCol(d)); line(c, 'rgba(0,0,0,.18)', 1.2, [-4 * s, -9 * s, -1 * s, -4 * s, -5 * s, -1 * s]); });
def('iceboulder', 12, (c, d) => { const s = d.s * 1.5; rockShape(c, s, '#a8d4e8'); poly(c, 'rgba(255,255,255,.55)', [-5 * s, -10 * s, -1 * s, -12 * s, 1 * s, -8 * s]); });

def('glassboulder', 12, (c, d, t) => {
  const s = d.s * 1.4;
  shadowE(c, 14 * s, 4 * s);
  poly(c, 'rgba(60,140,140,.9)', [-12 * s, 0, -9 * s, -10 * s, -1 * s, -16 * s, 9 * s, -10 * s, 13 * s, 0]);
  poly(c, 'rgba(120,205,200,.9)', [-8 * s, -9 * s, -1 * s, -16 * s, 5 * s, -12 * s, 0, -3 * s]);
  line(c, 'rgba(255,255,255,.7)', 1.4, [-5 * s, -11 * s, 0, -14 * s]);
  const a = 0.3 + 0.6 * Math.abs(Math.sin(t * 2 + d.v * 30)); circ(c, 4 * s, -9 * s, 1.6, `rgba(255,255,255,${a})`);
});

def('lavarock', 10, (c, d, t) => {
  const s = d.s * 1.3, g = 0.5 + 0.5 * Math.sin(t * 2 + d.v * 20);
  rockShape(c, s, '#3b2a30');
  line(c, `rgba(255,120,50,${0.5 + 0.5 * g})`, 1.6, [-6 * s, -2 * s, -2 * s, -8 * s, 3 * s, -5 * s, 7 * s, -8 * s]);
  line(c, `rgba(255,190,90,${0.4 + 0.5 * g})`, 1, [-2 * s, -8 * s, -1 * s, -11 * s]);
  addLight(d.x, d.y - 6 * s, 48, '255,110,40', 0.3);
});

def('obsidian', 8, (c, d) => {
  const s = d.s;
  shadowE(c, 14 * s, 4 * s);
  poly(c, '#1d1620', [-11 * s, 0, -6 * s, -34 * s, -1 * s, 0]);
  poly(c, '#2d2236', [-3 * s, 0, 3 * s, -48 * s, 9 * s, 0]);
  poly(c, '#1d1620', [6 * s, 0, 11 * s, -24 * s, 15 * s, 0]);
  poly(c, 'rgba(180,120,255,.45)', [3 * s, -48 * s, 4.5 * s, -20 * s, 1 * s, -10 * s]);
  line(c, 'rgba(210,170,255,.5)', 1, [-6 * s, -34 * s, -6 * s, -14 * s]);
});

def('sandstone', 9, (c, d) => {
  const s = d.s * 1.3, bands = ['#c9966a', '#d9a97c', '#b8825a', '#e0b88e'];
  shadowE(c, 18 * s, 5 * s);
  c.save();
  c.beginPath(); c.moveTo(-14 * s, 0); c.lineTo(-12 * s, -22 * s); c.quadraticCurveTo(-8 * s, -32 * s, 0, -30 * s); c.quadraticCurveTo(9 * s, -29 * s, 12 * s, -20 * s); c.lineTo(15 * s, 0); c.closePath(); c.clip();
  for (let i = 0; i < 6; i++) rct(c, -16 * s, -i * 6 * s - 6 * s, 32 * s, 6 * s, bands[i % 4]);
  rct(c, 5 * s, -34 * s, 12 * s, 36 * s, 'rgba(0,0,0,.14)');
  c.restore();
});

def('saltcrystal', 0, (c, d, t) => {
  const s = d.s;
  for (let i = -2; i <= 2; i++) {
    const h = (10 + hash(d.v * 7 + i) * 14) * s, x = i * 5 * s;
    poly(c, i % 2 ? '#f7ecec' : '#ffffff', [x - 3 * s, 0, x - 2 * s, -h * 0.8, x, -h, x + 2 * s, -h * 0.8, x + 3 * s, 0]);
    poly(c, 'rgba(240,170,190,.45)', [x, -h, x + 2 * s, -h * 0.8, x + 3 * s, 0, x, 0]);
  }
});

def('crystals', 7, (c, d, t) => {
  const s = d.s, ember = d.b.id === 'ember';
  const A = ember ? '#ff7a3d' : '#7fd6ee', Bc = ember ? '#ffc2e0' : '#d6f6ff', p = 0.6 + 0.4 * Math.sin(t * 1.8 + d.v * 20);
  circ(c, 0, -12 * s, 22 * s, ember ? `rgba(255,120,60,${0.1 * p})` : `rgba(120,215,240,${0.1 * p})`);
  shadowE(c, 14 * s, 4 * s);
  poly(c, shade(A, -0.2), [-10 * s, 0, -4 * s, -32 * s, 3 * s, 0]);
  poly(c, A, [-4 * s, -32 * s, 3 * s, 0, 0, -6 * s]);
  poly(c, Bc, [2 * s, 0, 9 * s, -22 * s, 14 * s, 0]);
  poly(c, shade(Bc, -0.2), [9 * s, -22 * s, 14 * s, 0, 10 * s, 0]);
  poly(c, A, [-14 * s, 0, -12 * s, -14 * s, -8 * s, 0]);
  line(c, 'rgba(255,255,255,.6)', 1.2, [-5 * s, -28 * s, -3 * s, -12 * s]);
  addLight(d.x, d.y - 14 * s, 60, ember ? '255,120,60' : '120,215,240', 0.4 * p);
});

def('glassshards', 0, (c, d, t) => {
  const s = d.s;
  for (let i = -2; i <= 2; i++) {
    const h = (8 + hash(d.v * 7 + i) * 12) * s, x = i * 4.6 * s;
    poly(c, 'rgba(110,200,200,.85)', [x - 2.5 * s, 0, x, -h, x + 2.5 * s, 0]);
    line(c, 'rgba(255,255,255,.7)', 1, [x - 0.6 * s, -2 * s, x, -h + 2 * s]);
  }
});

def('icicles', 0, (c, d, t) => {
  const s = d.s;
  for (let i = -2; i <= 2; i++) {
    const h = (12 + hash(d.v * 7 + i) * 14) * s, x = i * 5 * s;
    poly(c, 'rgba(200,238,250,.95)', [x - 3 * s, 0, x + 3 * s, 0, x + 0.5 * s, -h]);
    poly(c, 'rgba(150,205,230,.8)', [x, 0, x + 3 * s, 0, x + 0.5 * s, -h]);
  }
});

def('cairn', 5, (c, d) => {
  const s = d.s, base = rockCol(d);
  shadowE(c, 12 * s, 3.5 * s);
  elp(c, 0, -4 * s, 10 * s, 4.4 * s, shade(base, -0.1)); elp(c, 0, -10 * s, 7.4 * s, 3.6 * s, base); elp(c, 0, -15 * s, 5 * s, 3 * s, shade(base, 0.12)); elp(c, 0, -19.5 * s, 3 * s, 2.4 * s, shade(base, 0.22));
});

def('stump', 5, (c, d) => {
  const s = d.s;
  shadowE(c, 11 * s, 3.5 * s);
  rct(c, -7 * s, -11 * s, 14 * s, 11 * s, '#6b4a2e'); rct(c, -7 * s, -11 * s, 4 * s, 11 * s, '#85603d');
  elp(c, 0, -11 * s, 7 * s, 3.2 * s, '#c9a572'); elp(c, 0, -11 * s, 4.4 * s, 2 * s, '#b08d5c'); elp(c, 0, -11 * s, 1.8 * s, 0.9 * s, '#c9a572');
});

def('log', 0, (c, d) => {
  const s = d.s;
  shadowE(c, 20 * s, 4.5 * s);
  rct(c, -17 * s, -9 * s, 32 * s, 9 * s, '#6b4a2e'); rct(c, -17 * s, -9 * s, 32 * s, 3 * s, '#85603d');
  line(c, 'rgba(0,0,0,.25)', 1, [-10 * s, -2 * s, 0, -3 * s, 8 * s, -2 * s]);
  elp(c, 15 * s, -4.5 * s, 3.4 * s, 4.6 * s, '#c9a572'); elp(c, 15 * s, -4.5 * s, 1.8 * s, 2.6 * s, '#b08d5c');
  elp(c, -17 * s, -4.5 * s, 2.4 * s, 4.5 * s, '#5a3d24');
});

def('haystack', 9, (c, d) => {
  const s = d.s;
  shadowE(c, 20 * s, 5.5 * s);
  c.fillStyle = '#d9b441'; c.beginPath(); c.moveTo(-17 * s, 0); c.quadraticCurveTo(-18 * s, -26 * s, 0, -28 * s); c.quadraticCurveTo(18 * s, -26 * s, 17 * s, 0); c.closePath(); c.fill();
  c.fillStyle = '#e8c85a'; c.beginPath(); c.moveTo(-17 * s, 0); c.quadraticCurveTo(-18 * s, -26 * s, 0, -28 * s); c.quadraticCurveTo(-6 * s, -14 * s, -6 * s, 0); c.closePath(); c.fill();
  for (let i = 0; i < 7; i++) line(c, 'rgba(120,90,20,.35)', 1, [-12 * s + i * 4 * s, -2 * s - (i % 3) * 3 * s, -10 * s + i * 4 * s, -10 * s - (i % 3) * 3 * s]);
  line(c, '#8a6a2a', 1.6, [-17 * s, -10 * s, 17 * s, -10 * s]);
});

def('beehive', 5, (c, d, t) => {
  const s = d.s;
  shadowE(c, 11 * s, 3.5 * s);
  rct(c, -8 * s, -6 * s, 16 * s, 6 * s, '#8a6a3a'); rct(c, -7 * s, -16 * s, 14 * s, 3 * s, '#8a6a3a');
  elp(c, 0, -9 * s, 9 * s, 5.4 * s, '#e0b83c'); elp(c, 0, -16 * s, 7.4 * s, 4.6 * s, '#d9a62a'); elp(c, 0, -22 * s, 5 * s, 4 * s, '#e0b83c'); circ(c, 0, -26 * s, 1.8 * s, '#9a7a1a');
  elp(c, 0, -6 * s, 2.6 * s, 2 * s, '#3a2a14');
  for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1 + d.v * 10; circ(c, Math.cos(a) * 14 * s, -14 * s + Math.sin(a * 1.3) * 9 * s, 1.2, '#2a2208'); }
});

def('scarecrow', 4, (c, d, t) => {
  const s = d.s, w = Math.sin(t * 1.2 + d.v * 10) * 1.2;
  shadowE(c, 11 * s, 3 * s);
  line(c, '#6b4a2e', 3 * s, [0, 0, 0, -48 * s]); line(c, '#6b4a2e', 3 * s, [-18 * s, -34 * s, 18 * s, -34 * s]);
  rct(c, -8 * s, -38 * s, 16 * s, 18 * s, '#5a7ab0'); rct(c, -8 * s, -38 * s, 6 * s, 18 * s, '#6a8ac0');
  rct(c, -6 * s, -32 * s, 5 * s, 5 * s, '#c4783a');
  for (let i = 0; i < 3; i++) { line(c, '#e0c050', 1.4, [-18 * s, -34 * s, -24 * s - i, -31 * s + i * 2 + w]); line(c, '#e0c050', 1.4, [18 * s, -34 * s, 24 * s + i, -31 * s + i * 2 - w]); }
  circ(c, 0, -46 * s, 6.4 * s, '#e8c88a'); circ(c, -2 * s, -47 * s, 0.9 * s, '#222'); circ(c, 2.4 * s, -47 * s, 0.9 * s, '#222');
  elp(c, 0, -50 * s, 10 * s, 2.4 * s, '#7a5a2a'); rct(c, -5 * s, -58 * s, 10 * s, 8 * s, '#8a6a3a');
});

def('signpost', 3, (c, d) => {
  const s = d.s;
  shadowE(c, 9 * s, 3 * s);
  rct(c, -2 * s, -44 * s, 4 * s, 44 * s, '#6b4a2e');
  poly(c, '#b88a52', [-18 * s, -42 * s, 10 * s, -42 * s, 17 * s, -37 * s, 10 * s, -32 * s, -18 * s, -32 * s]);
  poly(c, '#a07844', [17 * s, -28 * s, -10 * s, -28 * s, -17 * s, -23 * s, -10 * s, -18 * s, 17 * s, -18 * s]);
  line(c, 'rgba(60,40,20,.5)', 1.2, [-12 * s, -37 * s, 6 * s, -37 * s]); line(c, 'rgba(60,40,20,.5)', 1.2, [-6 * s, -23 * s, 12 * s, -23 * s]);
});

def('lantern', 6, (c, d, t) => {   // stone toro lantern
  const s = d.s, lit = nightLevel > 0.3;
  shadowE(c, 10 * s, 3 * s);
  rct(c, -6 * s, -4 * s, 12 * s, 4 * s, '#8a8f98'); rct(c, -2.5 * s, -20 * s, 5 * s, 16 * s, '#9aa0a8');
  rct(c, -8 * s, -22 * s, 16 * s, 3 * s, '#8a8f98');
  rct(c, -6 * s, -34 * s, 12 * s, 12 * s, '#7a8088'); rct(c, -4 * s, -32 * s, 8 * s, 8 * s, lit ? '#ffd873' : '#566068');
  poly(c, '#6a7078', [-10 * s, -34 * s, 10 * s, -34 * s, 5 * s, -42 * s, -5 * s, -42 * s]); circ(c, 0, -43 * s, 2 * s, '#8a8f98');
  if (lit) addLight(d.x, d.y - 28 * s, 70, '255,210,120', 0.5);
});

def('lamppost', 3, (c, d, t) => {
  const s = d.s, lit = nightLevel > 0.3;
  shadowE(c, 8 * s, 2.6 * s);
  rct(c, -4 * s, -5 * s, 8 * s, 5 * s, '#2f3640'); rct(c, -1.6 * s, -52 * s, 3.2 * s, 48 * s, '#3a424e');
  poly(c, '#2f3640', [-7 * s, -60 * s, 7 * s, -60 * s, 5 * s, -52 * s, -5 * s, -52 * s]); poly(c, '#2f3640', [-8 * s, -60 * s, 8 * s, -60 * s, 0, -68 * s]);
  rct(c, -5 * s, -59 * s, 10 * s, 7 * s, lit ? '#ffe08a' : '#cfd8dc');
  if (lit) addLight(d.x, d.y - 56 * s, 120, '255,214,120', 0.6);
});

def('torch', 3, (c, d, t) => {
  const s = d.s, f = 0.8 + 0.2 * Math.sin(t * 11 + d.v * 30), fl = Math.sin(t * 9 + d.v * 20) * 1.4;
  shadowE(c, 7 * s, 2.4 * s);
  rct(c, -2 * s, -34 * s, 4 * s, 34 * s, '#6b4a2e'); rct(c, -4 * s, -38 * s, 8 * s, 5 * s, '#3a2a1a');
  poly(c, 'rgba(255,120,40,.95)', [-5 * s, -38 * s, 5 * s, -38 * s, fl, -56 * s * f]);
  poly(c, 'rgba(255,200,90,.95)', [-3 * s, -38 * s, 3 * s, -38 * s, fl * 0.6, -50 * s * f]);
  addLight(d.x, d.y - 44 * s, 105, '255,150,60', 0.55 * f);
  circ(c, 0, -44 * s, 14 * s, 'rgba(255,150,60,.08)');
});

def('fencepiece', 0, (c, d) => {
  const s = d.s;
  for (let i = 0; i < 4; i++) { const x = (-18 + i * 12) * s; poly(c, '#d8c8a0', [x - 2.6 * s, 0, x - 2.6 * s, -18 * s, x, -22 * s, x + 2.6 * s, -18 * s, x + 2.6 * s, 0]); rct(c, x - 2.6 * s, -18 * s, 1.4 * s, 18 * s, '#eadfc0'); }
  rct(c, -20 * s, -14 * s, 40 * s, 3 * s, '#b8a478'); rct(c, -20 * s, -7 * s, 40 * s, 3 * s, '#b8a478');
});

def('bones', 0, (c, d) => {
  const s = d.s, bn = '#eae3d2';
  elp(c, 0, 0, 22 * s, 5 * s, 'rgba(0,0,0,.14)');
  for (let i = -2; i <= 2; i++) { c.strokeStyle = bn; c.lineWidth = 2.6 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(i * 5 * s, -2 * s); c.quadraticCurveTo(i * 5 * s - 3 * s, -17 * s, i * 5 * s + 5 * s, -12 * s); c.stroke(); }
  line(c, bn, 3 * s, [-14 * s, -1 * s, 14 * s, -1 * s]);
  circ(c, 20 * s, -4 * s, 5 * s, bn); rct(c, 20 * s, -4 * s, 6 * s, 4 * s, bn); circ(c, 21 * s, -5 * s, 1.1 * s, '#3a3a3a'); circ(c, 18 * s, -5 * s, 1.1 * s, '#3a3a3a');
});

def('snowman', 7, (c, d) => {
  const s = d.s;
  shadowE(c, 14 * s, 4 * s);
  circ(c, 0, -10 * s, 11 * s, '#e6f0f5'); circ(c, 0, -26 * s, 8.4 * s, '#f1f8fb'); circ(c, 0, -39 * s, 6.4 * s, '#fbfdff');
  circ(c, -2.4 * s, -40 * s, 0.9 * s, '#222'); circ(c, 2.4 * s, -40 * s, 0.9 * s, '#222'); poly(c, '#f08a2a', [0, -38 * s, 8 * s, -37 * s, 0, -36 * s]);
  rct(c, -7 * s, -34 * s, 14 * s, 3 * s, '#d63a3a'); rct(c, 4 * s, -34 * s, 3 * s, 9 * s, '#d63a3a');
  rct(c, -5 * s, -50 * s, 10 * s, 8 * s, '#2a2f38'); rct(c, -8 * s, -44 * s, 16 * s, 2 * s, '#2a2f38');
  circ(c, 0, -25 * s, 1 * s, '#222'); circ(c, 0, -20 * s, 1 * s, '#222');
  line(c, '#5a3d24', 1.6, [-8 * s, -26 * s, -17 * s, -32 * s]); line(c, '#5a3d24', 1.6, [8 * s, -26 * s, 17 * s, -31 * s]);
});

def('snowdrift', 0, (c, d) => {
  const s = d.s;
  elp(c, 0, -3 * s, 20 * s, 7 * s, '#dcebf2'); elp(c, -2 * s, -6 * s, 15 * s, 6 * s, '#f4fafc'); elp(c, -5 * s, -8 * s, 8 * s, 3 * s, '#ffffff');
});

def('embervent', 8, (c, d, t) => {
  const s = d.s, f = 0.7 + 0.3 * Math.sin(t * 8 + d.v * 30);
  shadowE(c, 15 * s, 4 * s);
  poly(c, '#2a1a20', [-14 * s, 0, -9 * s, -12 * s, -4 * s, -8 * s, 0, -14 * s, 5 * s, -8 * s, 10 * s, -12 * s, 14 * s, 0]);
  elp(c, 0, -8 * s, 6 * s, 2.6 * s, '#ff9a3d');
  poly(c, 'rgba(255,110,40,.9)', [-5 * s, -8 * s, 5 * s, -8 * s, Math.sin(t * 6) * 2, -30 * s * f]);
  poly(c, 'rgba(255,210,110,.95)', [-3 * s, -8 * s, 3 * s, -8 * s, Math.sin(t * 6) * 1.2, -22 * s * f]);
  for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i * 0.33 + d.v) % 1; circ(c, Math.sin(k * 9 + i) * 8 * s, -12 * s - k * 36 * s, 1.4, `rgba(255,190,90,${1 - k})`); }
  addLight(d.x, d.y - 16 * s, 100, '255,120,50', 0.55 * f);
});

def('lavapool', 0, (c, d, t) => {
  const s = d.s, p = 0.5 + 0.5 * Math.sin(t * 2 + d.v * 12);
  elp(c, 0, 0, 24 * s, 9 * s, '#2a1a20'); elp(c, 0, 0, 21 * s, 7.4 * s, '#d9531f'); elp(c, 0, 0, 16 * s, 5.4 * s, '#ff8a2f'); elp(c, 2 * s, 0, 9 * s, 3 * s, '#ffd27a');
  for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i * 0.33 + d.v) % 1; circ(c, (i - 1) * 9 * s, -1 * s, 1 + k * 3, `rgba(255,230,150,${1 - k})`); }
  addLight(d.x, d.y, 90, '255,120,40', 0.45 + 0.1 * p);
});

def('magmacrack', 0, (c, d, t) => {
  const s = d.s, g = 0.5 + 0.5 * Math.sin(t * 1.8 + d.v * 20);
  line(c, 'rgba(20,8,10,.7)', 4 * s, [-22 * s, 0, -10 * s, -3 * s, 2 * s, 1 * s, 14 * s, -2 * s, 24 * s, 2 * s]);
  line(c, `rgba(255,120,50,${0.55 + 0.4 * g})`, 2 * s, [-22 * s, 0, -10 * s, -3 * s, 2 * s, 1 * s, 14 * s, -2 * s, 24 * s, 2 * s]);
  line(c, `rgba(255,210,120,${0.4 + 0.5 * g})`, 0.9 * s, [-10 * s, -3 * s, 2 * s, 1 * s, 14 * s, -2 * s]);
  addLight(d.x, d.y, 55, '255,110,40', 0.25);
});

def('termite', 7, (c, d) => {
  const s = d.s;
  shadowE(c, 13 * s, 4 * s);
  poly(c, '#a8683a', [-12 * s, 0, -8 * s, -16 * s, -3 * s, -30 * s, 2 * s, -34 * s, 6 * s, -22 * s, 10 * s, -10 * s, 13 * s, 0]);
  poly(c, '#c4825a', [-8 * s, -16 * s, -3 * s, -30 * s, 2 * s, -34 * s, 0, -16 * s, -2 * s, -2 * s]);
  line(c, 'rgba(60,30,15,.4)', 1, [-6 * s, -10 * s, 4 * s, -12 * s]); line(c, 'rgba(60,30,15,.4)', 1, [-4 * s, -22 * s, 3 * s, -24 * s]);
});

def('barrel', 6, (c, d) => {
  const s = d.s;
  shadowE(c, 11 * s, 3.4 * s);
  c.fillStyle = '#8a5a30'; c.beginPath(); c.moveTo(-8 * s, 0); c.quadraticCurveTo(-11 * s, -12 * s, -8 * s, -24 * s); c.lineTo(8 * s, -24 * s); c.quadraticCurveTo(11 * s, -12 * s, 8 * s, 0); c.closePath(); c.fill();
  rct(c, -8 * s, -24 * s, 4 * s, 24 * s, 'rgba(255,255,255,.12)');
  rct(c, -10 * s, -19 * s, 20 * s, 2.6 * s, '#4a4f58'); rct(c, -10 * s, -7 * s, 20 * s, 2.6 * s, '#4a4f58');
  elp(c, 0, -24 * s, 8 * s, 2.8 * s, '#a87a48');
});

def('crate', 6, (c, d) => {
  const s = d.s;
  shadowE(c, 14 * s, 4 * s);
  rct(c, -11 * s, -22 * s, 22 * s, 22 * s, '#a87a48'); rct(c, -11 * s, -22 * s, 22 * s, 3 * s, '#c49660');
  line(c, '#6b4a2e', 2.4, [-11 * s, -22 * s, 11 * s, 0]); line(c, '#6b4a2e', 2.4, [11 * s, -22 * s, -11 * s, 0]);
  c.strokeStyle = '#6b4a2e'; c.lineWidth = 2.4; c.strokeRect(-11 * s, -22 * s, 22 * s, 22 * s);
});

def('brokenpillar', 8, (c, d) => {
  const s = d.s;
  shadowE(c, 16 * s, 4.5 * s);
  rct(c, -10 * s, -6 * s, 20 * s, 6 * s, '#a49d8e'); rct(c, -7 * s, -34 * s, 14 * s, 28 * s, '#b8b1a2'); rct(c, -7 * s, -34 * s, 5 * s, 28 * s, '#cdc7b8');
  poly(c, '#b8b1a2', [-7 * s, -34 * s, -2 * s, -38 * s, 3 * s, -33 * s, 7 * s, -36 * s, 7 * s, -34 * s]);
  line(c, 'rgba(0,0,0,.18)', 1, [-1 * s, -30 * s, 1 * s, -20 * s, -1 * s, -10 * s]);
  elp(c, 16 * s, -3 * s, 6 * s, 3 * s, '#a49d8e'); elp(c, -17 * s, -2 * s, 4 * s, 2.2 * s, '#b8b1a2');
});

def('flag', 3, (c, d, t) => {
  const s = d.s, col = d.v > 0.5 ? '#d9531f' : '#3d6aa8';
  shadowE(c, 7 * s, 2.4 * s);
  rct(c, -1.6 * s, -56 * s, 3.2 * s, 56 * s, '#8a6a4a'); circ(c, 0, -57 * s, 2.4 * s, '#e0b83c');
  c.fillStyle = col; c.beginPath(); c.moveTo(1.6 * s, -54 * s);
  for (let i = 0; i <= 8; i++) c.lineTo(1.6 * s + i * 3 * s, -54 * s + Math.sin(t * 4 + i * 0.7 + d.v * 9) * 2.6);
  for (let i = 8; i >= 0; i--) c.lineTo(1.6 * s + i * 3 * s, -42 * s + Math.sin(t * 4 + i * 0.7 + d.v * 9) * 2.6);
  c.closePath(); c.fill();
  circ(c, 12 * s, -48 * s + Math.sin(t * 4 + 8) * 1.4, 2.6 * s, '#fff2c0');
});

def('birdbath', 5, (c, d, t) => {
  const s = d.s;
  shadowE(c, 11 * s, 3.4 * s);
  rct(c, -6 * s, -4 * s, 12 * s, 4 * s, '#a9afb8'); rct(c, -2.6 * s, -18 * s, 5.2 * s, 14 * s, '#b9bfc8');
  elp(c, 0, -20 * s, 13 * s, 5 * s, '#a9afb8'); elp(c, 0, -21 * s, 11 * s, 3.8 * s, '#5aa7cf'); elp(c, -3 * s, -21.6 * s, 5 * s, 1.4 * s, 'rgba(255,255,255,.5)');
  const k = (t * 0.5 + d.v) % 1; c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; c.lineWidth = 1; c.beginPath(); c.ellipse(2 * s, -21 * s, 2 + k * 8, 1 + k * 2.4, 0, 0, 6.28); c.stroke();
});

def('bench', 0, (c, d) => {
  const s = d.s;
  shadowE(c, 20 * s, 4.5 * s);
  rct(c, -17 * s, -10 * s, 3 * s, 10 * s, '#4a3a2a'); rct(c, 14 * s, -10 * s, 3 * s, 10 * s, '#4a3a2a');
  rct(c, -19 * s, -14 * s, 38 * s, 5 * s, '#a87a48'); rct(c, -19 * s, -14 * s, 38 * s, 1.6 * s, '#c49660');
  rct(c, -18 * s, -26 * s, 36 * s, 4 * s, '#946a3c'); rct(c, -18 * s, -20 * s, 36 * s, 4 * s, '#946a3c');
  rct(c, -16 * s, -26 * s, 2.6 * s, 14 * s, '#4a3a2a'); rct(c, 13.4 * s, -26 * s, 2.6 * s, 14 * s, '#4a3a2a');
});
