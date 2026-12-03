// ---------- navigation: pins and the direction helper ----------
const nav = { wp: null };       // { x, y, label } or null

function setWaypoint(x, y, label) {
  nav.wp = { x, y, label };
  showToast('Pinned: ' + label);
  updateCompass();
}
function clearWaypoint() {
  nav.wp = null;
  showToast('Pin cleared.');
  updateCompass();
}

// Where the player is measured from. Indoors that is the door they came through.
function navOrigin() { return inside ? { x: inside.returnX, y: inside.returnY } : { x: player.x, y: player.y }; }

// Eight-way compass name plus a rough distance in metres (10 world units = 1 m).
function describeBearing(x, y) {
  const o = navOrigin(), dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d < 40) return 'right here';
  const names = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const idx = Math.round((((Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4))) % 8;
  return `${Math.round(d / 10) * 10} m to the ${names[idx]}`;
}

function updateCompass() {
  const el = $('compass');
  if (!nav.wp) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const o = navOrigin(), dx = nav.wp.x - o.x, dy = nav.wp.y - o.y;
  // The arrow points up when the target is straight north, so rotate by the angle clockwise from north.
  $('compass-arrow').style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`;
  const d = Math.hypot(dx, dy);
  setText('compass-label', `${nav.wp.label} · ${d < 40 ? 'you are here' : describeBearing(nav.wp.x, nav.wp.y)}`);
}

// A pin on the ground in the world.
function drawWaypoint(t) {
  if (!nav.wp) return;
  const x = nav.wp.x, y = nav.wp.y, bob = Math.sin(t * 3) * 5;
  ctx.strokeStyle = 'rgba(255,215,106,.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 26 + Math.sin(t * 4) * 3, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(x, y - 74 + bob, 12, 0, Math.PI * 2); ctx.fill();
  poly(ctx, '#ffd76a', [x - 8, y - 68 + bob, x + 8, y - 68 + bob, x, y - 46 + bob]);
  ctx.fillStyle = '#1d1a10';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x, y - 69 + bob);
  ctx.fillStyle = 'rgba(12,18,26,.8)';
  const w = ctx.measureText(nav.wp.label).width + 14;
  ctx.fillRect(x - w / 2, y - 102 + bob, w, 20);
  ctx.fillStyle = '#fbf7ee';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(nav.wp.label, x, y - 88 + bob);
  ctx.textAlign = 'start';
}
