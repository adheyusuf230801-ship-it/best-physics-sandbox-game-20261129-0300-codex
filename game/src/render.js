import { WIDTH, HEIGHT, PALETTE, FLOOR } from './config.js';

const TAU = Math.PI * 2;
export class Renderer {
  constructor(canvas) { this.ctx = canvas.getContext('2d'); }
  line(a, b, color, width = 1) {
    const c = this.ctx; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  circle(x, y, r, fill, stroke, width = 1) {
    const c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  label(text, x, y, color = '#789698', size = 10, align = 'left') {
    const c = this.ctx; c.font = `${size}px Arial, sans-serif`; c.fillStyle = color; c.textAlign = align; c.fillText(text, x, y);
  }
  background(w) {
    const c = this.ctx;
    const gradient = c.createLinearGradient(0, 0, 0, HEIGHT);
    gradient.addColorStop(0, '#34535e'); gradient.addColorStop(.7, '#284750'); gradient.addColorStop(1, '#152f39');
    c.fillStyle = gradient; c.fillRect(0, 0, WIDTH, HEIGHT);
    c.lineWidth = 1;
    for (let x = 0; x < WIDTH; x += 30) {
      this.line({ x, y: 0 }, { x, y: HEIGHT }, x % 120 === 0 ? '#b2d0c40a' : '#b2d0c404');
    }
    for (let y = 0; y < HEIGHT; y += 30) {
      this.line({ x: 0, y }, { x: WIDTH, y }, y % 120 === 0 ? '#b2d0c40a' : '#b2d0c404');
    }
    for (let x = 30; x < WIDTH; x += 60) for (let y = 30; y < FLOOR; y += 60) {
      this.circle(x, y, .75, '#88a8a51c');
    }
    // Glazed workshop bays: a dressed place, with hills beyond the work floor.
    for (const x of [48, 436, 824]) {
      c.save(); c.beginPath(); c.rect(x, 203, 328, 270); c.clip();
      const sky = c.createLinearGradient(0, 203, 0, 473);
      sky.addColorStop(0, '#507e8d'); sky.addColorStop(1, '#96b8ad');
      c.fillStyle = sky; c.fillRect(x, 203, 328, 270);
      this.circle(1030, 251, 33, '#f4dbad60');
      c.beginPath(); c.moveTo(x, 390);
      for (let px = x; px <= x + 340; px += 20) c.lineTo(px, 359 + Math.sin(px / 110) * 40 + Math.sin(px / 41) * 12);
      c.lineTo(x + 340, 473); c.lineTo(x, 473); c.closePath(); c.fillStyle = '#436e70'; c.fill();
      c.beginPath(); c.moveTo(x, 450);
      for (let px = x; px <= x + 340; px += 20) c.lineTo(px, 424 + Math.sin(px / 86) * 24);
      c.lineTo(x + 340, 473); c.lineTo(x, 473); c.closePath(); c.fillStyle = '#335859'; c.fill();
      c.restore(); c.strokeStyle = '#142f3b'; c.lineWidth = 10; c.strokeRect(x, 203, 328, 270);
      this.line({ x: x + 164, y: 206 }, { x: x + 164, y: 470 }, '#244652', 5);
      this.line({ x: x - 8, y: 480 }, { x: x + 337, y: 480 }, '#7e9a99', 7);
      for (const bx of [x - 2, x + 330]) for (const y of [203, 475]) this.circle(bx, y, 3, '#b0c1b3');
    }
    // Workshop wall seams and brass measuring ticks.
    this.line({ x: 20, y: 152 }, { x: 1180, y: 152 }, '#c5d8ce30');
    for (let x = 30; x <= 1170; x += 30) {
      this.line({ x, y: 164 }, { x, y: x % 120 === 30 ? 172 : 168 }, '#96b3ac25');
      if (x % 120 === 30) this.label(String(x - 30).padStart(3, '0'), x, 184, '#78969155', 8);
    }
    // Wall brackets add depth without relying on any bitmap assets.
    for (const x of [24, 1176]) {
      this.line({ x, y: 205 }, { x, y: 548 }, '#102a2f', 5);
      for (const y of [211, 542]) this.circle(x, y, 3, '#5b7372', '#122c31', 1);
    }
    if (w.mode === 'bridge') {
      const g = c.createLinearGradient(0, 540, 0, 700); g.addColorStop(0, '#152c31'); g.addColorStop(1, '#0d2027');
      c.fillStyle = g; c.fillRect(330, 542, 510, 158);
      c.setLineDash([3, 6]); this.line({ x: 351, y: 633 }, { x: 819, y: 633 }, '#63878355'); c.setLineDash([]);
      this.label('510 PX / THE GAP', 585, 657, '#d2e1d5', 16, 'center');
      this.label('↓', 585, 621, '#8eaaa3', 19, 'center');
      c.fillStyle = '#b5e7cc10'; c.fillRect(884, 473, 230, 68);
      this.label('CARGO ARRIVES HERE  →', 999, 494, '#d5ffe3', 15, 'center');
    }
    for (const box of w.platforms) {
      c.save();
      const g = c.createLinearGradient(0, box.y, 0, box.y + box.h);
      g.addColorStop(0, '#577376'); g.addColorStop(.1, '#3d5b62'); g.addColorStop(1, '#192f32');
      c.fillStyle = g; c.fillRect(box.x, box.y, box.w, box.h);
      c.beginPath(); c.rect(box.x, box.y, box.w, box.h); c.clip();
      for (let x = box.x - box.h; x < box.x + box.w + box.h; x += 25) {
        this.line({ x, y: box.y + 14 }, { x: x + box.h, y: box.y + box.h }, '#e2c58d16', 9);
      }
      c.fillStyle = '#b1a174'; c.fillRect(box.x, box.y, box.w, 4);
      c.fillStyle = '#162e31'; c.fillRect(box.x, box.y + 4, box.w, 8);
      for (let x = box.x + 15; x < box.x + box.w; x += 33) c.fillRect(x, box.y + 4, 14, 5);
      if (box.label) this.label(box.label, box.x + box.w / 2, box.y + 38, '#d4ded1', 16, 'center');
      c.restore();
      for (let x = box.x + 20; x < box.x + box.w; x += 70) this.circle(x, box.y + 20, 2, '#8d9a86');
      this.line({ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y }, '#d4c69188');
    }
    if (w.mode === 'tower') {
      this.rod({ x: 425, y: 580 }, { x: 425, y: 175 }, 'beam', 20);
      this.rod({ x: 425, y: 175 }, { x: 490, y: 175 }, 'beam', 20);
      this.rod({ x: 425, y: 250 }, { x: 490, y: 175 }, 'beam', 10);
      this.label('DEMOLITION ZONE', 785, FLOOR + 65, '#f3d29a', 17, 'center');
      c.setLineDash([6, 7]); this.line({ x: 630, y: FLOOR + 44 }, { x: 955, y: FLOOR + 44 }, '#b99d7055'); c.setLineDash([]);
    }
    if (w.mode === 'free') {
      this.label('TAKEOFF', 280, 636, '#d1e3d5', 16, 'center');
      this.label('LAND SOMETHING INTERESTING', 900, 636, '#d1e3d5', 16, 'center');
      this.label('↗', 280, 610, '#f3ac76', 23, 'center');
    }
    if (w.mode === 'orb') {
      this.circle(600, 435, 52, null, '#b7ffd65c', 2);
      this.label('ORB SECURE', 600, 519, '#dbffe3', 18, 'center');
    }
  }
  rod(a, b, type, width) {
    const c = this.ctx, dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
    c.save(); c.translate(a.x, a.y); c.rotate(Math.atan2(dy, dx));
    if (type === 'rope' || type === 'wrecking') {
      c.lineCap = 'round'; this.line({ x: 0, y: 2 }, { x: length, y: 2 }, '#10262b80', 7);
      this.line({ x: 0, y: 0 }, { x: length, y: 0 }, '#8e784f', 5);
      this.line({ x: 0, y: -1 }, { x: length, y: -1 }, '#dbc799', 2);
      for (let x = 3; x < length; x += 7) this.line({ x, y: -2 }, { x: x + 3, y: 2 }, '#715f43', 1);
    } else {
      c.fillStyle = '#0f242855'; c.fillRect(-2, -width / 2 + 4, length + 4, width + 3);
      const g = c.createLinearGradient(0, -width / 2, 0, width / 2);
      if (type === 'beam') { g.addColorStop(0, '#c0d5d7'); g.addColorStop(.32, '#8aa9b1'); g.addColorStop(.6, '#65838e'); g.addColorStop(1, '#9cb7bb'); }
      else { g.addColorStop(0, '#f2be7f'); g.addColorStop(.25, '#dca365'); g.addColorStop(1, '#a46b3f'); }
      c.fillStyle = g; c.fillRect(-2, -width / 2, length + 4, width);
      if (type === 'beam') {
        c.fillStyle = '#315461'; c.fillRect(0, -1, length, 3);
        for (let x = 9; x < length; x += 24) this.circle(x, 0, 2, '#dbe5de', '#34535e');
      } else {
        for (let j = 0; j < 3; j++) this.line({ x: 1, y: -width / 2 + 3 + j * 3 }, { x: length - 2, y: -width / 2 + 2 + j * 3 }, '#75492699', 1);
      }
      c.strokeStyle = '#e8d2a330'; c.lineWidth = 1; c.strokeRect(-2, -width / 2, length + 4, width);
    }
    c.restore();
  }
  polygon(points, fill, stroke) {
    const c = this.ctx; c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
    c.closePath(); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  part(w, part) {
    const c = this.ctx, points = part.points, p = points[0], type = part.type;
    if (type === 'plank' || type === 'beam' || type === 'rope' || type === 'wrecking') {
      for (const s of part.sticks) if (!s.broken && s.collide) this.rod(s.a, s.b, type, s.width);
      if (type === 'plank' || type === 'beam') for (const i of [0, points.length - 1]) {
        this.circle(points[i].x, points[i].y, type === 'beam' ? 3 : 2, '#586569', '#d8c19580');
      }
      if (type === 'wrecking') {
        const end = points.at(-1), g = c.createRadialGradient(end.x - 10, end.y - 12, 1, end.x, end.y, end.r);
        g.addColorStop(0, '#97b4b8'); g.addColorStop(.5, '#48656c'); g.addColorStop(1, '#1b333d');
        this.circle(end.x + 3, end.y + 5, end.r, '#0b202955'); this.circle(end.x, end.y, end.r, g, '#a2babb', 2);
        this.circle(end.x, end.y, 20, null, '#a9bcbd33', 1);
        this.label('TW', end.x, end.y + 4, '#b6c9c9', 10, 'center');
      }
    } else if (type === 'crate' || type === 'crown') {
      const broken = part.sticks.some(s => s.broken);
      if (!broken) {
        this.polygon(points.map(p => ({ x: p.x + 3, y: p.y + 5 })), '#11262b77');
        this.polygon(points, part.color || (type === 'crown' ? '#ffcf40' : '#ad723d'), '#e3af7060');
        c.save(); c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.closePath(); c.clip();
        const center = w.center(part), angle = Math.atan2(points[1].y - p.y, points[1].x - p.x);
        c.translate(center.x, center.y); c.rotate(angle);
        for (let y = -23; y < 25; y += 8) {
          c.fillStyle = part.color || (type === 'crown' ? '#ffdc55' : '#cf965b'); c.fillRect(-35, y, 70, 6);
          this.line({ x: -30, y: y + 2 }, { x: 30, y: y + 3 }, '#5e452c45', .6);
        }
        c.restore();
        for (const s of part.sticks.slice(0, 4)) this.rod(s.a, s.b, 'plank', 7);
        this.line(points[0], points[2], '#dda66a', 6); this.line(points[1], points[3], '#cc955b', 6);
        for (const point of points) this.circle(point.x, point.y, 2, '#655343');
        if (type === 'crown' || part.cargo) {
          const center = w.center(part);
          this.circle(center.x, center.y, part.cargo ? 19 : 17, part.cargo ? '#163e4c' : '#803e28', '#fff1aa', 2);
          this.label(type === 'crown' ? '♛' : '↑', center.x, center.y + 8, '#fff3b5', 26, 'center');
        }
      } else for (const s of part.sticks) if (!s.broken) this.rod(s.a, s.b, 'plank', 7);
    } else if (type === 'wheel') {
      const angle = Math.atan2(points[1].y - p.y, points[1].x - p.x);
      this.circle(p.x + 3, p.y + 5, p.r, '#10252b55'); this.circle(p.x, p.y, p.r, '#172d35', '#78999c', 2);
      this.circle(p.x, p.y, p.r - 6, '#37565d', '#0f2931', 3);
      for (let i = 0; i < 8; i++) {
        const a = angle + i * TAU / 8;
        this.line(p, { x: p.x + Math.cos(a) * (p.r - 9), y: p.y + Math.sin(a) * (p.r - 9) }, '#94b2b4', 3);
        this.line({ x: p.x + Math.cos(a) * (p.r - 2), y: p.y + Math.sin(a) * (p.r - 2) },
          { x: p.x + Math.cos(a + .04) * (p.r - 5), y: p.y + Math.sin(a + .04) * (p.r - 5) }, '#4a6870', 2);
      }
      this.circle(p.x, p.y, 8, '#d4b279', '#1c363c', 3); this.circle(p.x, p.y, 2, '#415d63');
    } else if (type === 'pin') {
      this.circle(p.x, p.y, 16, '#bd9b5520', '#c9a86755');
      this.circle(p.x, p.y, 8, '#d2ad6c', '#eed3a0', 2);
      this.line({ x: p.x - 4, y: p.y }, { x: p.x + 4, y: p.y }, '#6d6248', 2);
      this.line({ x: p.x, y: p.y - 4 }, { x: p.x, y: p.y + 4 }, '#6d6248', 2);
    } else {
      const color = PALETTE[type] || PALETTE.ball;
      if (type === 'orb') {
        const glow = c.createRadialGradient(p.x, p.y, 3, p.x, p.y, 55);
        glow.addColorStop(0, '#a8f0d044'); glow.addColorStop(1, '#a8f0d000'); this.circle(p.x, p.y, 55, glow);
      }
      const g = c.createRadialGradient(p.x - p.r * .3, p.y - p.r * .4, 1, p.x, p.y, p.r);
      g.addColorStop(0, type === 'bomb' ? '#69818a' : '#fff0c7'); g.addColorStop(.35, color); g.addColorStop(1, type === 'orb' ? '#4b9d8d' : type === 'bomb' ? '#1a3039' : '#ba593d');
      this.circle(p.x + 3, p.y + 5, p.r, '#10252b44'); this.circle(p.x, p.y, p.r, g, type === 'orb' ? '#c8ffe2' : '#e7bb9088', 1.5);
      if (type === 'ball') {
        c.beginPath(); c.ellipse(p.x, p.y, p.r * .5, p.r, -.3, 0, TAU); c.strokeStyle = '#963f2f88'; c.lineWidth = 2; c.stroke();
      } else if (type === 'bomb') {
        this.line({ x: p.x + 8, y: p.y - 16 }, { x: p.x + 15, y: p.y - 27 }, '#c6a674', 3);
        this.circle(p.x + 15, p.y - 27, 3, '#ffc06a');
        this.label('✹', p.x, p.y + 7, '#f6be7b', 22, 'center');
      } else if (type === 'orb') {
        this.circle(p.x - 5, p.y - 3, 2, '#1a645c'); this.circle(p.x + 5, p.y - 3, 2, '#1a645c');
        c.beginPath(); c.arc(p.x, p.y + 1, 7, .3, Math.PI - .3); c.strokeStyle = '#24665a'; c.lineWidth = 1.5; c.stroke();
      }
    }
    for (const [index, point] of points.entries()) if (point.fixed && type !== 'pin' && (index === 0 || index === points.length - 1)) {
      this.circle(point.x, point.y, 6, '#dfc88c', '#6a674b', 1.5);
      this.circle(point.x, point.y, 2, '#4a5c54');
    }
  }
  draw(w, tools) {
    const c = this.ctx; c.clearRect(0, 0, WIDTH, HEIGHT); this.background(w);
    c.lineCap = 'round'; c.lineJoin = 'round';
    // Streaks follow the actual Verlet velocity; fixed and sleeping parts stay crisp.
    for (const part of w.parts) {
      const indices = part.type === 'wrecking' ? [part.points.length - 1] : part.type === 'wheel' ? [0] : [0, part.points.length - 1];
      for (const index of new Set(indices)) {
        const p = part.points[index], vx = p.x - p.px, vy = p.y - p.py, speed = Math.hypot(vx, vy);
        if (p.fixed || p.sleeping || speed < 1.4) continue;
        const scale = Math.min(6, 60 / speed);
        this.line({ x: p.x - vx * scale, y: p.y - vy * scale }, p, '#eddbac38', Math.min(p.r, 9));
        this.line({ x: p.x - vx * scale, y: p.y - vy * scale - p.r - 4 },
          { x: p.x - vx * .8, y: p.y - vy * .8 - p.r - 4 }, '#fff1c586', 2);
      }
    }
    for (const s of w.sticks) if (!s.broken && (s.axle || s.strap)) this.rod(s.a, s.b, s.strap ? 'rope' : 'beam', s.strap ? 4 : 9);
    for (const part of w.parts) this.part(w, part);
    for (const s of w.sticks) if (s.weld && !s.broken) {
      this.circle(s.a.x, s.a.y, 5, '#d5c99b', '#465e5e', 1.5); this.circle(s.a.x, s.a.y, 1.4, '#556967');
    }
    for (const p of w.particles) {
      c.globalAlpha = p.life * .3; this.circle(p.x, p.y, 3 + (1 - p.life) * 8, p.color);
      c.globalAlpha = p.life; this.circle(p.x, p.y, 1.5 * p.life + .5, p.color);
    }
    c.globalAlpha = 1;
    for (const e of w.impacts) {
      c.globalAlpha = e.life * .85;
      this.circle(e.x, e.y, 9 + (1 - e.life) * 27 + e.strength * 8, null, '#ffe0a3', 2.5 * e.life);
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5, r = 16 + (1 - e.life) * 18;
        this.line({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r },
          { x: e.x + Math.cos(a) * (r + 10), y: e.y + Math.sin(a) * (r + 10) }, '#fff0c7', 2);
      }
    }
    c.globalAlpha = 1;
    if (tools.hover && ['grab', 'pin', 'delete'].includes(tools.selected)) {
      const p = tools.hover; this.circle(p.x, p.y, p.r + 7, null, tools.selected === 'delete' ? '#f49c7b' : '#d1e3ca', 1.5);
    }
    if (tools.start && tools.selected !== 'grab') {
      const a = tools.start, b = tools.pointer;
      c.save(); c.globalAlpha = .65; c.setLineDash([6, 6]);
      this.line(a, b, '#f8d8a2', 2); this.circle(a.x, a.y, 5, '#f8d8a2'); this.circle(b.x, b.y, 5, null, '#f8d8a2');
      c.setLineDash([]); c.globalAlpha = 1;
      this.label(`${tools.selected.toUpperCase()} / ${Math.round(Math.hypot(b.x - a.x, b.y - a.y))} PX`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 17, '#f8d8a2', 10, 'center'); c.restore();
    }
    if (w.drag) {
      const { p, x, y } = w.drag;
      c.setLineDash([4, 5]); this.line(p, { x, y }, '#f8d8a2', 1.5); c.setLineDash([]); this.circle(x, y, 9, null, '#f8d8a2');
      // Preview a ballistic arc from the grab spring's implied release velocity.
      const vx = (x - p.x) * .16 + p.x - p.px, vy = (y - p.y) * .16 + p.y - p.py;
      for (let i = 1; i < 15; i++) {
        const t = i * 3; this.circle(p.x + vx * t, p.y + vy * t + .5 * w.gravity / 3600 * t * t, 2, `rgba(248,216,162,${.65 - i * .035})`);
      }
    }
    if (w.wind) {
      const sign = Math.sign(w.wind), offset = w.frame % 120;
      for (let i = 0; i < 5; i++) {
        const x = 180 + i * 210 + sign * offset;
        this.line({ x, y: 240 + i * 38 }, { x: x + sign * 45, y: 240 + i * 38 }, '#b9ddd02c', 2);
      }
      this.label(`WIND ${w.wind < 0 ? '←' : '→'}`, 43, 211, '#acd1c0', 10);
    }
    if (w.gravity < 0) this.label('↑ REVERSE GRAVITY', 43, 231, '#f3b782', 10);
  }
}
