// DOM interface: HUD, creel rail, and the panels (title, catch card,
// ledger, shop, day end). The canvas paints the pier; this keeps the books.

import { BAITS, RODS, LINES, RARITY_COLOR } from './species.js';
import { drawFish } from './fishart.js';

const $ = (id) => document.getElementById(id);
export const els = {
  day: $('hud-day'), clock: $('hud-clock'), coins: $('hud-coins'),
  targetNum: $('hud-target-num'), targetFill: $('target-fill'), worth: $('hud-worth'),
  creelCount: $('creel-count'), creelList: $('creel-list'), creelValue: $('creel-value'),
  creelGear: $('creel-gear'), prompt: $('prompt'), baitBar: $('bait-bar'),
  overlay: $('overlay'), panel: $('panel'), sr: $('sr-status'),
  btnLedger: $('btn-ledger'), btnShop: $('btn-shop'), btnHome: $('btn-home'),
  btnSound: $('btn-sound'),
};

export function fmtClock(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function creelValue(game) {
  return game.creel.reduce((sum, c) => sum + c.value, 0);
}
export function worth(game) {
  return game.coins + creelValue(game);
}

export function renderHud(game) {
  els.day.textContent = game.day;
  els.clock.textContent = fmtClock(game.minutes);
  els.coins.textContent = game.coins;
  els.targetNum.textContent = game.target;
  const w = worth(game);
  els.targetFill.style.width = `${Math.min(100, (w / game.target) * 100)}%`;
  els.worth.textContent = w >= game.target
    ? `worth ${w}c — target met, head home or fish on`
    : `worth ${w}c · ${game.target - w}c to go · dark at 20:30`;

  els.creelCount.textContent = `${game.creel.length} fish`;
  els.creelValue.textContent = `${creelValue(game)}c`;
  if (!game.creel.length) {
    els.creelList.innerHTML = '<li class="empty">Empty — the first cast is yours.</li>';
  } else {
    els.creelList.innerHTML = game.creel.slice(-6).reverse().map((c) => `
      <li><span class="dot" style="background:${c.species.body}"></span>
      <span class="fish-name">${c.species.name}</span>
      <span class="fish-meta">${c.kg.toFixed(2)} kg · ${c.value}c</span></li>`).join('');
  }
  els.creelGear.innerHTML =
    `${RODS[game.rod].name} · ${LINES[game.line].name}` +
    (game.lantern ? '<br>Harbor lantern lit' : '') +
    `<br>Caught today: ${game.dayLog.length}` +
    (game.best ? `<br>Best: ${game.best.species.name} ${game.best.kg.toFixed(2)} kg` : '');

  els.baitBar.innerHTML = BAITS.map((bait, i) => {
    const count = bait.id === 'worm' ? '∞' : game.baitCounts[bait.id];
    const disabled = bait.id !== 'worm' && game.baitCounts[bait.id] <= 0;
    return `<button type="button" class="bait-btn ${game.bait === bait.id ? 'active' : ''}"
      data-bait="${bait.id}" ${disabled ? 'disabled' : ''}>
      <span>${i + 1} · ${bait.name} × ${count}</span><small>${bait.note}</small></button>`;
  }).join('');

  const prompt = promptFor(game);
  els.prompt.textContent = prompt.text;
  els.prompt.classList.toggle('alert', Boolean(prompt.alert));
  els.sr.textContent = prompt.text;
}

function promptFor(game) {
  switch (game.phase) {
    case 'title': return { text: 'Duskline — reach the festival target before dark' };
    case 'idle': return { text: game.minutes >= 1230
      ? 'Dark. Time to count the day.'
      : 'Hold Space or mouse to charge your cast — land it in a zone' };
    case 'charging': return { text: 'Release to cast — further reaches deeper water' };
    case 'casting': return { text: 'Away it goes…' };
    case 'waiting': return { text: game.nibbleFlash > 0
      ? 'A nibble… wait for the real bite'
      : 'Watch the bobber. Click the instant it plunges' };
    case 'bite': return { text: 'BITE! Click or press Space — now!', alert: true };
    case 'reeling': return { text: game.surge
      ? 'It surges — ease off or the line snaps!'
      : 'Hold to reel. Keep the needle in the green' };
    case 'landing': return { text: 'Got it! Onto the boards it comes' };
    case 'result': return { text: game.resultText || '' };
    case 'dayend': return { text: 'The lamps are lit. The day is counted.' };
    default: return { text: '' };
  }
}

export function showPanel(html) {
  els.panel.innerHTML = html;
  els.overlay.hidden = false;
}
export function hidePanel() {
  els.overlay.hidden = true;
  els.panel.innerHTML = '';
}
export function panelOpen() {
  return !els.overlay.hidden;
}

export function showTitle(game, actions) {
  showPanel(`
    <h1>DUSKLINE</h1>
    <div class="tagline">one evening on the pier</div>
    <p>The Harbor Festival needs <b>${game.target} coins</b> of fish before dark at 20:30.
    Cast into the reed shallows, the old posts, or the deep channel — each water keeps
    different fish, and the rare ones only rise as the light fails. Sell your creel,
    buy better bait and gear, and mind the line when something big surges.</p>
    <div class="howto">
      <div><b>1 · Cast</b>Hold <kbd>Space</kbd> or mouse to charge, release to cast.
      Aim with the mouse or <kbd>&larr;</kbd><kbd>&rarr;</kbd>. Power picks your zone.</div>
      <div><b>2 · Hook</b>Shadows circle the bobber. Nibbles tease — click only when
      the <b>!</b> pops and the bobber plunges.</div>
      <div><b>3 · Reel</b>Hold to wind in, ease off in a surge. Red snaps the line,
      slack lets it shake free. Keep the needle green.</div>
    </div>
    <p>Miso the harbor cat supervises. <kbd>L</kbd> ledger · <kbd>B</kbd> shop · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> bait · <kbd>M</kbd> sound</p>
    <button type="button" class="primary big-btn" id="panel-start">Cast the first line</button>`);
  $('panel-start').addEventListener('click', actions.start);
  $('panel-start').focus();
}

export function showCatchCard(game, caught, actions) {
  const s = caught.species;
  showPanel(`
    <div class="rarity" style="color:${RARITY_COLOR[s.rarity]}">${s.rarity} catch · #${game.dayLog.length} today</div>
    <h2>${s.name}</h2>
    <canvas class="fish-portrait" id="catch-portrait" width="460" height="190"></canvas>
    <div class="catch-weight">${caught.kg.toFixed(2)} kg</div>
    <div class="catch-value">worth ${caught.value}c at the harbor stall</div>
    <p><i>${s.blurb}</i></p>
    <p>Creel: ${game.creel.length} fish · ${creelValue(game)}c &nbsp;|&nbsp;
    Worth ${worth(game)}c of ${game.target}c &nbsp;|&nbsp; ${fmtClock(game.minutes)}</p>
    <div class="panel-actions">
      <button type="button" class="primary big-btn" id="panel-keep">Into the creel — fish on</button>
      <button type="button" id="panel-ledger2">Ledger</button>
      <button type="button" id="panel-shop2">Shop</button>
    </div>`);
  const portrait = $('catch-portrait').getContext('2d');
  const len = Math.min(350, 168 + caught.kg * 22);
  drawFish(portrait, s, 230, 95, len, { bend: 0.25, mouthOpen: true });
  $('panel-keep').addEventListener('click', actions.closePanel);
  $('panel-ledger2').addEventListener('click', () => actions.openLedger());
  $('panel-shop2').addEventListener('click', () => actions.openShop());
  $('panel-keep').focus();
}

export function showLedger(game, actions) {
  const rows = game.dayLog.length
    ? game.dayLog.map((c, i) => `<tr>
        <td>${i + 1}</td>
        <td><span class="dot" style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${c.species.body}"></span>
        ${c.species.name}</td>
        <td>${c.zoneName}</td><td>${fmtClock(c.atMinutes)}</td>
        <td class="num">${c.kg.toFixed(2)} kg</td>
        <td class="num">${c.value}c</td>
        <td>${c.sold ? 'sold' : 'in creel'}</td></tr>`).join('')
    : '<tr><td colspan="7"><i>Nothing yet. The water is patient.</i></td></tr>';
  const totalKg = game.dayLog.reduce((sum, c) => sum + c.kg, 0);
  showPanel(`
    <h2>Day ${game.day} ledger</h2>
    <div class="tagline">what the evening was worth</div>
    <table>
      <thead><tr><th>#</th><th>Fish</th><th>Water</th><th>Time</th>
      <th class="num">Weight</th><th class="num">Value</th><th></th></tr></thead>
      <tbody>${rows}
      <tr class="total-row"><td colspan="4">${game.dayLog.length} fish · ${game.casts} casts</td>
      <td class="num">${totalKg.toFixed(2)} kg</td>
      <td class="num">${game.dayLog.reduce((s, c) => s + c.value, 0)}c</td><td></td></tr></tbody>
    </table>
    <p>Coins ${game.coins}c · creel ${creelValue(game)}c · sold today ${game.soldTotal}c ·
    worth <b>${worth(game)}c</b> of the ${game.target}c festival target.</p>
    <div class="panel-actions">
      <button type="button" class="primary" id="panel-sell" ${game.creel.length ? '' : 'disabled'}>
        Sell the creel (${creelValue(game)}c)</button>
      <button type="button" id="panel-shop3">Harbor shop</button>
      <button type="button" id="panel-close">Back to the pier</button>
    </div>`);
  $('panel-sell').addEventListener('click', () => { actions.sellAll(); showLedger(game, actions); });
  $('panel-shop3').addEventListener('click', () => actions.openShop());
  $('panel-close').addEventListener('click', actions.closePanel);
}

export function showShop(game, actions) {
  const item = (id, title, desc, price, owned) => `
    <div class="shop-item"><b>${title}</b><p>${desc}</p>
    <button type="button" data-buy="${id}" ${owned || game.coins < price ? 'disabled' : ''}>
      ${owned ? 'Yours' : `Buy · ${price}c`}</button></div>`;
  showPanel(`
    <h2>Harbor shop</h2>
    <div class="tagline">coins ${game.coins}c · creel worth ${creelValue(game)}c</div>
    <div class="shop-grid">
      ${item('shrimp', `Shrimp bait ×5 (have ${game.baitCounts.shrimp})`,
        'Bites come faster, and better fish nose in.', 30, false)}
      ${item('glow', `Glow lures ×3 (have ${game.baitCounts.glow})`,
        'A small green moon on a hook. Rare fish cannot resist dusk light.', 80, false)}
      ${game.rod < RODS.length - 1
        ? item('rod', RODS[game.rod + 1].name,
            'Winds faster and casts further into the channel.', RODS[game.rod + 1].price, false)
        : item('rod', RODS[game.rod].name, 'The best rod on the pier.', 0, true)}
      ${game.line < LINES.length - 1
        ? item('line', LINES[game.line + 1].name,
            'Holds through harder surges before it snaps.', LINES[game.line + 1].price, false)
        : item('line', LINES[game.line].name, 'It will hold Old Bram himself.', 0, true)}
      ${item('lantern', 'Harbor lantern',
        'Night fish rise earlier and rarer under its light.', 120, game.lantern)}
      <div class="shop-item"><b>Sell the creel</b>
        <p>${game.creel.length} fish, ${creelValue(game)}c at the stall. The buyer is honest, mostly.</p>
        <button type="button" data-buy="sell" ${game.creel.length ? '' : 'disabled'}>
          Sell all · ${creelValue(game)}c</button></div>
    </div>
    <div class="panel-actions">
      <button type="button" id="panel-ledger3">Ledger</button>
      <button type="button" class="primary" id="panel-close2">Back to the pier</button>
    </div>`);
  els.panel.querySelectorAll('[data-buy]').forEach((btn) => {
    btn.addEventListener('click', () => { actions.buy(btn.dataset.buy); showShop(game, actions); });
  });
  $('panel-ledger3').addEventListener('click', () => actions.openLedger());
  $('panel-close2').addEventListener('click', actions.closePanel);
}

export function showDayEnd(game, win, actions) {
  const totalKg = game.dayLog.reduce((sum, c) => sum + c.kg, 0);
  showPanel(`
    <div class="rarity" style="color:${win ? '#ffd23d' : '#cfe2ef'}">
      ${win ? 'festival target met' : 'the light ran out'}</div>
    <h2>${win ? 'The festival table is full' : 'Dark water, honest effort'}</h2>
    <p>${win
      ? `Day ${game.day} ends with <b>${game.coins}c</b> in hand — past the ${game.target}c target.
         Miso accepts a minnow as her fee. Tomorrow the festival asks for more.`
      : `Day ${game.day} ends at <b>${game.coins}c</b> of the ${game.target}c target.
         The fish keep their secrets tonight; your gear and coins carry over.`}</p>
    <table><tbody>
      <tr><td>Fish caught</td><td class="num">${game.dayLog.length} (${totalKg.toFixed(2)} kg)</td></tr>
      <tr><td>Casts</td><td class="num">${game.casts}</td></tr>
      <tr><td>Best catch</td><td class="num">${game.best
        ? `${game.best.species.name} · ${game.best.kg.toFixed(2)} kg · ${game.best.value}c` : '—'}</td></tr>
      <tr><td>Gear kept</td><td class="num">${RODS[game.rod].name} · ${LINES[game.line].name}${game.lantern ? ' · lantern' : ''}</td></tr>
      <tr class="total-row"><td>Coins carried on</td><td class="num">${game.coins}c</td></tr>
    </tbody></table>
    <button type="button" class="primary big-btn" id="panel-next">
      ${win ? `Begin day ${game.day + 1}` : 'Try the evening again'}</button>`);
  $('panel-next').addEventListener('click', () => actions.nextDay(win));
  $('panel-next').focus();
}
