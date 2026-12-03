// ---------- loop ----------
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  if (running) {
    update(dt);
    draw();
    drawPortrait();
    if (mapOpen) drawMap();
  } else {
    renderCards(dt);
    drawViewer(pv, dt);
  }
  requestAnimationFrame(frame);
}

// ---------- boot ----------
(async function boot() {
  resize();
  initUI();
  initMap();
  loadGame();
  try {
    setStatus('Loading every Chikn and Roostr skeleton…');
    await Promise.all([loadSeries('chikn'), loadSeries('roostr')]);
    totalTraits = series.chikn.traits.length + series.roostr.traits.length;

    // Interleave both series so the carousel alternates Chikn and Roostr.
    const cs = series.chikn.bodies, rs = series.roostr.bodies;
    for (let i = 0; i < Math.max(cs.length, rs.length); i++) {
      if (cs[i]) ALL.push({ series: 'chikn', body: cs[i] });
      if (rs[i]) ALL.push({ series: 'roostr', body: rs[i] });
    }

    pv.canvas = $('pv-canvas');
    Object.assign(pv, makeViewer(pv.canvas, 300, 300));
    buildCards();
    fillAnimations(ALL[0].series, 'Idle');
    $('start').disabled = true;
    setStatus(`${ALL.length} characters · ${totalTraits} traits. Pick one to preview it.`);
    await refreshPreview();
  } catch (err) {
    setStatus('Could not reach assets.chikn.farm. Check your connection and reload. (' + err.message + ')');
  }
  requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
})();
