// DOM screens over the live canvas: title/mission select, help, pause,
// results and crash. Buttons report through data-action (main delegates).
import { MISSIONS, gradeFor } from './config.js';
import { fmtTime } from './random.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function titleHtml(best) {
  const cards = MISSIONS.map((m, i) => {
    const b = best[m.id];
    return `<button class="mission-card" data-action="mission" data-i="${i}">
      <h2>${['🌅', '💨', '🏮'][i]} ${m.name}</h2>
      <div class="sub">${m.sub}</div>
      <p>${m.brief}</p>
      <div class="meta">◎ ${m.rings} rings · ⛽ tank ${m.startFuel} · par ${fmtTime(m.timePar)}</div>
      <div class="best">${b ? `★ best grade ${b.grade} · ${b.score} pts · ${fmtTime(b.time)}` : 'not flown yet — press ' + (i + 1)}</div>
    </button>`;
  }).join('');
  return `<div class="overlay">
    <div class="title-card">
      <div class="game-title"><span class="lamp">🏮</span> LANTERN POST</div>
      <div class="tagline">THREAD THE RINGS · LAND THE MAIL</div>
      <div class="twist">Your tank always drains — only a glowing ring refills it. The route <b>is</b> the fuel.</div>
    </div>
    <div class="missions">${cards}</div>
    <div class="controls-bar"><b>←→ / A D</b> bank &nbsp; <b>↑↓</b> climb / dive &nbsp; <b>W / S</b> throttle
      &nbsp; <b>Space</b> drop parcel &nbsp; <b>P</b> pause &nbsp; <b>H</b> help &nbsp; <b>M</b> mute
      &nbsp;·&nbsp; drag to steer, wheel = throttle</div>
  </div>`;
}

export function helpHtml() {
  return `<div class="overlay"><div class="card help-card">
    <h2>✈ HOW TO FLY THE POST</h2>
    <div class="help-grid">
      <div><b>← → or A / D</b> bank left / right (banking turns you)</div>
      <div><b>↑ / ↓</b> climb / dive — climbing bleeds speed</div>
      <div><b>W / S</b> throttle up / down (Shift / Ctrl too)</div>
      <div><b>Space</b> drop a parcel on an orange village circle (+70)</div>
      <div><b>P / Esc</b> pause &nbsp; <b>R</b> retry &nbsp; <b>M</b> mute</div>
    </div>
    <p>⛽ <b>Fuel always drains.</b> Thread the gold ring to refill +24.
       Miss it and you must come around on fumes. Too slow = <b>stall</b>:
       nose drops, you sink. Scraping sea or island costs hull.</p>
    <p>After the last ring, line up on the strip, slow to ~70 kt,
       sink gently, and grease it for the big landing bonus.</p>
    <div class="btn-row"><button class="big" data-action="close-help" id="close-help">BACK TO FLYING</button></div>
  </div></div>`;
}

export function pauseHtml() {
  return `<div class="overlay"><div class="card pause-card">
    <h2>⏸ PAUSED</h2>
    <p>The mail waits. The tank, mercifully, does not drain.</p>
    <div class="btn-row">
      <button class="big" data-action="resume">RESUME</button>
      <button class="big alt" data-action="retry">RESTART ROUTE</button>
      <button class="big alt" data-action="title">MISSION SELECT</button>
    </div>
  </div></div>`;
}

export function resultsHtml(s) {
  const grade = gradeFor(s.score, s.mission);
  const stars = grade === 'S' ? '★★★' : grade === 'A' ? '★★☆' : grade === 'B' ? '★☆☆' : '☆☆☆';
  return `<div class="overlay"><div class="card end-card">
    <h2 class="end-title">📬 MAIL DELIVERED!</h2>
    <div class="grade">${grade}</div>
    <div style="font-size:34px;color:#e8960c;font-weight:900">${stars}</div>
    <p>${s.mission.name} complete — landing: <b>${esc(s.landing.grade)}</b>
       (${Math.abs(Math.round(s.landing.sink * 197))} fpm sink).</p>
    <div class="stats">
      <div class="stat"><div class="v">${s.score}</div><div class="k">SCORE</div></div>
      <div class="stat"><div class="v">${fmtTime(s.time)}</div><div class="k">TIME · PAR ${fmtTime(s.mission.timePar)}</div></div>
      <div class="stat"><div class="v">${s.ringsDone}/${s.mission.rings}</div><div class="k">RINGS</div></div>
      <div class="stat"><div class="v">${Math.round(s.hull)}%</div><div class="k">HULL LEFT</div></div>
      <div class="stat"><div class="v">${s.parcelsHit}</div><div class="k">PARCELS</div></div>
    </div>
    <div class="btn-row">
      <button class="big" data-action="retry" id="retry-duel">FLY IT AGAIN (R)</button>
      <button class="big alt" data-action="title">MISSION SELECT</button>
    </div>
  </div></div>`;
}

export function crashHtml(s) {
  return `<div class="overlay"><div class="card end-card">
    <h2 class="end-title">💥 DOWN IN THE ARCHIPELAGO</h2>
    <p>${esc(s.crashReason)}</p>
    <div class="stats">
      <div class="stat"><div class="v">${s.ringsDone}/${s.mission.rings}</div><div class="k">RINGS THREADED</div></div>
      <div class="stat"><div class="v">${fmtTime(s.time)}</div><div class="k">AIRBORNE</div></div>
      <div class="stat"><div class="v">${s.score}</div><div class="k">SCORE</div></div>
    </div>
    <p>Tip: rings are fuel. If the tank runs dry, glide — a ring still refills a dead engine.</p>
    <div class="btn-row">
      <button class="big" data-action="retry" id="retry-duel">RETRY ROUTE (R)</button>
      <button class="big alt" data-action="title">MISSION SELECT</button>
    </div>
  </div></div>`;
}
