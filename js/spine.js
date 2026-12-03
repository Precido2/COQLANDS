// ---------- Spine loading ----------
async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Could not load ' + url);
  return r.text();
}

async function loadSeries(name) {
  if (series[name]) return series[name];
  const [atlasText, jsonText] = await Promise.all([
    fetchText(`${BASE}${name}/${name}.atlas`),
    fetchText(`${BASE}${name}/${name}.json`),
  ]);
  const atlas = new spine.TextureAtlas(atlasText);
  const data = new spine.SkeletonJson(new spine.AtlasAttachmentLoader(atlas)).readSkeletonData(jsonText);
  const bodies = [], traits = [];
  for (const s of data.skins) {
    if (s.name.startsWith('trait/')) traits.push(s.name.slice(6));
    else if (s.name !== 'default') bodies.push(s.name);
  }
  series[name] = {
    name, data, bodies, traits,
    animations: data.animations.map(a => a.name),
    animData: new spine.AnimationStateData(data),
    textures: new Map(),
  };
  return series[name];
}

function ensurePage(s, page) {
  if (!s.textures.has(page)) {
    s.textures.set(page, new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { page.setTexture(new spine.CanvasTexture(img)); resolve(); };
      img.onerror = () => reject(new Error('texture ' + page.name));
      img.src = `${BASE}${s.name}/${page.name}`;
    }));
  }
  return s.textures.get(page);
}

async function buildCoq(s, body, traitName) {
  const skin = new spine.Skin('coq');
  const bodySkin = s.data.findSkin(body);
  if (bodySkin) skin.addSkin(bodySkin);
  if (traitName) {
    const t = s.data.findSkin('trait/' + traitName);
    if (t) skin.addSkin(t);
  }
  for (const [special, base] of Object.entries(HIDES)) {
    const sSlot = s.data.findSlot(special), bSlot = s.data.findSlot(base);
    if (sSlot && bSlot && skin.getAttachment(sSlot.index, special)) skin.removeAttachment(bSlot.index, base);
  }
  const pages = new Set();
  for (const e of skin.getAttachments()) if (e.attachment.region) pages.add(e.attachment.region.page);
  await Promise.all([...pages].map(p => ensurePage(s, p)));

  const skeleton = new spine.Skeleton(s.data);
  skeleton.setSkin(skin);
  skeleton.setSlotsToSetupPose();
  const state = new spine.AnimationState(s.animData);
  state.setAnimation(0, 'Idle', true);
  return { skeleton, state };
}
