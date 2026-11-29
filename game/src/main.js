import { DT, TOOL_LIST } from './config.js';
import { createWorld } from './world.js';
import { makeShot } from './shots.js';
import { GOALS, updateGoals } from './goals.js';
import { Renderer } from './render.js';
import { Tools } from './tools.js';
import { bindInput } from './input.js';
import { Audio } from './audio.js';

const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const shotNumber = Math.max(0, Math.min(4, Number(query.get('shot')) || 0));
let w = shotNumber ? makeShot(shotNumber) : makeShot(4);
if (!shotNumber) delete w.shot;
const canvas = $('canvas'), renderer = new Renderer(canvas), audio = new Audio();
let bannerShown = false, dismissed = false, accumulator = 0, lastTime = 0;
let firstFrameDrawn = false;
const tools = new Tools(() => w, action);
const toolHelp = {
  grab: 'Drag a part to move or throw it. Click a bomb to detonate all bombs.',
  plank: 'Click for a wood plank, or drag to set its length and angle. Nearby ends snap together.',
  beam: 'Steel is heavier and stronger. Drag between two points to build a beam.',
  ball: 'Click to drop a very bouncy ball. Grab it and give it a throw.',
  crate: 'Click to place a wooden crate. Stack them, shelter them, topple them.',
  wheel: 'Click to place a rolling wheel with a hub and eight spokes.',
  rope: 'Drag from an anchor to the rope’s end. The first point is pinned in place.',
  pin: 'Click a part’s point to pin or unpin it. Click empty space for a brass anchor.',
  wrecking: 'Drag from the suspension point to the heavy ball. Grab the ball to start a swing.',
  bomb: 'Click to place a bomb. Press B, Enter, or Detonate to trigger a radial blast.',
  delete: 'Click a part to remove it. Clear removes all your placed parts.'
};
for (const [id, key, icon, name] of TOOL_LIST) {
  const button = document.createElement('button'); button.className = 'tool'; button.dataset.tool = id;
  button.title = `${name} (${key}) — ${toolHelp[id]}`;
  button.setAttribute('aria-label', `${name} (${key})`);
  button.innerHTML = `<kbd>${key}</kbd><span class="icon">${icon}</span><span class="name">${name}</span>`;
  button.addEventListener('click', () => tools.select(id)); $('toolbar').append(button);
}
function action(name) {
  audio.unlock();
  if (name === 'pause') { w.paused = !w.paused; accumulator = 0; }
  else if (name === 'reset') reset(w.mode, true);
  else if (name === 'clear') { w.clear(); tools.cancel(); }
  else if (name === 'mute') audio.muted = !audio.muted;
  else if (name === 'windLeft') w.wind = w.wind === -400 ? 0 : -400;
  else if (name === 'windRight') w.wind = w.wind === 400 ? 0 : 400;
  else if (name === 'gravity') w.gravity *= -1;
  else if (name === 'spawn') audio.play('spawn');
  else if (name === 'boom') audio.play('snap');
  syncUI();
}
function reset(mode, same = false) {
  const shot = same && w.shot;
  w = shot ? makeShot(shot) : mode === 'free' ? makeShot(4) : createWorld(mode, 42);
  if (!shot) delete w.shot;
  w.paused = true; accumulator = 0; bannerShown = false; dismissed = false; tools.cancel(); syncUI();
}
function syncUI() {
  const goal = GOALS[w.mode];
  $('goal-title').textContent = w.shot === 4 ? 'Built to Fly' : goal.title;
  $('goal-subtitle').textContent = w.shot === 4 ? 'Steel chassis. Working axles. Strapped cargo. Space to continue.' : goal.subtitle;
  $('mission-label').textContent = `EXPERIMENT NO. ${String(['free', 'bridge', 'tower', 'orb'].indexOf(w.mode)).padStart(2, '0')}${w.shot ? ' / SHOWCASE' : ''}`;
  $('parts').textContent = w.partsUsed; $('budget').textContent = `/ ${goal.budget}`;
  $('parts').style.color = w.partsUsed > goal.budget ? '#f4a16c' : '';
  $('progress').style.width = `${Math.min(100, (w.goal.progress || 0) * 100)}%`;
  $('goal-time').textContent = w.goal.won ? 'GOAL COMPLETE' : w.goal.failed ? 'RESET TO RETRY' : w.mode === 'orb' ? `${((w.goal.safeFrames || 0) / 60).toFixed(1)} / 15.0 SEC SAFE` : w.mode === 'bridge' ? `CARGO ${Math.round(w.goal.progress * 100)}% ACROSS` : w.mode === 'tower' ? `CROWN ${Math.round(w.goal.progress * 100)}% DOWN` : w.shot === 4 ? 'AIRBORNE / 2 AXLES' : 'MAKE • BREAK • REPEAT';
  $('hint').textContent = goal.hint;
  $('pause').textContent = w.paused ? '▶ Run' : 'Ⅱ Pause';
  $('run-state').textContent = w.paused ? (w.shot ? 'MOTION STUDY / SPACE TO CONTINUE' : 'BUILD MODE') : 'SIMULATION LIVE';
  $('sim-status').textContent = w.paused ? (w.shot ? `FROZEN AT FRAME ${String(w.frame).padStart(3, '0')}` : 'WORKSHOP READY') : '60 HZ / VERLET ENGINE';
  $('sound').textContent = audio.muted ? '♫ Muted' : '♫ Sound on';
  $('sound').setAttribute('aria-pressed', String(audio.muted));
  $('gravity').textContent = `${w.gravity > 0 ? '↓' : '↑'} Gravity`;
  $('wind-left').style.borderColor = w.wind < 0 ? '#b5e7cc' : '';
  $('wind-right').style.borderColor = w.wind > 0 ? '#b5e7cc' : '';
  document.querySelectorAll('[data-tool]').forEach(b => {
    const active = b.dataset.tool === tools.selected; b.classList.toggle('active', active); b.setAttribute('aria-pressed', active);
  });
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === w.mode));
  $('toast').textContent = tools.message || toolHelp[tools.selected];
  if ((w.goal.won || w.goal.failed) && !dismissed) {
    $('banner').style.display = 'block';
    $('banner-tag').textContent = w.goal.won ? 'A FINE PIECE OF ENGINEERING' : 'BACK TO THE DRAWING BOARD';
    $('banner-title').textContent = w.goal.won ? 'Beautifully done.' : w.mode === 'orb' ? 'The orb took a tumble.' : 'Cargo overboard.';
    $('banner-copy').textContent = w.goal.won ? `Goal complete with ${w.partsUsed} parts. ${w.partsUsed <= goal.budget ? 'Within the workshop target. Excellent work.' : 'Try a leaner design for an extra challenge.'}` : 'Every collapse teaches you something. Reset and try a new construction.';
    if (!bannerShown && w.goal.won) audio.play('win'); bannerShown = true;
  } else $('banner').style.display = 'none';
}
for (const [id, name] of Object.entries({ pause: 'pause', reset: 'reset', clear: 'clear', sound: 'mute', 'wind-left': 'windLeft', 'wind-right': 'windRight', gravity: 'gravity' })) {
  $(id).addEventListener('click', () => action(name));
}
$('detonate').addEventListener('click', () => { w.detonate(); action('boom'); });
$('retry').addEventListener('click', () => action('reset'));
$('dismiss').addEventListener('click', () => { dismissed = true; syncUI(); });
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => reset(b.dataset.mode)));
bindInput(canvas, {
  down: p => { audio.unlock(); tools.down(p); syncUI(); }, move: p => tools.move(p),
  up: p => { tools.up(p); syncUI(); }, cancel: () => tools.cancel(), key: (key, e) => tools.key(key, e)
});
// Elapsed display time only schedules fixed steps. Simulation code never reads a clock.
function loop(time) {
  if (!lastTime) lastTime = time;
  if (!w.paused) {
    accumulator += Math.min(.1, (time - lastTime) / 1000);
    while (accumulator >= DT) { w.step(); updateGoals(w); audio.events(w); accumulator -= DT; }
  } else accumulator = 0;
  lastTime = time; renderer.draw(w, tools); syncUI();
  if (!firstFrameDrawn) { window.__shotReady = true; firstFrameDrawn = true; }
  requestAnimationFrame(loop);
}
syncUI(); requestAnimationFrame(loop);
// A read-only diagnostic for browser play-tests. No clock-dependent state is exposed to the sim.
window.tumbleworks = { get world() { return w; }, get tools() { return tools; } };
