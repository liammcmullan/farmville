import { RibbonTier } from '../types/game';

export const RIBBON_THRESHOLDS = {
  bronze: 10,
  silver: 30,
  gold: 75,
} as const;

export function getRibbonTier(count: number): RibbonTier {
  if (count >= RIBBON_THRESHOLDS.gold) return 'gold';
  if (count >= RIBBON_THRESHOLDS.silver) return 'silver';
  if (count >= RIBBON_THRESHOLDS.bronze) return 'bronze';
  return 'none';
}

export function getRibbonEmoji(tier: RibbonTier): string {
  if (tier === 'gold') return '🥇';
  if (tier === 'silver') return '🥈';
  if (tier === 'bronze') return '🥉';
  return '⬜';
}

export function getRibbonSellMultiplier(count: number): number {
  const tier = getRibbonTier(count);
  if (tier === 'gold') return 1.35;
  if (tier === 'silver') return 1.2;
  if (tier === 'bronze') return 1.1;
  return 1;
}

export function getRibbonSpeedMultiplier(count: number): number {
  const tier = getRibbonTier(count);
  if (tier === 'gold') return 1.2;
  if (tier === 'silver') return 1.1;
  return 1;
}

export function getNextRibbonTarget(count: number): { tier: RibbonTier; target: number } | null {
  if (count < RIBBON_THRESHOLDS.bronze) {
    return { tier: 'bronze', target: RIBBON_THRESHOLDS.bronze };
  }
  if (count < RIBBON_THRESHOLDS.silver) {
    return { tier: 'silver', target: RIBBON_THRESHOLDS.silver };
  }
  if (count < RIBBON_THRESHOLDS.gold) {
    return { tier: 'gold', target: RIBBON_THRESHOLDS.gold };
  }
  return null;
}
