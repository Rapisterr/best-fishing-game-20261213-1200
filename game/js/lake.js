// lake.js — the lagoon itself: sky and water through the day, the three
// spots' scenery, the dock, the angler and the rod. Interface lives in hud.js;
// nothing here draws over the panel.

export const W = 1280;
export const H = 480;
export const SCENE_W = 884;          // water scene; the panel takes the rest
export const SURFACE_Y = 302;        // waterline
export const DOCK_X = 196;           // where the angler stands

// dayT runs 0 (06:00) to 1 (20:00). Palette stops carry the mood of each hour.
const STOPS = [
  { t: 0.00, skyTop: '#3d4a7a', skyLow: '#e8907c', waterTop: '#4a6a8a', waterLow: '#22384f', hill: '#2e3d55', sun: '#ffb37c' },
  { t: 0.16, skyTop: '#5f9fd6', skyLow: '#cfe8f2', waterTop: '#4d8fb5', waterLow: '#27506e', hill: '#4a6b57', sun: '#fff3c4' },
  { t: 0.45, skyTop: '#4a90d9', skyLow: '#d8f0f7', waterTop: '#3f97bd', waterLow: '#1f5674', hill: '#527a5e', sun: '#fff8d6' },
  { t: 0.70, skyTop: '#5b84c4', skyLow: '#f2d9a7', waterTop: '#47849f', waterLow: '#244a63', hill: '#47624f', sun: '#ffe3a1' },
  { t: 0.88, skyTop: '#4a3f6e', skyLow: '#f08a5c', waterTop: '#5c5a7d', waterLow: '#2b2f4a', hill: '#33304d', sun: '#ff9a5c' },
  { t: 1.00, skyTop: '#101a33', skyLow: '#2c3a5c', waterTop: '#27435f', waterLow: '#122336', hill: '#1b2740', sun: '#e8ecf5' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
export function palette(dayT) {
  let i = 0;
  while (i < STOPS.length - 2 && dayT > STOPS[i + 1].t) i++;
  const a = STOPS[i], b = STOPS[i + 1];
  const t = Math.min(1, Math.max(0, (dayT - a.t) / (b.t - a.t)));
  const out = {};
  for (const k of ['skyTop', 'skyLow', 'waterTop', 'waterLow', 'hill', 'sun']) out[k] = mix(a[k], b[k], t);
  return out;
}

export function phaseOf(dayT) {
  if (dayT < 0.14) return 'dawn';
  if (dayT < 0.68) return 'day';
  if (dayT < 0.92) return 'dusk';
  return 'night';
}
export function clockOf(dayT) {
  const mins = 360 + dayT * 840; // 06:00 -> 20:00
  const hh = Math.floor(mins / 60), mm = Math.floor(mins % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Stable pseudo-random from an index, so reeds and stars never flicker.
function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawScene(ctx, S) {
  const pal = palette(S.dayT);
  const t = S.phase;

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SURFACE_Y);

  // stars fade in at the ends of the day
  const starAlpha = Math.max(0, 1 - S.dayT / 0.1) + Math.max(0, (S.dayT - 0.9) / 0.1);
  if (starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.9, starAlpha)})`;
    for (let i = 0; i < 70; i++) {
      const sx = hash(i) * SCENE_W, sy = hash(i + 500) * 190;
      ctx.fillRect(sx, sy, hash(i + 900) > 0.85 ? 2.4 : 1.4, 1.4);
    }
  }

  // sun travels an arc; after dusk it hands over to the moon
  const sunX = 90 + S.dayT * 700;
  const sunY = SURFACE_Y - 36 - Math.sin(Math.min(1, S.dayT / 0.92) * Math.PI) * 205;
  if (S.dayT < 0.94) {
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255,214,140,0.55)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e9edf6';
    ctx.beginPath(); ctx.arc(742, 74, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(752, 68, 16, 0, Math.PI * 2); ctx.fill();
  }

  // far hills, two ridges
  ridge(ctx, pal.hill, 0.55, 196, 46, 3);
  ridge(ctx, pal.hill, 0.85, 238, 34, 17);

  // tree line silhouettes on the far shore
  ctx.fillStyle = pal.hill;
  for (let i = 0; i < 26; i++) {
    const tx = 250 + i * 25 + hash(i + 40) * 12;
    const th = 26 + hash(i + 80) * 30;
    pine(ctx, tx, SURFACE_Y - 8, th);
  }

  // water body
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(1, pal.waterLow);
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);

  // sun glitter path on the water
  if (S.dayT < 0.94) {
    ctx.fillStyle = 'rgba(255,226,160,0.35)';
    for (let i = 0; i < 26; i++) {
      const gy = SURFACE_Y + 8 + i * 6.4;
      const spread = 14 + i * 2.6;
      const gx = sunX + (hash(i + Math.floor(t * 2)) - 0.5) * spread * 2;
      ctx.fillRect(gx, gy, 10 + hash(i + 7) * 22, 2);
    }
  }

  // drifting surface ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    const rx = ((hash(i + 200) * SCENE_W + t * (6 + hash(i) * 10)) % (SCENE_W + 60)) - 30;
    const ry = SURFACE_Y + 14 + hash(i + 300) * 130;
    const rw = 16 + hash(i + 400) * 34;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rw / 2, ry - 2.4, rx + rw, ry);
    ctx.stroke();
  }

  drawSpotScenery(ctx, S, pal);
  drawDockAndAngler(ctx, S, pal);
}

function ridge(ctx, color, alpha, baseY, amp, seed) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= SCENE_W; x += 22) {
    const y = baseY - Math.abs(Math.sin(x * 0.008 + seed)) * amp - hash(x + seed) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(SCENE_W, SURFACE_Y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function pine(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.24, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.10, baseY - h * 0.35);
  ctx.lineTo(x - h * 0.30, baseY);
  ctx.lineTo(x + h * 0.30, baseY);
  ctx.lineTo(x + h * 0.10, baseY - h * 0.35);
  ctx.lineTo(x + h * 0.24, baseY - h * 0.35);
  ctx.closePath();
  ctx.fill();
}

function drawSpotScenery(ctx, S, pal) {
  const t = S.phase;
  if (S.spot === 'reeds') {
    // reed beds: tall swaying stalks with cattail heads, near and far
    for (let i = 0; i < 46; i++) {
      const rx = 560 + hash(i + 60) * 320;
      const rh = 58 + hash(i + 70) * 66;
      const sway = Math.sin(t * 1.3 + i) * 4;
      ctx.strokeStyle = i % 3 ? 'rgba(74,110,66,0.9)' : 'rgba(96,132,78,0.9)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rx, SURFACE_Y + 26);
      ctx.quadraticCurveTo(rx + sway * 0.4, SURFACE_Y - rh * 0.5, rx + sway, SURFACE_Y - rh);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#6d4c2f';
        ctx.beginPath();
        ctx.ellipse(rx + sway, SURFACE_Y - rh - 6, 3.4, 10, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // lily pads
    ctx.fillStyle = 'rgba(84,140,84,0.85)';
    for (let i = 0; i < 9; i++) {
      const lx = 470 + hash(i + 31) * 380, ly = SURFACE_Y + 16 + hash(i + 41) * 46;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 15 + hash(i) * 10, 5, 0, 0.3, Math.PI * 2 - 0.3);
      ctx.fill();
    }
  } else if (S.spot === 'pier') {
    // the old pier's far posts and a moored rowboat
    ctx.fillStyle = 'rgba(70,52,38,0.95)';
    for (const px of [620, 700, 786]) {
      ctx.fillRect(px, SURFACE_Y - 46, 9, 92);
      ctx.fillRect(px - 3, SURFACE_Y - 52, 15, 8);
    }
    ctx.fillRect(606, SURFACE_Y - 40, 196, 6);
    const bob = Math.sin(t * 1.1) * 2.4;
    ctx.save();
    ctx.translate(742, SURFACE_Y + 22 + bob);
    ctx.rotate(Math.sin(t * 0.9) * 0.02);
    ctx.fillStyle = '#7a4a35';
    ctx.beginPath();
    ctx.moveTo(-58, 0); ctx.lineTo(58, 0); ctx.lineTo(42, 20); ctx.lineTo(-40, 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#96603f';
    ctx.fillRect(-58, -5, 116, 7);
    ctx.fillStyle = '#5d3a28';
    ctx.fillRect(-30, 3, 60, 5);
    ctx.restore();
  } else {
    // lantern cove: rocks and paper lanterns on posts, lit as light fades
    ctx.fillStyle = 'rgba(58,64,78,0.95)';
    for (const [rx, rw, rh] of [[600, 90, 34], [712, 120, 46], [822, 80, 28]]) {
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, SURFACE_Y + 18);
      ctx.quadraticCurveTo(rx - rw * 0.2, SURFACE_Y - rh, rx + rw * 0.16, SURFACE_Y - rh * 0.8);
      ctx.quadraticCurveTo(rx + rw / 2, SURFACE_Y - rh * 0.3, rx + rw / 2, SURFACE_Y + 18);
      ctx.closePath(); ctx.fill();
    }
    const lit = Math.min(1, Math.max(0.15, (S.dayT - 0.55) / 0.35));
    for (const lx of [648, 748, 842]) {
      ctx.strokeStyle = '#3d3226';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(lx, SURFACE_Y + 30); ctx.lineTo(lx, SURFACE_Y - 66); ctx.stroke();
      const glow = ctx.createRadialGradient(lx, SURFACE_Y - 78, 2, lx, SURFACE_Y - 78, 44);
      glow.addColorStop(0, `rgba(255,196,110,${0.75 * lit})`);
      glow.addColorStop(1, 'rgba(255,196,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 44, SURFACE_Y - 122, 88, 88);
      ctx.fillStyle = `rgba(255,${205 - Math.round(30 * lit)},140,1)`;
      ctx.beginPath(); ctx.ellipse(lx, SURFACE_Y - 78, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,90,40,0.7)';
      ctx.lineWidth = 1.2;
      for (const off of [-7, 0, 7]) {
        ctx.beginPath(); ctx.ellipse(lx, SURFACE_Y - 78 + off, 11, 4, 0, 0, Math.PI); ctx.stroke();
      }
      // reflection
      ctx.fillStyle = `rgba(255,196,110,${0.28 * lit})`;
      ctx.fillRect(lx - 5, SURFACE_Y + 6, 10, 34 + Math.sin(t * 2 + lx) * 4);
    }
  }
}

function drawDockAndAngler(ctx, S, pal) {
  // dock planks reaching from the left bank
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, SURFACE_Y + 26, 252, 12);
  ctx.fillStyle = '#7f5c3c';
  for (let x = 4; x < 248; x += 26) ctx.fillRect(x, SURFACE_Y + 26, 22, 5);
  ctx.fillStyle = '#543c26';
  for (const px of [36, 128, 226]) ctx.fillRect(px, SURFACE_Y + 34, 10, 74);
  // bank grass behind the dock
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y + 28);
  ctx.quadraticCurveTo(60, SURFACE_Y - 26, 150, SURFACE_Y + 4);
  ctx.lineTo(150, SURFACE_Y + 28);
  ctx.closePath(); ctx.fill();

  // tackle box + bucket of the day's catch beside the angler
  ctx.fillStyle = '#b5452f';
  ctx.fillRect(96, SURFACE_Y + 8, 40, 19);
  ctx.fillStyle = '#93351f';
  ctx.fillRect(96, SURFACE_Y + 8, 40, 6);
  ctx.strokeStyle = '#5d2413';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(116, SURFACE_Y + 8, 11, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#8d99a6';
  ctx.beginPath();
  ctx.moveTo(146, SURFACE_Y + 6); ctx.lineTo(176, SURFACE_Y + 6);
  ctx.lineTo(171, SURFACE_Y + 27); ctx.lineTo(151, SURFACE_Y + 27);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5f7d94';
  ctx.beginPath(); ctx.ellipse(161, SURFACE_Y + 7, 14, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  if (S.caught > 0) { // a tail flicks out of the bucket once the day has fish in it
    ctx.fillStyle = '#7fb3a3';
    const flick = Math.sin(S.phase * 6) * 3;
    ctx.beginPath();
    ctx.moveTo(161, SURFACE_Y + 6);
    ctx.lineTo(152 + flick, SURFACE_Y - 8);
    ctx.lineTo(170 + flick, SURFACE_Y - 8);
    ctx.closePath(); ctx.fill();
  }

  drawAngler(ctx, S);
}

// The angler: seated silhouette with a hat, rod bending under whatever load
// S.rodBend carries (0 slack .. 1 doubled over). Returns the rod tip point.
export function rodTip(S) {
  const baseX = DOCK_X + 14, baseY = SURFACE_Y - 38;
  const angle = -0.72 + S.aimLift * 0.35 + S.rodBend * 0.38;
  const len = 168;
  return { x: baseX + Math.cos(angle) * len, y: baseY + Math.sin(angle) * len, baseX, baseY, angle, len };
}

function drawAngler(ctx, S) {
  const x = DOCK_X, seatY = SURFACE_Y + 26;
  const lean = S.rodBend * 7 - S.aimLift * 3;
  ctx.fillStyle = '#2c3440';
  // legs dangling off the dock edge
  ctx.fillRect(x + 8, seatY - 16, 30, 11);
  ctx.fillRect(x + 30, seatY - 12, 10, 34);
  ctx.fillRect(x + 14, seatY - 12, 10, 30);
  ctx.fillStyle = '#1e242e';
  ctx.fillRect(x + 28, seatY + 20, 17, 7);   // boots
  ctx.fillRect(x + 12, seatY + 16, 17, 7);
  // torso leaning into the rod
  ctx.fillStyle = '#37505e';
  ctx.save();
  ctx.translate(x + 12, seatY - 14);
  ctx.rotate(lean * 0.012);
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-16, -40, -4, -52);
  ctx.lineTo(13, -52); ctx.quadraticCurveTo(20, -28, 15, 0);
  ctx.closePath(); ctx.fill();
  // head + wide hat
  ctx.fillStyle = '#d9a077';
  ctx.beginPath(); ctx.arc(4, -62, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a24b';
  ctx.beginPath(); ctx.ellipse(4, -70, 21, 5.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -74, 11, 7, 0, Math.PI, 0); ctx.fill();
  ctx.restore();
  // arms reaching to the rod grip
  const tip = rodTip(S);
  ctx.strokeStyle = '#37505e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 20 + lean * 0.4, seatY - 56);
  ctx.quadraticCurveTo(x + 34, seatY - 48, tip.baseX + 6, tip.baseY + 4);
  ctx.stroke();
  ctx.strokeStyle = '#2c4250';
  ctx.beginPath();
  ctx.moveTo(x + 16 + lean * 0.4, seatY - 50);
  ctx.quadraticCurveTo(x + 28, seatY - 36, tip.baseX - 4, tip.baseY + 14);
  ctx.stroke();
  // the rod itself, curving with the load
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(tip.baseX - 16, tip.baseY + 18);
  const ctrlX = tip.baseX + Math.cos(tip.angle) * tip.len * 0.55;
  const ctrlY = tip.baseY + Math.sin(tip.angle) * tip.len * 0.55 + S.rodBend * 26;
  ctx.quadraticCurveTo(ctrlX, ctrlY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122,84,50,0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.baseX - 16, tip.baseY + 18);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 1, tip.x, tip.y);
  ctx.stroke();
  // reel spool
  ctx.fillStyle = '#20262f';
  ctx.beginPath(); ctx.arc(tip.baseX + 2, tip.baseY + 12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a24b';
  ctx.beginPath(); ctx.arc(tip.baseX + 2, tip.baseY + 12, 3, 0, Math.PI * 2); ctx.fill();
}
