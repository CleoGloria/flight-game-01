// Instruments, drawn huge: ALT / SPEED tapes, FUEL + HULL bars,
// compass strip, objective arrow, warnings. Legible at thumbnail size.
import { PLANE } from './config.js';
import { objective, bearingTo, headingDeg, speedKt, altFt } from './physics.js';
import { clamp, angDiff, fmtTime } from './random.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';
function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = 'rgba(10,34,58,0.66)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 900) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawHud(ctx, W, H, s, time, opts = {}) {
  const u = H / 720;
  const obj = objective(s);
  const dist = Math.round(Math.hypot(obj.x - s.x, obj.z - s.z));

  // top centre: ring counter + objective distance + clock
  if (!opts.coverHeader) panel(ctx, W / 2 - 215 * u, 14 * u, 430 * u, 92 * u, 18 * u);
  const ringsLabel = s.ringsDone >= s.mission.rings
    ? '✈ LAND THE MAIL' : `◎ RING ${s.ringsDone + 1} / ${s.mission.rings}`;
  if (!opts.coverHeader) {
    text(ctx, ringsLabel, W / 2, 44 * u, 40 * u, '#ffd94d', 'center');
    text(ctx, `${obj.kind === 'ring' ? 'next ring' : 'landing strip'} ${dist} m   ·   ${fmtTime(s.time)}`,
      W / 2, 84 * u, 23 * u, '#dff2ff', 'center', 700);
  }

  // left tapes: ALT + SPEED
  panel(ctx, 16 * u, 118 * u, 196 * u, 210 * u);
  text(ctx, 'ALT', 36 * u, 146 * u, 22 * u, '#9fd8ff');
  text(ctx, `${altFt(s)}`, 36 * u, 188 * u, 52 * u);
  text(ctx, 'ft', 150 * u, 196 * u, 22 * u, '#9fd8ff');
  const vyArrow = s.vy > 1.2 ? '▲' : s.vy < -1.2 ? '▼' : '●';
  text(ctx, `${vyArrow} ${Math.abs(Math.round(s.vy * 197))} fpm`, 36 * u, 228 * u, 21 * u,
    s.vy < -6 ? '#ff9a8a' : '#bfe9c8', 'left', 700);
  text(ctx, 'SPEED', 36 * u, 264 * u, 22 * u, '#9fd8ff');
  text(ctx, `${speedKt(s)}`, 36 * u, 304 * u, 52 * u, s.stall ? '#ff6b57' : '#fff');
  text(ctx, 'kt', 150 * u, 312 * u, 22 * u, '#9fd8ff');

  // right: FUEL (the twist — biggest bar on screen) + HULL + parcels
  panel(ctx, W - 356 * u, 118 * u, 340 * u, 210 * u);
  const fuelLow = s.fuel < 26;
  text(ctx, '⛽ FUEL — rings refill', W - 336 * u, 146 * u, 23 * u, fuelLow ? '#ff9a8a' : '#ffd94d');
  const barX = W - 336 * u, barW = 300 * u;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(barX, 164 * u, barW, 40 * u, 10 * u); ctx.fill();
  const fuelFrac = clamp(s.fuel / PLANE.fuelMax, 0, 1);
  ctx.fillStyle = s.engineOut ? '#ff4040' : fuelLow && Math.sin(time * 7) > 0 ? '#ff6b57' : '#ffb81e';
  if (fuelFrac > 0.01) {
    ctx.beginPath(); ctx.roundRect(barX, 164 * u, barW * fuelFrac, 40 * u, 10 * u); ctx.fill();
  }
  text(ctx, `${Math.round(s.fuel)}`, barX + barW / 2, 185 * u, 32 * u, '#20303e', 'center');
  text(ctx, 'HULL', barX, 232 * u, 22 * u, '#9fd8ff');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(barX, 246 * u, barW, 24 * u, 8 * u); ctx.fill();
  ctx.fillStyle = s.hull > 45 ? '#46dc78' : s.hull > 22 ? '#ffb81e' : '#ff6b57';
  ctx.beginPath(); ctx.roundRect(barX, 246 * u, barW * clamp(s.hull / 100, 0, 1), 24 * u, 8 * u); ctx.fill();
  text(ctx, `📦 parcels ${s.parcels}   delivered ${s.parcelsHit}`, barX, 298 * u, 22 * u, '#dff2ff', 'left', 700);

  // bottom-left throttle gauge
  panel(ctx, 16 * u, H - 196 * u, 150 * u, 180 * u);
  text(ctx, 'THR', 36 * u, H - 168 * u, 22 * u, '#9fd8ff');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(44 * u, H - 146 * u, 34 * u, 108 * u, 8 * u); ctx.fill();
  const th = s.engineOut ? 0 : s.throttle;
  ctx.fillStyle = '#46dc78';
  ctx.beginPath();
  ctx.roundRect(44 * u, H - 38 * u - 108 * u * th, 34 * u, 108 * u * th, 8 * u); ctx.fill();
  text(ctx, `${Math.round(s.throttle * 100)}%`, 92 * u, H - 92 * u, 30 * u);
  text(ctx, 'W/S', 92 * u, H - 56 * u, 19 * u, '#9fd8ff', 'left', 700);

  // compass strip bottom centre
  const cw = 460 * u, cx0 = W / 2 - cw / 2, cy0 = H - 74 * u;
  panel(ctx, cx0, cy0, cw, 58 * u);
  const hdg = headingDeg(s);
  const pxPerDeg = cw / 120;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx0, cy0, cw, 58 * u, 14 * u); ctx.clip();
  const base = Math.round(hdg / 15) * 15;
  for (let k = -5; k <= 5; k++) {
    const deg = ((base + k * 15) % 360 + 360) % 360;
    const x = W / 2 + (base + k * 15 - hdg) * pxPerDeg;
    const label = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
    if (label) text(ctx, label, x, cy0 + 20 * u, 22 * u, label === 'N' ? '#ffd94d' : '#dff2ff', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(x - 1.2 * u, cy0 + 38 * u, 2.4 * u, 12 * u);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 11 * u, cy0 + 2 * u); ctx.lineTo(W / 2 + 11 * u, cy0 + 2 * u);
  ctx.lineTo(W / 2, cy0 + 18 * u); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(Math.round(hdg)).padStart(3, '0')}°`, W / 2 + cw / 2 - 8 * u, cy0 - 20 * u, 21 * u, '#dff2ff', 'right', 800);

  // objective arrow orbiting screen centre
  const rel = angDiff(bearingTo(s, obj.x, obj.z), s.heading);
  if (Math.abs(rel) > 0.12 && s.phase === 'flying' && !opts.coverHeader) {
    const ax = W / 2 + Math.sin(rel) * 250 * u;
    const ay = H * 0.42 - Math.cos(rel) * 150 * u;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(rel);
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = 'rgba(20,40,70,0.8)'; ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.moveTo(0, -30 * u); ctx.lineTo(20 * u, 16 * u); ctx.lineTo(0, 4 * u); ctx.lineTo(-20 * u, 16 * u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // landing guidance on final
  if (obj.kind !== 'ring' && s.phase === 'flying') {
    const glideOk = s.speed < 46 && s.vy > -7;
    panel(ctx, W / 2 - 300 * u, 118 * u, 600 * u, 54 * u);
    text(ctx, obj.kind === 'approach'
      ? 'LINE UP ON THE STRIP — fly to the approach point'
      : `FINAL · aim ${speedKt(s) > 90 ? 'SLOW DOWN' : 'steady'} · sink ${Math.abs(Math.round(s.vy * 197))} fpm ${glideOk ? '· GOOD' : '· TOO HOT'}`,
      W / 2, 146 * u, 24 * u, glideOk || obj.kind === 'approach' ? '#bfe9c8' : '#ff9a8a', 'center', 800);
  }

  // warnings
  const warn = s.engineOut ? 'ENGINE OUT — GLIDE THROUGH A RING'
    : s.stall ? 'STALL — NOSE DOWN, ADD POWER'
    : fuelLow ? 'FUEL LOW — THREAD THE NEXT RING' : null;
  if (warn && s.phase === 'flying' && Math.sin(time * 6) > -0.35) {
    panel(ctx, W / 2 - 302 * u, H * 0.2, 604 * u, 62 * u, 16 * u);
    text(ctx, `⚠ ${warn}`, W / 2, H * 0.2 + 32 * u, 27 * u, '#ff6b57', 'center');
  }
  if (s.gust > 2.5 && s.phase === 'flying')
    text(ctx, '💨 GUST', W - 30 * u, 352 * u, 26 * u, '#dff2ff', 'right', 800);

  // transient message (ring refill, scrape, parcel…)
  if (s.messageT > 0 && s.message) {
    ctx.globalAlpha = clamp(s.messageT, 0, 1);
    panel(ctx, W / 2 - 340 * u, H * 0.285, 680 * u, 66 * u, 16 * u);
    text(ctx, s.message, W / 2, H * 0.285 + 34 * u, 32 * u, '#ffd94d', 'center');
    ctx.globalAlpha = 1;
  }

  // cover header (screenshot staging + title backdrop)
  if (opts.coverHeader) {
    const hg = ctx.createLinearGradient(0, 0, 0, 190 * u);
    hg.addColorStop(0, 'rgba(8,38,72,0.82)'); hg.addColorStop(1, 'rgba(8,38,72,0)');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 190 * u);
    text(ctx, '🏮 LANTERN POST', W / 2, 58 * u, 72 * u, '#ffffff', 'center');
    text(ctx, 'THREAD THE RINGS · LAND THE MAIL — RINGS REFILL YOUR TANK',
      W / 2, 118 * u, 30 * u, '#ffd94d', 'center', 800);
  }
}
