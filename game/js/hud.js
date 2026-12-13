// hud.js — everything that is not water: the side panel with the clock, the
// spots, the day's log and what it has earned, plus the end-of-day tally.
// The panel never covers the scene.

import { SCENE_W, W, H, clockOf, phaseOf } from './lake.js';
import { SPOTS, drawFish } from './fish.js';
import { roundRect } from './cast.js';
import { drawShop, gearName } from './shop.js';

const PX = SCENE_W;
const PW = W - SCENE_W;

export function drawPanel(ctx, S) {
  ctx.save();
  const grad = ctx.createLinearGradient(PX, 0, W, 0);
  grad.addColorStop(0, '#16222e');
  grad.addColorStop(1, '#101922');
  ctx.fillStyle = grad;
  ctx.fillRect(PX, 0, PW, H);
  ctx.fillStyle = 'rgba(255,209,102,0.5)';
  ctx.fillRect(PX, 0, 2, H);

  const x = PX + 18;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 23px system-ui, sans-serif';
  ctx.fillText('Last Light Lagoon', x, 36);
  ctx.fillStyle = '#a9c2d4';
  ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillText('One day, three spots, whatever bites.', x, 56);

  // clock + day progress
  const phaseNames = { dawn: 'Dawn', day: 'Daytime', dusk: 'Dusk', night: 'Night' };
  ctx.fillStyle = '#f2f6fa';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText(clockOf(S.dayT), x, 90);
  ctx.fillStyle = '#a9c2d4';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(phaseNames[phaseOf(S.dayT)], x + 76, 90);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, 98, PW - 36, 6, 3);
  ctx.fill();
  const dayGrad = ctx.createLinearGradient(x, 0, x + PW - 36, 0);
  dayGrad.addColorStop(0, '#e8907c');
  dayGrad.addColorStop(0.45, '#ffd166');
  dayGrad.addColorStop(0.85, '#f08a5c');
  dayGrad.addColorStop(1, '#5b7a99');
  ctx.fillStyle = dayGrad;
  roundRect(ctx, x, 98, (PW - 36) * Math.min(1, S.dayT), 6, 3);
  ctx.fill();

  if (S.shopOpen) {
    drawShop(ctx, S);
  } else {
    drawSpots(ctx, S, x);
    drawLog(ctx, S, x);
  }

  drawFooter(ctx, S, x);
  ctx.restore();
}

function drawSpots(ctx, S, x) {
  let y = 124;
  ctx.fillStyle = '#a9c2d4';
  ctx.font = '800 11.5px system-ui, sans-serif';
  ctx.fillText('FISHING SPOT  (keys 1–3)', x, y);
  y += 8;
  SPOTS.forEach((spot, i) => {
    const active = S.spot === spot.id;
    ctx.fillStyle = active ? 'rgba(232,163,61,0.92)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, y, PW - 36, 30, 9);
    ctx.fill();
    ctx.fillStyle = active ? '#2a1a05' : '#e8eef4';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${spot.name}`, x + 12, y + 20);
    if (active) {
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(spot.hint, x + PW - 48, y + 20);
      ctx.textAlign = 'left';
    }
    S.clickTargets.push({ x, y, w: PW - 36, h: 30, action: 'spot', id: spot.id });
    y += 36;
  });
}

function drawLog(ctx, S, x) {
  let y = 256;
  ctx.fillStyle = '#a9c2d4';
  ctx.font = '800 11.5px system-ui, sans-serif';
  ctx.fillText(`DAY LOG — ${S.caught} CAUGHT · ${S.earned} COINS EARNED`, x, y);
  y += 12;
  if (S.log.length === 0) {
    ctx.fillStyle = '#7d94a8';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('Nothing yet. The lagoon is patient;', x, y + 18);
    ctx.fillText('be patient back.', x, y + 38);
    return;
  }
  for (const entry of S.log.slice(-4).reverse()) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, PW - 36, 28, 8);
    ctx.fill();
    drawFish(ctx, entry.species, x + 38, y + 14, 44, 1, 1.2, false);
    ctx.fillStyle = '#f2f6fa';
    ctx.font = '700 13.5px system-ui, sans-serif';
    ctx.fillText(entry.species.name, x + 70, y + 19);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfe0ec';
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText(`${entry.kg.toFixed(2)} kg`, x + PW - 96, y + 19);
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 13.5px system-ui, sans-serif';
    ctx.fillText(`+${entry.coins}¢`, x + PW - 48, y + 19);
    ctx.textAlign = 'left';
    y += 33;
  }
}

function drawFooter(ctx, S, x) {
  // coins + gear summary + shop button
  const y = H - 64;
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`🪙 ${S.coins}`, x, y + 8);
  ctx.fillStyle = '#a9c2d4';
  ctx.font = '600 11.5px system-ui, sans-serif';
  ctx.fillText(`${gearName(S, 'rod')} · ${gearName(S, 'line')}`, x, y + 28);
  ctx.fillText(`${gearName(S, 'reel')} · ${gearName(S, 'lure')}`, x, y + 44);
  const bx = W - 128, by = y - 14, bw = 110, bh = 40;
  ctx.fillStyle = S.shopOpen ? '#e8a33d' : 'rgba(255,255,255,0.10)';
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.fillStyle = S.shopOpen ? '#2a1a05' : '#f2f6fa';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(S.shopOpen ? 'Close [B]' : 'Tackle [B]', bx + bw / 2, by + 26);
  ctx.textAlign = 'left';
  S.clickTargets.push({ x: bx, y: by, w: bw, h: bh, action: 'shop' });
}

// A line of guidance over the lower scene, kept clear of the water action.
export function drawMessage(ctx, S) {
  if (!S.message) return;
  ctx.save();
  ctx.font = '700 16px system-ui, sans-serif';
  const w = ctx.measureText(S.message).width + 36;
  const x = (SCENE_W - w) / 2, y = H - 46;
  ctx.fillStyle = 'rgba(10,18,26,0.72)';
  roundRect(ctx, x, y, w, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#f2f6fa';
  ctx.textAlign = 'center';
  ctx.fillText(S.message, SCENE_W / 2, y + 22);
  ctx.restore();
}

// End of day: what the day was worth, in full.
export function drawTally(ctx, S) {
  const cardW = 470, cardH = 356;
  const x = (SCENE_W - cardW) / 2, y = 50;
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,22,0.55)';
  ctx.fillRect(0, 0, SCENE_W, H);
  ctx.fillStyle = 'rgba(14,24,36,0.94)';
  roundRect(ctx, x, y, cardW, cardH, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, cardW, cardH, 18);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText('THE DAY IS DONE', x + cardW / 2, y + 38);
  ctx.fillStyle = '#f2f6fa';
  ctx.font = '900 30px system-ui, sans-serif';
  ctx.fillText('What the day was worth', x + cardW / 2, y + 74);

  const biggest = S.log.reduce((a, e) => (!a || e.kg > a.kg ? e : a), null);
  const speciesCount = new Set(S.log.map((e) => e.species.id)).size;
  const rows = [
    ['Fish landed', String(S.caught)],
    ['Coins earned at the dock', `${S.earned}¢`],
    ['Coins in pocket', `${S.coins}¢`],
    ['Species met', `${speciesCount} of 10`],
    ['Biggest catch', biggest ? `${biggest.species.name}, ${biggest.kg.toFixed(2)} kg` : '—'],
  ];
  let ry = y + 116;
  for (const [label, value] of rows) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a9c2d4';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(label, x + 44, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f2f6fa';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(value, x + cardW - 44, ry);
    ry += 32;
  }
  if (biggest) drawFish(ctx, biggest.species, x + cardW / 2, ry - 4, 104, 1, 1.4, false);
  const grade = S.earned >= 420 ? 'A legendary day on the lagoon.'
    : S.earned >= 260 ? 'The dock talk will mention you.'
    : S.earned >= 140 ? 'A respectable day\'s fishing.'
    : S.caught > 0 ? 'Quiet water, but you ate.'
    : 'The fish tell stories about you now.';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(grade, x + cardW / 2, y + cardH - 44);
  ctx.fillStyle = '#a9c2d4';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText('Press R or click to fish another day — gear and coins carry over.', x + cardW / 2, y + cardH - 20);
  ctx.restore();
}
