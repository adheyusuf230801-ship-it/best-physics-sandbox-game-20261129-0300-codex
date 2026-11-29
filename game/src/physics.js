import { DT, GRAVITY, FLOOR, WIDTH, ITERATIONS } from './config.js';
import { Random } from './random.js';

export class Physics {
  constructor(seed = 1) {
    this.rng = new Random(seed); this.points = []; this.sticks = []; this.platforms = [];
    this.gravity = GRAVITY; this.wind = 0; this.frame = 0; this.nextId = 1;
    this.events = []; this.particles = []; this.impacts = []; this.drag = null;
  }
  point(x, y, options = {}) {
    const p = { id: this.nextId++, x, y, px: x, py: y, r: 6, mass: 1, fixed: false,
      bounce: .1, friction: .72, part: 0, joined: new Set(), ...options };
    this.points.push(p); return p;
  }
  stick(a, b, options = {}) {
    const s = { a, b, length: Math.hypot(b.x - a.x, b.y - a.y), stiffness: 1,
      breakRatio: 3.2, broken: false, collide: true, width: 8, ...options };
    if (s.weld) { a.joined.add(b.id); b.joined.add(a.id); }
    this.sticks.push(s); return s;
  }
  // Prebuilt stacks sleep until contact. Waking always affects the whole rigid part.
  wake(p) {
    if (!p.sleeping) return;
    for (const q of this.points) if (q.part === p.part) q.sleeping = false;
  }
  impulse(p, x, y) { if (!p.fixed) { this.wake(p); p.px -= x * DT; p.py -= y * DT; } }
  burst(x, y, power = 600, radius = 180) {
    for (const p of this.points) {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
      if (d < radius && d > .01) this.impulse(p, dx / d * power * (1 - d / radius), dy / d * power * (1 - d / radius) - 100);
    }
    this.effect(x, y, 30, '#ffc57a'); this.events.push({ type: 'snap', x, y, strength: 1 });
  }
  effect(x, y, count, color = '#c9a47c') {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2), v = this.rng.range(.5, 4.5);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 1, color });
    }
  }
  // Feedback persists for fixed simulation ticks, including when a tableau is paused.
  impact(p, x, y, speed) {
    if (speed < 3.5 || this.frame - (p.lastImpact ?? -20) < 8 || this.events.length >= 12) return;
    p.lastImpact = this.frame;
    const strength = Math.min(1, speed / 12);
    this.events.push({ type: 'thud', x, y, strength });
    this.impacts.push({ x, y, strength, life: 1 });
    this.effect(x, y, 5 + Math.floor(strength * 6), '#f6ce94');
  }
  contact(p, nx, ny, depth, bounce = p.bounce) {
    const vx = p.x - p.px, vy = p.y - p.py;
    p.x += nx * depth; p.y += ny * depth;
    const vn = vx * nx + vy * ny;
    if (vn < 0) {
      const tx = vx - vn * nx, ty = vy - vn * ny;
      p.px = p.x - tx * p.friction + vn * nx * bounce;
      p.py = p.y - ty * p.friction + vn * ny * bounce;
      this.impact(p, p.x - nx * p.r, p.y - ny * p.r, -vn);
    }
  }
  terrain(p) {
    if (p.fixed || p.sleeping) return;
    if (p.x < p.r) this.contact(p, 1, 0, p.r - p.x);
    if (p.x > WIDTH - p.r) this.contact(p, -1, 0, p.x - WIDTH + p.r);
    if (p.y < 25 + p.r) this.contact(p, 0, 1, 25 + p.r - p.y);
    for (const box of this.platforms) {
      const qx = Math.max(box.x, Math.min(box.x + box.w, p.x));
      const qy = Math.max(box.y, Math.min(box.y + box.h, p.y));
      const dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy);
      if (d > 0 && d < p.r) this.contact(p, dx / d, dy / d, p.r - d);
      else if (d === 0) {
        const faces = [ [p.x - box.x, -1, 0], [box.x + box.w - p.x, 1, 0], [p.y - box.y, 0, -1], [box.y + box.h - p.y, 0, 1] ];
        faces.sort((a, b) => a[0] - b[0]); this.contact(p, faces[0][1], faces[0][2], faces[0][0] + p.r);
      }
    }
    // A deep catch floor keeps fallen objects finite even inside the bridge chasm.
    if (p.y > FLOOR + 145 - p.r) this.contact(p, 0, -1, p.y - FLOOR - 145 + p.r);
  }
  solveStick(s) {
    if (s.broken) return;
    const { a, b } = s, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .0001;
    if (d > s.length * s.breakRatio) {
      s.broken = true; this.events.push({ type: 'snap', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: .6 }); return;
    }
    const wa = (a.fixed || a.sleeping) ? 0 : 1 / a.mass, wb = (b.fixed || b.sleeping) ? 0 : 1 / b.mass, sum = wa + wb;
    if (!sum) return;
    const f = (d - s.length) / d * s.stiffness;
    a.x += dx * f * wa / sum; a.y += dy * f * wa / sum;
    b.x -= dx * f * wb / sum; b.y -= dy * f * wb / sum;
  }
  circles(a, b) {
    if (a.part === b.part || a.joined.has(b.id) || ((a.fixed || a.sleeping) && (b.fixed || b.sleeping))) return;
    const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
    if (Math.abs(dx) >= min || Math.abs(dy) >= min) return;
    const d = Math.hypot(dx, dy);
    if (d >= min) return;
    if (Math.hypot(a.x - a.px, a.y - a.py) + Math.hypot(b.x - b.px, b.y - b.py) > .4) {
      this.wake(a); this.wake(b);
    }
    const nx = d > .001 ? dx / d : 1, ny = d > .001 ? dy / d : 0;
    const wa = (a.fixed || a.sleeping) ? 0 : 1 / a.mass, wb = (b.fixed || b.sleeping) ? 0 : 1 / b.mass, sum = wa + wb;
    if (!sum) return;
    const va = (a.x - a.px) * nx + (a.y - a.py) * ny;
    const vb = (b.x - b.px) * nx + (b.y - b.py) * ny;
    const da = (min - d) * wa / sum, db = (min - d) * wb / sum;
    a.x -= nx * da; a.y -= ny * da; a.px -= nx * da; a.py -= ny * da;
    b.x += nx * db; b.y += ny * db; b.px += nx * db; b.py += ny * db;
    if (va > vb) {
      this.impact(a, a.x + nx * a.r, a.y + ny * a.r, va - vb);
      const j = (va - vb) * (1 + Math.max(a.bounce, b.bounce)) / sum;
      if (!a.fixed && !a.sleeping) { a.px += nx * j * wa; a.py += ny * j * wa; }
      if (!b.fixed && !b.sleeping) { b.px -= nx * j * wb; b.py -= ny * j * wb; }
    }
  }
  segment(p, s) {
    if (s.broken || !s.collide || p.fixed || p.part === s.a.part || p.part === s.b.part) return;
    const a = s.a, b = s.b, dx = b.x - a.x, dy = b.y - a.y;
    if (p.joined.has(a.id) || p.joined.has(b.id)) return;
    const padding = p.r + s.width / 2;
    if (p.x < Math.min(a.x, b.x) - padding || p.x > Math.max(a.x, b.x) + padding ||
        p.y < Math.min(a.y, b.y) - padding || p.y > Math.max(a.y, b.y) + padding) return;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    const ox = p.x - a.x - t * dx, oy = p.y - a.y - t * dy, d = Math.hypot(ox, oy), min = p.r + s.width / 2;
    if (d >= min || d < .001) return;
    const moving = Math.hypot(p.x - p.px, p.y - p.py) + Math.hypot(a.x - a.px, a.y - a.py) + Math.hypot(b.x - b.px, b.y - b.py);
    if (moving > .4) { this.wake(p); this.wake(a); this.wake(b); }
    if (p.sleeping) return;
    const nx = ox / d, ny = oy / d, wp = 1 / p.mass;
    const wa = (a.fixed || a.sleeping) ? 0 : (1 - t) / a.mass, wb = (b.fixed || b.sleeping) ? 0 : t / b.mass, sum = wp + wa + wb;
    const delta = min - d;
    const vx = p.x - p.px - ((a.x - a.px) * (1 - t) + (b.x - b.px) * t);
    const vy = p.y - p.py - ((a.y - a.py) * (1 - t) + (b.y - b.py) * t);
    const dp = delta * wp / sum, da = delta * wa / sum, db = delta * wb / sum;
    p.x += nx * dp; p.y += ny * dp; p.px += nx * dp; p.py += ny * dp;
    a.x -= nx * da; a.y -= ny * da; a.px -= nx * da; a.py -= ny * da;
    b.x -= nx * db; b.y -= ny * db; b.px -= nx * db; b.py -= ny * db;
    const vn = vx * nx + vy * ny;
    if (vn < 0) {
      const j = -vn * (1 + p.bounce) / sum;
      const tx = vx - vn * nx, ty = vy - vn * ny;
      p.px -= nx * j * wp; p.py -= ny * j * wp;
      p.px += tx * .08 * wp / sum; p.py += ty * .08 * wp / sum;
      if (!a.fixed && !a.sleeping) { a.px += nx * j * wa; a.py += ny * j * wa; }
      if (!b.fixed && !b.sleeping) { b.px += nx * j * wb; b.py += ny * j * wb; }
      this.impact(p, p.x - nx * p.r, p.y - ny * p.r, -vn);
    }
  }
  step() {
    this.frame++; this.events = [];
    for (const p of this.points) {
      if (p.fixed || p.sleeping) { p.px = p.x; p.py = p.y; continue; }
      const vx = (p.x - p.px) * .995, vy = (p.y - p.py) * .995;
      p.px = p.x; p.py = p.y;
      p.x += vx + this.wind * DT * DT; p.y += vy + this.gravity * DT * DT;
    }
    for (let k = 0; k < ITERATIONS; k++) {
      for (const s of this.sticks) this.solveStick(s);
      for (let i = 0; i < this.points.length; i++) {
        const p = this.points[i];
        for (let j = i + 1; j < this.points.length; j++) this.circles(p, this.points[j]);
        for (const s of this.sticks) this.segment(p, s);
        this.terrain(p);
      }
      for (const s of this.sticks) if (s.weld) this.solveStick(s);
      if (this.drag && !this.drag.p.fixed) {
        const { p, x, y } = this.drag;
        p.x += (x - p.x) * .35; p.y += (y - p.y) * .35;
      }
    }
    for (const p of this.particles) { p.x += p.vx; p.y += p.vy; p.vy += .07; p.life -= .025; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const ring of this.impacts) ring.life -= 1 / 16;
    this.impacts = this.impacts.filter(ring => ring.life > 0);
  }
  state() {
    return JSON.stringify({ frame: this.frame, rng: this.rng.state, gravity: this.gravity, wind: this.wind,
      points: this.points.map(p => [p.id, p.x, p.y, p.px, p.py, p.fixed, !!p.sleeping]), broken: this.sticks.map(s => s.broken) });
  }
}
