// ---------- input ----------
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Shift'].includes(e.key) && running) e.preventDefault();
  if (running) keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  if (running && !e.repeat && (e.key === 't' || e.key === 'T')) dayTime = (dayTime + 0.125) % 1;   // skip ahead 3 hours
  if (!running && e.key === 'Enter' && !$('start').disabled) startGame();
});
window.addEventListener('keyup', e => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
window.addEventListener('blur', () => keys.clear());

function touchToVec(e) {
  const dx = e.clientX - W / 2, dy = e.clientY - H / 2, d = Math.hypot(dx, dy);
  if (d < 30) return null;
  return { x: dx / d, y: dy / d };
}
canvas.addEventListener('pointerdown', e => { if (running) touchVec = touchToVec(e); });
canvas.addEventListener('pointermove', e => { if (running && e.buttons) touchVec = touchToVec(e); });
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
