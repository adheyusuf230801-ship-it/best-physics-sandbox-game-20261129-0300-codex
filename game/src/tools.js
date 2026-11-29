import { TOOL_LIST, WIDTH, HEIGHT } from './config.js';

export class Tools {
  constructor(getWorld, onAction) {
    this.getWorld = getWorld; this.onAction = onAction; this.selected = 'grab';
    this.pointer = { x: 600, y: 300 }; this.start = null; this.hover = null; this.message = '';
  }
  select(tool) { this.message = ''; this.selected = tool; this.start = null; this.getWorld().drag = null; this.onAction('select'); }
  down(pos) {
    const w = this.getWorld(); this.pointer = pos;
    const p = w.nearest(pos.x, pos.y, 16), part = p && w.parts.find(part => part.id === p.part);
    if (this.selected === 'grab') {
      if (part?.type === 'bomb') { w.detonate(); this.onAction('boom'); }
      else if (p && !p.fixed) { w.wake(p); w.drag = { p, ...pos }; this.start = pos; }
    } else if (this.selected === 'delete') {
      this.message = part === w.target ? 'Keep the challenge target — reset to start over.' : '';
      w.remove(part); this.onAction('delete');
    }
    else if (this.selected === 'pin' && p) {
      w.wake(p); p.fixed = !p.fixed; p.px = p.x; p.py = p.y; this.onAction('pin');
    } else this.start = pos;
  }
  move(pos) {
    this.pointer = pos; const w = this.getWorld();
    this.hover = w.nearest(pos.x, pos.y, 15);
    if (w.drag) {
      if (w.paused) {
        const dx = pos.x - w.drag.p.x, dy = pos.y - w.drag.p.y;
        const part = w.parts.find(part => part.id === w.drag.p.part);
        for (const p of part.points) if (!p.fixed) { p.x += dx; p.px += dx; p.y += dy; p.py += dy; }
      }
      Object.assign(w.drag, pos);
    }
  }
  up(pos) {
    const w = this.getWorld();
    if (w.drag) { w.drag = null; this.start = null; return; }
    if (!this.start) return;
    const start = this.start; this.start = null;
    if (['grab', 'delete'].includes(this.selected)) return;
    if (w.parts.filter(p => p.counted).length >= 100) { this.message = 'Workshop full — delete or clear some parts'; return; }
    const dx = pos.x - start.x, dy = pos.y - start.y, distance = Math.hypot(dx, dy);
    const linear = ['plank', 'beam', 'rope', 'wrecking'].includes(this.selected);
    const options = linear && distance > 18 ? { length: Math.max(35, Math.min(350, distance)), angle: Math.atan2(dy, dx) } : {};
    const center = linear && !['rope', 'wrecking'].includes(this.selected) && distance > 18
      ? { x: (pos.x + start.x) / 2, y: (pos.y + start.y) / 2 } : start;
    const existing = [...w.points];
    const part = w.spawn(this.selected, center.x, center.y, options);
    // Keep the complete part visible even when a click or drag ends at a canvas edge.
    const minX = Math.min(...part.points.map(p => p.x - p.r));
    const maxX = Math.max(...part.points.map(p => p.x + p.r));
    const minY = Math.min(...part.points.map(p => p.y - p.r));
    const maxY = Math.max(...part.points.map(p => p.y + p.r));
    const shiftX = Math.max(0, 8 - minX) + Math.min(0, WIDTH - 8 - maxX);
    const shiftY = Math.max(0, 150 - minY) + Math.min(0, HEIGHT - 12 - maxY);
    for (const p of part.points) { p.x += shiftX; p.px += shiftX; p.y += shiftY; p.py += shiftY; }
    // Connect the two endpoints of structural parts to existing nearby endpoints.
    if (['plank', 'beam', 'rope'].includes(this.selected)) {
      for (const end of [part.points[0], part.points.at(-1)]) {
        let closest = null, dmin = 20;
        for (const p of existing) {
          const d = Math.hypot(p.x - end.x, p.y - end.y);
          if (d < dmin) { closest = p; dmin = d; }
        }
        if (closest) { end.x = end.px = closest.x; end.y = end.py = closest.y; w.weld(end, closest); }
      }
    }
    this.onAction('spawn');
  }
  cancel() { this.start = null; this.getWorld().drag = null; }
  key(key, event) {
    const t = TOOL_LIST.find(t => t[1].toLowerCase() === key);
    if (t) this.select(t[0]);
    else if (event.code === 'Space') this.onAction('pause');
    else if (key === 'r') this.onAction('reset');
    else if (key === 'c') this.onAction('clear');
    else if (key === 'm') this.onAction('mute');
    else if (key === 'b' || key === 'enter') { this.getWorld().detonate(); this.onAction('boom'); }
    else if (key === 'arrowleft') this.onAction('windLeft');
    else if (key === 'arrowright') this.onAction('windRight');
  }
}
