// Staged screenshot frames (?shot=cover|title|dusk|won) — real flight
// states positioned for the camera, rendered by the normal pipeline.
import { finalScore } from './physics.js';

function placeBeforeRing(s, ringIndex, dist, bank) {
  const ring = s.world.rings[ringIndex];
  s.ringsDone = ringIndex;
  s.world.rings.forEach((r, i) => { r.passed = i < ringIndex; });
  s.x = ring.x - Math.sin(ring.heading) * dist;
  s.z = ring.z - Math.cos(ring.heading) * dist;
  s.alt = ring.alt - 3;
  s.heading = ring.heading + 0.05;
  s.bank = bank; s.pitch = 0.07; s.vy = 1.5;
  s.speed = 58; s.throttle = 0.68;
  return ring;
}

export function stageCover(s) {
  placeBeforeRing(s, 1, 238, 0.3);
  s.fuel = 34; s.hull = 92; s.time = 41; s.parcels = 2; s.parcelsHit = 1;
  s.message = ''; s.messageT = 0;
}
export function stageTitleDemo(s) {
  placeBeforeRing(s, 2, 520, -0.3);
  s.fuel = 57; s.hull = 100; s.time = 63;
}
export function stageDusk(s) {
  placeBeforeRing(s, 5, 215, -0.3);
  s.fuel = 19; s.hull = 78; s.time = 118; s.parcels = 1; s.parcelsHit = 2;
  s.message = ''; s.messageT = 0;
}
export function stageWon(s) {
  const st = s.world.strip;
  s.ringsDone = s.mission.rings;
  s.world.rings.forEach(r => { r.passed = true; });
  s.x = st.x; s.z = st.z; s.alt = st.alt + 2.4; s.heading = st.heading;
  s.bank = 0; s.pitch = 0; s.vy = 0; s.speed = 6; s.throttle = 0;
  s.fuel = 41; s.hull = 94; s.time = 84; s.parcels = 1; s.parcelsHit = 2;
  s.landing = { grade: 'GREASED IT', points: 282, sink: -1.8, speed: 31, across: 4 };
  s.phase = 'landed';
  s.score = finalScore(s);
}
