// The mail plane, drawn big in chase view: shaded fuselage, banking
// wings with roundels, tail fin with lantern emblem, spinning prop disc.
export function drawPlane(ctx, W, H, s, time) {
  const cx = W / 2;
  const cy = H * 0.66 - s.pitch * H * 0.16 + Math.sin(time * 7) * (s.stall ? 3.2 : 0.8);
  const scale = Math.min(W, H) / 720;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(s.bank * 0.82);
  ctx.scale(scale, scale);

  const cream = '#fff6e3', red = '#d63a2f', redDk = '#a8261d', teal = '#14586e';

  // wingtip trails at speed
  if (s.speed > 62) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 288, 18);
      ctx.quadraticCurveTo(dir * 300, 90, dir * 286, 168); ctx.stroke();
    }
  }

  // main wing (behind fuselage top edge, tips sweep slightly back)
  const wing = (dir) => {
    const g = ctx.createLinearGradient(0, -34, 0, 44);
    g.addColorStop(0, '#fffdf4'); g.addColorStop(0.55, cream); g.addColorStop(1, '#e8d5ae');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(dir * 26, -38); ctx.lineTo(dir * 292, -6); ctx.lineTo(dir * 300, 16);
    ctx.lineTo(dir * 288, 34); ctx.lineTo(dir * 30, 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    // red tip + aileron line + roundel
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.moveTo(dir * 248, -13); ctx.lineTo(dir * 292, -6); ctx.lineTo(dir * 300, 16);
    ctx.lineTo(dir * 288, 34); ctx.lineTo(dir * 248, 31); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(dir * 90, 34); ctx.lineTo(dir * 240, 27); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(dir * 150, -24); ctx.lineTo(dir * 152, 32); ctx.stroke();
    for (const [r, c] of [[30, red], [20, cream], [11, teal]]) {
      ctx.fillStyle = c; ctx.beginPath();
      ctx.ellipse(dir * 196, 4, r, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
    // nav light
    const blink = Math.sin(time * 6) > 0.55;
    ctx.fillStyle = dir < 0 ? '#ff4040' : '#2fe673';
    ctx.beginPath(); ctx.arc(dir * 296, 14, blink ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
    // strut
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(dir * 34, 66); ctx.lineTo(dir * 150, 26); ctx.stroke();
  };
  wing(-1); wing(1);

  // horizontal stabilizer (closest to camera, below tail)
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.moveTo(-128, 150); ctx.lineTo(128, 150); ctx.lineTo(112, 182); ctx.lineTo(-112, 182);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = red;
  ctx.fillRect(-128, 150, 34, 30); ctx.fillRect(94, 150, 34, 30);
  ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(-112, 150, 224, 32);

  // fuselage: nose far (top), tail near (bottom), shaded cylinder
  const fg = ctx.createLinearGradient(-52, 0, 52, 0);
  fg.addColorStop(0, '#c9b18a');
  fg.addColorStop(0.28, cream); fg.addColorStop(0.5, '#fffdf6');
  fg.addColorStop(0.78, '#f0dcba'); fg.addColorStop(1, '#bfa27c');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, -196);
  ctx.bezierCurveTo(40, -188, 54, -120, 52, -40);
  ctx.bezierCurveTo(50, 50, 40, 128, 22, 176);
  ctx.quadraticCurveTo(0, 192, -22, 176);
  ctx.bezierCurveTo(-40, 128, -50, 50, -52, -40);
  ctx.bezierCurveTo(-54, -120, -40, -188, 0, -196);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
  // red cheatline
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.moveTo(-51, 6); ctx.quadraticCurveTo(0, 22, 51, 6);
  ctx.lineTo(49, 34); ctx.quadraticCurveTo(0, 50, -49, 34); ctx.closePath(); ctx.fill();
  // mail sacks bulge + parcel under belly
  if (s.parcels > 0) {
    ctx.fillStyle = '#b07a3f'; ctx.strokeStyle = '#7c5325'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-24, 62, 48, 38, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#7c5325';
    ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(0, 100);
    ctx.moveTo(-24, 81); ctx.lineTo(24, 81); ctx.stroke();
    ctx.fillStyle = '#fff6e3'; ctx.fillRect(-13, 70, 26, 13);
  }
  // cockpit canopy with glass highlight + pilot head
  const cg = ctx.createLinearGradient(-30, -150, 30, -60);
  cg.addColorStop(0, '#9fe3f2'); cg.addColorStop(0.5, teal); cg.addColorStop(1, '#0d3d4f');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.ellipse(0, -104, 31, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-11, -128, 8, 24, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -92, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = red;
  ctx.beginPath(); ctx.arc(0, -97, 13.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-13.5, -99, 27, 5);
  // engine cowling + exhausts
  ctx.fillStyle = redDk;
  ctx.beginPath(); ctx.ellipse(0, -178, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.beginPath(); ctx.ellipse(-30, -152, 7, 12, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(30, -152, 7, 12, -0.4, 0, Math.PI * 2); ctx.fill();

  // vertical tail fin with lantern emblem
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.moveTo(-9, 196); ctx.lineTo(-7, 96); ctx.quadraticCurveTo(0, 78, 16, 92);
  ctx.lineTo(30, 150); ctx.lineTo(24, 196); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = redDk; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(8, 132, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath(); ctx.arc(8, 132, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = redDk; ctx.fillRect(3, 112, 10, 6);

  // spinning prop: translucent disc + blurred blades at the nose
  const propA = time * (14 + s.throttle * 46);
  ctx.fillStyle = 'rgba(40,34,28,0.16)';
  ctx.beginPath(); ctx.ellipse(0, -198, 148, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,44,30,0.55)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const off of [0, Math.PI / 2]) {
    const a = propA + off;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -140, -198 + Math.sin(a) * -26);
    ctx.lineTo(Math.cos(a) * 140, -198 + Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(0, -198, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
