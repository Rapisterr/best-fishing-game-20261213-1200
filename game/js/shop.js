// shop.js — the dockside tackle stall. Every upgrade changes how the cast or
// the fight feels, so a good morning's catch buys a better afternoon.

import { SCENE_W, H } from './lake.js';
import { roundRect } from './cast.js';

export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: '🎣',
    tiers: [
      { name: 'Bamboo Pole', price: 0,   note: 'casts to the near water' },
      { name: 'Willow Rod',  price: 60,  note: 'reaches the deeper drop-off' },
      { name: 'Carbon Rod',  price: 160, note: 'full reach, every cast' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: '🧵',
    tiers: [
      { name: 'Twine',       price: 0,   note: 'snaps if you bully a run' },
      { name: 'Braided Line',price: 55,  note: 'holds through longer runs' },
      { name: 'Steel Leader',price: 150, note: 'nearly unbreakable' },
    ],
  },
  {
    id: 'reel', name: 'Reel', icon: '⚙️',
    tiers: [
      { name: 'Wooden Spool', price: 0,   note: 'slow, honest winding' },
      { name: 'Brass Reel',   price: 70,  note: 'wins line back faster' },
      { name: 'Tournament Reel', price: 190, note: 'a rest is all you need' },
    ],
  },
  {
    id: 'lure', name: 'Lure', icon: '✨',
    tiers: [
      { name: 'Bread Crust',  price: 0,   note: 'whatever swims by' },
      { name: 'Copper Spoon', price: 65,  note: 'quicker bites, better fish' },
      { name: 'Glow Minnow',  price: 180, note: 'rare fish come looking' },
    ],
  },
];

export function gearName(S, id) {
  const item = GEAR.find((g) => g.id === id);
  return item.tiers[S.gear[id]].name;
}

// Buy the next tier of one item. Returns a message for the player.
export function buyGear(S, id, audio) {
  const item = GEAR.find((g) => g.id === id);
  const next = S.gear[id] + 1;
  if (next >= item.tiers.length) return `${item.name} is already the best on the dock.`;
  const price = item.tiers[next].price;
  if (S.coins < price) {
    audio.miss();
    return `Not enough coins — the ${item.tiers[next].name} is ${price}.`;
  }
  S.coins -= price;
  S.gear[id] = next;
  audio.buy();
  return `${item.tiers[next].name} fitted! ${item.tiers[next].note}.`;
}

// The shop takes over the side panel (never the water). Click targets are
// recorded on S.clickTargets so main.js can route mouse clicks.
export function drawShop(ctx, S) {
  const x = SCENE_W + 16, w = 1280 - SCENE_W - 32;
  let y = 134;
  ctx.save();
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Dockside Tackle', x, y);
  ctx.fillStyle = '#cfe0ec';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('Spend the day\'s catch. Keys 4–7 buy, B closes.', x, y + 20);
  y += 34;
  GEAR.forEach((item, i) => {
    const tier = S.gear[item.id];
    const next = item.tiers[tier + 1];
    const rowH = 52;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, y, w, rowH, 10);
    ctx.fill();
    // gear badge: a brass disc with the item's initial
    ctx.fillStyle = '#c9a24b';
    ctx.beginPath(); ctx.arc(x + 24, y + rowH / 2, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a05';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name[0], x + 24, y + rowH / 2 + 5);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f6fa';
    ctx.font = '800 14.5px system-ui, sans-serif';
    ctx.fillText(`${item.name}: ${item.tiers[tier].name}`, x + 48, y + 22);
    ctx.fillStyle = '#a9c2d4';
    ctx.font = '600 11.5px system-ui, sans-serif';
    ctx.fillText(next ? `Next: ${next.name} — ${next.note}` : 'Best on the dock.', x + 48, y + 41);
    if (next) {
      const affordable = S.coins >= next.price;
      const bx = x + w - 82, by = y + 10, bw = 70, bh = 32;
      ctx.fillStyle = affordable ? '#e8a33d' : 'rgba(255,255,255,0.14)';
      roundRect(ctx, bx, by, bw, bh, 8);
      ctx.fill();
      ctx.fillStyle = affordable ? '#2a1a05' : '#8fa6b8';
      ctx.font = '900 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${next.price}¢`, bx + bw / 2, by + 21);
      ctx.textAlign = 'left';
      S.clickTargets.push({ x: bx, y: by, w: bw, h: bh, action: 'buy', id: item.id });
    }
    y += rowH + 8;
  });
  ctx.restore();
}
