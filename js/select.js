// ---------- character select ----------
function makeViewer(cv, cssW, cssH) {
  cv.width = cssW * DPR; cv.height = cssH * DPR;
  const c = cv.getContext('2d');
  return { canvas: cv, ctx: c, renderer: new spine.SkeletonRenderer(c), built: null };
}

function drawViewer(v, dt) {
  if (!v.built) return;
  const b = v.built;
  b.state.update(dt);
  b.state.apply(b.skeleton);
  b.skeleton.updateWorldTransform(spine.Physics.update);
  const c = v.ctx, cw = v.canvas.width, ch = v.canvas.height;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cw, ch);
  const s = ch * 0.8 / COQ_H;
  c.setTransform(s, 0, 0, -s, cw / 2, ch * 0.9);
  v.renderer.draw(b.skeleton);
}

function currentEntry() { return ALL[sel.idx]; }
function traitList(e) { return series[e.series].traits; }
function currentTrait() {
  const e = currentEntry();
  return sel.traitIdx === 0 ? null : traitList(e)[sel.traitIdx - 1];
}

function updateLabels() {
  const e = currentEntry(), t = currentTrait();
  $('pv-name').textContent = `${cap(e.series)} · ${e.body}`;
  $('pv-trait').textContent = t ? prettyTrait(t) : 'No trait';
  $('pv-trait-count').textContent = sel.traitIdx
    ? `${sel.traitIdx} of ${traitList(e).length}`
    : `${traitList(e).length} traits to find`;
  $('pv-body-count').textContent = `${sel.idx + 1} of ${ALL.length}`;
}

function fillAnimations(seriesName, keep) {
  const select = $('anim');
  const names = series[seriesName].animations;
  select.innerHTML = '';
  for (const n of names) {
    const o = document.createElement('option');
    o.value = n; o.textContent = n;
    select.appendChild(o);
  }
  select.value = names.includes(keep) ? keep : 'Idle';
}

async function refreshPreview() {
  const token = ++previewToken;
  updateLabels();
  const e = currentEntry();
  $('start').disabled = true;
  try {
    const built = await buildCoq(series[e.series], e.body, currentTrait());
    if (token !== previewToken) return;
    pv.built = built;
    pv.built.state.setAnimation(0, $('anim').value, true);
    $('start').disabled = false;
    $('select-status').textContent = '';
  } catch (err) {
    if (token === previewToken) $('select-status').textContent = 'Could not load this character: ' + err.message;
  }
}

function markCards() {
  cards.forEach(c => c.el.classList.toggle('sel', c.i === sel.idx));
}

function selectIndex(i) {
  sel.idx = (i + ALL.length) % ALL.length;
  sel.traitIdx = 0;
  markCards();
  fillAnimations(ALL[sel.idx].series, $('anim').value);
  refreshPreview();
}

function stepTrait(d) {
  const n = traitList(currentEntry()).length + 1;
  sel.traitIdx = (sel.traitIdx + d + n) % n;
  refreshPreview();
}

async function loadCard(card) {
  if (card.built || card.loading || card.failed) return;
  card.loading = true;
  try {
    const b = await buildCoq(series[card.entry.series], card.entry.body, null);
    card.built = b;
  } catch (e) {
    card.failed = true;
    card.built = null;
    console.warn('Card failed', card.entry, e);
  } finally {
    card.loading = false;
  }
}

function buildCards() {
  const grid = $('list');
  grid.innerHTML = '';
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      const card = cards.find(c => c.el === en.target);
      if (!card) continue;
      card.visible = en.isIntersecting;
      if (card.visible) loadCard(card);
    }
  }, { root: grid, rootMargin: '150px' });

  cards = ALL.map((entry, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'card';
    el.setAttribute('role', 'listitem');
    el.setAttribute('aria-label', `${cap(entry.series)} ${entry.body}`);
    const cv = document.createElement('canvas');
    cv.width = 150 * DPR; cv.height = 160 * DPR;
    const c = cv.getContext('2d');
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = entry.body;
    const ser = document.createElement('div');
    ser.className = 'series';
    ser.textContent = cap(entry.series);
    el.append(cv, name, ser);
    el.addEventListener('click', () => selectIndex(i));
    grid.appendChild(el);
    io.observe(el);
    return { i, entry, el, canvas: cv, ctx: c, renderer: new spine.SkeletonRenderer(c), built: null, visible: false, loading: false, failed: false };
  });
  markCards();
}

function renderCards(dt) {
  for (const card of cards) {
    if (!card.visible || !card.built || !card.built.state) continue;
    const b = card.built;
    b.state.update(dt);
    b.state.apply(b.skeleton);
    b.skeleton.updateWorldTransform(spine.Physics.update);
    const c = card.ctx, cw = card.canvas.width, ch = card.canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cw, ch);
    const s = ch * 0.8 / COQ_H;
    c.setTransform(s, 0, 0, -s, cw / 2, ch * 0.92);
    card.renderer.draw(b.skeleton);
  }
}

function randomEntryIndex() { return Math.floor(Math.random() * ALL.length); }

// ---------- start ----------
async function startGame() {
  if (running) return;
  const e = currentEntry(), trait = currentTrait();
  $('start').disabled = true;
  $('start').textContent = 'Loading…';
  try {
    const built = await buildCoq(series[e.series], e.body, trait);
    const sp = findFree(SPAWN.x, SPAWN.y);
    player = { x: sp.x, y: sp.y, dir: 1, series: e.series, body: e.body, trait, built, action: '', oneShot: false };
    camX = player.x; camY = player.y;
    npcs = makeNpcs();
    gameRenderer = new spine.SkeletonRenderer(ctx);
    resize();
    $('select').classList.add('hidden');
    canvas.classList.remove('hidden');
    $('hud').classList.remove('hidden');
    $('help').classList.remove('hidden');
    $('credit').classList.remove('hidden');
    running = true;
    showToast(econ.day > 1 ? `Welcome back. It is day ${econ.day}.` : 'Explore. Meet the coqs, find traits, build a fortune.');
  } catch (err) {
    $('start').disabled = false;
    $('start').textContent = 'Start journey';
    $('select-status').textContent = 'Could not start: ' + err.message;
  }
}
