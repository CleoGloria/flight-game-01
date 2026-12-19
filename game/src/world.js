// The archipelago: route rings, islands, villages, lighthouse, strip.
// Analytic terrain — physics and renderer read the same height function.
import { makeRng, clamp } from './random.js';

const fwd = h => ({ x: Math.sin(h), z: Math.cos(h) });

export function buildWorld(mission, seed) {
  const rng = makeRng(seed * 7919 + mission.rings * 131);
  const rings = [];
  let x = 0, z = 0, heading = 0;
  const turnPattern = [0.5, -0.85, 0.95, -0.6, 0.8, -1.0, 0.55, -0.75, 0.9];
  for (let i = 0; i < mission.rings; i++) {
    heading += turnPattern[i % turnPattern.length] * mission.turn * (0.82 + rng() * 0.42);
    const f = fwd(heading);
    x += f.x * mission.leg; z += f.z * mission.leg;
    const alt = 128 + Math.round(rng() * 62) + (i % 2) * 14;
    rings.push({ x, z, alt, heading, radius: mission.ringRadius, passed: false, index: i });
  }
  // Landing strip one leg past the last ring, on its own flat-top island.
  const sf = fwd(heading);
  const strip = {
    x: x + sf.x * mission.leg * 0.95, z: z + sf.z * mission.leg * 0.95,
    heading, length: 460, width: 76, alt: 30,
  };
  strip.approach = { x: strip.x - sf.x * 620, z: strip.z - sf.z * 620, alt: strip.alt + 62 };

  const islands = [
    { x: -260, z: -420, r: 520, peak: 44, shape: 'cone', village: true },
    { x: strip.x, z: strip.z, r: 560, peak: 30, shape: 'plateau', village: true, strip: true },
  ];
  rings.forEach((ring, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const f = fwd(ring.heading);
    islands.push({
      x: ring.x + f.z * side * (300 + rng() * 160) - f.x * 120,
      z: ring.z - f.x * side * (300 + rng() * 160) - f.z * 120,
      r: 340 + rng() * 260, peak: 34 + rng() * 42, shape: 'cone',
      village: i % 2 === 0, lighthouse: i === 1,
    });
  });
  // Seeded decoration islands flanking the whole route.
  const anchors = [{ x: 0, z: 0 }, ...rings, strip];
  for (let i = 0; i < 16; i++) {
    const a = anchors[Math.floor(rng() * anchors.length)];
    const ang = rng() * Math.PI * 2, dist = 750 + rng() * 1500;
    islands.push({ x: a.x + Math.cos(ang) * dist, z: a.z + Math.sin(ang) * dist,
      r: 260 + rng() * 520, peak: 26 + rng() * 70, shape: 'cone', village: rng() < 0.3 });
  }

  const world = { mission, seed, rings, strip, islands, houses: [], trees: [], boats: [], clouds: [], targets: [] };
  // Villages + trees sit on the terrain height function.
  for (const isl of islands) {
    if (isl.village) {
      const n = 7 + Math.floor(rng() * 7);
      const cx = isl.x + (rng() - 0.5) * isl.r * 0.5, cz = isl.z + (rng() - 0.5) * isl.r * 0.5;
      for (let i = 0; i < n; i++) {
        const hx = cx + (rng() - 0.5) * 210, hz = cz + (rng() - 0.5) * 210;
        if (isl.strip && Math.abs((hx - strip.x) * sf.z - (hz - strip.z) * sf.x) < 90) continue;
        world.houses.push({ x: hx, z: hz, y: terrainHeight(world, hx, hz), s: 13 + rng() * 9,
          rot: rng() * Math.PI, hue: Math.floor(rng() * 5) });
      }
      if (world.targets.length < 3 && !isl.strip && isl.r > 330)
        world.targets.push({ x: cx, z: cz, y: terrainHeight(world, cx, cz), radius: 105, hit: false });
    }
    const trees = Math.floor(isl.r / 26);
    for (let i = 0; i < trees; i++) {
      const ang = rng() * Math.PI * 2, d = Math.sqrt(rng()) * isl.r * 0.82;
      const tx = isl.x + Math.cos(ang) * d, tz = isl.z + Math.sin(ang) * d;
      const ty = terrainHeight(world, tx, tz);
      if (ty > 7) world.trees.push({ x: tx, z: tz, y: ty, s: 11 + rng() * 10 });
    }
    if (isl.lighthouse) world.lighthouse = { x: isl.x, z: isl.z, y: terrainHeight(world, isl.x, isl.z) };
  }
  for (let i = 0; i < 9; i++) {
    const a = anchors[Math.floor(rng() * anchors.length)];
    world.boats.push({ x: a.x + (rng() - 0.5) * 1300, z: a.z + (rng() - 0.5) * 1300,
      rot: rng() * Math.PI * 2, s: 16 + rng() * 12 });
  }
  for (let i = 0; i < 42; i++) {
    const a = anchors[Math.floor(rng() * anchors.length)];
    world.clouds.push({ x: a.x + (rng() - 0.5) * 2600, z: a.z + (rng() - 0.5) * 2600,
      alt: 270 + rng() * 150, s: 130 + rng() * 220 });
  }
  return world;
}

export function terrainHeight(world, x, z) {
  let h = 0;
  for (const isl of world.islands) {
    const dx = x - isl.x, dz = z - isl.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d >= isl.r) continue;
    const t = 1 - d / isl.r;
    const shaped = isl.shape === 'plateau'
      ? isl.peak * clamp(t * 2.6, 0, 1) ** 0.7
      : isl.peak * t * t * (3 - 2 * t) + isl.peak * 0.25 * t;
    if (shaped > h) h = shaped;
  }
  return h;
}

// Distance from a point to the strip centreline, and along-track position.
export function stripLocal(strip, x, z) {
  const f = fwd(strip.heading);
  const dx = x - strip.x, dz = z - strip.z;
  return { along: dx * f.x + dz * f.z, across: dx * f.z - dz * f.x };
}
