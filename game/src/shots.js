import { createWorld } from './world.js';
import { updateGoals } from './goals.js';

function advance(w, steps) {
  for (let i = 0; i < steps; i++) { w.step(); updateGoals(w); }
}
// These tableaux use only explicit coordinates, fixed step counts, and a fixed seed.
// The browser pauses them after construction; resuming continues the same simulation.
export function makeShot(number) {
  const w = createWorld(['bridge', 'tower', 'orb', 'free'][number - 1] || 'free', 20261129);
  if (number === 1) {
    const parts = [];
    for (let i = 0; i < 4; i++) parts.push(w.spawn('plank', 381 + i * 136, 519, { length: 144 }));
    w.weld(w.parts.find(p => p.type === 'pin').points[0], parts[0].points[0]);
    for (let i = 1; i < parts.length; i++) w.weld(parts[i - 1].points[6], parts[i].points[0]);
    w.weld(parts[3].points[6], w.parts.filter(p => p.type === 'pin')[1].points[0]);
    for (const x of [447, 583, 719]) {
      const rope = w.spawn('rope', x, 280, { length: 255 });
      const near = parts.flatMap(p => p.points).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      w.weld(rope.points.at(-1), near);
    }
    for (const p of w.target.points) { p.x += 365; p.px += 365; p.y -= 35; p.py -= 35; w.impulse(p, 215, 0); }
    advance(w, 32);
  } else if (number === 2) {
    const wreck = w.spawn('wrecking', 490, 175, { length: 355, angle: .70 });
    for (const p of wreck.points) if (!p.fixed) w.impulse(p, 660, 30);
    advance(w, 40);
  } else if (number === 3) {
    for (const x of [468, 732]) w.spawn('beam', x, 435, { angle: Math.PI / 2, length: 230, fixed: true });
    w.spawn('beam', 600, 310, { length: 302, fixed: true });
    w.spawn('plank', 525, 283, { length: 165, angle: -.24, fixed: true });
    w.spawn('plank', 681, 283, { length: 165, angle: .24, fixed: true });
    // Let the real goal clock and its seeded storm run; no invented progress value.
    advance(w, 480);
    for (let i = 0; i < 8; i++) {
      const part = w.spawn(i % 3 === 0 ? 'plank' : 'crate', 390 + i * 58, 164 + (i % 3) * 26,
        { size: 32, length: 78, angle: w.rng.range(-1, 1), counted: false, debris: true });
      for (const point of part.points) w.impulse(point, 40 - i * 10, 210 + i * 8);
    }
    advance(w, 17);
  } else {
    const chassis = w.spawn('beam', 596, 345, { length: 210, angle: -.19 });
    for (const x of [520, 680]) {
      const wheel = w.spawn('wheel', x, 385 - (x - 520) * .19, { radius: 39 });
      for (const i of x === 520 ? [0, 2] : [4, 6]) {
        w.stick(wheel.points[0], chassis.points[i], { collide: false, breakRatio: 20, axle: true });
      }
    }
    const cargo = w.spawn('crate', 587, 299, { size: 46, color: '#ffb538', cargo: true });
    for (const [corner, mount] of [[3, 2], [2, 4]]) {
      w.stick(cargo.points[corner], chassis.points[mount], { collide: false, breakRatio: 20, strap: true });
    }
    w.spawn('plank', 277, 533, { length: 230, angle: -.4, fixed: true });
    w.spawn('plank', 893, 533, { length: 230, angle: .4, fixed: true });
    for (const p of w.points) if (!p.fixed) w.impulse(p, 300, -225);
    advance(w, 14);
    w.effect(360, 520, 26, '#dfb77e');
  }
  w.paused = true; w.shot = number; return w;
}
