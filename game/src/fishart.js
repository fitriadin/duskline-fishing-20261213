// Procedural fish portraits: every species drawn from its shape, pattern
// and colors, so a Sun Perch never looks like a Lantern Eel.

const SHAPE = {
  round: { depth: 0.42, tail: 0.30, head: 0.30 },
  long: { depth: 0.26, tail: 0.26, head: 0.24 },
  deep: { depth: 0.58, tail: 0.26, head: 0.28 },
  eel: { depth: 0.20, tail: 0.34, head: 0.18 },
};

// Draw one fish centered at (x, y), nose pointing +x (flip mirrors it).
// opts: { flip, bend (-1..1 tail sway), silhouette, alpha, mouthOpen }
export function drawFish(ctx, species, x, y, length, opts = {}) {
  const shape = SHAPE[species.shape] || SHAPE.round;
  const bend = opts.bend || 0;
  const depth = length * shape.depth;
  const bodyLen = length * (1 - shape.tail);
  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  const body = opts.silhouette ? 'rgba(10,22,38,0.55)' : species.body;
  const belly = opts.silhouette ? 'rgba(10,22,38,0.55)' : species.belly;
  const fin = opts.silhouette ? 'rgba(10,22,38,0.55)' : species.fin;
  const mark = opts.silhouette ? 'rgba(10,22,38,0.55)' : species.mark;

  const noseX = bodyLen / 2;
  const tailBaseX = -bodyLen / 2;
  const sway = bend * length * 0.10;

  // Tail fin: a forked fan behind the body.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailBaseX + length * 0.04, 0);
  ctx.quadraticCurveTo(tailBaseX - length * shape.tail * 0.7, -depth * 0.52 + sway,
    tailBaseX - length * shape.tail, -depth * 0.64 + sway * 1.4);
  ctx.quadraticCurveTo(tailBaseX - length * shape.tail * 0.55, sway * 1.2,
    tailBaseX - length * shape.tail, depth * 0.64 + sway * 1.4);
  ctx.quadraticCurveTo(tailBaseX - length * shape.tail * 0.7, depth * 0.52 + sway,
    tailBaseX + length * 0.04, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-bodyLen * 0.24, -depth * 0.40);
  ctx.quadraticCurveTo(-bodyLen * 0.02, -depth * 0.78, bodyLen * 0.26, -depth * 0.36);
  ctx.quadraticCurveTo(0, -depth * 0.52, -bodyLen * 0.28, -depth * 0.38);
  ctx.fill();

  // Body: a teardrop, blunt at the head, narrow at the tail.
  const grad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(noseX - bodyLen * 0.18, -depth * 0.52, -bodyLen * 0.10, -depth * 0.50,
    tailBaseX, -depth * 0.14 + sway * 0.4);
  ctx.lineTo(tailBaseX, depth * 0.14 + sway * 0.4);
  ctx.bezierCurveTo(-bodyLen * 0.10, depth * 0.50, noseX - bodyLen * 0.18, depth * 0.52, noseX, 0);
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    ctx.clip();
    drawPattern(ctx, species, bodyLen, depth, mark);
    // Scale sheen: two soft arcs of light along the flank.
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, length * 0.012);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(noseX - bodyLen * (0.34 + i * 0.16), 0, depth * (0.30 + i * 0.05), -1.1, 1.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Pectoral fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  const pfX = noseX - bodyLen * 0.34;
  ctx.moveTo(pfX, depth * 0.08);
  ctx.quadraticCurveTo(pfX - length * 0.16, depth * 0.42, pfX - length * 0.05, depth * 0.52);
  ctx.quadraticCurveTo(pfX + length * 0.03, depth * 0.30, pfX, depth * 0.08);
  ctx.fill();

  if (!opts.silhouette) {
    // Eye with a catchlight.
    const eyeX = noseX - bodyLen * shape.head * 0.55;
    const eyeY = -depth * 0.14;
    const eyeR = Math.max(1.6, length * 0.028);
    ctx.fillStyle = '#14202e';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.35, eyeY - eyeR * 0.35, eyeR * 0.38, 0, Math.PI * 2); ctx.fill();
    // Mouth, open when hooked.
    ctx.strokeStyle = 'rgba(20,32,46,0.65)';
    ctx.lineWidth = Math.max(1, length * 0.010);
    ctx.beginPath();
    if (opts.mouthOpen) {
      ctx.arc(noseX - length * 0.015, depth * 0.04, length * 0.035, -0.9, 0.9);
    } else {
      ctx.arc(noseX - length * 0.01, 0, length * 0.045, 0.5, 1.5);
    }
    ctx.stroke();
    // Catfish whiskers.
    if (species.id === 'channel-catfish' || species.id === 'old-bram') {
      ctx.strokeStyle = 'rgba(20,32,46,0.55)';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(noseX - length * 0.02, depth * 0.10 * s);
        ctx.quadraticCurveTo(noseX + length * 0.10, depth * 0.34 * s,
          noseX + length * 0.16, depth * 0.30 * s);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawPattern(ctx, species, bodyLen, depth, mark) {
  ctx.fillStyle = mark;
  ctx.strokeStyle = mark;
  if (species.pattern === 'bands') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 4; i++) {
      const bx = bodyLen * (0.28 - i * 0.19);
      ctx.beginPath();
      ctx.ellipse(bx, 0, bodyLen * 0.045, depth * 0.52, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'stripes') {
    ctx.globalAlpha *= 0.6;
    ctx.lineWidth = Math.max(1.5, depth * 0.07);
    for (let i = 0; i < 3; i++) {
      const sy = -depth * 0.22 + i * depth * 0.22;
      ctx.beginPath();
      ctx.moveTo(bodyLen * 0.42, sy);
      ctx.quadraticCurveTo(0, sy + depth * 0.08, -bodyLen * 0.46, sy);
      ctx.stroke();
    }
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha *= 0.5;
    // Fixed spot field per species id, so portraits are stable frame to frame.
    let seed = 0;
    for (const ch of species.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = 0; i < 26; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sx = ((seed % 1000) / 1000 - 0.5) * bodyLen * 0.92;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sy = ((seed % 1000) / 1000 - 0.5) * depth * 0.78;
      const r = depth * (0.035 + ((seed >>> 8) % 40) / 1000);
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    // A dotted lantern line down the flank, with a soft halo.
    for (let i = 0; i < 7; i++) {
      const gx = bodyLen * (0.36 - i * 0.13);
      const gy = Math.sin(i * 1.1) * depth * 0.10;
      const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, depth * 0.22);
      halo.addColorStop(0, mark);
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(gx, gy, depth * 0.22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath(); ctx.arc(gx, gy, Math.max(1.2, depth * 0.035), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mark;
    }
  }
}
