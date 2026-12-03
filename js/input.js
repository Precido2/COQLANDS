// ---------- keyboard and touch input ----------
window.addEventListener('keydown', e => {
  const k = e.key;
  if (!running) {
    if (k === 'Enter' && !$('start').disabled) startGame();
    return;
  }
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Shift'].includes(k)) e.preventDefault();

  if (mapOpen) { if (k === 'm' || k === 'M' || k === 'Escape') closeMap(); return; }
  if ((k === 'm' || k === 'M') && !e.repeat && !dlg.open && !panelOpen) { openMap(); return; }
  if (k === 'Escape') { if (dlg.open) closeDialog(); else if (panelOpen) closePanel(); return; }
  if (dlg.open) {
    if (/^[1-9]$/.test(k)) dialogDigit(+k);
    else if (k === 'e' || k === 'E') closeDialog();
    return;
  }
  if (panelOpen) { if (k === 'p' || k === 'P') closePanel(); return; }

  keys.add(k.length === 1 ? k.toLowerCase() : k);
  if (!e.repeat && (k === 'e' || k === 'E')) interactNow();
  if (!e.repeat && (k === 'p' || k === 'P')) togglePanel();
  if (!e.repeat && (k === 't' || k === 'T')) setClock((dayTime + 0.125) % 1);   // skip ahead 3 hours
});
window.addEventListener('keyup', e => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
window.addEventListener('blur', () => keys.clear());

function touchToVec(e) {
  const dx = e.clientX - W / 2, dy = e.clientY - H / 2, d = Math.hypot(dx, dy);
  if (d < 30) return null;
  return { x: dx / d, y: dy / d };
}
canvas.addEventListener('pointerdown', e => { if (running && !inside) touchVec = touchToVec(e); });
canvas.addEventListener('pointermove', e => { if (running && !inside && e.buttons) touchVec = touchToVec(e); });
canvas.addEventListener('pointerup', () => { touchVec = null; });
canvas.addEventListener('pointercancel', () => { touchVec = null; });

$('body-prev').addEventListener('click', () => selectIndex(sel.idx - 1));
$('body-next').addEventListener('click', () => selectIndex(sel.idx + 1));
$('body-rand').addEventListener('click', () => selectIndex(randomEntryIndex()));
$('trait-prev').addEventListener('click', () => stepTrait(-1));
$('trait-next').addEventListener('click', () => stepTrait(1));
$('trait-rand').addEventListener('click', () => {
  const n = traitList(currentEntry()).length + 1;
  sel.traitIdx = Math.floor(Math.random() * n);
  refreshPreview();
});
$('anim').addEventListener('change', () => {
  if (pv.built) pv.built.state.setAnimation(0, $('anim').value, true);
});
$('start').addEventListener('click', startGame);
window.addEventListener('resize', () => { if (running) resize(); });
window.addEventListener('beforeunload', () => { if (running) saveGame(); });
