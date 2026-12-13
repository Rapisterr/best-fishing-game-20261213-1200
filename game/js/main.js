// main.js — Last Light Lagoon: one day of fishing, dawn to dark. This file
// owns the game state, the loop and the input, and stitches the modules
// together: lake.js (scene), fish.js (species), cast.js (aim/bite),
// reel.js (the fight), shop.js (tackle), hud.js (panel/tally), audio.js.

import { W, H, SCENE_W, SURFACE_Y, drawScene, phaseOf } from './lake.js';
import { SPECIES, rollCatch, drawFish } from './fish.js';
import {
  startCharge, updateCharge, releaseCast, updateCastFlight, updateWaiting,
  updateBite, updateRings, drawBobberAndShadow, drawLine, drawAimGuide, splash,
} from './cast.js';
import { hookFish, updateReel, drawFight, drawCatchCard, fishX, fishY } from './reel.js';
import { buyGear, GEAR } from './shop.js';
import { drawPanel, drawMessage, drawTally } from './hud.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// Deterministic RNG (mulberry32) so ?seed= and the staged shots replay alike.
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_SECONDS = 360; // a full day on the lagoon, dawn to dark

function freshState() {
  return {
    rng: makeRng(Number(params.get('seed')) || 20261213),
    phase: 0,                 // animation clock
    dayT: 0.02,               // 0 = 06:00, 1 = 20:00
    spot: 'reeds',
    mode: 'aim',              // aim|charging|casting|waiting|bite|reeling|landed|tally
    power: 0, powerDir: 1, aimLift: 0, rodBend: 0,
    bobber: null, shadow: null, rings: [],
    waitT: 0, biteAt: 0, nibbled: 0, biteWindow: 0,
    hooked: null, fight: null, lastCatch: null, landedT: 0,
    coins: 20, earned: 0, caught: 0, log: [],
    gear: { rod: 0, line: 0, reel: 0, lure: 0 },
    shopOpen: false, clickTargets: [],
    message: 'Hold SPACE to charge a cast. Spots 1–3, tackle B.',
    dayOver: false,
  };
}

const S = freshState();
let holding = false;

function speciesById(id) { return SPECIES.find((s) => s.id === id); }
function logEntry(id, kg, coins) { return { species: speciesById(id), kg, coins }; }

// Staged, deterministic scenes for screenshots (?shot=main|reel|shop|tally):
// real game states with the clock held, so the pictures show the game itself.
function stageShot(name) {
  S.rings = [];
  if (name === 'main') {
    S.dayT = 0.80; S.spot = 'pier'; S.phase = 2.4;
    S.coins = 96; S.earned = 148; S.caught = 5;
    S.gear = { rod: 1, line: 1, reel: 0, lure: 1 };
    S.log = [logEntry('sunperch', 0.62, 8), logEntry('trout', 1.48, 21),
             logEntry('bass', 2.31, 27), logEntry('salmon', 3.94, 52)];
    S.mode = 'reeling';
    S.hooked = { species: speciesById('salmon'), kg: 4.21, coins: 58, fight: 0.82 };
    S.fight = { dist: 252, tension: 0.58, state: 'rest', stateT: 1, wiggle: 2.2, leap: 0.22, slackT: 0, overT: 0 };
    S.rodBend = 0.5;
    S.message = 'It rests — reel now! Ease off when it runs.';
    splash(S, fishX(S), 14);
  } else if (name === 'reel') {
    S.dayT = 0.90; S.spot = 'cove'; S.phase = 5.1;
    S.coins = 143; S.earned = 231; S.caught = 7;
    S.gear = { rod: 1, line: 1, reel: 1, lure: 1 };
    S.log = [logEntry('koi', 2.44, 63), logEntry('trout', 1.92, 26),
             logEntry('eel', 0.98, 31), logEntry('lantern', 0.71, 66)];
    S.mode = 'reeling';
    S.hooked = { species: speciesById('catfish'), kg: 6.83, coins: 61, fight: 0.9 };
    S.fight = { dist: 438, tension: 1.08, state: 'run', stateT: 1, wiggle: 4.4, leap: 0, slackT: 0, overT: 0 };
    S.rodBend = 0.86;
    S.message = 'IT RUNS — ease off the reel or the line snaps!';
  } else if (name === 'shop') {
    S.dayT = 0.42; S.spot = 'reeds'; S.phase = 1.7;
    S.coins = 214; S.earned = 268; S.caught = 8;
    S.gear = { rod: 1, line: 1, reel: 0, lure: 1 };
    S.log = [logEntry('pike', 3.12, 34), logEntry('sunperch', 0.81, 10)];
    S.mode = 'waiting';
    S.bobber = { x: 618, y: SURFACE_Y + 3, dip: 0, rings: [] };
    S.shadow = { x: 548, y: SURFACE_Y + 40, len: 74, wiggle: 2.6 };
    S.shopOpen = true;
    S.message = 'A good morning buys a better afternoon.';
    splash(S, 618, 6);
  } else if (name === 'tally') {
    S.dayT = 0.985; S.spot = 'cove'; S.phase = 3.3;
    S.coins = 187; S.earned = 386; S.caught = 9;
    S.gear = { rod: 2, line: 1, reel: 1, lure: 2 };
    S.log = [logEntry('sunperch', 0.62, 8), logEntry('trout', 1.48, 21),
             logEntry('bass', 2.31, 27), logEntry('koi', 2.44, 63),
             logEntry('salmon', 5.26, 71), logEntry('lantern', 0.84, 74)];
    S.mode = 'tally';
    S.message = '';
  }
  for (const ring of S.rings) { ring.r = ring.max * 0.55; ring.alpha = 0.4; }
}

function press() {
  audio.unlock();
  if (S.mode === 'aim' && !S.shopOpen) startCharge(S);
  else if (S.mode === 'bite') {
    const record = rollCatch(S.rng, S.spot, phaseOf(S.dayT), S.gear.lure);
    splash(S, S.bobber.x, 12);
    hookFish(S, record, audio);
  } else if (S.mode === 'landed') {
    S.mode = S.dayOver ? 'tally' : 'aim';
    S.lastCatch = null;
    if (S.mode === 'aim') S.message = 'Cast again — the light is changing.';
  } else if (S.mode === 'tally') {
    newDay();
  }
}

function release() {
  if (S.mode === 'charging') {
    releaseCast(S, S.rng);
    audio.cast();
  }
}

function landed() {
  const c = S.hooked;
  S.coins += c.coins;
  S.earned += c.coins;
  S.caught += 1;
  S.log.push(c);
  S.lastCatch = c;
  S.hooked = null;
  S.fight = null;
  S.bobber = null;
  S.rodBend = 0;
  S.mode = 'landed';
  S.landedT = 3.2;
  S.message = '';
  splash(S, 268, 12);
  audio.landed();
}

function lost(why) {
  S.hooked = null;
  S.fight = null;
  S.bobber = null;
  S.rodBend = 0;
  S.mode = 'aim';
  if (why === 'snap') { S.message = 'SNAP! It ran and you held on. Ease off on runs.'; audio.snap(); }
  else { S.message = 'Slack line — the hook shook free. Keep gentle tension.'; audio.miss(); }
}

function newDay() {
  const keep = { coins: S.coins, gear: S.gear };
  Object.assign(S, freshState());
  S.coins = keep.coins;
  S.gear = keep.gear;
  S.message = 'A new dawn on the lagoon. Hold SPACE to cast.';
}

function update(dt) {
  S.phase += dt;
  if (!S.dayOver && S.mode !== 'tally') {
    S.dayT = Math.min(1, S.dayT + dt / DAY_SECONDS);
    if (S.dayT >= 1) {
      S.dayOver = true;
      if (S.mode === 'aim' || S.mode === 'waiting' || S.mode === 'charging') {
        S.mode = 'tally';
        S.bobber = null;
        S.shopOpen = false;
        audio.dayEnd();
      }
    }
  }
  updateRings(S, dt);
  if (S.mode === 'charging') updateCharge(S, dt);
  else if (S.mode === 'casting') updateCastFlight(S, dt, audio);
  else if (S.mode === 'waiting') updateWaiting(S, dt, audio);
  else if (S.mode === 'bite') updateBite(S, dt, audio);
  else if (S.mode === 'reeling') updateReel(S, dt, holding, audio, landed, lost);
  else if (S.mode === 'landed') {
    S.landedT -= dt;
    if (S.landedT <= 0) press();
  }
  if (S.mode === 'aim') S.rodBend = Math.max(0, S.rodBend - dt * 2);
}

// Ambient shadows cruising the shallows, so the water always feels alive.
function drawAmbientFish(ctx) {
  for (let i = 0; i < 3; i++) {
    const speed = 14 + i * 7;
    const span = SCENE_W + 240;
    const x = ((S.phase * speed + i * 330) % span) - 120;
    const y = SURFACE_Y + 58 + i * 34 + Math.sin(S.phase * 0.8 + i * 2) * 8;
    drawFish(ctx, { shape: i === 1 ? 'deep' : 'slim', pattern: 'plain', body: '', belly: '', fin: '' },
      x, y, 58 + i * 16, 1, S.phase * 5 + i * 2, true);
  }
}

function draw() {
  S.clickTargets = [];
  ctx.clearRect(0, 0, W, H);
  drawScene(ctx, S);
  drawAmbientFish(ctx);
  drawBobberAndShadow(ctx, S);
  if (S.bobber && S.mode !== 'reeling') {
    const tension = S.mode === 'bite' ? 0.55 : S.mode === 'casting' ? 0.25 : 0.12;
    drawLine(ctx, S, S.bobber.x, S.bobber.y - 12, tension);
  }
  if (S.mode === 'reeling' && S.fight) {
    drawLine(ctx, S, fishX(S), fishY(S), Math.min(1, S.fight.tension));
    drawFight(ctx, S);
  }
  drawAimGuide(ctx, S);
  if (S.mode === 'landed') drawCatchCard(ctx, S);
  if (S.mode === 'tally') drawTally(ctx, S);
  drawPanel(ctx, S);
  drawMessage(ctx, S);
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  draw();
  frames++;
  if (SHOT && frames === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (SHOT) stageShot(SHOT);
requestAnimationFrame(frame);

// ---- input: keyboard and mouse say the same things ----
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousedown', (event) => {
  audio.unlock();
  const p = canvasPoint(event);
  for (const target of S.clickTargets) {
    if (p.x >= target.x && p.x <= target.x + target.w && p.y >= target.y && p.y <= target.y + target.h) {
      activate(target);
      return;
    }
  }
  if (p.x < SCENE_W) { holding = true; press(); }
});
window.addEventListener('mouseup', () => { holding = false; release(); });

function activate(target) {
  if (target.action === 'spot' && S.mode !== 'reeling') {
    S.spot = target.id;
    if (S.mode === 'waiting' || S.mode === 'bite') { S.mode = 'aim'; S.bobber = null; S.shadow = null; }
    S.message = `Moved to ${target.id === 'reeds' ? 'the Reed Shallows' : target.id === 'pier' ? 'the Old Pier Deep' : 'Lantern Cove'}.`;
  } else if (target.action === 'shop' && S.mode !== 'reeling') {
    S.shopOpen = !S.shopOpen;
  } else if (target.action === 'buy') {
    S.message = buyGear(S, target.id, audio);
  }
}

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ') { event.preventDefault(); holding = true; press(); }
  else if (key === '1' || key === '2' || key === '3') {
    activate({ action: 'spot', id: ['reeds', 'pier', 'cove'][Number(key) - 1] });
  } else if (key === 'b' && S.mode !== 'reeling') S.shopOpen = !S.shopOpen;
  else if (key === 'm') S.message = audio.toggleMute() ? 'Sound off.' : 'Sound on.';
  else if (key === 'r' && S.mode === 'tally') newDay();
  else if (S.shopOpen && ['4', '5', '6', '7'].includes(key)) {
    S.message = buyGear(S, GEAR[Number(key) - 4].id, audio);
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') { holding = false; release(); }
});
