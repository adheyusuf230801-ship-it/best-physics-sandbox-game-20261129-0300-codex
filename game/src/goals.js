export const GOALS = {
  free: { title: 'Free Play', subtitle: 'A little engineering. A lot of consequences.', budget: '∞', hint: 'Drag to build • nearby endpoints snap together • Space to run / pause' },
  bridge: { title: 'Bridge the Gap', subtitle: 'Build a crossing. Deliver the golden crate to the far ledge.', budget: 12, hint: 'Build while paused. Snap planks to the brass anchors, then drag the cargo across.' },
  tower: { title: 'Topple the Tower', subtitle: 'Bring the golden crown down from its very tall pedestal.', budget: 5, hint: 'Try a swinging wrecking ball, a well-placed bomb, or a flying steel beam.' },
  orb: { title: 'Protect the Orb', subtitle: 'Keep the green orb on its pedestal through 15 seconds of falling debris.', budget: 10, hint: 'Build a shelter while paused. The storm starts when you press Run.' }
};
export function updateGoals(w) {
  if (w.goal.won || w.goal.failed || w.mode === 'free') return;
  if (!w.target || !w.parts.includes(w.target)) { w.goal.failed = true; return; }
  const c = w.center(w.target);
  if (w.mode === 'bridge') {
    const speed = w.target.points.reduce((n, p) => n + Math.hypot(p.x - p.px, p.y - p.py), 0) / 4;
    w.goal.rest = c.x > 880 && c.y > 480 && c.y < 530 && speed < .8 ? (w.goal.rest || 0) + 1 : 0;
    w.goal.progress = Math.min(1, Math.max(0, (c.x - 200) / 700));
    if (w.goal.rest > 90) w.goal.won = true;
    if (c.y > 655) w.goal.failed = true;
  } else if (w.mode === 'tower') {
    w.goal.progress = Math.min(1, Math.max(0, (c.y - w.goal.origin.y) / 200));
    if (c.y > w.goal.origin.y + 190 || Math.abs(c.x - w.goal.origin.x) > 180) w.goal.won = true;
  } else {
    w.goal.safeFrames++;
    if (w.goal.safeFrames % 48 === 0 && w.goal.safeFrames < 810) {
      const part = w.spawn(w.rng.next() > .4 ? 'crate' : 'plank', w.rng.range(420, 780), 45,
        { counted: false, size: 28, length: 85, angle: w.rng.range(-1, 1), debris: true });
      for (const p of part.points) w.impulse(p, w.rng.range(-40, 40), 70);
    }
    w.goal.progress = w.goal.safeFrames / 900;
    if (c.y > 475 || c.x < 505 || c.x > 695) w.goal.failed = true;
    else if (w.goal.safeFrames >= 900) w.goal.won = true;
  }
}
