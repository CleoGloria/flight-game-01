// Pure flight model — no DOM, no canvas. Node tests fly this directly,
// including a bot autopilot that must finish mission 1 and land.
import { PLANE } from './config.js';
import { buildWorld, terrainHeight, stripLocal } from './world.js';
import { clamp, angDiff } from './random.js';

export function createFlight(mission, seed) {
  const world = buildWorld(mission, seed);
  return {
    mission, seed, world,
    x: 0, z: -260, alt: PLANE.startAlt, heading: 0,
    speed: PLANE.startSpeed, vy: 0, pitch: 0, bank: 0,
    throttle: 0.62, fuel: mission.startFuel, hull: PLANE.hullMax,
    ringsDone: 0, parcels: PLANE.parcels, parcelsHit: 0, dropped: [],
    time: 0, phase: 'flying', // flying | landed | crashed
    stall: false, engineOut: false, windX: 0, windZ: 0, gust: 0,
    scrapeCooldown: 0, ringFlash: 0, message: '', messageT: 0,
    landing: null, crashReason: '', score: 0, events: [],
    prevRingSide: null,
  };
}

export const nextRing = s => s.world.rings[s.ringsDone] || null;
export const headingDeg = s => ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
export const speedKt = s => Math.round(s.speed * 1.944);
export const altFt = s => Math.round(s.alt * 3.281);

function emit(s, type, data = {}) { s.events.push({ type, ...data }); }
export function drainEvents(s) { const e = s.events; s.events = []; return e; }

function say(s, text) { s.message = text; s.messageT = 2.6; }

// Landing quality from touchdown numbers. Exported for tests + results.
export function landingGrade({ sink, speed, across, headingOff }) {
  const aSink = Math.abs(sink);
  if (aSink > 9 || speed > 52 || Math.abs(across) > 52) return { grade: 'CRASH', points: 0 };
  let points = 300;
  points -= Math.max(0, aSink - 2) * 18;
  points -= Math.max(0, speed - 30) * 5;
  points -= Math.abs(across) * 1.6;
  points -= Math.abs(headingOff) * 120;
  points = Math.round(clamp(points, 40, 300));
  const label = points >= 265 ? 'GREASED IT' : points >= 215 ? 'SMOOTH' :
    points >= 155 ? 'FIRM' : 'HEAVY — BUT DOWN';
  return { grade: label, points };
}

export function finalScore(s) {
  const m = s.mission;
  let score = s.ringsDone * 90 + s.parcelsHit * 70 + Math.round(s.hull) * 2
    + Math.round(s.fuel) * 1.5 + (s.landing ? s.landing.points : 0);
  score += Math.max(0, Math.round((m.timePar - s.time) * 2.2));
  return Math.round(score);
}

// input: { pitch:-1..1 climb+, roll:-1..1 right+, throttle:-1..1, drop:bool }
export function step(s, input, dt) {
  if (s.phase !== 'flying') return s;
  const m = s.mission;
  s.time += dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.ringFlash > 0) s.ringFlash -= dt;
  if (s.scrapeCooldown > 0) s.scrapeCooldown -= dt;

  // --- throttle & engine ---
  s.throttle = clamp(s.throttle + (input.throttle || 0) * dt * 0.85, 0, 1);
  s.engineOut = s.fuel <= 0;
  const thrust = s.engineOut ? 0 : s.throttle;
  if (!s.engineOut) {
    s.fuel = Math.max(0, s.fuel - dt * (0.5 + s.throttle * s.throttle * 2.4));
    if (s.fuel === 0) { say(s, 'TANK DRY — GLIDE FOR A RING!'); emit(s, 'dry'); }
  }

  // --- attitude: bank turns you, pitch trades speed for height ---
  const targetBank = clamp(input.roll || 0, -1, 1) * 0.95;
  s.bank += (targetBank - s.bank) * Math.min(1, dt * 5.5);
  const turnAuthority = clamp(46 / Math.max(20, s.speed), 0.55, 1.5); // responsive at all speeds
  s.heading += Math.sin(s.bank) * 0.62 * turnAuthority * dt;

  const targetPitch = clamp(input.pitch || 0, -1, 1) * 0.42;
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * 3.6);

  s.stall = s.speed < PLANE.stallSpeed;
  const accel = thrust * 17 - 0.30 * (s.speed - 20) - Math.sin(s.pitch) * 21
    - Math.abs(Math.sin(s.bank)) * 2.4;
  s.speed = clamp(s.speed + accel * dt, 8, PLANE.maxSpeed);

  let vy = Math.sin(s.pitch) * s.speed * 0.62;
  if (s.stall) vy -= (PLANE.stallSpeed - s.speed) * 0.85 + 3.5; // nose drops, you sink
  if (s.engineOut) vy -= 2.2;                                    // glide sink
  vy -= Math.abs(Math.sin(s.bank)) * 1.6;                        // banked turns cost lift
  s.vy += (vy - s.vy) * Math.min(1, dt * 4.5);

  // --- wind: steady crosswind + seeded gusts ---
  const gustWave = Math.sin(s.time * 0.55 + s.seed % 17) + Math.sin(s.time * 1.37 + 2.1) * 0.6;
  s.gust = m.gust * Math.max(0, gustWave - 0.55);
  const windDir = 1.15 + (s.seed % 10) * 0.06;
  const windMag = m.wind + s.gust;
  s.windX = Math.sin(windDir) * windMag;
  s.windZ = Math.cos(windDir) * windMag;

  const prev = { x: s.x, z: s.z, alt: s.alt };
  s.x += (Math.sin(s.heading) * s.speed + s.windX) * dt;
  s.z += (Math.cos(s.heading) * s.speed + s.windZ) * dt;
  s.alt += s.vy * dt;
  if (s.alt > 460) { s.alt = 460; s.vy = Math.min(s.vy, 0); }

  // --- parcel drop ---
  if (input.drop && s.parcels > 0) {
    s.parcels--;
    s.dropped.push({ x: s.x, z: s.z, alt: s.alt - 3,
      vx: Math.sin(s.heading) * s.speed, vz: Math.cos(s.heading) * s.speed, vy: 0, done: false });
    emit(s, 'drop');
  }
  for (const p of s.dropped) {
    if (p.done) continue;
    p.vy -= 22 * dt; p.vx *= (1 - dt * 0.55); p.vz *= (1 - dt * 0.55);
    p.x += p.vx * dt; p.z += p.vz * dt; p.alt += p.vy * dt;
    const ground = terrainHeight(s.world, p.x, p.z);
    if (p.alt <= ground + 1) {
      p.done = true;
      const t = s.world.targets.find(t => !t.hit &&
        Math.hypot(p.x - t.x, p.z - t.z) < t.radius);
      if (t) { t.hit = true; s.parcelsHit++; say(s, 'PARCEL DELIVERED +70'); emit(s, 'parcelHit'); }
      else emit(s, 'parcelMiss');
    }
  }

  // --- the ring: crossing its plane inside the hoop refills the tank ---
  const ring = nextRing(s);
  if (ring) {
    const nx = Math.sin(ring.heading), nz = Math.cos(ring.heading);
    const sidePrev = (prev.x - ring.x) * nx + (prev.z - ring.z) * nz;
    const sideNow = (s.x - ring.x) * nx + (s.z - ring.z) * nz;
    if (sidePrev !== 0 && Math.sign(sidePrev) !== Math.sign(sideNow) && Math.abs(sideNow) < 90) {
      // interpolate crossing point, measure miss distance in ring plane
      const t = Math.abs(sidePrev) / (Math.abs(sidePrev) + Math.abs(sideNow));
      const cx = prev.x + (s.x - prev.x) * t, cz = prev.z + (s.z - prev.z) * t;
      const ca = prev.alt + (s.alt - prev.alt) * t;
      const lat = (cx - ring.x) * nz - (cz - ring.z) * nx;
      const miss = Math.hypot(lat, ca - ring.alt);
      if (miss < ring.radius) {
        ring.passed = true; s.ringsDone++;
        s.fuel = Math.min(PLANE.fuelMax, s.fuel + PLANE.ringRefill);
        s.ringFlash = 1.1;
        say(s, s.ringsDone >= m.rings ? 'ALL RINGS — LAND THE MAIL!' : `RING ${s.ringsDone}/${m.rings} · TANK +${PLANE.ringRefill}`);
        emit(s, 'ring', { done: s.ringsDone });
      } else if (miss < ring.radius * 2.4) {
        say(s, 'MISSED THE HOOP — COME AROUND'); emit(s, 'ringMiss');
      }
    }
  }

  // --- ground contact: landing, scrape, or crash ---
  const ground = terrainHeight(s.world, s.x, s.z);
  const floor = Math.max(ground, 0) + 2.2;
  if (s.alt <= floor) {
    const strip = s.world.strip;
    const loc = stripLocal(strip, s.x, s.z);
    const onStrip = Math.abs(loc.along) < strip.length / 2 && Math.abs(loc.across) < strip.width / 2 + 14;
    const headingOff = Math.min(Math.abs(angDiff(s.heading, strip.heading)),
      Math.abs(angDiff(s.heading, strip.heading + Math.PI)));
    if (onStrip && s.ringsDone >= m.rings) {
      const res = landingGrade({ sink: s.vy, speed: s.speed, across: loc.across, headingOff });
      if (res.grade === 'CRASH') return crash(s, 'Came in too hot and folded the gear.');
      s.alt = floor; s.landing = { ...res, sink: s.vy, speed: s.speed, across: loc.across };
      s.phase = 'landed'; s.score = finalScore(s);
      emit(s, 'landed', res);
      return s;
    }
    if (s.vy < -11 || s.speed > 74) {
      return crash(s, ground > 3 ? 'Flew straight into the island.' : 'Ditched hard in the sea.');
    }
    if (s.scrapeCooldown <= 0) {
      const dmg = ground > 3 ? 17 : 12;
      s.hull -= dmg; s.scrapeCooldown = 1.4;
      say(s, ground > 3 ? `HULL SCRAPE −${dmg}` : `WAVE TOPS −${dmg} — CLIMB!`);
      emit(s, 'scrape', { dmg });
      if (s.hull <= 0) return crash(s, 'The hull gave up. The mail is soggy.');
    }
    s.alt = floor + 1.5;
    s.vy = Math.abs(s.vy) * 0.35 + 2.5; // bounce back into the air
    s.speed = Math.max(20, s.speed * 0.88);
  }
  return s;
}

function crash(s, reason) {
  s.phase = 'crashed'; s.crashReason = reason; s.score = finalScore(s);
  emit(s, 'crashed', { reason });
  return s;
}

// Guidance for HUD + bot: bearing/distance to the current objective.
export function objective(s) {
  const ring = nextRing(s);
  if (ring) return { kind: 'ring', x: ring.x, z: ring.z, alt: ring.alt, ring };
  const st = s.world.strip;
  const loc = stripLocal(st, s.x, s.z);
  const aligned = loc.along < 260 && !(loc.along < -420 && Math.abs(loc.across) > 240);
  return aligned
    ? { kind: 'strip', x: st.x, z: st.z, alt: st.alt + 4, strip: st }
    : { kind: 'approach', x: st.approach.x, z: st.approach.z, alt: st.approach.alt, strip: st };
}
export function bearingTo(s, x, z) {
  return Math.atan2(x - s.x, z - s.z);
}
