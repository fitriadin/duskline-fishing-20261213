// Screenshot staging: ?shot=cover|bite|catch|ledger freezes the real game
// in a representative moment, so screenshots are renders of its own code.

import { SPECIES } from './species.js';
import * as ui from './ui.js';

function species(id) { return SPECIES.find((s) => s.id === id); }
function caught(id, kg, value, zoneName, atMinutes, sold = false) {
  return { species: species(id), kg, value, zoneName, atMinutes, sold };
}

const CREEL = [
  caught('sun-perch', 0.84, 46, 'Reed Shallows', 1052),
  caught('copper-bream', 1.62, 113, 'Old Posts', 1096),
  caught('pier-jack', 2.15, 183, 'Old Posts', 1128),
  caught('reed-dace', 0.41, 20, 'Reed Shallows', 1151),
];

export function applyShot(game, shot, actions) {
  game.frozen = true;
  game.t = 14.6;
  game.day = 1;
  game.target = 500;
  game.coins = 118;
  game.baitCounts = { shrimp: 4, glow: 2 };
  game.bait = 'shrimp';
  game.rod = 1;
  game.lantern = true;
  game.casts = 9;

  if (shot === 'cover') {
    // Mid-reel at sunset: an Emberfin surging on a taut line, creel counted.
    game.minutes = 1148;
    game.creel = CREEL.slice();
    game.dayLog = CREEL.slice();
    game.best = CREEL[2];
    game.phase = 'reeling';
    game.zone = { id: 'posts', name: 'Old Posts' };
    game.fish = { species: species('emberfin'), kg: 1.94, value: 291 };
    game.distance = 11.5;
    game.startDistance = 19;
    game.tension = 74;
    game.surge = true;
    game.bobberX = 428 + game.distance * 27;
  } else if (shot === 'bite') {
    // The plunge: bobber down, alert up, a Moon Koi shadow at the shallows.
    game.minutes = 1172;
    game.creel = CREEL.slice(0, 3);
    game.dayLog = CREEL.slice(0, 3);
    game.best = CREEL[2];
    game.phase = 'bite';
    game.zone = { id: 'shallow', name: 'Reed Shallows' };
    game.fish = { species: species('moon-koi'), kg: 2.3, value: 966 };
    game.bobberX = 588;
    game.shadows[0].species = species('moon-koi');
    game.shadows[0].x = 640;
    game.shadows[0].y = 514;
    game.shadows[0].len = 96;
    game.shadows[0].dir = -1;
  } else if (shot === 'catch') {
    // The catch card: a Moon Koi counted into the creel at blue hour.
    game.minutes = 1186;
    const koi = caught('moon-koi', 2.31, 970, 'Reed Shallows', 1186);
    game.creel = [...CREEL, koi];
    game.dayLog = [...CREEL, koi];
    game.best = koi;
    game.phase = 'caught';
    ui.renderHud(game);
    ui.showCatchCard(game, koi, actions);
    return;
  } else if (shot === 'ledger') {
    // The day counted: every fish, water, weight and coin in the ledger.
    game.minutes = 1204;
    const extra = [
      caught('glass-minnow', 0.14, 6, 'Reed Shallows', 1038, true),
      caught('lantern-eel', 1.18, 201, 'Old Posts', 1164),
      caught('silver-pike', 3.42, 410, 'Deep Channel', 1192),
    ];
    game.dayLog = [extra[0], ...CREEL, extra[1], extra[2]];
    game.creel = [...CREEL, extra[1], extra[2]];
    game.soldTotal = 6;
    game.best = extra[2];
    game.phase = 'idle';
    ui.renderHud(game);
    ui.showLedger(game, actions);
    return;
  } else {
    game.phase = 'idle';
    game.minutes = 1105;
    game.creel = CREEL.slice(0, 2);
    game.dayLog = CREEL.slice(0, 2);
  }
  ui.renderHud(game);
}
