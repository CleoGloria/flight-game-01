// App shell: screens, fixed-step flight loop, events -> sound/particles,
// best-grade persistence, screenshot staging.
import { MISSIONS, gradeFor } from './config.js';
import { createFlight, step, drainEvents, nextRing } from './physics.js';
import { autopilotInput } from './autopilot.js';
import { drawScene, spawnBurst } from './scene.js';
import { drawPlane } from './plane-art.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { initAudio, engineSound, sfx, toggleMute } from './audio.js';
import { titleHtml, helpHtml, pauseHtml, resultsHtml, crashHtml } from './screens.js';
import { stageCover, stageTitleDemo, stageDusk, stageWon } from './shots.js';
import { seedFromUrl } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const ui = document.getElementById('ui');
const toast = document.getElementById('toast');
const params = new URLSearchParams(location.search);
const seed = seedFromUrl(location.search);
const shot = params.get('shot');

let W = 0, H = 0;
function resize() {
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

const BEST_KEY = 'lantern-post-best';
const loadBest = () => { try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch { return {}; } };
let best = loadBest();

let screen = 'title';           // title | flying | paused | help | end
let helpReturn = 'title';
let missionIndex = 0;
let state = createFlight(MISSIONS[0], seed);
let endTimer = 0, shake = 0, dropQueued = false;

function show(html) { ui.innerHTML = html; }
function showTitle() {
  screen = 'title';
  state = createFlight(MISSIONS[0], seed);
  if (shot === 'title') stageTitleDemo(state);
  show(titleHtml(best));
}
function startMission(i) {
  missionIndex = i;
  state = createFlight(MISSIONS[i], seed);
  screen = 'flying'; endTimer = 0;
  show('');
  initAudio(); sfx.click();
}
function endFlight() {
  screen = 'end';
  if (state.phase === 'landed') {
    const grade = gradeFor(state.score, state.mission);
    const prev = best[state.mission.id];
    if (!prev || state.score > prev.score) {
      best[state.mission.id] = { grade, score: state.score, time: Math.round(state.time) };
      try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* private mode */ }
    }
    show(resultsHtml(state));
  } else {
    show(crashHtml(state));
  }
}
function flashToast(msg) {
  toast.textContent = msg; toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 1400);
}

function onAction(action) {
  initAudio();
  if (action.startsWith('mission')) {
    if (screen === 'title' || screen === 'end') startMission(Number(action.slice(7)));
    return;
  }
  switch (action) {
    case 'pause':
      if (screen === 'flying') { screen = 'paused'; show(pauseHtml()); }
      else if (screen === 'paused') { screen = 'flying'; show(''); }
      break;
    case 'help':
      if (screen === 'flying' || screen === 'title' || screen === 'paused') {
        helpReturn = screen === 'paused' ? 'paused' : screen;
        screen = 'help'; show(helpHtml());
      } else if (screen === 'help') closeHelp();
      break;
    case 'mute': flashToast(toggleMute() ? '🔇 muted' : '🔊 sound on'); break;
    case 'retry':
      if (screen === 'flying' || screen === 'paused' || screen === 'end') startMission(missionIndex);
      break;
    case 'drop': if (screen === 'flying') dropQueued = true; break;
    case 'confirm':
      if (screen === 'title') startMission(0);
      else if (screen === 'end') startMission(missionIndex);
      break;
    case 'throttleUp': if (screen === 'flying') state.throttle = Math.min(1, state.throttle + 0.07); break;
    case 'throttleDown': if (screen === 'flying') state.throttle = Math.max(0, state.throttle - 0.07); break;
  }
}
function closeHelp() {
  screen = helpReturn;
  show(screen === 'title' ? titleHtml(best) : screen === 'paused' ? pauseHtml() : '');
}
const input = createInput(onAction);
input.bindPointer(canvas);

ui.addEventListener('click', e => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  initAudio();
  const a = btn.dataset.action;
  if (a === 'mission') startMission(Number(btn.dataset.i));
  else if (a === 'close-help') closeHelp();
  else if (a === 'resume') { screen = 'flying'; show(''); }
  else if (a === 'retry') startMission(missionIndex);
  else if (a === 'title') showTitle();
});

function handleEvents() {
  for (const ev of drainEvents(state)) {
    if (ev.type === 'ring') {
      const ring = state.world.rings[ev.done - 1];
      if (ring) spawnBurst(ring.x, ring.z, ring.alt, '#ffd94d', 60);
      sfx.ring();
    } else if (ev.type === 'ringMiss') sfx.miss();
    else if (ev.type === 'drop') sfx.drop();
    else if (ev.type === 'parcelHit') { sfx.parcel(); spawnBurst(state.x, state.z, state.alt - 20, '#ff8c1e', 30); }
    else if (ev.type === 'parcelMiss') sfx.miss();
    else if (ev.type === 'scrape') { sfx.scrape(); shake = 0.55; spawnBurst(state.x, state.z, state.alt, '#ff9a8a', 26); }
    else if (ev.type === 'dry') sfx.dry();
    else if (ev.type === 'crashed') { sfx.crash(); shake = 1.1; spawnBurst(state.x, state.z, state.alt, '#ff6b57', 90); endTimer = 1.15; }
    else if (ev.type === 'landed') { sfx.landed(); spawnBurst(state.x, state.z, state.alt + 8, '#46dc78', 70); endTimer = 1.25; }
  }
}

// screenshot staging
if (shot === 'cover') { state = createFlight(MISSIONS[0], seed); stageCover(state); screen = 'flying'; show(''); }
else if (shot === 'dusk') { missionIndex = 2; state = createFlight(MISSIONS[2], seed); stageDusk(state); screen = 'flying'; show(''); }
else if (shot === 'won') { state = createFlight(MISSIONS[0], seed); stageWon(state); screen = 'end'; show(resultsHtml(state)); }
else showTitle();

let last = performance.now(), acc = 0, clock = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  clock += dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 1.6);

  if (!shot) {
    acc += dt;
    const h = 1 / 60;
    while (acc >= h) {
      acc -= h;
      if (screen === 'title') {
        step(state, autopilotInput(state), h);
        drainEvents(state);
        if (state.phase !== 'flying') state = createFlight(MISSIONS[0], seed);
      } else if (screen === 'flying') {
        const inp = input.poll();
        inp.drop = dropQueued; dropQueued = false;
        step(state, inp, h);
        handleEvents();
        if (state.phase !== 'flying' && endTimer <= 0) endTimer = 0.01;
      }
    }
    if (endTimer > 0 && screen === 'flying') {
      endTimer -= dt;
      // roll-out / settle while the result card is on its way
      state.speed = Math.max(0, state.speed - dt * (state.phase === 'landed' ? 9 : 26));
      if (state.phase === 'crashed') state.bank += dt * 0.7;
      if (endTimer <= 0) endFlight();
    }
  }

  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 16, (Math.random() - 0.5) * shake * 12);
  drawScene(ctx, W, H, state, clock, dt, { labels: screen === 'flying' || screen === 'paused' });
  if (state.phase !== 'crashed' || screen !== 'end') drawPlane(ctx, W, H, state, clock);
  ctx.restore();
  if (screen === 'flying' || screen === 'paused' || shot === 'cover' || shot === 'dusk')
    drawHud(ctx, W, H, state, clock, { coverHeader: shot === 'cover' });
  engineSound(state.throttle, state.speed, screen === 'flying' && state.phase === 'flying');
}
requestAnimationFrame(frame);

// test hooks (also handy for curious pilots in the console)
window.__lantern = {
  get state() { return state; },
  get screen() { return screen; },
  startMission, showTitle,
  nextRing: () => nextRing(state),
};
