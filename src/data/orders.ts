import { CROP_MAP, CROPS } from './crops';
import { GOOD_MAP } from './farmExtras';
import { CropId, GoodId, OrderRequirement, TownOrder } from '../types/game';

const CUSTOMERS = [
  { name: 'Baker Martha', emoji: '🥖' },
  { name: 'Chef Marco', emoji: '🍝' },
  { name: 'Valley Pie Shop', emoji: '🥧' },
  { name: 'Village Inn', emoji: '🍲' },
  { name: 'Green Grocer', emoji: '🧺' },
  { name: 'County Fair', emoji: '🎪' },
  { name: 'Tea House', emoji: '🫖' },
];

let nextOrderSeed = Math.floor(Date.now() % 100000);

export function generateTownOrder(
  level: number,
  ownedGoodsPool: GoodId[],
): TownOrder {
  const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];

  // Unlock higher crops gradually as farm level increases, always including Carrot/Tomato/Corn
  const maxCropIdx = Math.min(CROPS.length, Math.max(3, level + 2));
  const availableCrops = CROPS.slice(0, maxCropIdx).map((c) => c.id);

  const reqCount = level >= 3 && Math.random() > 0.35 ? 3 : Math.random() > 0.35 ? 2 : 1;
  const requirements: OrderRequirement[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < reqCount; i++) {
    // 35% chance to request an animal/orchard good if the player has unlocked animals/trees
    const useGood = ownedGoodsPool.length > 0 && Math.random() < 0.38;
    if (useGood) {
      const gid = ownedGoodsPool[Math.floor(Math.random() * ownedGoodsPool.length)];
      const key = `good:${gid}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        requirements.push({
          itemType: 'good',
          id: gid,
          qty: 1 + Math.floor(Math.random() * 2),
        });
        continue;
      }
    }

    const cid = availableCrops[Math.floor(Math.random() * availableCrops.length)];
    const key = `crop:${cid}`;
    if (!usedKeys.has(key)) {
      usedKeys.add(key);
      const baseQty = cid === 'carrot' ? 3 : cid === 'tomato' || cid === 'corn' ? 2 : 1;
      requirements.push({
        itemType: 'crop',
        id: cid,
        qty: baseQty + Math.floor(Math.random() * 2),
      });
    }
  }

  if (requirements.length === 0) {
    requirements.push({ itemType: 'crop', id: 'carrot', qty: 3 });
  }

  // Base market value * 1.55 strategic contract bonus!
  let baseValue = 0;
  let totalItems = 0;
  for (const r of requirements) {
    totalItems += r.qty;
    if (r.itemType === 'crop') {
      baseValue += CROP_MAP[r.id as CropId].sellPrice * r.qty;
    } else {
      baseValue += GOOD_MAP[r.id as GoodId].sellPrice * r.qty;
    }
  }

  const rewardCoins = Math.round(baseValue * 1.55);
  const rewardXp = Math.max(15, totalItems * 8);
  // Generous 2.5 to 4.5 minute timer so players can strategically plant & water to meet deadlines
  const durationSec = 150 + Math.floor(Math.random() * 120);

  return {
    id: ++nextOrderSeed,
    customer: customer.name,
    customerEmoji: customer.emoji,
    requirements,
    rewardCoins,
    rewardXp,
    expiresAt: Date.now() + durationSec * 1000,
  };
}

export function canFulfillOrder(
  order: TownOrder,
  harvest: Record<CropId, number>,
  goods: Record<GoodId, number>,
): boolean {
  return order.requirements.every((r) => {
    const have = r.itemType === 'crop' ? harvest[r.id as CropId] || 0 : goods[r.id as GoodId] || 0;
    return have >= r.qty;
  });
}
