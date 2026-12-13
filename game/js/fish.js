// fish.js — the lagoon's species: what lives where, when it bites, what it is
// worth, how hard it fights, and how each one is drawn so it looks like itself.

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', hint: 'small, eager fish among the reeds', depth: 0.35 },
  { id: 'pier',  name: 'Old Pier Deep', hint: 'heavier fish under the deep drop-off', depth: 0.75 },
  { id: 'cove',  name: 'Lantern Cove',  hint: 'quiet water; strange things after dark', depth: 0.55 },
];

// times: which part of the day the species feeds in ('dawn' | 'day' | 'dusk' | 'night')
export const SPECIES = [
  { id: 'sunperch', name: 'Sunperch',      spots: ['reeds', 'pier'], times: ['dawn', 'day'],        kg: [0.2, 0.9],  value: 6,  fight: 0.25, body: '#e8a33d', belly: '#f7dc9a', fin: '#c96f1e', shape: 'deep',   pattern: 'bars' },
  { id: 'gudgeon',  name: 'Mud Gudgeon',   spots: ['reeds'],         times: ['day', 'dusk'],        kg: [0.1, 0.5],  value: 4,  fight: 0.15, body: '#8a7a5c', belly: '#c9bb9a', fin: '#6b5d43', shape: 'slim',   pattern: 'spots' },
  { id: 'trout',    name: 'Ribbon Trout',  spots: ['reeds', 'cove'], times: ['dawn', 'dusk'],       kg: [0.6, 2.2],  value: 16, fight: 0.55, body: '#7fb3a3', belly: '#e9f2e4', fin: '#e2703a', shape: 'slim',   pattern: 'ribbon' },
  { id: 'pike',     name: 'Reed Pike',     spots: ['reeds'],         times: ['dawn', 'day', 'dusk'],kg: [1.2, 4.5],  value: 24, fight: 0.7,  body: '#5d7d3c', belly: '#d8e2b8', fin: '#425c28', shape: 'long',   pattern: 'spots' },
  { id: 'bass',     name: 'Stone Bass',    spots: ['pier'],          times: ['day', 'dusk'],        kg: [0.8, 3.4],  value: 20, fight: 0.65, body: '#5c6e7e', belly: '#cfd8dc', fin: '#3e4c59', shape: 'deep',   pattern: 'plain' },
  { id: 'salmon',   name: 'Crown Salmon',  spots: ['pier', 'cove'],  times: ['dawn', 'dusk'],       kg: [2.0, 7.5],  value: 48, fight: 0.9,  body: '#c96f5e', belly: '#f2d7c9', fin: '#8e4436', shape: 'slim',   pattern: 'crown' },
  { id: 'koi',      name: 'Ember Koi',     spots: ['cove'],          times: ['day', 'dusk'],        kg: [1.0, 3.8],  value: 55, fight: 0.5,  body: '#f3ede0', belly: '#ffffff', fin: '#e4572e', shape: 'deep',   pattern: 'patches' },
  { id: 'eel',      name: 'Glass Eel',     spots: ['pier', 'cove'],  times: ['night'],              kg: [0.4, 1.6],  value: 34, fight: 0.6,  body: '#b9d6d2', belly: '#e6f4f1', fin: '#7fa8a2', shape: 'eel',    pattern: 'plain' },
  { id: 'catfish',  name: 'Moon Catfish',  spots: ['pier'],          times: ['dusk', 'night'],      kg: [2.5, 9.0],  value: 44, fight: 0.85, body: '#4a4e69', belly: '#9a8fb5', fin: '#33364d', shape: 'cat',    pattern: 'plain' },
  { id: 'lantern',  name: 'Lanternfish',   spots: ['cove'],          times: ['night'],              kg: [0.3, 1.1],  value: 70, fight: 0.45, body: '#2e4057', belly: '#5b7a99', fin: '#1d2a3a', shape: 'deep',   pattern: 'glow' },
];

// Pick what just bit: spot and time of day decide the pool, lure quality
// tilts it toward the valuable end. Returns a catch record, not yet landed.
export function rollCatch(rng, spotId, phase, lureTier) {
  let pool = SPECIES.filter((s) => s.spots.includes(spotId) && s.times.includes(phase));
  if (pool.length === 0) pool = SPECIES.filter((s) => s.spots.includes(spotId));
  const weights = pool.map((s) => 1 + (s.value / 70) * lureTier * 1.6);
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  let species = pool[0];
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { species = pool[i]; break; }
  }
  const t = Math.pow(rng(), 1.4); // big ones are rare
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const coins = Math.max(1, Math.round(species.value * (0.55 + kg / species.kg[1])));
  return { species, kg, coins, fight: species.fight * (0.7 + 0.6 * t) };
}

// Draw one fish centred at (x, y), `len` pixels nose-to-tail, facing `dir`
// (+1 right, -1 left), body flexing with `wiggle` radians of tail sweep.
// `silhouette` renders it as an underwater shadow instead of in colour.
export function drawFish(ctx, species, x, y, len, dir, wiggle, silhouette) {
  const h = len * (species.shape === 'deep' ? 0.46 : species.shape === 'eel' ? 0.16 : species.shape === 'long' ? 0.22 : 0.32);
  const body = silhouette ? 'rgba(16,38,52,0.55)' : species.body;
  const belly = silhouette ? 'rgba(16,38,52,0.55)' : species.belly;
  const fin = silhouette ? 'rgba(16,38,52,0.5)' : species.fin;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wiggle) * 0.08);

  // tail fin, sweeping against the body
  const tailSwing = Math.sin(wiggle * 1.6) * len * 0.10;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.75 + tailSwing, -len * 0.66, -h * 0.95 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.56, tailSwing * 0.6, -len * 0.66, h * 0.95 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.75 + tailSwing, -len * 0.42, 0);
  ctx.fill();

  // body: a tapered lens, blunt at the head, narrow at the tail stalk
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.58, -len * 0.18, -h * 0.52, -len * 0.46, -h * 0.10);
  ctx.lineTo(-len * 0.46, h * 0.10);
  ctx.bezierCurveTo(-len * 0.18, h * 0.52, len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.fill();

  if (!silhouette) drawPattern(ctx, species, len, h);

  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.05, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.12, -h * 0.85, -len * 0.30, -h * 0.40);
  ctx.quadraticCurveTo(-len * 0.10, -h * 0.30, len * 0.05, -h * 0.42);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.10, h * 0.55);
  ctx.quadraticCurveTo(len * 0.04, h * 0.30, len * 0.18, h * 0.18);
  ctx.fill();

  // gill curve, eye, mouth
  ctx.strokeStyle = silhouette ? 'rgba(16,38,52,0.4)' : 'rgba(0,0,0,0.28)';
  ctx.lineWidth = Math.max(1, len * 0.02);
  ctx.beginPath();
  ctx.arc(len * 0.30, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  if (!silhouette) {
    ctx.fillStyle = '#17202a';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(1.6, len * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.17, Math.max(0.7, len * 0.014), 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = silhouette ? 'rgba(16,38,52,0.4)' : 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(len * 0.5, h * 0.04);
  ctx.quadraticCurveTo(len * 0.42, h * 0.10, len * 0.38, h * 0.06);
  ctx.stroke();

  if (species.shape === 'cat' && !silhouette) {
    // whiskers
    ctx.strokeStyle = 'rgba(230,230,240,0.8)';
    ctx.lineWidth = 1.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.10 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.34 * s, len * 0.72, h * 0.30 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, species, len, h) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.58, -len * 0.18, -h * 0.52, -len * 0.46, -h * 0.10);
  ctx.lineTo(-len * 0.46, h * 0.10);
  ctx.bezierCurveTo(-len * 0.18, h * 0.52, len * 0.28, h * 0.58, len * 0.5, 0);
  ctx.clip();
  if (species.pattern === 'bars') {
    ctx.fillStyle = 'rgba(90,50,10,0.35)';
    for (let i = 0; i < 5; i++) ctx.fillRect(len * (0.22 - i * 0.14), -h / 2, len * 0.055, h);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(30,40,20,0.4)';
    const spots = [[0.2, -0.15], [0.02, 0.12], [-0.16, -0.1], [-0.3, 0.08], [0.3, 0.14], [-0.05, -0.28]];
    for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(len * sx, h * sy, len * 0.045, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.pattern === 'ribbon') {
    ctx.fillStyle = 'rgba(226,112,58,0.75)';
    ctx.beginPath();
    ctx.moveTo(len * 0.5, -h * 0.02);
    ctx.quadraticCurveTo(0, -h * 0.22, -len * 0.46, -h * 0.02);
    ctx.lineTo(-len * 0.46, h * 0.14);
    ctx.quadraticCurveTo(0, h * 0.02, len * 0.5, h * 0.14);
    ctx.fill();
  } else if (species.pattern === 'patches') {
    ctx.fillStyle = 'rgba(228,87,46,0.9)';
    const blobs = [[0.28, -0.18, 0.13], [-0.02, 0.1, 0.16], [-0.28, -0.12, 0.11]];
    for (const [sx, sy, r] of blobs) { ctx.beginPath(); ctx.arc(len * sx, h * sy, len * r, 0, Math.PI * 2); ctx.fill(); }
  } else if (species.pattern === 'crown') {
    // a gold crown band across the head, inside the body outline
    ctx.fillStyle = 'rgba(240,200,90,0.95)';
    ctx.beginPath();
    ctx.moveTo(len * 0.20, -h * 0.30);
    ctx.lineTo(len * 0.26, -h * 0.52); ctx.lineTo(len * 0.32, -h * 0.32);
    ctx.lineTo(len * 0.38, -h * 0.52); ctx.lineTo(len * 0.44, -h * 0.28);
    ctx.lineTo(len * 0.44, -h * 0.12);
    ctx.quadraticCurveTo(len * 0.32, -h * 0.20, len * 0.20, -h * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(160,60,40,0.85)';
    for (const sx of [0.26, 0.32, 0.38]) {
      ctx.beginPath(); ctx.arc(len * sx, -h * 0.20, Math.max(1.2, len * 0.018), 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    const glow = ctx.createRadialGradient(len * 0.3, h * 0.1, 1, len * 0.3, h * 0.1, len * 0.34);
    glow.addColorStop(0, 'rgba(255,220,130,0.95)');
    glow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-len * 0.5, -h / 2, len, h);
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(len * (0.3 - i * 0.13), h * 0.22, Math.max(1.2, len * 0.02), 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
