import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Physics } from '../game/src/physics.js';
import { createWorld } from '../game/src/world.js';
import { makeShot } from '../game/src/shots.js';
import { updateGoals } from '../game/src/goals.js';
import { Tools } from '../game/src/tools.js';
import { Renderer } from '../game/src/render.js';
import { TOOL_LIST, WIDTH, HEIGHT } from '../game/src/config.js';
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

function run(seed) {
  const w = createWorld('tower', seed);
  assert.ok(w instanceof Physics);
  const ball = w.spawn('wrecking', 470, 120, { length: 360, angle: .7 });
  for (const p of ball.points) if (!p.fixed) w.impulse(p, 700, 0);
  for (let i = 0; i < 4; i++) {
    const part = w.spawn('ball', w.rng.range(580, 900), w.rng.range(80, 250));
    w.impulse(part.points[0], 120, 40);
  }
  const trace = createHash('sha256');
  for (let i = 0; i < 600; i++) {
    w.step(); updateGoals(w);
    for (const p of w.points) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), 'finite positions');
    trace.update(w.state());
  }
  return { hash: trace.digest('hex'), state: Buffer.from(w.state()) };
}
const a = run(20261129), b = run(20261129);
assert.equal(a.hash, b.hash, '600-step state traces must match byte for byte');
assert.ok(a.state.equals(b.state), 'final state bytes must match');
const untouched = createWorld('tower', 42);
const initialCrown = untouched.center(untouched.target);
for (let i = 0; i < 600; i++) { untouched.step(); updateGoals(untouched); }
assert.deepEqual(untouched.center(untouched.target), initialCrown, 'undisturbed tower stays upright');
assert.equal(untouched.goal.won, false, 'tower challenge cannot win itself');
const tower = makeShot(2);
const blocks = tower.parts.filter(p => p.type === 'crate' || p.type === 'crown');
const positions = blocks.map(p => tower.center(p));
for (let i = 0; i < 180; i++) { tower.step(); updateGoals(tower); }
const moved = blocks.filter((p, i) => Math.hypot(tower.center(p).x - positions[i].x, tower.center(p).y - positions[i].y) > 20).length;
assert.ok(moved >= 3, `tower collapse must move multiple blocks; moved ${moved}`);
for (const number of [1, 2, 3, 4]) assert.equal(makeShot(number).state(), makeShot(number).state(), `shot ${number} is deterministic`);
console.log(`PASS: 600 steps × 2, byte-identical SHA-256 ${a.hash}`);
console.log(`PASS: tower collapse moved ${moved}/${blocks.length} blocks; all four shot states reproduce exactly.`);

// Showcase contracts: the four paused scenes must tell four different motion stories.
const shots = [1, 2, 3, 4].map(makeShot);
const movingPoints = w => w.points.filter(p => !p.fixed && !p.sleeping && Math.hypot(p.x - p.px, p.y - p.py) > .5);
for (const [index, w] of shots.entries()) {
  assert.equal(w.paused, true, 'capture cannot advance with wall-clock time');
  assert.ok(movingPoints(w).length >= [25, 60, 30, 20][index], `shot ${index + 1} must contain moving construction`);
  assert.ok(w.parts.some(p => p.counted), 'each shot shows parts the toolbar can build');
  assert.ok(w.impacts.length > 0 && w.particles.length > 0, 'force feedback survives at the frozen frame');
  assert.equal(w.goal.failed, false, 'showcases cannot start at a failed goal');
  const replica = makeShot(index + 1);
  assert.deepEqual(w.goal, replica.goal, 'goal state reproduces with fixed steps');
  assert.deepEqual(w.impacts, replica.impacts, 'impact rings reproduce exactly');
  assert.deepEqual(w.particles, replica.particles, 'dust reproduces exactly');
}
const [bridgeShot, towerShot, orbShot, flightShot] = shots;
const cargo = bridgeShot.center(bridgeShot.target);
assert.ok(bridgeShot.target.cargo && cargo.x > 500 && cargo.x < 740 && cargo.y < 535, 'bright cargo is mid-crossing above the chasm');
const deck = bridgeShot.parts.filter(p => p.type === 'plank');
assert.equal(deck.length, 4);
assert.ok(deck.some(p => bridgeShot.center(p).y > 540), 'loaded bridge visibly sags below its anchors');
assert.equal(bridgeShot.parts.filter(p => p.type === 'rope').length, 3, 'bridge retains its suspension ropes');
assert.ok(bridgeShot.goal.progress > .4 && bridgeShot.goal.progress < .8 && !bridgeShot.goal.won);
const wreckingBall = towerShot.parts.find(p => p.type === 'wrecking').points.at(-1);
assert.ok(wreckingBall.x > 680 && wreckingBall.x < 850 && wreckingBall.y > 350, 'ball is swinging through the demolished tower');
assert.equal(towerShot.parts.some(p => p.type === 'bomb'), false, 'collapse is caused by the visible ball');
assert.ok(towerShot.parts.filter(p => p.type === 'crate' && !p.points[0].sleeping).length >= 18, 'multiple tower courses are falling');
assert.ok(towerShot.center(towerShot.target).y > towerShot.goal.origin.y + 50, 'distinct crown is visibly descending');
for (let i = 0; i < 180; i++) { towerShot.step(); updateGoals(towerShot); }
assert.equal(towerShot.goal.won, true, 'continuing the demolition completes its goal');
const rain = orbShot.parts.filter(p => p.debris && orbShot.center(p).y < 330 && p.points.some(p => p.y - p.py > 1));
assert.ok(rain.length >= 5, 'debris is visibly raining onto the roof');
assert.equal(orbShot.goal.safeFrames, orbShot.frame, 'shelter progress comes from actual goal ticks');
assert.equal(orbShot.goal.safeFrames, 497);
assert.deepEqual(orbShot.center(orbShot.target), { x: 600, y: 438 }, 'orb stays on the pedestal');
assert.equal(orbShot.parts.filter(p => p.type === 'beam').length, 3, 'shelter has a roof and two posts');
for (let i = orbShot.frame; i < 900; i++) { orbShot.step(); updateGoals(orbShot); }
assert.equal(orbShot.goal.won, true, 'the displayed shelter really survives the full storm');
const wheels = flightShot.parts.filter(p => p.type === 'wheel');
assert.equal(wheels.length, 2);
for (const wheel of wheels) assert.ok(wheel.points[0].y + wheel.points[0].r < 455, 'both wheels clear the ramps and floor');
assert.equal(flightShot.parts.filter(p => p.type === 'plank' && p.fixed).length, 2, 'takeoff and landing ramps remain in view');
assert.equal(flightShot.sticks.filter(s => s.axle).length, 4, 'both hubs have triangulated, visible axles');
assert.equal(flightShot.sticks.filter(s => s.strap).length, 2, 'cargo is mechanically strapped to the chassis');
assert.ok(flightShot.parts.find(p => p.cargo), 'flight shows the result of carrying a built payload');

// Collision feedback is immediate, rate-limited per point, and expires in fixed ticks.
const impactWorld = new Physics(7);
const impactPoint = impactWorld.point(200, 200, { py: 185 });
impactWorld.contact(impactPoint, 0, -1, 1);
assert.equal(impactWorld.impacts.length, 1);
impactWorld.impact(impactPoint, 200, 200, 15);
assert.equal(impactWorld.impacts.length, 1, 'solver iterations cannot flood the effect queue');
impactPoint.fixed = true;
for (let i = 0; i < 16; i++) impactWorld.step();
assert.equal(impactWorld.impacts.length, 0, 'rings do not linger indefinitely');
const collisionWorld = new Physics(8);
const ca = collisionWorld.point(200, 200, { part: 1, px: 190, r: 12 });
const cb = collisionWorld.point(220, 200, { part: 2, r: 12 });
collisionWorld.circles(ca, cb);
assert.equal(collisionWorld.impacts.length, 1, 'hard circle collisions also produce feedback');

// A delivered crate can complete the challenge at its true resting height.
const delivery = createWorld('bridge', 42);
for (const p of delivery.target.points) { p.x += 750; p.px += 750; }
for (let i = 0; i < 200; i++) { delivery.step(); updateGoals(delivery); }
assert.equal(delivery.goal.won, true, 'crate can settle and win on the far ledge');
const lostOrb = createWorld('orb', 42);
for (const p of lostOrb.target.points) { p.x = p.px = 800; }
updateGoals(lostOrb);
assert.equal(lostOrb.goal.failed, true, 'orb leaving its pedestal fails the goal');

console.log('PASS: all four motion tableaux, collision feedback lifetime, bridge delivery, tower win, and full 15-second orb survival.');

// Exercise the public tools without a browser or a running frame scheduler.
for (const [type] of TOOL_LIST.filter(t => !['grab', 'delete'].includes(t[0]))) {
  const w = createWorld('free', 42), tools = new Tools(() => w, () => {});
  tools.select(type); tools.down({ x: 1, y: 1 }); tools.up({ x: 1, y: 1 });
  const part = w.parts.at(-1);
  assert.equal(part.type, type, `${type} tool creates the requested part`);
  for (const p of part.points) assert.ok(p.x - p.r >= 8 - 1e-9 && p.x + p.r <= WIDTH - 8 + 1e-9 && p.y - p.r >= 150 - 1e-9 && p.y + p.r <= HEIGHT - 12 + 1e-9, `${type} spawns wholly in the usable workshop`);
  const id = part.id;
  assert.equal(w.partsUsed, 1);
  w.remove(part);
  assert.equal(w.partsUsed, 0, 'deletion returns the part budget');
  assert.ok(!w.points.some(p => p.part === id), 'deleted part leaves no orphan physics points');
}
const editWorld = createWorld('bridge', 42);
const protectedTarget = editWorld.target;
assert.equal(editWorld.remove(protectedTarget), false, 'challenge targets cannot be erased');
assert.ok(editWorld.parts.includes(protectedTarget));
const movable = editWorld.spawn('crate', 400, 300);
editWorld.paused = true;
const editTools = new Tools(() => editWorld, () => {});
const corner = { x: movable.points[0].x, y: movable.points[0].y };
editTools.down(corner); editTools.move({ x: corner.x + 50, y: corner.y + 30 }); editTools.up({ x: corner.x + 50, y: corner.y + 30 });
assert.deepEqual(editWorld.center(movable), { x: 450, y: 330 }, 'paused grab actually moves the part');
for (const p of movable.points) assert.ok(p.x === p.px && p.y === p.py, 'paused repositioning adds no launch impulse');
const other = editWorld.spawn('plank', 450, 400);
editWorld.weld(movable.points[0], other.points[0]);
const removedIds = other.points.map(p => p.id);
editWorld.remove(other);
for (const p of editWorld.points) for (const id of removedIds) assert.equal(p.joined.has(id), false, 'removal cleans endpoint adjacency');
editWorld.clear();
assert.equal(editWorld.partsUsed, 0);
assert.ok(editWorld.parts.includes(protectedTarget), 'clear preserves the challenge target');

// Canvas API smoke check: no NaN drawing coordinates or unbalanced save/restore.
let draws = 0, stack = 0;
const context = new Proxy({}, {
  get(target, key) {
    if (key in target) return target[key];
    if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
    return (...args) => {
      for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a), `finite canvas coordinate in ${key}`);
      if (key === 'save') stack++;
      if (key === 'restore') assert.ok(--stack >= 0, 'balanced canvas restore');
      draws++;
    };
  },
  set(target, key, value) {
    if (key === 'globalAlpha') assert.ok(value >= 0 && value <= 1, 'valid feedback opacity');
    target[key] = value; return true;
  }
});
const renderer = new Renderer({ getContext: () => context });
for (const number of [1, 2, 3, 4]) {
  renderer.draw(makeShot(number), { selected: 'grab', hover: null, start: null });
  assert.equal(stack, 0, 'each shot restores all canvas transforms and clips');
}
assert.ok(draws > 1000, 'all dressed scenes pass through their actual rendering code');

// Every entry-point and source-module reference resolves to a regular file under game/.
const gameRoot = realpathSync(fileURLToPath(new URL('../game/', import.meta.url)));
function localReference(file, specifier) {
  if (specifier.startsWith('data:')) return;
  assert.ok(!/^(?:[a-z]+:|\/\/)/i.test(specifier), `external reference: ${specifier}`);
  const path = resolve(specifier.startsWith('/') ? gameRoot : dirname(file), specifier.replace(/^\//, '').split(/[?#]/)[0]);
  const real = realpathSync(path), rel = relative(gameRoot, real);
  assert.ok(!rel.startsWith('..') && !isAbsolute(rel), `reference escapes game/: ${specifier}`);
  assert.ok(readFileSync(real).length > 0, `reference is a nonempty regular file: ${specifier}`);
}
const htmlPath = resolve(gameRoot, 'index.html'), html = readFileSync(htmlPath, 'utf8');
for (const match of html.matchAll(/<(?:script|link|img|source|video|audio|iframe)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/g)) localReference(htmlPath, match[1]);
for (const file of readdirSync(resolve(gameRoot, 'src')).filter(f => f.endsWith('.js'))) {
  const full = resolve(gameRoot, 'src', file), source = readFileSync(full, 'utf8');
  for (const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g)) localReference(full, match[1]);
}
console.log('PASS: every build tool, safe edge spawning, paused grab, protected targets, clean removal, and four renderer smoke checks.');
console.log('PASS: index.html and all module imports reference only files under game/.');
