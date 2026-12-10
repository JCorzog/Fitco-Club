export const PASSPORT_TIERS = [
  { id: 'copper', name: 'Copper', minCheckins: 5 },
  { id: 'bronze', name: 'Bronze', minCheckins: 10 },
  { id: 'silver', name: 'Silver', minCheckins: 15 },
  { id: 'gold', name: 'Gold', minCheckins: 20 },
  { id: 'platinum', name: 'Platinum', minCheckins: 25 },
  { id: 'rhodium', name: 'Rhodium', minCheckins: 30 },
];

export const PASSPORT_REWARD_MIN_CHECKINS = 1;
export const PASSPORT_REWARD_MAX_CHECKINS = 30;
export const PASSPORT_REWARD_DEFAULT_CHECKINS = 5;

export function getPassportTierInfo(totalVisits = 0) {
  const safeVisits = Math.max(0, Number(totalVisits) || 0);

  let currentTier = null;
  for (let i = 0; i < PASSPORT_TIERS.length; i += 1) {
    if (safeVisits >= PASSPORT_TIERS[i].minCheckins) {
      currentTier = PASSPORT_TIERS[i];
    }
  }

  const nextTier =
    PASSPORT_TIERS.find((tier) => safeVisits < tier.minCheckins) || null;

  const firstMin = PASSPORT_TIERS[0].minCheckins; // 5
  const maxMin = PASSPORT_TIERS[PASSPORT_TIERS.length - 1].minCheckins; // 30

  // Alineado exactamente a los 6 nodos equidistantes (Copper=0%, Bronze=20%, ..., Rhodium=100%)
  const trackFillPct =
    safeVisits < firstMin
      ? 0
      : Math.min(100, ((safeVisits - firstMin) / (maxMin - firstMin)) * 100);

  return {
    totalVisits: safeVisits,
    currentTier,
    nextTier,
    isMaxTier: !nextTier,
    remainingForNext: nextTier ? Math.max(0, nextTier.minCheckins - safeVisits) : 0,
    trackFillPct,
  };
}

export function normalizeStudioRewardRequired(rawValue) {
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < PASSPORT_REWARD_MIN_CHECKINS) {
    return PASSPORT_REWARD_DEFAULT_CHECKINS;
  }
  return Math.min(PASSPORT_REWARD_MAX_CHECKINS, Math.floor(parsed));
}

export function getStudioPassportRewardState(studio, visitCount = 0) {
  const enabled = studio?.reward_enabled === true;
  const required = normalizeStudioRewardRequired(
    studio?.reward_checkins_required
  );
  const visits = Math.max(0, Number(visitCount) || 0);
  const title = String(studio?.reward_title || '').trim();
  const unlocked = enabled && visits >= required;
  const progressPct = Math.min(100, Math.round((visits / required) * 100));

  return {
    enabled,
    required,
    visits,
    title,
    unlocked,
    progressPct,
  };
}

export function getUnlockedPassportPerks(groupedStudios = []) {
  return (groupedStudios || [])
    .map((studio) => {
      const rewardState = getStudioPassportRewardState(
        studio,
        studio.visitCount
      );
      if (!rewardState.unlocked) return null;
      return {
        studioId: studio.id,
        studioName: studio.name,
        studioSlug: studio.slug,
        studioZone: studio.zone,
        rewardTitle: rewardState.title,
        visits: rewardState.visits,
        required: rewardState.required,
      };
    })
    .filter(Boolean);
}
