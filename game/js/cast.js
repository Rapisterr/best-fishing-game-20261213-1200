// cast.js — aiming, the power charge, the bobber's flight and float, and the
// bite: a shadow slides in, nibbles twice, then commits. Reading that moment
// is the first skill of the day.

import { SURFACE_Y, SCENE_W, rodTip } from './lake.js';
import { drawFish } from './fish.js';

export const CAST_MIN_X = 372;
export const CAST_MAX_X = 838;

// Where a full-power cast lands grows with the rod tier.
export function castRange(rodTier) {
  return CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * (0.72 + rodTier * 0.14);
}

export function startCharge(S) {
  S.mode = 'charging';
  S.power = 0;
  S.powerDir = 1;
}

export function updateCharge(S, dt) {
  S.power += S.powerDir * dt * 1.15;
  if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
  if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  S.aimLift = S.power * 0.8;
}

export function releaseCast(S, rng) {
  const tip = rodTip(S);
  const targetX = CAST_MIN_X + (castRange(S.gear.rod) - CAST_MIN_X) * S.power;
  S.bobber = {
    x: tip.x, y: tip.y, vx: 0, vy: 0,
    fromX: tip.x, fromY: tip.y, targetX,
    flight: 0, flightTime: 0.55 + S.power * 0.45,
    dip: 0, rings: [],
  };
  S.mode = 'casting';
  S.aimLift = 0;
  S.message = '';
  return targetX;
}

export function updateCastFlight(S, dt, audio) {
  const b = S.bobber;
  b.flight += dt / b.flightTime;
  if (b.flight >= 1) {
    b.x = b.targetX;
    b.y = SURFACE_Y + 4;
    S.mode = 'waiting';
    S.waitT = 0;
    S.biteAt = 1.6 + S.rng() * 3.2 - S.gear.lure * 0.45;
    S.nibbled = 0;
    S.shadow = null;
    splash(S, b.x, 7);
    audio.plip();
    S.message = 'Watch the bobber…';
    return;
  }
  const t = b.flight;
  b.x = b.fromX + (b.targetX - b.fromX) * t;
  const arc = Math.sin(t * Math.PI) * (120 + S.power * 90);
  b.y = b.fromY + (SURFACE_Y + 4 - b.fromY) * t - arc;
}

// While waiting, a fish shadow circles in; nibbles dip the bobber, then the
// real bite pulls it under and the hook window opens.
export function updateWaiting(S, dt, audio) {
  const b = S.bobber;
  S.waitT += dt;
  b.y = SURFACE_Y + 4 + Math.sin(S.phase * 2.2) * 1.8 - b.dip;
  b.dip = Math.max(0, b.dip - dt * 14);

  if (!S.shadow && S.waitT > S.biteAt - 1.5) {
    S.shadow = {
      x: b.x + (S.rng() > 0.5 ? 150 : -150),
      y: SURFACE_Y + 44 + S.rng() * 40,
      len: 52 + S.rng() * 46,
      species: null, // identity stays hidden until it is hooked
      wiggle: S.rng() * 6,
    };
  }
  if (S.shadow) {
    const sh = S.shadow;
    sh.wiggle += dt * 7;
    sh.x += (b.x - sh.x) * Math.min(1, dt * 1.5);
    sh.y += (SURFACE_Y + 30 - sh.y) * Math.min(1, dt * 1.2);
  }

  const nibbleTimes = [S.biteAt - 0.85, S.biteAt - 0.4];
  if (S.nibbled < 2 && S.waitT >= nibbleTimes[S.nibbled]) {
    S.nibbled++;
    b.dip = 5;
    splash(S, b.x, 3);
    audio.nibble();
  }
  if (S.waitT >= S.biteAt) {
    S.mode = 'bite';
    S.biteWindow = 0.95;
    b.dip = 13;
    splash(S, b.x, 10);
    audio.bite();
    S.message = 'BITE! Strike now — SPACE or click!';
  }
}

export function updateBite(S, dt, audio) {
  const b = S.bobber;
  S.biteWindow -= dt;
  b.y = SURFACE_Y + 4 + Math.sin(S.phase * 9) * 2.4 - 11;
  if (S.shadow) {
    S.shadow.wiggle += dt * 13;
    S.shadow.x += (b.x - S.shadow.x) * Math.min(1, dt * 6);
  }
  if (S.biteWindow <= 0) {
    S.mode = 'aim';
    S.bobber = null;
    S.shadow = null;
    S.rodBend = 0;
    S.message = 'Too slow — it spat the hook. Cast again.';
    audio.miss();
  }
}

export function splash(S, x, size) {
  S.rings.push({ x, y: SURFACE_Y + 5, r: 3, max: size * 3.2, alpha: 0.75 });
}

export function updateRings(S, dt) {
  for (const ring of S.rings) {
    ring.r += dt * 46;
    ring.alpha = Math.max(0, 0.75 * (1 - ring.r / ring.max));
  }
  S.rings = S.rings.filter((r) => r.alpha > 0.02);
}

export function drawBobberAndShadow(ctx, S) {
  if (S.shadow && (S.mode === 'waiting' || S.mode === 'bite')) {
    const sh = S.shadow;
    const dir = sh.x < (S.bobber ? S.bobber.x : sh.x) ? 1 : -1;
    drawFish(ctx, { shape: 'slim', pattern: 'plain', body: '', belly: '', fin: '' },
      sh.x, sh.y, sh.len, dir, sh.wiggle, true);
  }
  const b = S.bobber;
  if (!b) return;
  // rings first, under the bobber
  for (const ring of S.rings) {
    ctx.strokeStyle = `rgba(255,255,255,${ring.alpha})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(ring.x, ring.y, ring.r, ring.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // red-and-white bobber with a stem
  ctx.fillStyle = '#f4f1ea';
  ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.arc(b.x, b.y, 7, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#8c2f2c';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(b.x, b.y - 6); ctx.lineTo(b.x, b.y - 14); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(b.x, b.y - 15, 2.6, 0, Math.PI * 2); ctx.fill();
  if (S.mode === 'bite') {
    // the bite reads in frame: a bold mark over the bobber
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(90,50,0,0.85)';
    ctx.lineWidth = 3;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const pop = 1 + Math.sin(S.phase * 16) * 0.12;
    ctx.save();
    ctx.translate(b.x, b.y - 44);
    ctx.scale(pop, pop);
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

// The line from rod tip to whatever is on the end of it. Sag tells the story:
// slack line droops, a fighting fish pulls it straight and colours it by load.
export function drawLine(ctx, S, endX, endY, tension) {
  const tip = rodTip(S);
  const sag = (1 - tension) * 46;
  const midX = (tip.x + endX) / 2;
  const midY = Math.max(tip.y, endY) + sag - 8;
  const hot = Math.min(1, tension);
  ctx.strokeStyle = tension > 0.78
    ? `rgba(255,${Math.round(120 - hot * 60)},70,0.95)`
    : 'rgba(240,244,248,0.85)';
  ctx.lineWidth = tension > 0.78 ? 2.2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();
}

export function drawAimGuide(ctx, S) {
  if (S.mode !== 'aim' && S.mode !== 'charging') return;
  const reach = castRange(S.gear.rod);
  // landing zone the current power would reach
  const targetX = CAST_MIN_X + (reach - CAST_MIN_X) * (S.mode === 'charging' ? S.power : 0.55);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.setLineDash([5, 7]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(targetX, SURFACE_Y + 6, 30, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // power meter over the dock
  const mx = 120, my = 96, mw = 190;
  ctx.fillStyle = 'rgba(12,20,28,0.62)';
  roundRect(ctx, mx - 10, my - 30, mw + 20, 56, 10);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(S.mode === 'charging' ? 'Release to cast!' : 'Hold SPACE / mouse to charge', mx, my - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, mx, my, mw, 13, 6);
  ctx.fill();
  const p = S.mode === 'charging' ? S.power : 0;
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#7fc97f');
  grad.addColorStop(0.65, '#ffd166');
  grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  if (p > 0.01) { roundRect(ctx, mx, my, mw * p, 13, 6); ctx.fill(); }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
