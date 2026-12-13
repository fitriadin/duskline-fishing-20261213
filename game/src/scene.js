// The painted pier at dusk: sky, water, zones, angler, cat, line and bobber.
// Everything is drawn from the clock, so 17:00 gold becomes 20:30 indigo.

import { drawFish } from './fishart.js';

export const W = 1280;
export const H = 720;
export const HORIZON = 428;
export const PIER_Y = 472;
export const ANGLER_X = 292;
// Cast landing zones on the water, left to right.
export const ZONES = [
  { id: 'shallow', name: 'Reed Shallows', x0: 452, x1: 668, tint: 'rgba(87,200,169,0.13)' },
  { id: 'posts', name: 'Old Posts', x0: 668, x1: 934, tint: 'rgba(90,140,220,0.12)' },
  { id: 'deep', name: 'Deep Channel', x0: 934, x1: 1252, tint: 'rgba(52,44,140,0.20)' },
];

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

// Palette stops across the evening: golden hour, sunset, blue hour, night.
const SKY = [
  { at: 0.0, top: '#7fb2d9', mid: '#f2c98a', low: '#ffd9a0', waterTop: '#4e8fa8', waterDeep: '#1d4a63' },
  { at: 0.45, top: '#5a6fb0', mid: '#e88a5e', low: '#ffb37c', waterTop: '#3d6a94', waterDeep: '#16324e' },
  { at: 0.78, top: '#2c3568', mid: '#8a5a8e', low: '#e88a7c', waterTop: '#2a4a78', waterDeep: '#101f3a' },
  { at: 1.0, top: '#101736', mid: '#2c3568', low: '#5a4a7c', waterTop: '#1a3460', waterDeep: '#0a162c' },
];
function palette(p) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1].at) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (p - a.at) / (b.at - a.at)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'waterTop', 'waterDeep']) out[k] = mix(a[k], b[k], t);
  return out;
}

export function drawScene(ctx, view) {
  const { t, minutes } = view;
  const p = Math.min(1, Math.max(0, (minutes - 1020) / 210));
  const pal = palette(p);

  drawSky(ctx, pal, p, t);
  drawWater(ctx, pal, p, t, view);
  drawPier(ctx, t, view);
  drawAngler(ctx, view);
  drawLineAndBobber(ctx, view);
  drawParticles(ctx, view);

  // Vignette to settle the frame.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(6,10,24,0)');
  vg.addColorStop(1, 'rgba(6,10,24,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawSky(ctx, pal, p, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.62, pal.mid);
  sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 2);

  // Stars fade in with the blue hour.
  if (p > 0.5) {
    ctx.fillStyle = `rgba(255,250,230,${(p - 0.5) * 1.5})`;
    let seed = 1234567;
    for (let i = 0; i < 90; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sx = seed % W;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const sy = (seed % 300) + 8;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // The sun sinks toward the water; the moon climbs the other side.
  const sunX = 880 - p * 130;
  const sunY = 150 + p * 300;
  if (sunY < HORIZON + 30) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,214,150,0.85)');
    glow.addColorStop(0.25, 'rgba(255,170,100,0.38)');
    glow.addColorStop(1, 'rgba(255,150,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = '#ffe3ae';
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (p > 0.35) {
    const moonX = 1085, moonY = 330 - (p - 0.35) * 320;
    ctx.fillStyle = 'rgba(246,240,220,0.95)';
    ctx.beginPath(); ctx.arc(moonX, moonY, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.top;
    ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(moonX - 11, moonY - 5, 19, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Slow clouds, lit from below.
  ctx.fillStyle = 'rgba(255,226,200,0.5)';
  const clouds = [[210, 108, 150], [520, 72, 110], [1010, 128, 170], [700, 150, 90]];
  for (const [cx, cy, cw] of clouds) {
    const drift = ((t * 4 + cx) % (W + 320)) - 160;
    for (const [ox, oy, r] of [[0, 0, 0.32], [-0.34, 0.1, 0.24], [0.34, 0.12, 0.26], [0.05, -0.16, 0.26]]) {
      ctx.beginPath();
      ctx.ellipse(drift + ox * cw, cy + oy * cw * 0.4, cw * r, cw * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Distant headland and its lighthouse, right of frame.
  ctx.fillStyle = 'rgba(38,44,78,0.85)';
  ctx.beginPath();
  ctx.moveTo(980, HORIZON);
  ctx.quadraticCurveTo(1090, HORIZON - 74, 1180, HORIZON - 52);
  ctx.quadraticCurveTo(1240, HORIZON - 38, W, HORIZON - 30);
  ctx.lineTo(W, HORIZON);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.fillRect(1136, HORIZON - 118, 17, 62);
  ctx.fillStyle = '#b8402e';
  ctx.fillRect(1136, HORIZON - 104, 17, 11);
  ctx.fillRect(1136, HORIZON - 82, 17, 11);
  ctx.fillStyle = '#2c3048';
  ctx.fillRect(1132, HORIZON - 128, 25, 12);
  if (p > 0.3) {
    const sweep = Math.sin(t * 0.55) * 0.5 + 0.5;
    const beam = ctx.createLinearGradient(1144, HORIZON - 122, 1144 - 330, HORIZON - 60 - sweep * 90);
    beam.addColorStop(0, `rgba(255,240,190,${0.34 * p})`);
    beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(1144, HORIZON - 126);
    ctx.lineTo(1144 - 340, HORIZON - 96 - sweep * 90);
    ctx.lineTo(1144 - 340, HORIZON - 30 - sweep * 90);
    ctx.lineTo(1144, HORIZON - 116);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(1144, HORIZON - 121, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Left headland, lower.
  ctx.fillStyle = 'rgba(44,52,88,0.7)';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  ctx.quadraticCurveTo(120, HORIZON - 46, 300, HORIZON - 16);
  ctx.lineTo(430, HORIZON);
  ctx.closePath(); ctx.fill();
}

function drawWater(ctx, pal, p, t, view) {
  const water = ctx.createLinearGradient(0, HORIZON, 0, H);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = water;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);

  // Zone tints; their names are drawn after the posts so nothing covers them.
  for (const zone of ZONES) {
    ctx.fillStyle = zone.tint;
    ctx.fillRect(zone.x0, HORIZON, zone.x1 - zone.x0, H - HORIZON);
    if (view.activeZone === zone.id) {
      ctx.strokeStyle = 'rgba(255,217,160,0.5)';
      ctx.setLineDash([5, 7]);
      ctx.strokeRect(zone.x0 + 3, HORIZON + 40, zone.x1 - zone.x0 - 6, H - HORIZON - 102);
      ctx.setLineDash([]);
    }
  }

  // Sun glitter path.
  const sunX = 880 - p * 130;
  ctx.fillStyle = 'rgba(255,205,140,0.5)';
  let seed = 987654;
  for (let i = 0; i < 70; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const gy = HORIZON + 8 + (seed % 240);
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const spread = 26 + (gy - HORIZON) * 0.55;
    const gx = sunX + ((seed % 1000) / 1000 - 0.5) * 2 * spread
      + Math.sin(t * 1.7 + i * 1.3) * 6;
    const len = 8 + (gy - HORIZON) * 0.10;
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.fillRect(gx - len / 2, gy, len, 2.4);
  }
  ctx.globalAlpha = 1;

  // Surface wavelets.
  ctx.strokeStyle = 'rgba(230,242,250,0.28)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 5; row++) {
    const wy = HORIZON + 14 + row * 30;
    ctx.beginPath();
    for (let x = 400; x <= W; x += 16) {
      const yy = wy + Math.sin(x * 0.045 + t * 1.6 + row * 1.7) * 2.4;
      if (x === 400) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  drawUnderwater(ctx, t, view);

  // Zone names on dark pills, riding just under the surface.
  for (const zone of ZONES) {
    const active = view.activeZone === zone.id;
    const label = zone.name.toUpperCase();
    ctx.font = `700 ${active ? 14 : 12.5}px "Avenir Next", system-ui, sans-serif`;
    const w = ctx.measureText(label).width + 22;
    const cx = (zone.x0 + zone.x1) / 2;
    ctx.fillStyle = active ? 'rgba(90,52,18,0.78)' : 'rgba(10,20,40,0.55)';
    ctx.beginPath(); ctx.roundRect(cx - w / 2, HORIZON + 8, w, 22, 11); ctx.fill();
    ctx.fillStyle = active ? '#ffd9a0' : 'rgba(244,236,217,0.85)';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, HORIZON + 23);
  }

  // Fish shadows cruising under the surface, and the hooked fish itself.
  for (const s of view.shadows) {
    drawFish(ctx, s.species, s.x, s.y, s.len, {
      flip: s.dir < 0, bend: Math.sin(t * 3.2 + s.phase), silhouette: true, alpha: 0.75,
    });
  }
  if (view.hookedFish) {
    const f = view.hookedFish;
    drawFish(ctx, f.species, f.x, f.y, f.len, {
      flip: f.flip, bend: Math.sin(t * 9) * 0.9, mouthOpen: true,
    });
  }
}

function drawUnderwater(ctx, t, view) {
  // Reeds in the shallows.
  ctx.strokeStyle = 'rgba(46,110,84,0.85)';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 16; i++) {
    const rx = 462 + i * 13 + Math.sin(i * 7.3) * 5;
    const rh = 96 + ((i * 37) % 70);
    const sway = Math.sin(t * 0.9 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(rx, H - 56);
    ctx.quadraticCurveTo(rx + sway * 0.4, H - 56 - rh * 0.6, rx + sway, H - 56 - rh);
    ctx.stroke();
    if (i % 3 === 0) { // cattail head above the surface
      ctx.fillStyle = '#6a4a2c';
      ctx.beginPath();
      ctx.ellipse(rx + sway, H - 60 - rh, 4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Old posts standing in the middle water.
  for (const [px, ph] of [[700, 150], [792, 196], [884, 132]]) {
    ctx.fillStyle = 'rgba(74,56,40,0.92)';
    ctx.fillRect(px, HORIZON - ph * 0.42, 17, ph + 190);
    ctx.fillStyle = 'rgba(96,74,52,0.95)';
    ctx.fillRect(px, HORIZON - ph * 0.42, 6, ph + 190);
    ctx.strokeStyle = 'rgba(230,242,250,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(px + 8, HORIZON + 4, 24 + Math.sin(t * 1.8 + px) * 3, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Channel kelp and rocks in the deep.
  ctx.strokeStyle = 'rgba(30,90,80,0.8)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) {
    const kx = 972 + i * 32;
    const kh = 120 + ((i * 53) % 90);
    ctx.beginPath();
    ctx.moveTo(kx, H - 52);
    ctx.bezierCurveTo(kx + 16, H - 52 - kh * 0.4, kx - 16, H - 52 - kh * 0.7,
      kx + Math.sin(t * 0.7 + i * 2) * 10, H - 52 - kh);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(24,36,58,0.9)';
  for (const [rx, rw] of [[520, 90], [760, 120], [1040, 150], [1200, 110]]) {
    ctx.beginPath();
    ctx.ellipse(rx, H - 44, rw / 2, 26, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,240,250,0.4)';
  ctx.lineWidth = 1.2;
  let seed = 24680;
  for (let i = 0; i < 26; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const bx = 460 + (seed % 780);
    const by = H - 60 - ((t * 22 + i * 47) % 210);
    ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPier(ctx, t, view) {
  // Deck planks.
  ctx.fillStyle = '#6a4c34';
  ctx.fillRect(0, PIER_Y, 428, 16);
  ctx.fillStyle = '#7d5a3e';
  for (let x = 4; x < 428; x += 42) ctx.fillRect(x, PIER_Y, 36, 5);
  ctx.fillStyle = 'rgba(30,20,12,0.55)';
  for (let x = 40; x < 428; x += 42) ctx.fillRect(x, PIER_Y, 3, 16);
  // Support posts into the water.
  ctx.fillStyle = '#4e3826';
  for (const px of [36, 150, 264, 396]) {
    ctx.fillRect(px, PIER_Y + 14, 15, 168);
    ctx.strokeStyle = 'rgba(230,242,250,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px + 7, HORIZON + 52, 20 + Math.sin(t * 1.6 + px) * 3, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Cross brace.
  ctx.strokeStyle = '#4e3826';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(44, PIER_Y + 120); ctx.lineTo(262, PIER_Y + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(272, PIER_Y + 120); ctx.lineTo(402, PIER_Y + 22); ctx.stroke();

  // Lantern post at the pier end; the glow grows as night falls.
  const lx = 404;
  ctx.fillStyle = '#3d2c1e';
  ctx.fillRect(lx, PIER_Y - 128, 8, 128);
  ctx.fillRect(lx - 4, PIER_Y - 142, 30, 7);
  const lampGlow = 0.35 + view.darkness * 0.65;
  const glow = ctx.createRadialGradient(lx + 9, PIER_Y - 118, 2, lx + 9, PIER_Y - 118, view.lantern ? 210 : 120);
  glow.addColorStop(0, `rgba(255,205,120,${0.55 * lampGlow})`);
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 200, PIER_Y - 330, 420, 420);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(lx + 12, PIER_Y - 140); ctx.lineTo(lx + 12, PIER_Y - 132); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.roundRect(lx + 4, PIER_Y - 132, 16, 21, 5); ctx.fill();
  ctx.strokeStyle = '#2c2118';
  ctx.beginPath(); ctx.roundRect(lx + 4, PIER_Y - 132, 16, 21, 5); ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(lx + 12, PIER_Y - 121, 4.2, 0, Math.PI * 2); ctx.fill();

  // Creel basket beside the angler, lid ajar when it holds fish.
  const bx = 196, by = PIER_Y;
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(bx - 34, by); ctx.lineTo(bx - 27, by - 40); ctx.lineTo(bx + 27, by - 40); ctx.lineTo(bx + 34, by);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.6)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(bx - 33 + i * 2, by - i * 10); ctx.lineTo(bx + 33 - i * 2, by - i * 10); ctx.stroke();
  }
  ctx.save();
  ctx.translate(bx - 27, by - 40);
  ctx.rotate(view.creelCount > 0 ? -0.3 : -0.05);
  ctx.fillStyle = '#a07c4e';
  ctx.fillRect(0, -7, 56, 8);
  ctx.restore();
  if (view.creelCount > 0) {
    ctx.fillStyle = '#f4ecd9';
    ctx.font = '700 15px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(view.creelCount), bx, by - 14);
  }

  drawCat(ctx, t, view);
}

// Miso, the harbor cat, supervises every cast from the pier boards.
function drawCat(ctx, t, view) {
  const cx = 120, cy = PIER_Y;
  const excited = view.catExcited;
  ctx.fillStyle = '#23202e';
  // Tail, flicking faster when a fish is on.
  ctx.strokeStyle = '#23202e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const flick = Math.sin(t * (excited ? 7 : 1.6)) * (excited ? 16 : 7);
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy - 8);
  ctx.quadraticCurveTo(cx - 44, cy - 12, cx - 46 + flick, cy - 44 - (excited ? 10 : 0));
  ctx.stroke();
  // Sitting body and head.
  ctx.beginPath(); ctx.ellipse(cx, cy - 20, 19, 23, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 4, cy - 50, 14, 0, Math.PI * 2); ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + 4 + s * 11, cy - 58);
    ctx.lineTo(cx + 4 + s * 13, cy - 74);
    ctx.lineTo(cx + 4 + s * 2, cy - 62);
    ctx.closePath(); ctx.fill();
  }
  // Eyes track the bobber.
  ctx.fillStyle = '#ffd23d';
  const look = Math.max(-2.4, Math.min(2.4, (view.bobberX - cx) / 260));
  ctx.beginPath(); ctx.arc(cx + 8 + look, cy - 52, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 15 + look, cy - 52, 2.2, 0, Math.PI * 2); ctx.fill();
  // Front paws.
  ctx.fillStyle = '#23202e';
  ctx.fillRect(cx + 6, cy - 26, 6, 26);
  ctx.fillRect(cx + 15, cy - 26, 6, 26);
}

function drawAngler(ctx, view) {
  const x = ANGLER_X, feet = PIER_Y;
  const lean = view.lean || 0;
  const hipY = feet - 74;
  const shoulderX = x + 8 + lean * 14;
  const shoulderY = feet - 128;
  // Legs and boots.
  ctx.strokeStyle = '#2e3448';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, feet - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 22, feet - 6); ctx.stroke();
  ctx.fillStyle = '#1d1a24';
  ctx.fillRect(x - 26, feet - 8, 24, 8);
  ctx.fillRect(x + 14, feet - 8, 26, 8);
  // Coat: a warm rust silhouette against the sky.
  ctx.fillStyle = '#a84a34';
  ctx.beginPath();
  ctx.moveTo(x - 20, hipY + 16);
  ctx.quadraticCurveTo(x - 24, shoulderY + 6, shoulderX - 14, shoulderY - 6);
  ctx.lineTo(shoulderX + 18, shoulderY - 4);
  ctx.quadraticCurveTo(x + 28, hipY + 4, x + 24, hipY + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,150,0.35)';
  ctx.fillRect(shoulderX + 10, shoulderY - 2, 5, 62);
  // Head and wide-brim hat.
  ctx.fillStyle = '#e0aa7e';
  ctx.beginPath(); ctx.arc(shoulderX + 4, shoulderY - 24, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#54402a';
  ctx.beginPath(); ctx.ellipse(shoulderX + 4, shoulderY - 34, 27, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 2, shoulderY - 42, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b04e';
  ctx.fillRect(shoulderX - 13, shoulderY - 38, 30, 4);
  // Scarf tail in the evening breeze.
  ctx.strokeStyle = '#57c8a9';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6, shoulderY - 8);
  ctx.quadraticCurveTo(shoulderX - 34, shoulderY + 2 + Math.sin(view.t * 2.4) * 4,
    shoulderX - 44, shoulderY + 22 + Math.sin(view.t * 2.4 + 1) * 6);
  ctx.stroke();

  // Arms to the rod grip, then the rod itself, bending with the load.
  const gripX = shoulderX + 42, gripY = shoulderY + 34;
  ctx.strokeStyle = '#a84a34';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(shoulderX + 12, shoulderY + 8); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 6, shoulderY + 16); ctx.lineTo(gripX - 16, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e0aa7e';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();

  const tip = view.rodTip;
  const bend = view.rodBend || 0;
  const midX = (gripX + tip.x) / 2 + bend * 26;
  const midY = (gripY + tip.y) / 2 + bend * 34;
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(gripX - 22, gripY + 14); ctx.quadraticCurveTo(midX, midY, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,236,217,0.75)';
  ctx.lineWidth = 1.4;
  for (const tt of [0.35, 0.6, 0.85]) {
    const gx = (1 - tt) * (1 - tt) * (gripX - 22) + 2 * (1 - tt) * tt * midX + tt * tt * tip.x;
    const gy = (1 - tt) * (1 - tt) * (gripY + 14) + 2 * (1 - tt) * tt * midY + tt * tt * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel spool.
  ctx.fillStyle = '#c9a24e';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 14, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#54402a';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 14, 3.4, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, view) {
  const tip = view.rodTip;
  if (view.lineTo) {
    const to = view.lineTo;
    const slack = view.lineSlack || 0;
    const midX = (tip.x + to.x) / 2;
    const midY = (tip.y + to.y) / 2 + slack * 90 - (view.tension || 0) * 0.12;
    ctx.strokeStyle = view.tension > 78 ? 'rgba(255,150,120,0.95)' : 'rgba(244,244,230,0.85)';
    ctx.lineWidth = view.tension > 78 ? 1.9 : 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, to.x, to.y);
    ctx.stroke();
  }
  if (view.bobber) {
    const b = view.bobber;
    // Ripple rings.
    ctx.strokeStyle = 'rgba(230,242,250,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 2; i++) {
      const r = 12 + ((view.t * 14 + i * 16) % 30);
      ctx.globalAlpha = Math.max(0, 0.55 - r / 60);
      ctx.beginPath(); ctx.ellipse(b.x, HORIZON + 6, r, r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Red-and-white bobber, dipped by nibbles and plunged by a bite.
    const dip = b.dip || 0;
    ctx.save();
    ctx.translate(b.x, HORIZON + 2 + dip);
    ctx.rotate(Math.sin(view.t * 2.2) * 0.12 + dip * 0.02);
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d8402e';
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(-1.4, -20, 2.8, 12);
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.arc(0, -21, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (view.biteAlert) {
      const pop = 1 + Math.sin(view.t * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x, HORIZON - 58);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#d8402e';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff6e0';
      ctx.font = '900 30px "Avenir Next", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
  }
  // Aim guide and charge arc while casting.
  if (view.aim) {
    ctx.strokeStyle = 'rgba(255,217,160,0.55)';
    ctx.setLineDash([3, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(view.aim.cx, view.aim.cy, view.aim.x, HORIZON + 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,217,160,0.9)';
    ctx.beginPath(); ctx.ellipse(view.aim.x, HORIZON + 5, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (view.charge != null) {
    const cx = ANGLER_X + 70, cy = PIER_Y - 196;
    ctx.strokeStyle = 'rgba(244,236,217,0.35)';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(cx, cy, 34, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
    ctx.strokeStyle = view.charge > 0.86 ? '#ff8a5e' : '#f2b04e';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * view.charge);
    ctx.stroke();
    ctx.fillStyle = '#f4ecd9';
    ctx.font = '700 14px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAST', cx, cy + 5);
  }
  // Tension meter while reeling: green is safe, red snaps, grey slack escapes.
  if (view.tension != null) {
    const mx = W / 2 - 210, my = 118, mw = 420, mh = 20;
    ctx.fillStyle = 'rgba(10,16,34,0.72)';
    ctx.beginPath(); ctx.roundRect(mx - 14, my - 34, mw + 28, 86, 14); ctx.fill();
    ctx.fillStyle = '#f4ecd9';
    ctx.font = '700 14px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(view.surge ? 'IT SURGES — EASE OFF!' : 'LINE TENSION', mx, my - 12);
    ctx.textAlign = 'right';
    ctx.fillText(`${view.distance.toFixed(1)} m to the pier`, mx + mw, my - 12);
    const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
    grad.addColorStop(0, '#8a94a8');
    grad.addColorStop(0.22, '#57c8a9');
    grad.addColorStop(0.62, '#f2b04e');
    grad.addColorStop(0.86, '#d8402e');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.fill();
    const nx = mx + mw * Math.min(1, view.tension / 150);
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.moveTo(nx, my - 7); ctx.lineTo(nx - 8, my - 18); ctx.lineTo(nx + 8, my - 18);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2, my - 4, 4, mh + 8);
    // Distance progress.
    ctx.fillStyle = 'rgba(244,236,217,0.25)';
    ctx.beginPath(); ctx.roundRect(mx, my + 28, mw, 8, 4); ctx.fill();
    ctx.fillStyle = '#57c8a9';
    ctx.beginPath();
    ctx.roundRect(mx, my + 28, mw * Math.min(1, view.reelProgress), 8, 4);
    ctx.fill();
  }
}

function drawParticles(ctx, view) {
  for (const pt of view.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
