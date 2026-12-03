// ---------- roaming coqs ----------
function makeNpcs() {
  const cs = series.chikn, rs = series.roostr;
  const pool = [];
  const max = Math.max(cs.bodies.length, rs.bodies.length);
  for (let i = 0; i < max; i++) {
    if (cs.bodies[i]) pool.push({ series: 'chikn', body: cs.bodies[i] });
    if (rs.bodies[i]) pool.push({ series: 'roostr', body: rs.bodies[i] });
  }
  let count = 0;
  for (const s of [cs, rs]) count = Math.max(count, Math.ceil(s.traits.length * pool.length / s.bodies.length) + 2);

  const cursor = { chikn: 0, roostr: 0 };
  const list = [];
  for (let k = 0; k < count; k++) {
    const entry = pool[k % pool.length];
    const s = series[entry.series];
    const trait = s.traits[cursor[entry.series]++ % s.traits.length];

    let hx = WORLD / 2, hy = WORLD / 2;
    for (let t = 0; t < 40; t++) {
      hx = hash(k * 7.3 + t * 3.1 + 1) * WORLD;
      hy = hash(k * 11.7 + t * 5.9 + 2) * WORLD;
      if (!blockedAt(hx, hy, 14)) break;
    }
    list.push({
      series: entry.series, body: entry.body, trait,
      hx, hy, x: hx, y: hy, tx: hx, ty: hy, dir: 1,
      action: '', oneShot: false, built: null, busy: false, failed: false,
      collected: false, timer: hash(k + 9) * 3,
    });
  }
  return list;
}

function setAction(a, name, loop) {
  a.action = name;
  a.oneShot = !loop;
  a.built.state.setAnimation(0, name, loop);
}

async function ensureBuilt(a) {
  if (a.busy || a.built || a.failed) return;
  a.busy = true;
  try {
    a.built = await buildCoq(series[a.series], a.body, a.trait);
    a.action = '';
  } catch (e) {
    a.failed = true;
    console.warn('Could not build', a.series, a.body, a.trait, e);
  } finally {
    a.busy = false;
  }
}

function pickAction(a) {
  const r = Math.random();
  if (r < 0.45) {
    a.tx = clamp(a.hx + (Math.random() * 2 - 1) * 200, 60, WORLD - 60);
    a.ty = clamp(a.hy + (Math.random() * 2 - 1) * 200, 60, WORLD - 60);
    if (blockedAt(a.tx, a.ty, 10)) { setAction(a, 'Idle', true); a.timer = 1.5; return; }
    setAction(a, 'Walk', true);
    a.timer = 3 + Math.random() * 3;
  } else if (r < 0.7) {
    setAction(a, 'Idle', true); a.timer = 2 + Math.random() * 2;
  } else if (r < 0.82) {
    setAction(a, 'Peck', false); a.timer = 1.5;
  } else if (r < 0.94) {
    setAction(a, 'Hop', false); a.timer = 1.5;
  } else {
    setAction(a, 'Flap', true); a.timer = 1.5;
  }
}

function collect(a) {
  a.collected = true;
  setAction(a, 'Victory', false);
  const key = a.series + ':' + a.trait;
  if (found.has(key)) return;
  found.add(key);
  const name = prettyTrait(a.trait);
  if (a.series === player.series) {
    showToast(`Found ${name}. Now wearing it.`);
    equipTrait(a.trait);
  } else {
    showToast(`Found ${name} (${cap(a.series)} trait)`);
  }
}

async function equipTrait(trait) {
  player.trait = trait;
  const token = ++playerToken;
  try {
    const built = await buildCoq(series[player.series], player.body, trait);
    if (token !== playerToken) return;
    player.built = built;
    player.action = '';
  } catch (e) { console.warn(e); }
}
