// ---------- day/night, weather, ambient life ----------
function updateDayNight(dt) {
  const nt = dayTime + dt / DAY_LENGTH;
  if (nt >= 1) newDay();
  dayTime = nt % 1;
  const L = Math.sin((dayTime - 0.25) * Math.PI * 2);     // +1 at noon, -1 at midnight
  nightLevel = clamp(0.5 - L * 1.1, 0, 1);
  twilight = clamp(1 - Math.abs(L) / 0.35, 0, 1);
}

function timeLabel() {
  const hrs = dayTime * 24, h = Math.floor(hrs) % 24, m = Math.floor((hrs - Math.floor(hrs)) * 60);
  const name = h < 4 || h >= 21 ? 'Night' : h < 7 ? 'Dawn' : h < 11 ? 'Morning' : h < 14 ? 'Midday' : h < 17 ? 'Afternoon' : h < 21 ? 'Dusk' : 'Night';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · ${name}`;
}

function updateWeather(dt, biome) {
  let target = clamp((vnoise(time / 80 + 5, 3.3) - 0.62) * 4, 0, 1);
  if (biome.id === 'salt' || biome.id === 'ember' || biome.id === 'frost') target = 0;   // dry or snowy: no rain
  rainLevel += (target - rainLevel) * Math.min(1, dt * 0.5);
}

const mod = (a, n) => ((a % n) + n) % n;

// ----- particles: world-anchored, wrapped around the camera so there is always some in view -----
const DRIFT = {
  leaf: [26, 30], petal: [16, 20], snow: [8, 46], ember: [0, -40], ash: [6, 14], dust: [70, 4], pollen: [8, -6],
  bird: [120, 0], sparkle: [0, 0], firefly: [0, 0], butterfly: [0, 0], dragonfly: [0, 0],
};
const BUTTERFLY_COLS = ['#f6d65a', '#ff8a5c', '#7ec8f0', '#e96fa0', '#ffffff'];

function drawAmbient(t) {
  const SW = W / ZOOM + 400, SH = H / ZOOM + 400, x0 = camX - SW / 2, y0 = camY - SH / 2;
  const fadeNight = clamp((nightLevel - 0.35) / 0.3, 0, 1), fadeDay = 1 - fadeNight;
  const N = 64;
  for (let i = 0; i < N; i++) {
    const h1 = hash(i * 3.1 + 1), h2 = hash(i * 5.7 + 2), h3 = hash(i * 7.3 + 3), h4 = hash(i * 11.9 + 4);
    const ax = x0 + mod(h1 * SW - x0, SW), ay = y0 + mod(h2 * SH - y0, SH);
    const b = biomeAt(ax, ay);
    if (fadeDay > 0.02) {
      const kind = b.ambDay[Math.floor(h3 * b.ambDay.length)];
      drawParticle(kind, i, h1 * SW, h2 * SH, x0, y0, SW, SH, h4, t, fadeDay);
    }
    if (fadeNight > 0.02) {
      const kind = b.ambNight[Math.floor(h3 * b.ambNight.length)];
      drawParticle(kind, i, h1 * SW, h2 * SH, x0, y0, SW, SH, h4, t, fadeNight);
    }
  }
}

function drawParticle(kind, i, bx, by, x0, y0, SW, SH, h, t, alpha) {
  const dr = DRIFT[kind] || [0, 0], c = ctx;
  let x = x0 + mod(bx + dr[0] * t - x0, SW), y = y0 + mod(by + dr[1] * t - y0, SH);
  c.save();
  c.globalAlpha = alpha;
  switch (kind) {
    case 'leaf': {
      x += Math.sin(t * 1.6 + h * 30) * 14;
      const cols = ['#d9822b', '#c2452b', '#e0a93b', '#a8501f'];
      elp(c, x, y, 3.6, 1.9, cols[Math.floor(h * 4) % 4], t * 2 + h * 6);
      break;
    }
    case 'petal':
      x += Math.sin(t * 1.3 + h * 30) * 12;
      elp(c, x, y, 2.8, 1.5, h > 0.5 ? '#ffd3e2' : '#fff0f5', t * 1.6 + h * 6);
      break;
    case 'snow':
      x += Math.sin(t * 0.9 + h * 30) * 9;
      circ(c, x, y, 1.3 + h * 1.6, 'rgba(255,255,255,.9)');
      break;
    case 'ember': {
      const f = 0.5 + 0.5 * Math.sin(t * 6 + h * 40);
      x += Math.sin(t * 1.3 + h * 30) * 8;
      circ(c, x, y, 3, `rgba(255,120,50,${0.18 * f})`); circ(c, x, y, 1.3, `rgba(255,${180 + 50 * f | 0},90,${0.5 + 0.5 * f})`);
      break;
    }
    case 'ash':
      x += Math.sin(t + h * 30) * 10;
      elp(c, x, y, 2, 1.2, 'rgba(160,150,150,.55)', t + h * 6);
      break;
    case 'dust':
      line(c, 'rgba(235,205,150,.28)', 1.4, [x, y, x - 10, y - 1]);
      circ(c, x, y, 1, 'rgba(240,215,160,.5)');
      break;
    case 'pollen': {
      const a = 0.4 + 0.5 * Math.abs(Math.sin(t * 1.3 + h * 40));
      x += Math.sin(t * 0.8 + h * 30) * 12; y += Math.cos(t * 0.6 + h * 20) * 8;
      circ(c, x, y, 3, `rgba(255,250,200,${0.12 * a})`); circ(c, x, y, 1.2, `rgba(255,250,210,${a})`);
      break;
    }
    case 'sparkle': {
      const a = Math.abs(Math.sin(t * 1.8 + h * 40));
      c.globalAlpha = alpha * a;
      line(c, '#ffffff', 1.2, [x - 3.4, y, x + 3.4, y]); line(c, '#ffffff', 1.2, [x, y - 3.4, x, y + 3.4]);
      break;
    }
    case 'firefly': {
      x += Math.sin(t * 0.5 + h * 30) * 36 + Math.sin(t * 1.1 + h * 20) * 14; y += Math.cos(t * 0.4 + h * 20) * 26;
      const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + h * 50));
      circ(c, x, y, 7, `rgba(220,255,120,${0.22 * a})`); circ(c, x, y, 2.2, `rgba(245,255,170,${a})`);
      break;
    }
    case 'butterfly': {
      x += Math.sin(t * 0.6 + h * 30) * 60; y += Math.cos(t * 0.8 + h * 20) * 28 + Math.sin(t * 3 + h) * 4;
      const col = BUTTERFLY_COLS[Math.floor(h * 5) % 5], fl = Math.abs(Math.sin(t * 13 + h * 20));
      elp(c, x - 2.6 * fl, y, 3.4 * fl + 0.6, 2.6, col); elp(c, x + 2.6 * fl, y, 3.4 * fl + 0.6, 2.6, col);
      line(c, '#2a2118', 1.2, [x, y - 2, x, y + 2]);
      break;
    }
    case 'dragonfly': {
      x += Math.sin(t * 1.3 + h * 30) * 70; y += Math.cos(t * 0.9 + h * 20) * 22;
      const fl = Math.abs(Math.sin(t * 30 + h * 9));
      line(c, '#3a8ad0', 1.8, [x - 5, y, x + 4, y]);
      elp(c, x - 1, y - 2, 4, 1.2 * fl + 0.3, 'rgba(210,235,255,.8)'); elp(c, x - 1, y + 2, 4, 1.2 * fl + 0.3, 'rgba(210,235,255,.8)');
      circ(c, x + 5, y, 1.5, '#1f5a9a');
      break;
    }
    case 'bird': {
      y += Math.sin(t * 0.7 + h * 20) * 10 - 30;
      const fl = Math.sin(t * 9 + h * 20) * 4;
      c.strokeStyle = 'rgba(40,45,60,.75)'; c.lineWidth = 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 7, y - fl); c.quadraticCurveTo(x - 3, y - 2, x, y); c.quadraticCurveTo(x + 3, y - 2, x + 7, y - fl); c.stroke();
      break;
    }
  }
  c.restore();
}

// ----- soft cloud shadows crawling over the ground -----
function drawClouds(t) {
  const a = (0.07 + rainLevel * 0.09) * (1 - nightLevel);
  if (a < 0.01) return;
  const SW = W / ZOOM + 1000, SH = H / ZOOM + 1000, x0 = camX - SW / 2, y0 = camY - SH / 2;
  ctx.fillStyle = `rgba(10,20,40,${a})`;
  for (let i = 0; i < 9; i++) {
    const x = x0 + mod(hash(i * 13.1) * 4000 + t * 16 - x0, SW), y = y0 + mod(hash(i * 17.3) * 4000 + t * 6 - y0, SH);
    const rx = 170 + hash(i * 3.3) * 150;
    ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.42, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + rx * 0.5, y - rx * 0.1, rx * 0.6, rx * 0.3, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - rx * 0.55, y + rx * 0.08, rx * 0.5, rx * 0.26, 0, 0, 6.2832); ctx.fill();
  }
}

// ----- screen-space tint, glow lights and rain -----
function drawTint() {
  if (nightLevel > 0.02) { ctx.fillStyle = `rgba(10,14,44,${nightLevel * 0.55})`; ctx.fillRect(0, 0, W, H); }
  if (twilight > 0.02) {
    ctx.fillStyle = dayTime > 0.5 ? `rgba(255,120,70,${twilight * 0.15})` : `rgba(255,175,130,${twilight * 0.12})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (rainLevel > 0.02) { ctx.fillStyle = `rgba(40,55,80,${rainLevel * 0.2})`; ctx.fillRect(0, 0, W, H); }
}

function drawLights(z) {
  if (!lights.length) return;
  const k = clamp((nightLevel - 0.1) * 1.4, 0, 1);
  const hw = W / (2 * z) + 200, hh = H / (2 * z) + 200;
  ctx.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    if (Math.abs(l.x - camX) > hw + l.r || Math.abs(l.y - camY) > hh + l.r) continue;
    const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
    g.addColorStop(0, `rgba(${l.rgb},${l.a * k})`);
    g.addColorStop(1, `rgba(${l.rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawRain(t) {
  if (rainLevel < 0.03) return;
  const n = Math.floor(160 * rainLevel);
  ctx.strokeStyle = 'rgba(190,215,240,.45)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = mod(hash(i * 3.7) * W + t * 120, W + 40) - 20, y = mod(hash(i * 5.3) * H + t * 900 + i * 40, H + 40) - 20;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 14);
  }
  ctx.stroke();
}
