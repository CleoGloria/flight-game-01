// Chase-view renderer: real perspective projection of the archipelago
// (sea grid, layered islands, villages, lighthouse, rings, strip),
// painter-sorted far to near. Canvas 2D only, no assets.
import { SKIES } from './config.js';
import { terrainHeight } from './world.js';
import { clamp } from './random.js';

const particles = [];
export function spawnBurst(x, z, alt, color, n = 46) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 14 + Math.random() * 42;
    particles.push({ x, z, alt, vx: Math.cos(a) * v, vz: Math.sin(a) * v,
      vy: (Math.random() - 0.3) * 36, life: 0.9 + Math.random() * 0.7, color });
  }
}

export function makeCamera(W, H, s) {
  const focal = H * 1.02;
  const camAlt = s.alt + 7;
  const pitch = s.pitch * 0.5 + 0.045;
  const roll = -s.bank * 0.34;
  const sinH = Math.sin(s.heading), cosH = Math.cos(s.heading);
  const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
  const cosR = Math.cos(roll), sinR = Math.sin(roll);
  const horizon = H * 0.455;
  function project(x, z, y) {
    const dx = x - s.x, dz = z - s.z, dy = y - camAlt;
    const f = dx * sinH + dz * cosH;
    const r = dx * cosH - dz * sinH;
    const ff = f * cosP + dy * sinP;
    if (ff < 9) return null;
    const u = dy * cosP - f * sinP;
    let sx = (r / ff) * focal, sy = -(u / ff) * focal;
    const rx = sx * cosR - sy * sinR, ry = sx * sinR + sy * cosR;
    return { x: W / 2 + rx, y: horizon + ry, f: ff, scale: focal / ff };
  }
  return { project, horizon, focal };
}

function poly(ctx, pts, fill) {
  if (pts.length < 3 || pts.some(p => !p)) return false;
  ctx.fillStyle = fill; ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill();
  return true;
}
function discPts(cam, x, z, y, r, n = 26) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(cam.project(x + Math.cos(a) * r, z + Math.sin(a) * r, y));
  }
  return pts;
}

export function drawScene(ctx, W, H, s, time, dt, opts = {}) {
  const sky = SKIES[s.mission.sky];
  const cam = makeCamera(W, H, s);

  // sky + sun
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky.top); g.addColorStop(0.42, sky.mid); g.addColorStop(0.62, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sunX = W * sky.sunX, sunY = H * sky.sunY;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, H * 0.42);
  glow.addColorStop(0, sky.sun); glow.addColorStop(0.16, sky.sun + 'cc');
  glow.addColorStop(1, sky.sun + '00');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, H * 0.045, 0, Math.PI * 2); ctx.fill();

  // sea
  const seaG = ctx.createLinearGradient(0, cam.horizon - 30, 0, H);
  seaG.addColorStop(0, sky.sea); seaG.addColorStop(1, sky.seaDeep);
  ctx.fillStyle = seaG;
  ctx.fillRect(0, cam.horizon - 26, W, H - cam.horizon + 26);

  // sea grid + wave speckles (motion reference)
  ctx.lineWidth = 1.4;
  const step = 220, span = 3000;
  const gx0 = Math.floor((s.x - span) / step) * step, gz0 = Math.floor((s.z - span) / step) * step;
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.beginPath();
  for (let gx = gx0; gx < s.x + span; gx += step) {
    let started = false;
    for (let gz = gz0; gz < s.z + span; gz += step) {
      const p = cam.project(gx, gz, 0);
      if (!p || p.x < -80 || p.x > W + 80 || p.y > H + 40) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
  }
  for (let gz = gz0; gz < s.z + span; gz += step) {
    let started = false;
    for (let gx = gx0; gx < s.x + span; gx += step) {
      const p = cam.project(gx, gz, 0);
      if (!p || p.x < -80 || p.x > W + 80 || p.y > H + 40) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 130; i++) {
    const hx = Math.floor(s.x / 160) + (i % 13) - 6, hz = Math.floor(s.z / 160) + Math.floor(i / 13) - 5;
    const jx = ((hx * 73856093) ^ (hz * 19349663)) % 120, jz = ((hx * 83492791) ^ (hz * 2971215073)) % 120;
    const p = cam.project(hx * 160 + Math.abs(jx), hz * 160 + Math.abs(jz), 0);
    if (p && p.y > cam.horizon && p.y < H) ctx.fillRect(p.x, p.y, clamp(p.scale * 7, 1, 9), 1.8);
  }

  // clouds (billboards, far first)
  const clouds = s.world.clouds
    .map(c => ({ c, d: Math.hypot(c.x - s.x, c.z - s.z) }))
    .filter(o => o.d < 5200 && o.d > 650).sort((a, b) => b.d - a.d);
  for (const { c } of clouds) {
    const p = cam.project(c.x, c.z, c.alt);
    if (!p) continue;
    const w = Math.min(c.s * p.scale, W * 0.34);
    if (w < 6) continue;
    ctx.fillStyle = s.mission.sky === 'dusk' ? 'rgba(255,190,170,0.85)' : 'rgba(255,255,255,0.92)';
    for (const [ox, oy, r] of [[-0.42, 0.05, 0.34], [0, -0.08, 0.46], [0.42, 0.04, 0.36], [0.14, 0.12, 0.4]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.4, r * w, r * w * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // islands far -> near, layered discs = stepped cone / plateau
  const islands = s.world.islands
    .map(isl => ({ isl, d: Math.hypot(isl.x - s.x, isl.z - s.z) }))
    .filter(o => o.d < 5600).sort((a, b) => b.d - a.d);
  for (const { isl } of islands) {
    const layers = isl.shape === 'plateau'
      ? [[1, 0, sky.sand], [0.9, 0.45, sky.grass], [0.8, 0.92, sky.grassHi], [0.62, 1, sky.grass]]
      : [[1, 0, sky.sand], [0.86, 0.16, sky.grass], [0.64, 0.42, sky.grassHi],
         [0.42, 0.68, sky.grass], [0.2, 0.92, sky.rock]];
    for (const [rf, hf, color] of layers) {
      const pts = discPts(cam, isl.x, isl.z, isl.peak * hf, isl.r * rf);
      if (pts.every(p => p)) poly(ctx, pts, color);
      else {
        // partially behind camera: draw clipped fan from centre
        const c = cam.project(isl.x, isl.z, isl.peak * hf);
        if (c && pts.some(Boolean)) {
          ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(c.x, c.y);
          for (const p of pts) if (p) ctx.lineTo(p.x, p.y);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  // landing strip
  drawStrip(ctx, W, H, s, cam, time);

  // parcel targets (glowing village circles)
  if (s.parcels > 0) for (const t of s.world.targets) {
    if (t.hit) continue;
    const pts = discPts(cam, t.x, t.z, t.y + 2, t.radius, 30);
    if (!pts.every(Boolean)) continue;
    ctx.strokeStyle = 'rgba(255,140,30,0.95)';
    ctx.lineWidth = clamp(520 / Math.max(60, Math.hypot(t.x - s.x, t.z - s.z)), 2, 9);
    ctx.setLineDash([16, 11]); ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
  }

  // boats, trees, houses, lighthouse — one painter pass by distance
  const props = [];
  for (const b of s.world.boats) props.push({ kind: 'boat', o: b, d: Math.hypot(b.x - s.x, b.z - s.z) });
  for (const t of s.world.trees) { const d = Math.hypot(t.x - s.x, t.z - s.z); if (d < 2400) props.push({ kind: 'tree', o: t, d }); }
  for (const h of s.world.houses) { const d = Math.hypot(h.x - s.x, h.z - s.z); if (d < 3000) props.push({ kind: 'house', o: h, d }); }
  if (s.world.lighthouse) {
    const l = s.world.lighthouse;
    props.push({ kind: 'lighthouse', o: l, d: Math.hypot(l.x - s.x, l.z - s.z) });
  }
  props.sort((a, b) => b.d - a.d);
  const HOUSE = ['#fff3da', '#ffd9a8', '#f7c8c8', '#cfe8ff', '#e6f4c8'];
  const ROOF = ['#c0452f', '#8a5a33', '#b85c38', '#6e7f8c', '#a03d2a'];
  for (const { kind, o } of props) {
    if (kind === 'tree') {
      const p = cam.project(o.x, o.z, o.y);
      if (!p) continue;
      const hgt = o.s * p.scale; if (hgt < 3) continue;
      ctx.fillStyle = '#6b4a2a'; ctx.fillRect(p.x - hgt * 0.05, p.y - hgt * 0.32, hgt * 0.1, hgt * 0.32);
      ctx.fillStyle = '#1e7a3d';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt);
      ctx.lineTo(p.x - hgt * 0.34, p.y - hgt * 0.26); ctx.lineTo(p.x + hgt * 0.34, p.y - hgt * 0.26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2c9a4e';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt * 1.08);
      ctx.lineTo(p.x - hgt * 0.24, p.y - hgt * 0.55); ctx.lineTo(p.x + hgt * 0.24, p.y - hgt * 0.55);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'house') {
      const p = cam.project(o.x, o.z, o.y);
      if (!p) continue;
      const w = o.s * p.scale; if (w < 3) continue;
      const hgt = w * 0.78;
      ctx.fillStyle = HOUSE[o.hue]; ctx.fillRect(p.x - w / 2, p.y - hgt, w, hgt);
      ctx.fillStyle = ROOF[o.hue];
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.62, p.y - hgt);
      ctx.lineTo(p.x, p.y - hgt - w * 0.52); ctx.lineTo(p.x + w * 0.62, p.y - hgt);
      ctx.closePath(); ctx.fill();
      if (w > 15) {
        ctx.fillStyle = s.mission.sky === 'dusk' ? '#ffd94d' : '#2b4a5e';
        ctx.fillRect(p.x - w * 0.3, p.y - hgt * 0.68, w * 0.2, hgt * 0.34);
        ctx.fillRect(p.x + w * 0.12, p.y - hgt * 0.68, w * 0.2, hgt * 0.34);
      }
    } else if (kind === 'boat') {
      const p = cam.project(o.x, o.z, 0);
      if (!p) continue;
      const w = o.s * p.scale; if (w < 4) continue;
      ctx.fillStyle = '#8a5a33';
      ctx.beginPath(); ctx.moveTo(p.x - w, p.y); ctx.lineTo(p.x + w, p.y);
      ctx.lineTo(p.x + w * 0.7, p.y + w * 0.3); ctx.lineTo(p.x - w * 0.7, p.y + w * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - w * 1.5); ctx.lineTo(p.x, p.y - w * 0.1);
      ctx.lineTo(p.x + w * 0.75, p.y - w * 0.1); ctx.closePath(); ctx.fill();
    } else if (kind === 'lighthouse') {
      const p = cam.project(o.x, o.z, o.y);
      if (!p) continue;
      const hgt = 74 * p.scale; if (hgt < 8) continue;
      const w = hgt * 0.2;
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#d63a2f' : '#fff6e3';
        const y0 = p.y - hgt * (i / 5), y1 = p.y - hgt * ((i + 1) / 5);
        const w0 = w * (1 - i * 0.07), w1 = w * (1 - (i + 1) * 0.07);
        ctx.beginPath(); ctx.moveTo(p.x - w0, y0); ctx.lineTo(p.x + w0, y0);
        ctx.lineTo(p.x + w1, y1); ctx.lineTo(p.x - w1, y1); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#26313a'; ctx.fillRect(p.x - w * 0.75, p.y - hgt - hgt * 0.09, w * 1.5, hgt * 0.09);
      const beamA = time * 0.7;
      const grad = ctx.createRadialGradient(p.x, p.y - hgt, 2, p.x, p.y - hgt, hgt * 2.6);
      grad.addColorStop(0, 'rgba(255,230,140,0.85)'); grad.addColorStop(1, 'rgba(255,230,140,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - hgt);
      ctx.lineTo(p.x + Math.cos(beamA) * hgt * 2.6, p.y - hgt + Math.sin(beamA) * hgt * 0.5 - hgt * 0.22);
      ctx.lineTo(p.x + Math.cos(beamA) * hgt * 2.6, p.y - hgt + Math.sin(beamA) * hgt * 0.5 + hgt * 0.22);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath(); ctx.arc(p.x, p.y - hgt - hgt * 0.02, Math.max(3, hgt * 0.07), 0, Math.PI * 2); ctx.fill();
    }
  }

  // plane shadow on ground/sea
  const groundY = Math.max(terrainHeight(s.world, s.x, s.z), 0);
  const sh = cam.project(s.x + 14, s.z + 10, groundY + 0.5);
  if (sh && s.alt - groundY < 260) {
    const w = clamp(2400 / Math.max(40, s.alt - groundY + 60), 14, 120);
    ctx.fillStyle = 'rgba(10,40,60,0.32)';
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, w, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y, w * 0.32, w * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  }

  // falling parcels
  for (const p of s.dropped) {
    if (p.done) continue;
    const q = cam.project(p.x, p.z, p.alt);
    if (!q) continue;
    const w = clamp(16 * q.scale, 4, 44);
    ctx.fillStyle = '#ff8c1e';
    ctx.beginPath(); ctx.arc(q.x, q.y - w * 0.7, w * 0.85, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(q.x - w * 0.85, q.y - w * 0.7); ctx.lineTo(q.x, q.y);
    ctx.moveTo(q.x + w * 0.85, q.y - w * 0.7); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.fillStyle = '#b07a3f'; ctx.fillRect(q.x - w * 0.42, q.y, w * 0.84, w * 0.7);
  }

  // rings — the heart of the game, drawn last and loud
  const rings = [...s.world.rings].sort((a, b) =>
    Math.hypot(b.x - s.x, b.z - s.z) - Math.hypot(a.x - s.x, a.z - s.z));
  for (const ring of rings) if (ring.index <= s.ringsDone + 1) drawRing(ctx, W, H, s, cam, ring, time, opts);

  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.z += p.vz * dt; p.alt += p.vy * dt; p.vy -= 26 * dt;
    const q = cam.project(p.x, p.z, p.alt);
    if (!q) continue;
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    const r = clamp(3.4 * q.scale, 1.5, 9);
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ring-pass flash wash
  if (s.ringFlash > 0) {
    ctx.fillStyle = `rgba(255,214,64,${(s.ringFlash * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  return cam;
}

function drawStrip(ctx, W, H, s, cam, time) {
  const st = s.world.strip;
  const f = { x: Math.sin(st.heading), z: Math.cos(st.heading) };
  const r = { x: f.z, z: -f.x };
  const corner = (along, across) => cam.project(
    st.x + f.x * along + r.x * across, st.z + f.z * along + r.z * across, st.alt);
  const quad = [corner(-st.length / 2, -st.width / 2), corner(-st.length / 2, st.width / 2),
    corner(st.length / 2, st.width / 2), corner(st.length / 2, -st.width / 2)];
  if (!quad.every(Boolean)) return;
  poly(ctx, quad, '#3d4652');
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.beginPath(); quad.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.stroke();
  // centreline dashes + threshold bars
  ctx.fillStyle = '#ffffff';
  for (let a = -st.length / 2 + 46; a < st.length / 2 - 30; a += 62) {
    const p1 = corner(a, -3.4), p2 = corner(a, 3.4), p3 = corner(a + 32, 3.4), p4 = corner(a + 32, -3.4);
    if ([p1, p2, p3, p4].every(Boolean)) poly(ctx, [p1, p2, p3, p4], '#ffffff');
  }
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const across = side * (10 + i * 9);
    const pts = [corner(-st.length / 2 + 8, across), corner(-st.length / 2 + 8, across + side * 5),
      corner(-st.length / 2 + 42, across + side * 5), corner(-st.length / 2 + 42, across)];
    if (pts.every(Boolean)) poly(ctx, pts, '#ffffff');
  }
  // edge lights (glow at dusk / on final)
  const final = s.ringsDone >= s.mission.rings;
  for (let a = -st.length / 2; a <= st.length / 2; a += 58) {
    for (const side of [-1, 1]) {
      const p = corner(a, side * (st.width / 2 + 5));
      if (!p) continue;
      ctx.fillStyle = final && Math.sin(time * 5 + a * 0.05) > 0 ? '#ffe98a' : '#ffd94d';
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(2.6 * p.scale, 1.6, 7), 0, Math.PI * 2); ctx.fill();
    }
  }
  // windsock
  const wp = corner(-st.length / 2 + 30, st.width / 2 + 34);
  if (wp) {
    const hgt = clamp(26 * wp.scale, 6, 90);
    ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x, wp.y - hgt); ctx.stroke();
    ctx.fillStyle = '#ff8c1e';
    ctx.beginPath(); ctx.moveTo(wp.x, wp.y - hgt);
    ctx.lineTo(wp.x + hgt * 0.85, wp.y - hgt + hgt * 0.1 + Math.sin(time * 6) * 2);
    ctx.lineTo(wp.x, wp.y - hgt + hgt * 0.22); ctx.closePath(); ctx.fill();
  }
}

function drawRing(ctx, W, H, s, cam, ring, time, opts = {}) {
  const dist = Math.hypot(ring.x - s.x, ring.z - s.z);
  if (dist > 5200) return;
  const isNext = ring.index === s.ringsDone && !ring.passed;
  const f = { x: Math.sin(ring.heading), z: Math.cos(ring.heading) };
  const r = { x: f.z, z: -f.x };
  const pts = [];
  const N = 44;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    pts.push(cam.project(ring.x + r.x * Math.cos(a) * ring.radius,
      ring.z + r.z * Math.cos(a) * ring.radius, ring.alt + Math.sin(a) * ring.radius));
  }
  if (!pts.every(Boolean)) return;
  const centre = cam.project(ring.x, ring.z, ring.alt);

  if (isNext) {
    // light pillar to the sea so the gate reads from anywhere
    const base = cam.project(ring.x, ring.z, 0);
    if (base && centre) {
      const grad = ctx.createLinearGradient(0, centre.y, 0, base.y);
      grad.addColorStop(0, 'rgba(255,214,64,0.4)'); grad.addColorStop(1, 'rgba(255,214,64,0)');
      ctx.fillStyle = grad;
      const wTop = clamp(ring.radius * centre.scale * 0.5, 6, 200);
      ctx.beginPath();
      ctx.moveTo(centre.x - wTop, centre.y); ctx.lineTo(centre.x + wTop, centre.y);
      ctx.lineTo(base.x + wTop * 0.4, base.y); ctx.lineTo(base.x - wTop * 0.4, base.y);
      ctx.closePath(); ctx.fill();
    }
  }
  const pulse = isNext ? 1 + Math.sin(time * 4.2) * 0.035 : 1;
  const width = clamp((isNext ? 3400 : 1900) / Math.max(120, dist), 3, isNext ? 30 : 16);
  ctx.lineJoin = 'round';
  const trace = (scaleR) => {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = centre.x + (p.x - centre.x) * scaleR * pulse;
      const y = centre.y + (p.y - centre.y) * scaleR * pulse;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
  };
  if (ring.passed) {
    ctx.strokeStyle = 'rgba(70,220,120,0.5)'; ctx.lineWidth = width * 0.7; trace(1); ctx.stroke();
    return;
  }
  // glow halo, gold hoop, white core
  ctx.strokeStyle = isNext ? 'rgba(255,190,30,0.4)' : 'rgba(255,190,30,0.22)';
  ctx.lineWidth = width * 2.5; trace(1); ctx.stroke();
  ctx.strokeStyle = isNext ? '#ffb81e' : '#e8a83a'; ctx.lineWidth = width; trace(1); ctx.stroke();
  ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = width * 0.38; trace(1); ctx.stroke();
  // lantern bulbs around the hoop
  for (let i = 0; i < 12; i++) {
    const p = pts[Math.floor(i * N / 12)];
    const x = centre.x + (p.x - centre.x) * pulse, y = centre.y + (p.y - centre.y) * pulse;
    ctx.fillStyle = i % 2 ? '#ffdf6b' : '#ff8c1e';
    ctx.beginPath(); ctx.arc(x, y, clamp(width * 0.62, 2.5, 13), 0, Math.PI * 2); ctx.fill();
  }
  if (isNext && centre) {
    // chevrons funnelling you in + distance label
    ctx.fillStyle = 'rgba(255,214,64,0.95)';
    const cw = clamp(ring.radius * centre.scale * 0.34, 12, 90);
    for (const dir of [-1, 1]) {
      const x = centre.x + dir * (ring.radius * centre.scale * pulse + cw * 1.1);
      ctx.beginPath();
      ctx.moveTo(x, centre.y - cw * 0.7); ctx.lineTo(x - dir * cw, centre.y);
      ctx.lineTo(x, centre.y + cw * 0.7); ctx.lineTo(x - dir * cw * 0.42, centre.y);
      ctx.closePath(); ctx.fill();
    }
    if (dist > 300 && opts.labels !== false) {
      ctx.font = `900 ${clamp(H * 0.042, 20, 40)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,40,70,0.75)';
      const label = `RING ${ring.index + 1} · ${Math.round(dist)}m`;
      ctx.strokeText(label, centre.x, centre.y - ring.radius * centre.scale * pulse - 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, centre.x, centre.y - ring.radius * centre.scale * pulse - 18);
    }
  }
}
