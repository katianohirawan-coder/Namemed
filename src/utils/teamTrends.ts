import { TEAMS } from '../data/initialData';
import { GLOBAL_REGION_POOLS } from '../data/internationalData';
import {
  ALL_EXPANSION_TEAMS,
  MPL_MY_TEAMS,
  MPL_PH_TEAMS,
} from '../data/regionalData';
import type { IntlFormatType } from '../types/international';
import type {
  PlayoffFormat,
  RegionalSeriesMode,
  Team,
  TeamId,
} from '../types/mpl';

function hashStrLocal(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rngFromSeed(seedStr: string): () => number {
  let a = hashStrLocal(seedStr) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(min: number, max: number, value: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Generates a fresh non-deterministic campaign seed so every "Reset Semua Season"
 * yields genuinely distinct schedules, draws, formats, champions, and trajectories.
 */
export function generateCampaignSeed(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(2);
      crypto.getRandomValues(buf);
      return `c-${buf[0].toString(36)}-${buf[1].toString(36)}-${Date.now().toString(36)}`;
    }
  } catch {
    // Fallback below
  }
  return `c-${Math.floor(Math.random() * 1e9).toString(36)}-${Date.now().toString(36)}`;
}

/**
 * 8 distinct non-colliding team career trajectories applied across ALL 130+ clubs
 * after each split/season concludes.
 */
export type TeamTrajectoryType =
  | 'dynasty_surge'
  | 'consistent_elite'
  | 'slight_cooldown'
  | 'hangover_drop'
  | 'gradual_decline'
  | 'miracle_rise'
  | 'steady_climb'
  | 'volatile_chaos';

export interface TrajectoryMeta {
  type: TeamTrajectoryType;
  label: string;
  shortTag: string;
  description: string;
  powerDeltaMin: number;
  powerDeltaMax: number;
  /** Match-day volatility modifier added to logistic spread */
  volatility: number;
  badgeClass: string;
  accentColor: string;
}

export const TEAM_TRAJECTORY_ORDER: readonly TeamTrajectoryType[] = [
  'dynasty_surge',
  'consistent_elite',
  'slight_cooldown',
  'hangover_drop',
  'gradual_decline',
  'miracle_rise',
  'steady_climb',
  'volatile_chaos',
] as const;

export const TEAM_TRAJECTORY_META: Record<TeamTrajectoryType, TrajectoryMeta> = {
  dynasty_surge: {
    type: 'dynasty_surge',
    label: 'Dinasti Menguat',
    shortTag: '↑↑ Dinasti',
    description: 'Tren kuat & percaya diri, namun tetap punya peluang tersandung di laga ketat.',
    powerDeltaMin: 2,
    powerDeltaMax: 5,
    volatility: 0.08,
    badgeClass: 'border-[#f59e0b]/60 bg-[#2b1f07] text-[#fde047]',
    accentColor: '#facc15',
  },
  consistent_elite: {
    type: 'consistent_elite',
    label: 'Kuat & Stabil',
    shortTag: '→ Stabil',
    description: 'Menjaga level kompetitif tinggi, tetap terbuka peluang kalah dari kuda hitam.',
    powerDeltaMin: -1,
    powerDeltaMax: 2,
    volatility: 0.09,
    badgeClass: 'border-[#10b981]/50 bg-[#0b241b] text-[#6ee7b7]',
    accentColor: '#34d399',
  },
  slight_cooldown: {
    type: 'slight_cooldown',
    label: 'Kuat Biasa Aja',
    shortTag: '↘ Melandai',
    description: 'Masih layak bersaing, hanya sedikit kurang konsisten dibanding musim lalu.',
    powerDeltaMin: -3,
    powerDeltaMax: 0,
    volatility: 0.12,
    badgeClass: 'border-[#38bdf8]/45 bg-[#0c2030] text-[#7dd3fc]',
    accentColor: '#38bdf8',
  },
  hangover_drop: {
    type: 'hangover_drop',
    label: 'Terpuruk Tajam',
    shortTag: '↓↓ Terpuruk',
    description: 'Tren sedang turun drastis, tetapi bukan pasti kalah — kejutan tetap mungkin terjadi.',
    powerDeltaMin: -8,
    powerDeltaMax: -4,
    volatility: 0.18,
    badgeClass: 'border-[#ef4444]/60 bg-[#2d1012] text-[#fca5a5]',
    accentColor: '#f87171',
  },
  gradual_decline: {
    type: 'gradual_decline',
    label: 'Merosot Perlahan',
    shortTag: '↓ Merosot',
    description: 'Tren performa menurun bertahap, namun masih mampu mencuri kemenangan penting.',
    powerDeltaMin: -5,
    powerDeltaMax: -2,
    volatility: 0.13,
    badgeClass: 'border-[#fb923c]/50 bg-[#29170b] text-[#fdba74]',
    accentColor: '#fb923c',
  },
  miracle_rise: {
    type: 'miracle_rise',
    label: 'Melejit (Breakout)',
    shortTag: '↑↑ Melejit',
    description: 'Momentum naik pesat & lebih diunggulkan, tapi tetap bisa terpeleset kalah kapan saja.',
    powerDeltaMin: 4,
    powerDeltaMax: 8,
    volatility: 0.14,
    badgeClass: 'border-[#a855f7]/60 bg-[#24103a] text-[#d8b4fe]',
    accentColor: '#c084fc',
  },
  steady_climb: {
    type: 'steady_climb',
    label: 'Bangkit Perlahan',
    shortTag: '↑ Bangkit',
    description: 'Hasil rebuild positif — peluang menang naik bertahap seiring musim.',
    powerDeltaMin: 2,
    powerDeltaMax: 4,
    volatility: 0.1,
    badgeClass: 'border-[#22c55e]/50 bg-[#0d2616] text-[#86efac]',
    accentColor: '#4ade80',
  },
  volatile_chaos: {
    type: 'volatile_chaos',
    label: 'Fluktuatif / Kuda Hitam',
    shortTag: '~ Liar',
    description: 'Sangat tak terduga: bisa menumbangkan raksasa atau kalah dari tim bawah.',
    powerDeltaMin: -3,
    powerDeltaMax: 3,
    volatility: 0.22,
    badgeClass: 'border-[#f472b6]/55 bg-[#2d1022] text-[#f9a8d4]',
    accentColor: '#f472b6',
  },
};

export interface TeamPerformanceContext {
  role: 'champion' | 'finalist' | 'playoff' | 'mid' | 'bottom' | 'global';
  /** Optional tournament label for display history */
  lastFinishLabel?: string;
}

export interface TeamTrendSnapshot {
  trajectory: TeamTrajectoryType;
  previousPower: number;
  newPower: number;
  delta: number;
  reason?: string;
}

/**
 * Weighted probabilities across ALL 8 trajectories depending on recent season result.
 * Sums always normalize cleanly to 1.0 so no outcome is ever deterministic.
 */
export function getTrajectoryWeights(
  role: TeamPerformanceContext['role']
): Record<TeamTrajectoryType, number> {
  switch (role) {
    case 'champion':
      return {
        dynasty_surge: 0.18,
        consistent_elite: 0.22,
        slight_cooldown: 0.18,
        hangover_drop: 0.12,
        gradual_decline: 0.09,
        miracle_rise: 0.04,
        steady_climb: 0.05,
        volatile_chaos: 0.12,
      };
    case 'finalist':
      return {
        dynasty_surge: 0.14,
        consistent_elite: 0.20,
        slight_cooldown: 0.16,
        hangover_drop: 0.10,
        gradual_decline: 0.10,
        miracle_rise: 0.08,
        steady_climb: 0.10,
        volatile_chaos: 0.12,
      };
    case 'playoff':
      return {
        dynasty_surge: 0.08,
        consistent_elite: 0.16,
        slight_cooldown: 0.16,
        hangover_drop: 0.08,
        gradual_decline: 0.12,
        miracle_rise: 0.12,
        steady_climb: 0.14,
        volatile_chaos: 0.14,
      };
    case 'mid':
      return {
        dynasty_surge: 0.04,
        consistent_elite: 0.10,
        slight_cooldown: 0.14,
        hangover_drop: 0.10,
        gradual_decline: 0.14,
        miracle_rise: 0.16,
        steady_climb: 0.16,
        volatile_chaos: 0.16,
      };
    case 'bottom':
      return {
        dynasty_surge: 0.02,
        consistent_elite: 0.06,
        slight_cooldown: 0.10,
        hangover_drop: 0.12,
        gradual_decline: 0.16,
        miracle_rise: 0.20,
        steady_climb: 0.20,
        volatile_chaos: 0.14,
      };
    case 'global':
    default:
      return {
        dynasty_surge: 0.07,
        consistent_elite: 0.14,
        slight_cooldown: 0.14,
        hangover_drop: 0.10,
        gradual_decline: 0.13,
        miracle_rise: 0.14,
        steady_climb: 0.14,
        volatile_chaos: 0.14,
      };
  }
}

export function pickWeightedTrajectory(
  role: TeamPerformanceContext['role'],
  rng: () => number
): TeamTrajectoryType {
  const weights = getTrajectoryWeights(role);
  const total = TEAM_TRAJECTORY_ORDER.reduce((sum, key) => sum + weights[key], 0);
  const target = rng() * total;
  let acc = 0;
  for (const key of TEAM_TRAJECTORY_ORDER) {
    acc += weights[key];
    if (target <= acc) return key;
  }
  return 'volatile_chaos';
}

export function getAllKnownCatalogClubs(): { id: TeamId; basePower: number; region: string }[] {
  const seen = new Set<string>();
  const list: { id: TeamId; basePower: number; region: string }[] = [];
  const push = (id: string, power: number | undefined, region: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    list.push({ id, basePower: power ?? 78, region });
  };
  for (const t of TEAMS) push(t.id, t.power, 'ID');
  for (const t of MPL_PH_TEAMS) push(t.id, t.power, 'PH');
  for (const t of MPL_MY_TEAMS) push(t.id, t.power, 'MY');
  for (const t of ALL_EXPANSION_TEAMS) push(t.id, t.power, 'EXP');
  for (const [region, pool] of Object.entries(GLOBAL_REGION_POOLS)) {
    for (const t of pool) push(t.id, t.power, region);
  }
  return list;
}

/**
 * Evolves a single team's power and career trajectory after a season completes.
 * Bounds power cleanly between 62 and 97 so even "liga tani" eras remain playable.
 */
export function rollTeamTrajectoryUpdate(
  currentPower: number,
  context: TeamPerformanceContext,
  rng: () => number
): TeamTrendSnapshot {
  const trajectory = pickWeightedTrajectory(context.role, rng);
  const meta = TEAM_TRAJECTORY_META[trajectory];
  const span = meta.powerDeltaMax - meta.powerDeltaMin;
  const rawDelta = Math.round(meta.powerDeltaMin + rng() * span);
  const newPower = clamp(62, 97, currentPower + rawDelta);
  return {
    trajectory,
    previousPower: currentPower,
    newPower,
    delta: newPower - currentPower,
    reason: context.lastFinishLabel
      ? `${context.lastFinishLabel} → ${meta.label}`
      : meta.label,
  };
}

/**
 * Creates a fresh randomized starting power & initial trajectory variance
 * for a brand-new campaign so PH/MY/ID/Global champions are NOT the same every reset!
 */
export function createInitialCampaignTeamStates(campaignSeed: string): {
  powers: Record<TeamId, number>;
  trajectories: Record<TeamId, TeamTrendSnapshot>;
} {
  const powers: Record<TeamId, number> = {};
  const trajectories: Record<TeamId, TeamTrendSnapshot> = {};
  const clubs = getAllKnownCatalogClubs();

  for (const club of clubs) {
    const rng = rngFromSeed(`${campaignSeed}:init:${club.id}`);
    // Soft initial shakeup (-6 to +6) so powerhouses stay credible yet never predetermined
    const shake = Math.round((rng() - 0.5) * 12);
    const startPower = clamp(66, 95, club.basePower + shake);
    const trajectory = pickWeightedTrajectory(
      club.basePower >= 84 ? 'playoff' : club.basePower >= 78 ? 'mid' : 'global',
      rng
    );
    powers[club.id] = startPower;
    trajectories[club.id] = {
      trajectory,
      previousPower: club.basePower,
      newPower: startPower,
      delta: startPower - club.basePower,
      reason: `Start Musim · ${TEAM_TRAJECTORY_META[trajectory].label}`,
    };
  }
  return { powers, trajectories };
}

/**
 * Evolves ALL 130+ clubs at the end of each split/season using each club's actual
 * performance role (MPL ID/PH/MY champions, finalists, playoff, mid, bottom, or global).
 */
export function evolveAllTeamPowers(params: {
  campaignSeed: string;
  cycleTag: string;
  currentPowers: Record<TeamId, number>;
  contexts: Record<TeamId, TeamPerformanceContext>;
  extraTeams?: Team[];
}): {
  powers: Record<TeamId, number>;
  trajectories: Record<TeamId, TeamTrendSnapshot>;
} {
  const powers: Record<TeamId, number> = { ...params.currentPowers };
  const trajectories: Record<TeamId, TeamTrendSnapshot> = {};
  const clubs = getAllKnownCatalogClubs();
  const seen = new Set(clubs.map((c) => c.id));

  const allTargets = [
    ...clubs,
    ...(params.extraTeams ?? [])
      .filter((t) => !seen.has(t.id))
      .map((t) => ({ id: t.id, basePower: t.power ?? 78, region: 'EXTRA' })),
  ];

  for (const club of allTargets) {
    const rng = rngFromSeed(`${params.campaignSeed}:evolve:${params.cycleTag}:${club.id}`);
    const cur = powers[club.id] ?? club.basePower;
    const ctx = params.contexts[club.id] ?? { role: 'global' as const };
    const snap = rollTeamTrajectoryUpdate(cur, ctx, rng);
    powers[club.id] = snap.newPower;
    trajectories[club.id] = snap;
  }

  return { powers, trajectories };
}

export function getEffectiveTeamPower(
  team: { id: string; power?: number },
  dynamicPowers?: Record<TeamId, number>
): number {
  if (dynamicPowers && typeof dynamicPowers[team.id] === 'number') {
    return dynamicPowers[team.id];
  }
  return team.power ?? 78;
}

export function getTeamVolatility(
  teamId: string,
  trajectories?: Record<TeamId, TeamTrendSnapshot>
): number {
  const snap = trajectories?.[teamId];
  if (!snap) return 0.08;
  return TEAM_TRAJECTORY_META[snap.trajectory]?.volatility ?? 0.08;
}

export function applyDynamicPowersToTeams(
  teams: Team[],
  dynamicPowers?: Record<TeamId, number>
): Team[] {
  if (!dynamicPowers) return teams;
  return teams.map((t) => ({
    ...t,
    power: getEffectiveTeamPower(t, dynamicPowers),
  }));
}

/**
 * Computes realistic single-series win probability from dynamic team powers + volatility.
 * Kept intentionally competitive ([0.24, 0.76]) so a "Terpuruk" team is NEVER guaranteed to lose
 * and a "Melejit" team is NEVER guaranteed to win.
 */
export function computeDynamicWinProb(
  powerA: number,
  powerB: number,
  volatilityA: number,
  volatilityB: number,
  rng: () => number
): number {
  const baseLogistic = 1 / (1 + Math.exp(-(powerA - powerB) / 18));
  const combinedVol = 0.08 + (volatilityA + volatilityB) * 0.5;
  const formJitter = (rng() - 0.5) * 2 * combinedVol;
  return clamp(0.24, 0.76, baseLogistic + formJitter);
}

/**
 * Rolls meetings per pair for regular season:
 * - Standard: <= 9 teams plays Double Round Robin (2x), > 9 plays Single RR (1x)
 * - NEW for MPL ID (even with 10+ teams): 15% chance per season to hold Leg 1 & Leg 2!
 */
export function rollRegionalMeetings(params: {
  region: 'ID' | 'PH' | 'MY';
  teamCount: number;
  seasonSeed: string;
}): 1 | 2 {
  if (params.teamCount <= 9) return 2;
  if (params.region === 'ID') {
    const roll = rngFromSeed(`${params.seasonSeed}:id-meetings`)();
    return roll < 0.15 ? 2 : 1;
  }
  return 1;
}

/**
 * Picks Bo3 vs Bo2 (allows 1-1 draws!) randomly per campaign + season.
 * MPL ID now has a natural ~35% chance of Bo2 (seri) instead of being hardcoded Bo3 forever.
 */
export function pickRandomizedSeriesMode(
  region: 'ID' | 'PH' | 'MY',
  season: number,
  campaignSeed?: string
): RegionalSeriesMode {
  if (!campaignSeed) {
    const s = Math.max(0, season);
    if (region === 'ID') return 'bo3';
    if (region === 'MY') return s % 2 === 0 ? 'bo2' : 'bo3';
    return s % 2 === 1 ? 'bo2' : 'bo3';
  }
  const roll = rngFromSeed(`${campaignSeed}:series-mode:${region}:S${season}`)();
  const bo2Chance = region === 'ID' ? 0.35 : 0.48;
  return roll < bo2Chance ? 'bo2' : 'bo3';
}

const ALL_MPL_PLAYOFF_FORMATS: readonly PlayoffFormat[] = [
  'playin',
  'double_elim_6',
  'gauntlet_top6',
  'single_elim_8',
  'top6',
  'double_elim_8',
  'hybrid_8',
  'gauntlet_top8',
  'double_elim_4',
  'page_playoff_4',
] as const;

/**
 * Picks a truly varied MPL playoff bracket format per campaign & season,
 * avoiding back-to-back repeats when possible.
 */
export function pickRandomizedPlayoffFormat(
  region: 'ID' | 'PH' | 'MY',
  season: number,
  campaignSeed?: string,
  previousFormat?: PlayoffFormat
): PlayoffFormat {
  if (!campaignSeed) {
    const s = Math.max(0, season);
    if (region === 'ID') {
      const rotation: PlayoffFormat[] = [
        'playin',
        'double_elim_8',
        'double_elim_6',
        'page_playoff_4',
        'gauntlet_top6',
        'hybrid_8',
        'single_elim_8',
        'double_elim_4',
        'gauntlet_top8',
      ];
      return rotation[s % rotation.length];
    }
    if (region === 'PH') {
      const rotation: PlayoffFormat[] = [
        'double_elim_6',
        'hybrid_8',
        'gauntlet_top6',
        'double_elim_4',
        'single_elim_8',
        'double_elim_8',
        'top6',
        'gauntlet_top8',
        'page_playoff_4',
      ];
      return rotation[s % rotation.length];
    }
    const rotation: PlayoffFormat[] = [
      'gauntlet_top6',
      'double_elim_4',
      'single_elim_8',
      'double_elim_8',
      'top6',
      'page_playoff_4',
      'double_elim_6',
      'hybrid_8',
      'gauntlet_top8',
    ];
    return rotation[s % rotation.length];
  }
  const rng = rngFromSeed(`${campaignSeed}:mpl-format:${region}:S${season}`);
  const pool = previousFormat
    ? ALL_MPL_PLAYOFF_FORMATS.filter((f) => f !== previousFormat)
    : [...ALL_MPL_PLAYOFF_FORMATS];
  return pool[Math.floor(rng() * pool.length)];
}

const MSC_FORMAT_POOL: readonly IntlFormatType[] = [
  'rr2x6_ko4_single',
  'rr3x4_bo2_ko6_double',
  'gsl_single_elim',
  'gsl_double_elim',
  'rr4x4_bo2_single_elim',
  'rr4x4_bo2_double_elim',
  'swiss_single_elim',
  'rr4x5_bo2_ko12_single',
  'rr4x5_bo2_ko8_double',
  'rr4x6_bo2_ko12_single',
  'rr4x6_bo2_ko16_single',
] as const;

const MSERIES_FORMAT_POOL: readonly IntlFormatType[] = [
  'gsl_single_elim',
  'gsl_double_elim',
  'rr4x4_double_elim',
  'rr4x4_bo2_single_elim',
  'rr4x4_bo2_double_elim',
  'swiss_single_elim',
  'swiss_double_elim',
  'rr4x5_bo2_ko8_double',
  'rr4x5_bo2_ko12_single',
  'swiss20_ko12_single',
  'swiss20_ko16_single',
  'rr4x6_bo2_ko12_single',
  'rr4x6_bo2_ko16_single',
] as const;

export function pickRandomizedIntlFormat(
  scope: 'msc' | 'mseries',
  edition: number,
  campaignSeed?: string,
  previousFormat?: IntlFormatType
): IntlFormatType {
  const basePool = scope === 'msc' ? MSC_FORMAT_POOL : MSERIES_FORMAT_POOL;
  if (!campaignSeed) {
    return basePool[Math.max(0, edition) % basePool.length];
  }
  const rng = rngFromSeed(`${campaignSeed}:intl-format:${scope}:E${edition}`);
  const pool = previousFormat ? basePool.filter((f) => f !== previousFormat) : [...basePool];
  return pool[Math.floor(rng() * pool.length)];
}
