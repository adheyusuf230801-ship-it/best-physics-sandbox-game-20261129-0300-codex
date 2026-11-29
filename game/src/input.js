export function bindInput(canvas, handlers) {
  const position = event => {
    const r = canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) * 1200 / r.width, y: (event.clientY - r.top) * 700 / r.height };
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId); handlers.down(position(e), e);
  });
  canvas.addEventListener('pointermove', e => handlers.move(position(e), e));
  canvas.addEventListener('pointerup', e => handlers.up(position(e), e));
  canvas.addEventListener('pointercancel', () => handlers.cancel());
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement || e.repeat) return;
    if (['Space', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    handlers.key(e.key.toLowerCase(), e);
  });
}
