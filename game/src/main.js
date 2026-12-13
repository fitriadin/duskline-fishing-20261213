// Duskline game loop and state machine: aim, charge, cast, wait for the
// bite, hook, reel against the surge, land the fish, count the day.

import { SPECIES, BAITS, RODS, LINES, makeRng, rollFish } from './species.js';
import { drawScene, ZONES, HORIZON, ANGLER_X, PIER_Y } from './scene.js';
import * as ui from './ui.js';
import { initAudio, setMuted, isMuted, sfx, setReelSound } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 20261213);
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const game = {
  phase: 'title', t: 0, frozen: false,
  day: 1, minutes: 1020, coins: 40, target: 500,
  creel: [], dayLog: [], soldTotal: 0, casts: 0, best: null,
  bait: 'worm', baitCounts: { shrimp: 2, glow: 0 },
  rod: 0, line: 0, lantern: false,
  aim: 0.55, charge: 0, holding: false,
  bobberX: 700, zone: null, fish: null,
  waitTimer: 0, nibbles: [], nibbleFlash: 0, biteTimer: 0,
  tension: 0, distance: 0, startDistance: 0, surge: false, surgeTimer: 0,
  dangerTimer: 0, slackTimer: 0, resultText: '', resultTimer: 0,
  castAnim: null, landAnim: null,
  shadows: [], particles: [],
};

function baitDef() { return BAITS.find((b) => b.id === game.bait); }
function zoneAt(x) { return ZONES.find((z) => x >= z.x0 && x < z.x1) || ZONES[ZONES.length - 1]; }
function landingX(charge) {
  const reach = 800 * (1 + RODS[game.rod].castBonus) * (0.82 + game.aim * 0.36);
  return Math.min(1246, 446 + charge * reach);
}

// Ambient fish shadows cruise the zones whether or not a line is out.
function spawnShadow() {
  const zone = ZONES[Math.floor(rng() * ZONES.length)];
  const pool = SPECIES.filter((s) => s.zones.includes(zone.id));
  const species = pool[Math.floor(rng() * pool.length)];
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    species, dir,
    x: zone.x0 + rng() * (zone.x1 - zone.x0),
    y: 512 + rng() * 128,
    len: 52 + rng() * 66,
    speed: 14 + rng() * 26,
    phase: rng() * Math.PI * 2,
    zone,
  };
}
for (let i = 0; i < 8; i++) game.shadows.push(spawnShadow());

function splash(x, y, count, color = 'rgba(230,242,250,0.9)', power = 1) {
  for (let i = 0; i < count; i++) {
    game.particles.push({
      x, y,
      vx: (rng() - 0.5) * 150 * power,
      vy: -(40 + rng() * 150 * power),
      r: 1.4 + rng() * 2.6,
      age: 0, life: 0.45 + rng() * 0.4, color,
    });
  }
}

// ---- actions ---------------------------------------------------------------

const actions = {
  start() {
    initAudio();
    sfx.ui();
    ui.hidePanel();
    game.phase = 'idle';
    ui.renderHud(game);
  },
  closePanel() {
    sfx.ui();
    ui.hidePanel();
    if (game.phase === 'caught') game.phase = 'idle';
    checkDayEnd();
    ui.renderHud(game);
  },
  openLedger() { if (canOpenPanel()) { sfx.ui(); ui.showLedger(game, actions); } },
  openShop() { if (canOpenPanel()) { sfx.ui(); ui.showShop(game, actions); } },
  sellAll() {
    if (!game.creel.length) return;
    const value = ui.creelValue(game);
    for (const c of game.creel) c.sold = true;
    game.coins += value;
    game.soldTotal += value;
    game.creel = [];
    sfx.coin();
    ui.renderHud(game);
  },
  buy(id) {
    const spend = (price) => { if (game.coins < price) return false; game.coins -= price; return true; };
    if (id === 'sell') { actions.sellAll(); return; }
    if (id === 'shrimp' && spend(30)) game.baitCounts.shrimp += 5;
    else if (id === 'glow' && spend(80)) game.baitCounts.glow += 3;
    else if (id === 'rod' && game.rod < RODS.length - 1 && spend(RODS[game.rod + 1].price)) game.rod++;
    else if (id === 'line' && game.line < LINES.length - 1 && spend(LINES[game.line + 1].price)) game.line++;
    else if (id === 'lantern' && !game.lantern && spend(120)) game.lantern = true;
    else return;
    sfx.buy();
    ui.renderHud(game);
  },
  nextDay(win) {
    sfx.ui();
    if (win) { game.day++; game.target = 500 + (game.day - 1) * 300; }
    game.minutes = 1020;
    game.creel = [];
    game.dayLog = [];
    game.soldTotal = 0;
    game.casts = 0;
    game.best = null;
    game.coins = Math.max(game.coins, 40);
    game.phase = 'idle';
    ui.hidePanel();
    ui.renderHud(game);
  },
};

function canOpenPanel() {
  return ['idle', 'caught', 'result'].includes(game.phase) || ui.panelOpen();
}

function selectBait(id) {
  if (id !== 'worm' && game.baitCounts[id] <= 0) return;
  game.bait = id;
  sfx.ui();
  ui.renderHud(game);
}

function beginCharge() {
  if (game.phase !== 'idle' || ui.panelOpen()) return;
  game.phase = 'charging';
  game.charge = 0;
}

function releaseCast() {
  if (game.phase !== 'charging') return;
  const targetX = landingX(Math.max(0.06, game.charge));
  game.phase = 'casting';
  game.casts++;
  game.minutes += 8;
  if (game.bait !== 'worm') {
    game.baitCounts[game.bait]--;
    if (game.baitCounts[game.bait] <= 0) game.bait = 'worm';
  }
  game.castAnim = { t: 0, fromX: rodTip().x, fromY: rodTip().y, toX: targetX };
  sfx.cast();
  ui.renderHud(game);
}

function landCast() {
  game.bobberX = game.castAnim.toX;
  game.castAnim = null;
  game.zone = zoneAt(game.bobberX);
  game.fish = rollFish(rng, game.zone.id, game.minutes, baitDef(), game.lantern);
  splash(game.bobberX, HORIZON + 4, 16);
  sfx.splash();
  const speed = baitDef().biteSpeed * (game.lantern ? 0.85 : 1);
  game.waitTimer = (2.4 + rng() * 4.6) * speed;
  const nibbleCount = Math.floor(rng() * 3);
  game.nibbles = Array.from({ length: nibbleCount }, () => 0.3 + rng() * 0.55).sort();
  game.phase = 'waiting';
  ui.renderHud(game);
}

function hookAttempt() {
  if (game.phase === 'bite') {
    game.phase = 'reeling';
    game.distance = Math.max(4, (game.bobberX - 428) / 27);
    game.startDistance = game.distance;
    game.tension = 38;
    game.surge = false;
    game.surgeTimer = 1.5 + rng() * 1.2;
    game.dangerTimer = 0;
    game.slackTimer = 0;
    splash(game.bobberX, HORIZON + 4, 26, 'rgba(230,242,250,0.95)', 1.4);
    sfx.hook();
  } else if (game.phase === 'waiting') {
    // Struck at a nibble: usually scares it off, now and then it connects.
    if (game.nibbleFlash > 0 && rng() < 0.3) {
      game.phase = 'bite';
      game.biteTimer = 0.5;
      hookAttempt();
      return;
    }
    endAttempt('Too eager — the shadow bolts. Wait for the plunge.');
    sfx.miss();
  }
  ui.renderHud(game);
}

function endAttempt(text) {
  game.phase = 'result';
  game.resultText = text;
  game.resultTimer = 1.9;
  game.fish = null;
  setReelSound(false);
  ui.renderHud(game);
}

function landFish() {
  const caught = {
    ...game.fish,
    zoneName: game.zone.name,
    atMinutes: game.minutes,
    sold: false,
  };
  game.landAnim = {
    t: 0, caught,
    fromX: 428 + game.distance * 27, fromY: 512,
  };
  game.phase = 'landing';
  game.minutes += 4;
  setReelSound(false);
  splash(game.landAnim.fromX, HORIZON + 6, 34, 'rgba(230,242,250,0.95)', 1.7);
  sfx.splash(true);
  ui.renderHud(game);
}

function finishLanding() {
  const { caught } = game.landAnim;
  game.landAnim = null;
  game.creel.push(caught);
  game.dayLog.push(caught);
  if (!game.best || caught.kg > game.best.kg) game.best = caught;
  game.phase = 'caught';
  game.fish = null;
  sfx.catchJingle(caught.species.rarity === 'rare' || caught.species.rarity === 'legendary');
  ui.renderHud(game);
  ui.showCatchCard(game, caught, actions);
}

function checkDayEnd() {
  if (game.phase !== 'idle' || ui.panelOpen()) return;
  if (game.minutes >= 1230) endDay();
}

function endDay() {
  // The stall buys whatever is left in the creel as the lamps come on.
  const value = ui.creelValue(game);
  for (const c of game.creel) c.sold = true;
  game.coins += value;
  game.soldTotal += value;
  game.creel = [];
  game.phase = 'dayend';
  const win = game.coins >= game.target;
  sfx.dayEnd(win);
  ui.renderHud(game);
  ui.showDayEnd(game, win, actions);
}

// ---- simulation --------------------------------------------------------------

function rodTip() {
  const bend = game.phase === 'reeling' ? Math.min(1, game.tension / 130)
    : game.phase === 'charging' ? game.charge * 0.55 : 0.08;
  return {
    x: ANGLER_X + 148 + game.aim * 36 - bend * 30,
    y: PIER_Y - 196 + game.aim * 44 + bend * 52,
    bend,
  };
}

function update(dt) {
  game.t += dt;
  game.nibbleFlash = Math.max(0, game.nibbleFlash - dt);

  for (const s of game.shadows) {
    s.x += s.dir * s.speed * dt;
    s.y += Math.sin(game.t * 0.8 + s.phase) * 6 * dt;
    if (s.x < s.zone.x0 + 30) { s.dir = 1; }
    if (s.x > s.zone.x1 - 30) { s.dir = -1; }
  }
  // While waiting, one shadow drifts in to inspect the bobber.
  if (game.phase === 'waiting' && game.fish) {
    const s = game.shadows[0];
    s.species = game.fish.species;
    s.len = 58 + game.fish.kg * 13;
    const tx = game.bobberX + Math.sin(game.t * 0.7) * 46;
    s.x += (tx - s.x) * Math.min(1, dt * 0.8);
    s.y += (512 - s.y) * Math.min(1, dt * 0.8);
    s.dir = tx >= s.x ? 1 : -1;
  }

  game.particles = game.particles.filter((pt) => {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 520 * dt;
    return pt.age < pt.life;
  });

  switch (game.phase) {
    case 'charging':
      game.charge = Math.min(1, game.charge + dt / 1.15);
      break;
    case 'casting':
      game.castAnim.t += dt / 0.85;
      if (game.castAnim.t >= 1) landCast();
      break;
    case 'waiting': {
      game.waitTimer -= dt;
      const total = game.waitTimer;
      while (game.nibbles.length && total < game.nibbles[0] * 6) {
        game.nibbles.shift();
        game.nibbleFlash = 0.55;
        splash(game.bobberX, HORIZON + 4, 5, 'rgba(230,242,250,0.8)', 0.5);
        sfx.nibble();
      }
      if (game.waitTimer <= 0) {
        game.phase = 'bite';
        const rare = game.fish && (game.fish.species.rarity === 'rare'
          || game.fish.species.rarity === 'legendary');
        game.biteTimer = rare ? 0.78 : 1.0;
        splash(game.bobberX, HORIZON + 4, 20, 'rgba(230,242,250,0.95)', 1.2);
        sfx.bite();
        ui.renderHud(game);
      }
      break;
    }
    case 'bite':
      game.biteTimer -= dt;
      if (game.biteTimer <= 0) {
        endAttempt('It took the bait and was gone. A breath too slow.');
        sfx.miss();
      }
      break;
    case 'reeling': {
      const strength = game.fish.species.strength;
      game.surgeTimer -= dt;
      if (game.surgeTimer <= 0) {
        game.surge = !game.surge;
        game.surgeTimer = game.surge
          ? 0.85 + rng() * 0.6
          : Math.max(0.9, 2.3 - strength * 1.1) + rng() * 0.8;
        if (game.surge) {
          splash(428 + game.distance * 27, HORIZON + 8, 14, 'rgba(230,242,250,0.85)', 1.1);
          ui.renderHud(game);
        }
      }
      if (game.holding) {
        const rate = RODS[game.rod].reelRate * (1.18 - strength * 0.38) * (game.surge ? 0.32 : 1);
        game.distance -= rate * dt;
        game.tension += (game.surge ? 52 + strength * 58 : 24 + strength * 10) * dt;
      } else {
        game.tension -= 46 * dt;
        game.distance += (game.surge ? 1.4 + strength * 2.2 : 0.22) * dt;
      }
      game.tension = Math.max(0, Math.min(165, game.tension));
      setReelSound(game.holding, game.tension);

      if (game.tension > LINES[game.line].snap) {
        game.dangerTimer += dt;
        if (game.dangerTimer > 0.7) {
          endAttempt(`The ${LINES[game.line].name.toLowerCase()} snaps! It was a ${game.fish.species.name}.`);
          sfx.snap();
          break;
        }
      } else {
        game.dangerTimer = Math.max(0, game.dangerTimer - dt * 2);
      }
      if (game.tension < 9) {
        game.slackTimer += dt;
        if (game.slackTimer > 1.7) {
          endAttempt('Slack line — it shakes the hook free and is gone.');
          sfx.miss();
          break;
        }
      } else {
        game.slackTimer = Math.max(0, game.slackTimer - dt * 2);
      }
      if (game.distance <= 1.3) landFish();
      break;
    }
    case 'landing':
      game.landAnim.t += dt / 0.85;
      if (game.landAnim.t >= 1) finishLanding();
      break;
    case 'result':
      game.resultTimer -= dt;
      if (game.resultTimer <= 0) {
        game.phase = 'idle';
        game.minutes += 3;
        ui.renderHud(game);
        checkDayEnd();
      }
      break;
    default:
      break;
  }
}

// ---- view --------------------------------------------------------------------

function view() {
  const tip = rodTip();
  const v = {
    t: game.t,
    minutes: game.minutes,
    darkness: Math.min(1, Math.max(0, (game.minutes - 1020) / 210)),
    lantern: game.lantern,
    creelCount: game.creel.length,
    shadows: game.shadows,
    particles: game.particles,
    rodTip: tip,
    rodBend: tip.bend,
    lean: game.phase === 'reeling' ? -0.5 : game.phase === 'charging' ? -game.charge * 0.4 : 0,
    bobberX: game.bobberX,
    catExcited: ['bite', 'reeling', 'landing'].includes(game.phase),
    activeZone: game.phase === 'charging' ? zoneAt(landingX(game.charge)).id
      : game.zone && ['waiting', 'bite', 'reeling'].includes(game.phase) ? game.zone.id : null,
  };

  if (game.phase === 'idle' || game.phase === 'charging') {
    const lx = landingX(game.phase === 'charging' ? game.charge : 0.55);
    v.aim = { x: lx, cx: (tip.x + lx) / 2, cy: HORIZON - 190 - game.aim * 90 };
    if (game.phase === 'charging') v.charge = game.charge;
    v.lineTo = { x: tip.x + 4, y: tip.y + 26 };
    v.lineSlack = 0.25;
  } else if (game.phase === 'casting') {
    const a = game.castAnim;
    const x = a.fromX + (a.toX - a.fromX) * a.t;
    const y = a.fromY + (HORIZON - a.fromY) * a.t - Math.sin(a.t * Math.PI) * (150 + game.aim * 110);
    v.bobber = { x, dip: -6 };
    v.bobberX = x;
    v.lineTo = { x, y: y - 8 };
    v.lineSlack = 0.3 * (1 - a.t);
  } else if (game.phase === 'waiting' || game.phase === 'bite') {
    const dip = game.phase === 'bite' ? 13
      : game.nibbleFlash > 0 ? Math.sin(game.nibbleFlash * 22) * 4 + 3
      : Math.sin(game.t * 2.1) * 1.8;
    v.bobber = { x: game.bobberX, dip };
    v.biteAlert = game.phase === 'bite';
    v.lineTo = { x: game.bobberX, y: HORIZON - 16 + dip };
    v.lineSlack = 0.55;
  } else if (game.phase === 'reeling') {
    const fx = 428 + game.distance * 27;
    const fy = 522 + Math.sin(game.t * 2.6) * 16 - (game.surge ? 14 : 0);
    v.hookedFish = {
      species: game.fish.species, x: fx, y: fy,
      len: Math.min(200, 66 + game.fish.kg * 15), flip: true,
    };
    v.bobberX = fx;
    v.lineTo = { x: fx - (66 + game.fish.kg * 15) * 0.42, y: fy - 8 };
    v.lineSlack = Math.max(0, (30 - game.tension) / 90);
    v.tension = game.tension;
    v.surge = game.surge;
    v.distance = game.distance;
    v.reelProgress = 1 - game.distance / game.startDistance;
  } else if (game.phase === 'landing') {
    const a = game.landAnim;
    const x = a.fromX + (232 - a.fromX) * a.t;
    const y = a.fromY + (PIER_Y - 46 - a.fromY) * a.t - Math.sin(a.t * Math.PI) * 190;
    v.hookedFish = {
      species: a.caught.species, x, y,
      len: Math.min(200, 66 + a.caught.kg * 15), flip: true,
    };
    v.bobberX = x;
    v.lineTo = { x, y: y - 10 };
    v.lineSlack = 0.4;
  }
  return v;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) update(dt);
  drawScene(ctx, view());
  requestAnimationFrame(frame);
}

// ---- input -------------------------------------------------------------------

function press() {
  initAudio();
  if (ui.panelOpen() || game.frozen) return;
  if (game.phase === 'idle') beginCharge();
  else if (game.phase === 'bite' || game.phase === 'waiting') hookAttempt();
  else if (game.phase === 'reeling') game.holding = true;
}
function release() {
  if (game.phase === 'charging') releaseCast();
  game.holding = false;
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', release);
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const y = (e.clientY - rect.top) / rect.height;
  game.aim = Math.min(1, Math.max(0, 1.15 - y * 1.5));
});
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  initAudio();
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key === 'ArrowLeft') game.aim = Math.max(0, game.aim - 0.09);
  else if (e.key === 'ArrowRight') game.aim = Math.min(1, game.aim + 0.09);
  else if (e.key === '1') selectBait('worm');
  else if (e.key === '2') selectBait('shrimp');
  else if (e.key === '3') selectBait('glow');
  else if (e.key.toLowerCase() === 'l') actions.openLedger();
  else if (e.key.toLowerCase() === 'b') actions.openShop();
  else if (e.key.toLowerCase() === 'm') toggleSound();
  else if (e.key === 'Escape' && ui.panelOpen() && game.phase !== 'title' && game.phase !== 'dayend') {
    actions.closePanel();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release();
});

function toggleSound() {
  initAudio();
  const muted = setMuted(!isMuted());
  ui.els.btnSound.textContent = muted ? 'Sound off' : 'Sound on';
}
ui.els.btnLedger.addEventListener('click', () => { initAudio(); actions.openLedger(); });
ui.els.btnShop.addEventListener('click', () => { initAudio(); actions.openShop(); });
ui.els.btnHome.addEventListener('click', () => {
  initAudio();
  if (['idle', 'result', 'caught'].includes(game.phase)) {
    ui.hidePanel();
    game.phase = 'idle';
    endDay();
  }
});
ui.els.btnSound.addEventListener('click', toggleSound);
ui.els.baitBar.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-bait]');
  if (btn) selectBait(btn.dataset.bait);
});

// Hooks for the headless playtest: drive the same actions a player would.
window.__dusk = {
  game, actions,
  summary() {
    return {
      phase: game.phase, minutes: game.minutes, coins: game.coins,
      creel: game.creel.length, caught: game.dayLog.length,
      worth: ui.worth(game), target: game.target,
      tension: Math.round(game.tension), surge: game.surge,
      distance: Math.round(game.distance * 10) / 10,
      fish: game.fish ? game.fish.species.name : null,
    };
  },
  castAt(charge) { game.charge = charge; game.phase = 'charging'; releaseCast(); },
  forceBite() { if (game.phase === 'waiting') game.waitTimer = 0; },
  hook: hookAttempt,
  hold(value) { game.holding = value; },
};

const shot = params.get('shot');
if (shot) {
  applyShot(game, shot, actions);
} else {
  ui.showTitle(game, actions);
}
ui.renderHud(game);
requestAnimationFrame(frame);
