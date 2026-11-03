export interface UserLevelInfo {
  level: number;
  title: string;
  badge: string;
  currentXp: number;
  minXp: number;
  nextLevelXp: number;
  progressPercent: number;
  xpToNext: number;
}

export const ZENITH_LEVELS = [
  { level: 1, title: "مستكشف", badge: "🌱", minXp: 0, nextXp: 300 },
  { level: 2, title: "منضبط", badge: "⚡", minXp: 300, nextXp: 800 },
  { level: 3, title: "صانع محترف", badge: "🚀", minXp: 800, nextXp: 1800 },
  { level: 4, title: "رائد شغف", badge: "👑", minXp: 1800, nextXp: 3500 },
  { level: 5, title: "ماستر Zenith", badge: "🌌", minXp: 3500, nextXp: 10000 },
];

export function getUserLevelInfo(xp: number = 0): UserLevelInfo {
  const safeXp = Math.max(0, xp);
  let currentTier = ZENITH_LEVELS[0];

  for (let i = ZENITH_LEVELS.length - 1; i >= 0; i--) {
    if (safeXp >= ZENITH_LEVELS[i].minXp) {
      currentTier = ZENITH_LEVELS[i];
      break;
    }
  }

  const span = Math.max(1, currentTier.nextXp - currentTier.minXp);
  const within = Math.max(0, safeXp - currentTier.minXp);
  const progressPercent = Math.min(100, Math.round((within / span) * 100));
  const xpToNext = Math.max(0, currentTier.nextXp - safeXp);

  return {
    level: currentTier.level,
    title: currentTier.title,
    badge: currentTier.badge,
    currentXp: safeXp,
    minXp: currentTier.minXp,
    nextLevelXp: currentTier.nextXp,
    progressPercent,
    xpToNext,
  };
}
