// reel.js — the fight. A hooked fish alternates runs and rests; reeling into
// a run loads the line toward snapping, resting is when you win line back.
// Read the fish, ease off, then wind: mashing loses fish.

import { SURFACE_Y, DOCK_X } from './lake.js';
import { drawFish } from './fish.js';
import { splash, roundRect } from './cast.js';

export function hookFish(S, catchRecord, audio) {
  S.mode = 'reeling';
  S.hooked = catchRecord;
  S.fight = {
    dist: Math.max(180, S.bobber.x - DOCK_X - 60), // pixels of line still out
    tension: 0.35,
    state: 'rest',
    stateT: 0.7,
    wiggle: 0,
    leap: 0,
    slackT: 0,
    overT: 0,
  };
  S.shadow = null;
  S.message = `Hooked! Something ${catchRecord.kg > 3 ? 'heavy' : 'lively'} — reel with SPACE, ease off on its runs.`;
  audio.hook();
}

export function updateReel(S, dt, holding, audio, onLanded, onLost) {
  const f = S.fight;
  const strength = S.hooked.fight;
  f.wiggle += dt * (6 + strength * 6);
  f.stateT -= dt;
  if (f.stateT <= 0) {
    if (f.state === 'rest') {
      f.state = 'run';
      f.stateT = 0.7 + S.rng() * 0.9 * (0.6 + strength);
      audio.run();
    } else {
      f.state = 'rest';
      f.stateT = 0.9 + S.rng() * 1.1;
    }
  }
  const reelPower = 62 + S.gear.reel * 26;
  const lineCap = 1 + S.gear.line * 0.22;

  if (f.state === 'run') {
    f.dist += (46 + strength * 74) * dt;               // it takes line
    f.tension += (holding ? 0.85 : 0.16) * (0.55 + strength) * dt;
    if (holding) f.dist -= reelPower * 0.22 * dt;      // winding barely helps mid-run
  } else {
    f.tension -= (holding ? 0.10 : 0.55) * dt;
    if (holding) {
      f.dist -= reelPower * dt;                        // rest is when you gain
      f.tension += 0.16 * dt;
    } else {
      f.dist += 7 * dt;                                // it drifts back out
    }
  }
  f.tension = Math.max(0, Math.min(1.25, f.tension));
  S.rodBend = Math.min(1, f.tension / lineCap);

  // slack line for too long and the hook shakes free
  if (f.tension < 0.06 && f.state === 'rest') f.slackT += dt; else f.slackT = 0;
  // over the line's limit, it is about to snap
  if (f.tension > lineCap) f.overT += dt; else f.overT = Math.max(0, f.overT - dt * 2);

  // the fish breaks the surface when close or when a run starts near the top
  f.leap = Math.max(0, f.leap - dt * 1.4);
  if (f.dist < 300 && f.state === 'run' && S.rng() < dt * 0.9) {
    f.leap = 1;
    splash(S, fishX(S), 9);
    audio.splash();
  }

  if (f.overT > 0.45) return onLost('snap');
  if (f.slackT > 2.6) return onLost('slack');
  if (f.dist <= 46) return onLanded();
}

export function fishX(S) {
  return DOCK_X + 70 + S.fight.dist;
}

export function fishY(S) {
  const f = S.fight;
  const depth = 34 + Math.min(70, f.dist * 0.12) + Math.sin(f.wiggle * 0.7) * 9;
  const leapArc = Math.sin(Math.min(1, f.leap) * Math.PI) * 74;
  return SURFACE_Y + depth - leapArc;
}

export function drawFight(ctx, S) {
  const f = S.fight;
  const x = fishX(S), y = fishY(S);
  const len = 62 + Math.min(58, S.hooked.kg * 11);
  const dir = f.state === 'run' ? 1 : -1; // runs away, faces you at rest
  const nearSurface = y < SURFACE_Y + 46;
  drawFish(ctx, S.hooked.species, x, y, len, dir, f.wiggle, !nearSurface);
  if (f.leap > 0.05) {
    // spray where it broke out, hugging the surface
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 9; i++) {
      const spread = (i / 8 - 0.5) * 96 + Math.sin(i * 12.9898) * 9;
      const lift = Math.sin((i / 8) * Math.PI) * 11 * f.leap + (i % 3) * 2;
      ctx.beginPath();
      ctx.arc(x + spread, SURFACE_Y + 3 - lift, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawTensionMeter(ctx, S);
}

function drawTensionMeter(ctx, S) {
  const f = S.fight;
  const lineCap = 1 + S.gear.line * 0.22;
  const mx = 300, my = 34, mw = 340;
  ctx.save();
  ctx.fillStyle = 'rgba(12,20,28,0.66)';
  roundRect(ctx, mx - 14, my - 26, mw + 28, 78, 12);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(f.state === 'run' ? 'IT RUNS — ease off!' : 'It rests — reel now!', mx, my - 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`${Math.max(0, Math.round(f.dist / 14))} m of line out`, mx + mw, my - 8);
  // tension bar with the snap zone marked
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, mx, my + 2, mw, 15, 7);
  ctx.fill();
  const frac = Math.min(1, f.tension / 1.25);
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#7fc97f');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(0.8, '#f08a3c');
  grad.addColorStop(1, '#e23b2e');
  ctx.fillStyle = grad;
  if (frac > 0.01) { roundRect(ctx, mx, my + 2, mw * frac, 15, 7); ctx.fill(); }
  const snapX = mx + mw * (lineCap / 1.25);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(snapX - 1.5, my - 2, 3, 23);
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SNAP', snapX, my + 32);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(232,238,244,0.85)';
  ctx.fillText('line tension', mx, my + 32);
  ctx.restore();
}

// The landing moment: the fish arcs onto the dock with visible weight, then a
// catch card names it, weighs it and prices it.
export function drawCatchCard(ctx, S) {
  const c = S.lastCatch;
  if (!c) return;
  const cardW = 380, cardH = 196;
  const x = 252, y = 66;
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,26,0.78)';
  roundRect(ctx, x, y, cardW, cardH, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, cardW, cardH, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LANDED!', x + cardW / 2, y + 30);
  drawFish(ctx, c.species, x + cardW / 2, y + 84, 190, 1, S.phase * 5, false);
  ctx.fillStyle = '#f2f6fa';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(c.species.name, x + cardW / 2, y + 146);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ec';
  ctx.fillText(`${c.kg.toFixed(2)} kg · sold at the dock for ${c.coins} coins`, x + cardW / 2, y + 172);
  ctx.restore();
}
