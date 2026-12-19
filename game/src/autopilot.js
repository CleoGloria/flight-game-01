// Demo autopilot for the title backdrop — also the bot the logic tests
// use to prove every route can be flown and landed end to end.
import { objective, bearingTo } from './physics.js';
import { stripLocal } from './world.js';
import { clamp, angDiff } from './random.js';

export function autopilotInput(s) {
  const obj = objective(s);
  let aimX = obj.x, aimZ = obj.z, targetAlt = obj.alt, targetSpeed = 57;
  if (obj.kind === 'ring') {
    const ring = obj.ring;
    const dist = Math.hypot(ring.x - s.x, ring.z - s.z);
    // aim at a lead-in point on the gate axis so we cross square-on
    const lead = clamp(dist * 0.55, 0, 430);
    aimX = ring.x - Math.sin(ring.heading) * lead;
    aimZ = ring.z - Math.cos(ring.heading) * lead;
    targetSpeed = 57;
  } else if (obj.kind === 'approach') {
    targetSpeed = 44;
  } else {
    const st = obj.strip;
    const dist = Math.hypot(st.x - s.x, st.z - s.z);
    aimX = st.x - Math.sin(st.heading) * 60;
    aimZ = st.z - Math.cos(st.heading) * 60;
    targetAlt = st.alt + clamp(-stripLocal(st, s.x, s.z).along * 0.1, 1.2, 62);
    targetSpeed = dist > 520 ? 42 : 30;
  }
  const rel = angDiff(bearingTo(s, aimX, aimZ), s.heading);
  const roll = clamp(rel * 2.1 - s.bank * 0.5, -1, 1);
  let desiredVy = clamp((targetAlt - s.alt) * 0.32, obj.kind === 'strip' ? -5 : -6.5, 7.5);
  if (obj.kind === 'strip' && s.alt < obj.strip.alt + 16) desiredVy = Math.max(desiredVy, -2.4); // flare
  const pitch = clamp(Math.asin(clamp(desiredVy / Math.max(18, s.speed * 0.62), -0.4, 0.4)) / 0.42, -1, 1);
  const desiredThrottle = clamp((targetSpeed - 20) * 0.30 / 17 + Math.max(0, s.pitch) * 0.35, 0, 1);
  const throttle = clamp((desiredThrottle - s.throttle) * 3.2, -1, 1);
  return { pitch, roll, throttle, drop: false };
}
