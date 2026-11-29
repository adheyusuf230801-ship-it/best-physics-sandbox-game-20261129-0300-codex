import { Physics } from './physics.js';
import { FLOOR } from './config.js';

export class World extends Physics {
  constructor(seed = 42) {
    super(seed); this.parts = []; this.partsUsed = 0; this.partId = 1; this.mode = 'free';
    this.goal = { won: false, failed: false, progress: 0 }; this.paused = false;
  }
  platform(x, y, w, h, label = '') { this.platforms.push({ x, y, w, h, label }); }
  spawn(type, x, y, options = {}) {
    const part = { id: this.partId++, type, points: [], sticks: [], color: options.color, counted: options.counted !== false, ...options };
    const pt = (dx, dy, opt = {}) => {
      const p = this.point(x + dx, y + dy, { part: part.id, sleeping: !!options.sleeping, ...opt }); part.points.push(p); return p;
    };
    const stick = (a, b, opt = {}) => {
      const s = this.stick(a, b, opt); part.sticks.push(s); return s;
    };
    if (type === 'plank' || type === 'beam') {
      const length = options.length || 144, angle = options.angle || 0;
      for (let i = 0; i < 7; i++) {
        const d = (i / 6 - .5) * length;
        pt(Math.cos(angle) * d, Math.sin(angle) * d, { r: type === 'beam' ? 7 : 6, mass: type === 'beam' ? 2.4 : 1 });
      }
      for (let i = 1; i < 7; i++) stick(part.points[i - 1], part.points[i], { width: type === 'beam' ? 14 : 12, breakRatio: type === 'beam' ? 8 : 2.3 });
      for (let gap = 2; gap <= 6; gap++) for (let i = gap; i < 7; i++) {
        stick(part.points[i - gap], part.points[i], { collide: false, stiffness: type === 'beam' ? 1 : .88, breakRatio: type === 'beam' ? 8 : 2.3 });
      }
    } else if (type === 'crate' || type === 'crown') {
      const size = options.size || 48, r = 5;
      pt(-size / 2, -size / 2, { r }); pt(size / 2, -size / 2, { r });
      pt(size / 2, size / 2, { r }); pt(-size / 2, size / 2, { r });
      for (let i = 0; i < 4; i++) stick(part.points[i], part.points[(i + 1) % 4], { width: 9, breakRatio: 5 });
      stick(part.points[0], part.points[2], { collide: false, breakRatio: 5 });
      stick(part.points[1], part.points[3], { collide: false, breakRatio: 5 });
    } else if (type === 'rope' || type === 'wrecking') {
      const n = type === 'wrecking' ? 11 : 12, length = options.length || 170, angle = options.angle ?? Math.PI / 2;
      for (let i = 0; i < n; i++) {
        const end = i === n - 1 && type === 'wrecking';
        pt(Math.cos(angle) * i * length / (n - 1), Math.sin(angle) * i * length / (n - 1),
          { r: end ? 30 : 4, mass: end ? 24 : .5, fixed: i === 0 });
        if (i) stick(part.points[i - 1], part.points[i], { width: 4, stiffness: .96, breakRatio: 12 });
      }
    } else if (type === 'wheel') {
      const radius = options.radius || 32;
      const hub = pt(0, 0, { r: radius, mass: 4, bounce: .25, friction: .97 });
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        pt(Math.cos(a) * (radius - 5), Math.sin(a) * (radius - 5), { r: 3, mass: .15 });
        stick(hub, part.points[i + 1], { collide: false, breakRatio: 20 });
        if (i) stick(part.points[i], part.points[i + 1], { collide: false, breakRatio: 20 });
      }
      stick(part.points[1], part.points[8], { collide: false, breakRatio: 20 });
    } else if (type === 'pin') pt(0, 0, { r: 7, fixed: true });
    else pt(0, 0, { r: type === 'bomb' ? 19 : type === 'orb' ? 21 : options.radius || 25,
      mass: type === 'orb' ? 2 : 3, bounce: type === 'ball' ? .83 : .15 });
    if (options.fixed) for (const p of part.points) p.fixed = true;
    this.parts.push(part); if (part.counted) this.partsUsed++;
    return part;
  }
  center(part) {
    return { x: part.points.reduce((n, p) => n + p.x, 0) / part.points.length,
      y: part.points.reduce((n, p) => n + p.y, 0) / part.points.length };
  }
  nearest(x, y, radius = 45) {
    let best = null, distance = radius;
    for (const p of this.points) {
      const d = Math.hypot(p.x - x, p.y - y) - p.r;
      if (d < distance) { best = p; distance = d; }
    }
    return best;
  }
  weld(a, b) { return this.stick(a, b, { length: 0, width: 4, breakRatio: Infinity, collide: false, weld: true }); }
  remove(part) {
    if (!part || part === this.target || !this.parts.includes(part)) return false;
    const set = new Set(part.points);
    this.points = this.points.filter(p => !set.has(p));
    this.sticks = this.sticks.filter(s => !set.has(s.a) && !set.has(s.b));
    this.parts = this.parts.filter(p => p !== part); this.drag = null;
    if (part.counted) this.partsUsed = Math.max(0, this.partsUsed - 1);
    for (const p of this.points) for (const removed of set) p.joined.delete(removed.id);
    return true;
  }
  detonate() {
    for (const part of [...this.parts]) if (part.type === 'bomb') {
      const c = this.center(part); this.remove(part); this.burst(c.x, c.y, 1350, 260);
    }
  }
  clear() {
    for (const part of [...this.parts]) if (part.counted) this.remove(part);
    this.partsUsed = 0;
  }
}

export function createWorld(mode = 'free', seed = 42) {
  const w = new World(seed); w.mode = mode;
  if (mode === 'bridge') {
    w.platform(0, FLOOR - 50, 330, 170, 'DEPARTURE');
    w.platform(840, FLOOR - 50, 360, 170, 'DELIVERY BAY');
    w.target = w.spawn('crate', 200, FLOOR - 90, { counted: false, color: '#ffb538', size: 62, cargo: true });
    for (const x of [308, 862]) w.spawn('pin', x, FLOOR - 57, { counted: false });
  } else {
    w.platform(0, FLOOR, 1200, 130);
    if (mode === 'tower') {
      for (let row = 0; row < 7; row++) for (let col = 0; col < 3; col++) {
        w.spawn('crate', 725 + col * 57 + (row % 2 ? 4 : 0), FLOOR - 31 - row * 59, { counted: false, size: 48, sleeping: true });
      }
      w.target = w.spawn('crown', 786, FLOOR - 31 - 7 * 59, { counted: false, size: 49, sleeping: true });
      w.goal.origin = w.center(w.target);
    } else if (mode === 'orb') {
      w.platform(505, 459, 190, 133, 'ORB PEDESTAL');
      w.target = w.spawn('orb', 600, 437, { counted: false });
      w.goal.safeFrames = 0;
    } else {
      w.platform(45, 472, 180, 24, 'WORKBENCH');
      w.platform(960, 472, 195, 24, 'LANDING');
    }
  }
  return w;
}
