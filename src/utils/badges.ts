import type {
  BadgeTierCode,
  CanonicalBadgeCode,
  LegacyBadgeCode,
  PlayoffMatchId,
  ResolvedPlayoffMatch,
  StandingRow,
  TournamentBadgeAward,
  TournamentBadgeCode,
} from '../types/mpl';
import type {
  IntlFormatType,
  IntlResolvedMatch,
  ResolvedGslGroup,
  ResolvedRoundRobinStage,
} from '../types/international';
import type { ResolvedSwissStage } from './international';

export interface BadgeVisualMeta {
  code: CanonicalBadgeCode;
  label: string;
  tier: BadgeTierCode;
  tierLabel: string;
  shortDesc: string;
  scope: 'local' | 'international' | 'ranking';
  /** Lower number = higher prestige (1 = highest) */
  rankOrder: number;
  containerClass: string;
  accentColor: string;
}

export const BADGE_TIER_ORDER: readonly BadgeTierCode[] = [
  'C',
  'B',
  'A',
  'A+',
  'S-',
  'S',
  'S+',
] as const;

export const BADGE_TIER_LEGEND = [
  'C · Perak Polosan',
  'B · Hijau Modern',
  'A · Biru Laut',
  'A+ · Ungu Menyala',
  'S- · Hitam',
  'S · Merah Menyala',
  'S+ · Emas Kehitaman',
] as const;

const TIER_STYLES: Record<BadgeTierCode, { label: string; containerClass: string; accentColor: string }> = {
  C: {
    label: 'Perak Polosan',
    containerClass:
      'border-[#cbd5e1]/70 bg-[#2c3138] text-[#e2e8f0]',
    accentColor: '#cbd5e1',
  },
  B: {
    label: 'Hijau Modern',
    containerClass:
      'border-[#10b981] bg-[#0b291f] text-[#34d399]',
    accentColor: '#10b981',
  },
  A: {
    label: 'Biru Laut',
    containerClass:
      'border-[#0ea5e9] bg-[#0a2335] text-[#38bdf8]',
    accentColor: '#0ea5e9',
  },
  'A+': {
    label: 'Ungu Menyala',
    containerClass:
      'border-[#c084fc] bg-gradient-to-r from-[#240b3b] via-[#4c1d95] to-[#2e1065] text-[#f3e8ff] shadow-[0_0_10px_rgba(192,132,252,0.42)]',
    accentColor: '#c084fc',
  },
  'S-': {
    label: 'Hitam',
    containerClass:
      'border-[#a1a1aa] bg-[#09090b] text-[#f4f4f5]',
    accentColor: '#e4e4e7',
  },
  S: {
    label: 'Merah Menyala',
    containerClass:
      'border-[#ef4444] bg-gradient-to-r from-[#360a0d] via-[#7f1d1d] to-[#360a0d] text-[#fee2e2] shadow-[0_0_10px_rgba(239,68,68,0.42)]',
    accentColor: '#ef4444',
  },
  'S+': {
    label: 'Emas Kehitaman',
    containerClass:
      'border-[#f59e0b] bg-gradient-to-r from-[#09090b] via-[#2b1d05] to-[#09090b] text-[#fde047] shadow-[0_0_12px_rgba(245,158,11,0.38)]',
    accentColor: '#f59e0b',
  },
};

export const BADGE_META: Record<CanonicalBadgeCode, BadgeVisualMeta> = {
  'World Greatest': {
    code: 'World Greatest',
    label: 'World Greatest',
    tier: 'S+',
    tierLabel: TIER_STYLES['S+'].label,
    shortDesc: 'Tim peringkat #1 Dunia pada MILP Club Ranking',
    scope: 'ranking',
    rankOrder: 1,
    containerClass: TIER_STYLES['S+'].containerClass,
    accentColor: TIER_STYLES['S+'].accentColor,
  },
  'All Greatest': {
    code: 'All Greatest',
    label: 'All Greatest',
    tier: 'S',
    tierLabel: TIER_STYLES.S.label,
    shortDesc: 'Juara Internasional back-to-back dengan status Seraphiem (Unbeaten Fase 1 & 2)',
    scope: 'international',
    rankOrder: 2,
    containerClass: TIER_STYLES.S.containerClass,
    accentColor: TIER_STYLES.S.accentColor,
  },
  Greatest: {
    code: 'Greatest',
    label: 'Greatest',
    tier: 'S',
    tierLabel: TIER_STYLES.S.label,
    shortDesc: 'Juara back-to-back dengan status Invisible (Unbeaten Fase 1 & 2)',
    scope: 'local',
    rankOrder: 3,
    containerClass: TIER_STYLES.S.containerClass,
    accentColor: TIER_STYLES.S.accentColor,
  },
  'Third Proxima': {
    code: 'Third Proxima',
    label: 'Third Proxima',
    tier: 'S',
    tierLabel: TIER_STYLES.S.label,
    shortDesc: 'Tim peringkat #3 Dunia pada MILP Club Ranking',
    scope: 'ranking',
    rankOrder: 4,
    containerClass: TIER_STYLES.S.containerClass,
    accentColor: TIER_STYLES.S.accentColor,
  },
  'Second Great Ever': {
    code: 'Second Great Ever',
    label: 'Second Great Ever',
    tier: 'S-',
    tierLabel: TIER_STYLES['S-'].label,
    shortDesc: 'Tim peringkat #2 Dunia pada MILP Club Ranking',
    scope: 'ranking',
    rankOrder: 5,
    containerClass: TIER_STYLES['S-'].containerClass,
    accentColor: TIER_STYLES['S-'].accentColor,
  },
  'Master of All': {
    code: 'Master of All',
    label: 'Master of All',
    tier: 'S-',
    tierLabel: TIER_STYLES['S-'].label,
    shortDesc: 'Tim peringkat #1 pada regional / liga MPL asalnya',
    scope: 'ranking',
    rankOrder: 6,
    containerClass: TIER_STYLES['S-'].containerClass,
    accentColor: TIER_STYLES['S-'].accentColor,
  },
  Seraphiem: {
    code: 'Seraphiem',
    label: 'Seraphiem',
    tier: 'A+',
    tierLabel: TIER_STYLES['A+'].label,
    shortDesc: 'Juara Internasional tanpa 1 pun kekalahan match di Fase 1 & Fase 2',
    scope: 'international',
    rankOrder: 7,
    containerClass: TIER_STYLES['A+'].containerClass,
    accentColor: TIER_STYLES['A+'].accentColor,
  },
  Invisible: {
    code: 'Invisible',
    label: 'Invisible',
    tier: 'A+',
    tierLabel: TIER_STYLES['A+'].label,
    shortDesc: 'Juara tanpa 1 pun kekalahan match di Fase 1 & Fase 2',
    scope: 'local',
    rankOrder: 8,
    containerClass: TIER_STYLES['A+'].containerClass,
    accentColor: TIER_STYLES['A+'].accentColor,
  },
  'Glory Legend': {
    code: 'Glory Legend',
    label: 'Glory Legend',
    tier: 'A+',
    tierLabel: TIER_STYLES['A+'].label,
    shortDesc: 'Juara lebih dari 3 kali beruntun (4-peat atau lebih)',
    scope: 'local',
    rankOrder: 9,
    containerClass: TIER_STYLES['A+'].containerClass,
    accentColor: TIER_STYLES['A+'].accentColor,
  },
  'World Honor': {
    code: 'World Honor',
    label: 'World Honor',
    tier: 'A',
    tierLabel: TIER_STYLES.A.label,
    shortDesc: 'Juara Internasional tanpa kalah match di Fase 1',
    scope: 'international',
    rankOrder: 10,
    containerClass: TIER_STYLES.A.containerClass,
    accentColor: TIER_STYLES.A.accentColor,
  },
  'Long Journey': {
    code: 'Long Journey',
    label: 'Long Journey',
    tier: 'A',
    tierLabel: TIER_STYLES.A.label,
    shortDesc: 'Juara setelah tidak mengalami kekalahan match di Fase 1',
    scope: 'local',
    rankOrder: 11,
    containerClass: TIER_STYLES.A.containerClass,
    accentColor: TIER_STYLES.A.accentColor,
  },
  Honor: {
    code: 'Honor',
    label: 'Honor',
    tier: 'A',
    tierLabel: TIER_STYLES.A.label,
    shortDesc: 'Juara 3 kali beruntun (3-peat)',
    scope: 'local',
    rankOrder: 12,
    containerClass: TIER_STYLES.A.containerClass,
    accentColor: TIER_STYLES.A.accentColor,
  },
  'Back to Champions': {
    code: 'Back to Champions',
    label: 'Back to Champions',
    tier: 'B',
    tierLabel: TIER_STYLES.B.label,
    shortDesc: 'Juara back-to-back (2 kali beruntun)',
    scope: 'local',
    rankOrder: 13,
    containerClass: TIER_STYLES.B.containerClass,
    accentColor: TIER_STYLES.B.accentColor,
  },
  'Champion Rookie': {
    code: 'Champion Rookie',
    label: 'Champion Rookie',
    tier: 'C',
    tierLabel: TIER_STYLES.C.label,
    shortDesc: 'Tim rookie yang menjadi juara untuk pertama kalinya',
    scope: 'local',
    rankOrder: 14,
    containerClass: TIER_STYLES.C.containerClass,
    accentColor: TIER_STYLES.C.accentColor,
  },
  Champion: {
    code: 'Champion',
    label: 'Champion',
    tier: 'C',
    tierLabel: TIER_STYLES.C.label,
    shortDesc: 'Juara turnamen untuk pertama kalinya',
    scope: 'local',
    rankOrder: 15,
    containerClass: TIER_STYLES.C.containerClass,
    accentColor: TIER_STYLES.C.accentColor,
  },
};

const LEGACY_BADGE_MAP: Record<LegacyBadgeCode, CanonicalBadgeCode> = {
  'KING PREMIER': 'Long Journey',
  'GLORY JOURNEY': 'Champion',
  'INVISIBLE PREMIER': 'Long Journey',
  'ABSOLUTE INVISIBLE': 'Invisible',
  INVISIBLE: 'Invisible',
  'WORLD CHAMPION': 'Champion',
  'HONOR OF THE WORLD': 'World Honor',
  'GOD OF THE WORLD': 'Seraphiem',
};

export function normalizeBadgeCode(code: TournamentBadgeCode | string): CanonicalBadgeCode {
  if (code in BADGE_META) return code as CanonicalBadgeCode;
  if (code in LEGACY_BADGE_MAP) return LEGACY_BADGE_MAP[code as LegacyBadgeCode];
  return 'Champion';
}

export function getBadgeMeta(code: TournamentBadgeCode | string): BadgeVisualMeta {
  return BADGE_META[normalizeBadgeCode(code)];
}

export function sortBadgesByPrestige<T extends { code: TournamentBadgeCode }>(
  badges: T[]
): T[] {
  return [...badges].sort(
    (a, b) => getBadgeMeta(a.code).rankOrder - getBadgeMeta(b.code).rankOrder
  );
}

/**
 * Normalize an array of badge awards so legacy codes stored in localStorage
 * display cleanly under the new 7-tier naming system.
 */
export function normalizeBadgeAwards(badges: TournamentBadgeAward[]): TournamentBadgeAward[] {
  return badges.map((b) => ({
    ...b,
    code: normalizeBadgeCode(b.code),
  }));
}

export interface BadgeStreakContext {
  /** Number of consecutive titles in this competition INCLUDING the current edition (1 = first in streak) */
  consecutiveTitles?: number;
  /** Whether this team has never won this scope/competition before */
  isFirstTimeChampion?: boolean;
  /** Whether this team is a rookie (debut season) */
  isRookie?: boolean;
  /** Whether this team won the immediately preceding edition with Invisible / Seraphiem */
  prevWasInvisible?: boolean;
}

export interface LocalStageTeamStat {
  teamId: string;
  teamName: string;
  shortName?: string;
  regMatchesPlayed: number;
  regMatchLosses: number;
  regGameLosses: number;
  poMatchesPlayed: number;
  poMatchLosses: number;
  poGameLosses: number;
}

/**
 * Evaluate local/regional edition badges for the Champion according to all 9 rules:
 * 1. First-time champion -> Champion (C) or Champion Rookie (C) if rookie
 * 2. Back-to-back (2 consecutive) -> Back to Champions (B)
 * 3. 3-peat (3 consecutive) -> Honor (A)
 * 4. >3 consecutive (4+) -> Glory Legend (A+)
 * 5. Unbeaten Phase 1 (0 match losses) -> Long Journey (A)
 * 6. Unbeaten Phase 1 & Phase 2 (0 match losses) -> Invisible (A+)
 * 7. Back-to-back Invisible -> Greatest (S)
 */
export function evaluateLocalEditionBadges(params: {
  stats: LocalStageTeamStat[];
  championId?: string;
  championName?: string;
  tournamentName: string;
  seasonLabel: string;
  streak?: BadgeStreakContext;
}): TournamentBadgeAward[] {
  const awards: TournamentBadgeAward[] = [];
  const champIdNorm = params.championId?.trim().toLowerCase();
  const champNameNorm = params.championName?.trim().toLowerCase();

  for (const s of params.stats) {
    const isChampion =
      (champIdNorm !== undefined && s.teamId.trim().toLowerCase() === champIdNorm) ||
      (champNameNorm !== undefined && s.teamName.trim().toLowerCase() === champNameNorm);

    if (!isChampion) continue;

    const codes: CanonicalBadgeCode[] = [];
    const streak = params.streak;
    const consec = streak?.consecutiveTitles ?? 1;
    const isFirstTime = streak?.isFirstTimeChampion ?? consec === 1;

    // Championship & Streak badges (Rules 1-4)
    if (consec >= 4) {
      codes.push('Glory Legend');
    } else if (consec === 3) {
      codes.push('Honor');
    } else if (consec === 2) {
      codes.push('Back to Champions');
    } else if (isFirstTime) {
      codes.push(streak?.isRookie ? 'Champion Rookie' : 'Champion');
    } else {
      codes.push('Champion');
    }

    // Unbeaten badges (Rules 5-7)
    const regUnbeaten = s.regMatchesPlayed > 0 && s.regMatchLosses === 0;
    const poUnbeaten = s.poMatchesPlayed > 0 && s.poMatchLosses === 0;

    if (regUnbeaten && poUnbeaten) {
      codes.push('Invisible');
      if (streak?.prevWasInvisible) {
        codes.push('Greatest');
      }
    } else if (regUnbeaten) {
      codes.push('Long Journey');
    }

    for (const code of codes) {
      awards.push({
        code,
        teamId: s.teamId,
        teamName: s.teamName,
        shortName: s.shortName,
        scope: 'local',
        tournamentName: params.tournamentName,
        seasonLabel: params.seasonLabel,
      });
    }
  }

  return sortBadgesByPrestige(awards);
}

/**
 * Convenience helper to compute Local edition badges directly from live MPL standings + resolved Playoff bracket.
 */
export function computeMplEditionBadges(params: {
  standings: StandingRow[];
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  tournamentName: string;
  seasonLabel: string;
  streak?: BadgeStreakContext;
}): TournamentBadgeAward[] {
  const poMap = new Map<
    string,
    { played: number; losses: number; gameLosses: number }
  >();

  const bump = (teamId: string, won: boolean, oppGames: number) => {
    const cur = poMap.get(teamId) ?? { played: 0, losses: 0, gameLosses: 0 };
    cur.played += 1;
    if (!won) cur.losses += 1;
    cur.gameLosses += oppGames;
    poMap.set(teamId, cur);
  };

  for (const match of Object.values(params.bracket)) {
    if (
      !match.topTeam ||
      !match.bottomTeam ||
      !match.winner ||
      match.topScore === null ||
      match.bottomScore === null
    ) {
      continue;
    }
    const topWon = match.winner.id === match.topTeam.id;
    bump(match.topTeam.id, topWon, match.bottomScore);
    bump(match.bottomTeam.id, !topWon, match.topScore);
  }

  const champion = params.bracket.grand_final.winner;
  const stats: LocalStageTeamStat[] = params.standings.map((row) => {
    const po = poMap.get(row.team.id) ?? { played: 0, losses: 0, gameLosses: 0 };
    return {
      teamId: row.team.id,
      teamName: row.team.name,
      shortName: row.team.shortName,
      regMatchesPlayed: row.matchesPlayed,
      regMatchLosses: row.matchLosses,
      regGameLosses: row.gameLosses,
      poMatchesPlayed: po.played,
      poMatchLosses: po.losses,
      poGameLosses: po.gameLosses,
    };
  });

  return evaluateLocalEditionBadges({
    stats,
    championId: champion?.id,
    championName: champion?.name,
    tournamentName: params.tournamentName,
    seasonLabel: params.seasonLabel,
    streak: params.streak,
  });
}

export interface IntlStageTeamStat {
  teamId: string;
  teamName: string;
  shortName?: string;
  p1MatchesPlayed: number;
  p1MatchLosses: number;
  p1GameLosses: number;
  p2MatchesPlayed: number;
  p2MatchLosses: number;
  p2GameLosses: number;
}

/**
 * Evaluate International edition badges for the Tournament Champion:
 * 1. First-time champion -> Champion (C) or Champion Rookie (C) if rookie
 * 2. Back-to-back -> Back to Champions (B)
 * 3. 3-peat -> Honor (A)
 * 4. >3 consecutive -> Glory Legend (A+)
 * 5. Unbeaten Phase 1 -> World Honor (A)
 * 6. Unbeaten Phase 1 & Phase 2 -> Seraphiem (A+)
 * 7. Back-to-back Seraphiem -> All Greatest (S)
 */
export function evaluateIntlEditionBadges(params: {
  championStats: IntlStageTeamStat | null;
  championId?: string;
  championName: string;
  championShortName?: string;
  tournamentName: string;
  seasonLabel: string;
  streak?: BadgeStreakContext;
}): TournamentBadgeAward[] {
  const s = params.championStats;
  const codes: CanonicalBadgeCode[] = [];
  const streak = params.streak;
  const consec = streak?.consecutiveTitles ?? 1;
  const isFirstTime = streak?.isFirstTimeChampion ?? consec === 1;

  if (consec >= 4) {
    codes.push('Glory Legend');
  } else if (consec === 3) {
    codes.push('Honor');
  } else if (consec === 2) {
    codes.push('Back to Champions');
  } else if (isFirstTime) {
    codes.push(streak?.isRookie ? 'Champion Rookie' : 'Champion');
  } else {
    codes.push('Champion');
  }

  if (s && s.p1MatchesPlayed > 0 && s.p1MatchLosses === 0) {
    const unbeatenPhase2 = s.p2MatchesPlayed > 0 && s.p2MatchLosses === 0;
    if (unbeatenPhase2) {
      codes.push('Seraphiem');
      if (streak?.prevWasInvisible) {
        codes.push('All Greatest');
      }
    } else {
      codes.push('World Honor');
    }
  }

  return sortBadgesByPrestige(
    codes.map((code) => ({
      code,
      teamId: s?.teamId ?? params.championId,
      teamName: s?.teamName ?? params.championName,
      shortName: s?.shortName ?? params.championShortName,
      scope: code === 'World Honor' || code === 'Seraphiem' || code === 'All Greatest' ? 'international' : 'local',
      tournamentName: params.tournamentName,
      seasonLabel: params.seasonLabel,
    }))
  );
}

/**
 * Extracts Phase 1 + Phase 2 stats from a resolved International tournament
 * and evaluates the Champion's international badges.
 */
export function computeIntlTournamentBadges(params: {
  groupType: 'gsl' | 'rr' | 'swiss';
  groupA?: ResolvedGslGroup;
  groupB?: ResolvedGslGroup;
  rr?: ResolvedRoundRobinStage;
  swiss?: ResolvedSwissStage;
  activeKoMatches: Record<string, IntlResolvedMatch>;
  tournamentName: string;
  seasonLabel: string;
  format?: IntlFormatType;
  streak?: BadgeStreakContext;
}): TournamentBadgeAward[] {
  const gf = params.activeKoMatches.grand_final;
  const champion = gf?.winner;
  if (!champion) return [];

  let p1MatchesPlayed = 0;
  let p1MatchLosses = 0;
  let p1GameLosses = 0;

  if (params.groupType === 'gsl') {
    for (const grp of [params.groupA, params.groupB]) {
      if (!grp) continue;
      for (const m of Object.values(grp.matches)) {
        if (
          !m.topTeam ||
          !m.bottomTeam ||
          !m.winner ||
          m.topScore === null ||
          m.bottomScore === null
        ) {
          continue;
        }
        if (m.topTeam.id === champion.id) {
          p1MatchesPlayed += 1;
          if (m.winner.id !== champion.id) p1MatchLosses += 1;
          p1GameLosses += m.bottomScore;
        } else if (m.bottomTeam.id === champion.id) {
          p1MatchesPlayed += 1;
          if (m.winner.id !== champion.id) p1MatchLosses += 1;
          p1GameLosses += m.topScore;
        }
      }
    }
  } else if (params.groupType === 'rr' && params.rr) {
    for (const gKey of params.rr.activeKeys) {
      const grp = params.rr.groups[gKey];
      for (const m of grp.matches) {
        if (
          !m.topTeam ||
          !m.bottomTeam ||
          !m.isCompleted ||
          m.topScore === null ||
          m.bottomScore === null
        ) {
          continue;
        }
        if (m.topTeam.id === champion.id) {
          p1MatchesPlayed += 1;
          if (!m.isDraw && m.winner?.id !== champion.id) p1MatchLosses += 1;
          p1GameLosses += m.bottomScore;
        } else if (m.bottomTeam.id === champion.id) {
          p1MatchesPlayed += 1;
          if (!m.isDraw && m.winner?.id !== champion.id) p1MatchLosses += 1;
          p1GameLosses += m.topScore;
        }
      }
    }
  } else if (params.groupType === 'swiss' && params.swiss) {
    for (const rKey of params.swiss.activeRounds) {
      const nodes = params.swiss.rounds[rKey] ?? [];
      for (const m of nodes) {
        if (
          !m.topTeam ||
          !m.bottomTeam ||
          !m.winner ||
          m.topScore === null ||
          m.bottomScore === null
        ) {
          continue;
        }
        if (m.topTeam.id === champion.id) {
          p1MatchesPlayed += 1;
          if (m.winner.id !== champion.id) p1MatchLosses += 1;
          p1GameLosses += m.bottomScore;
        } else if (m.bottomTeam.id === champion.id) {
          p1MatchesPlayed += 1;
          if (m.winner.id !== champion.id) p1MatchLosses += 1;
          p1GameLosses += m.topScore;
        }
      }
    }
  }

  let p2MatchesPlayed = 0;
  let p2MatchLosses = 0;
  let p2GameLosses = 0;

  for (const m of Object.values(params.activeKoMatches)) {
    if (
      !m.topTeam ||
      !m.bottomTeam ||
      !m.winner ||
      m.topScore === null ||
      m.bottomScore === null
    ) {
      continue;
    }
    if (m.topTeam.id === champion.id) {
      p2MatchesPlayed += 1;
      if (m.winner.id !== champion.id) p2MatchLosses += 1;
      p2GameLosses += m.bottomScore;
    } else if (m.bottomTeam.id === champion.id) {
      p2MatchesPlayed += 1;
      if (m.winner.id !== champion.id) p2MatchLosses += 1;
      p2GameLosses += m.topScore;
    }
  }

  return evaluateIntlEditionBadges({
    championStats: {
      teamId: champion.id,
      teamName: champion.name,
      shortName: champion.shortName,
      p1MatchesPlayed,
      p1MatchLosses,
      p1GameLosses,
      p2MatchesPlayed,
      p2MatchLosses,
      p2GameLosses,
    },
    championId: champion.id,
    championName: champion.name,
    championShortName: champion.shortName,
    tournamentName: params.tournamentName,
    seasonLabel: params.seasonLabel,
    streak: params.streak,
  });
}

/**
 * Derive fallback badges for legacy static HistoricalSeason objects that don't have precomputed badges.
 */
export function getHistoricalMplBadges(season: {
  season: number;
  region?: 'ID' | 'PH' | 'MY';
  champion: string;
  regularSeason: { teamName: string; matchRecord: string; gameRecord?: string }[];
  bracket?: Record<
    string,
    {
      topTeam: string;
      bottomTeam: string;
      topScore: string;
      bottomScore: string;
      winner: 'top' | 'bottom';
    }
  >;
  playoffSeries?: {
    team1: string;
    score1: string;
    team2: string;
    score2: string;
    winner: 1 | 2;
  }[];
  badges?: TournamentBadgeAward[];
}): TournamentBadgeAward[] {
  if (season.badges && season.badges.length > 0) {
    return normalizeBadgeAwards(season.badges);
  }

  const regStats = new Map<
    string,
    { played: number; losses: number; gameLosses: number }
  >();
  for (const row of season.regularSeason) {
    const parts = row.matchRecord.split('-').map((p) => Number(p.trim()));
    const w = parts[0] ?? 0;
    const l = parts.length === 3 ? (parts[2] ?? 0) : (parts[1] ?? 0);
    const d = parts.length === 3 ? (parts[1] ?? 0) : 0;
    let gl = 1;
    if (row.gameRecord) {
      const gp = row.gameRecord.split('-').map((p) => Number(p.trim()));
      gl = gp[1] ?? 0;
    }
    regStats.set(row.teamName.toLowerCase(), {
      played: w + d + l,
      losses: l,
      gameLosses: gl,
    });
  }

  const poStats = new Map<
    string,
    { played: number; losses: number; gameLosses: number }
  >();
  const addPo = (name: string, won: boolean, oppScoreStr: string) => {
    const k = name.trim().toLowerCase();
    const opp = Number(oppScoreStr.trim());
    const cur = poStats.get(k) ?? { played: 0, losses: 0, gameLosses: 0 };
    cur.played += 1;
    if (!won) cur.losses += 1;
    cur.gameLosses += Number.isFinite(opp) ? opp : 1;
    poStats.set(k, cur);
  };

  if (season.bracket) {
    for (const m of Object.values(season.bracket)) {
      addPo(m.topTeam, m.winner === 'top', m.bottomScore);
      addPo(m.bottomTeam, m.winner === 'bottom', m.topScore);
    }
  } else if (season.playoffSeries) {
    for (const m of season.playoffSeries) {
      addPo(m.team1, m.winner === 1, m.score2);
      addPo(m.team2, m.winner === 2, m.score1);
    }
  }

  const stats: LocalStageTeamStat[] = season.regularSeason.map((row) => {
    const k = row.teamName.trim().toLowerCase();
    const r = regStats.get(k) ?? { played: 0, losses: 0, gameLosses: 1 };
    const p = poStats.get(k) ?? { played: 0, losses: 0, gameLosses: 0 };
    return {
      teamId: k,
      teamName: row.teamName,
      regMatchesPlayed: r.played,
      regMatchLosses: r.losses,
      regGameLosses: r.gameLosses,
      poMatchesPlayed: p.played,
      poMatchLosses: p.losses,
      poGameLosses: p.gameLosses,
    };
  });

  const regCode = season.region ?? 'ID';
  return evaluateLocalEditionBadges({
    stats,
    championName: season.champion,
    tournamentName: `MPL ${regCode}`,
    seasonLabel: `S${season.season}`,
  });
}

/**
 * Computes Rule 8 (World Ranking #1/#2/#3) and Rule 9 (#1 Regional / MPL) dynamic badges
 * from the active MILP Club Ranking rows.
 */
export function computeDynamicRankingBadges(
  clubs: {
    id: string;
    name: string;
    shortName: string;
    region: string;
    rank: number;
    matchesPlayed: number;
  }[]
): TournamentBadgeAward[] {
  const active = clubs.filter((c) => c.matchesPlayed > 0);
  if (active.length === 0) return [];

  const awards: TournamentBadgeAward[] = [];

  for (const club of active) {
    if (club.rank === 1) {
      awards.push({
        code: 'World Greatest',
        teamId: club.id,
        teamName: club.name,
        shortName: club.shortName,
        scope: 'ranking',
        tournamentName: 'MILP World Ranking',
        seasonLabel: '#1 Dunia',
      });
    } else if (club.rank === 2) {
      awards.push({
        code: 'Second Great Ever',
        teamId: club.id,
        teamName: club.name,
        shortName: club.shortName,
        scope: 'ranking',
        tournamentName: 'MILP World Ranking',
        seasonLabel: '#2 Dunia',
      });
    } else if (club.rank === 3) {
      awards.push({
        code: 'Third Proxima',
        teamId: club.id,
        teamName: club.name,
        shortName: club.shortName,
        scope: 'ranking',
        tournamentName: 'MILP World Ranking',
        seasonLabel: '#3 Dunia',
      });
    }
  }

  // Rule 9: #1 on each regional / MPL league
  const bestByRegion = new Map<string, (typeof active)[number]>();
  for (const club of active) {
    const existing = bestByRegion.get(club.region);
    if (!existing || club.rank < existing.rank) {
      bestByRegion.set(club.region, club);
    }
  }
  for (const [region, club] of bestByRegion.entries()) {
    awards.push({
      code: 'Master of All',
      teamId: club.id,
      teamName: club.name,
      shortName: club.shortName,
      scope: 'ranking',
      tournamentName: region === 'ID' || region === 'PH' || region === 'MY' ? `MPL ${region}` : `Region ${region}`,
      seasonLabel: '#1 Regional',
    });
  }

  return sortBadgesByPrestige(awards);
}

/**
 * Computes enriched chronological badges across a sequence of archived seasons/editions
 * for the same competition so Back to Champions, Honor, Glory Legend, Champion Rookie,
 * Greatest, and All Greatest are accurately awarded.
 */
export function computeChronologicalStreakBadges(
  editions: {
    championName: string;
    championId?: string;
    championShortName?: string;
    participants?: string[];
    tournamentName: string;
    seasonLabel: string;
    scope: 'local' | 'international';
    existingBadges: TournamentBadgeAward[];
  }[]
): TournamentBadgeAward[] {
  const out: TournamentBadgeAward[] = [];
  const everWon = new Set<string>();
  const everPlayed = new Set<string>();
  let prevChampKey = '';
  let consecCount = 0;
  let prevWasInvisible = false;

  for (const ed of editions) {
    const champKey = ed.championName.trim().toLowerCase();
    const isRookie = ed.participants
      ? everPlayed.size > 0 && !everPlayed.has(champKey)
      : false;
    const isFirstTime = !everWon.has(champKey);

    if (champKey && champKey === prevChampKey) {
      consecCount += 1;
    } else {
      consecCount = 1;
    }

    const normalizedExisting = normalizeBadgeAwards(ed.existingBadges);
    const hasInvisibleNow = normalizedExisting.some(
      (b) =>
        (b.code === 'Invisible' || b.code === 'Seraphiem') &&
        b.teamName.trim().toLowerCase() === champKey
    );
    const hasUnbeatenP1Now =
      hasInvisibleNow ||
      normalizedExisting.some(
        (b) =>
          (b.code === 'Long Journey' || b.code === 'World Honor') &&
          b.teamName.trim().toLowerCase() === champKey
      );

    // Strip old streak/first-time codes before re-evaluating cleanly
    const streakCode: CanonicalBadgeCode =
      consecCount >= 4
        ? 'Glory Legend'
        : consecCount === 3
          ? 'Honor'
          : consecCount === 2
            ? 'Back to Champions'
            : isFirstTime && isRookie
              ? 'Champion Rookie'
              : 'Champion';

    const edAwards: TournamentBadgeAward[] = [];

    if (champKey && champKey !== 'tbd') {
      edAwards.push({
        code: streakCode,
        teamId: ed.championId,
        teamName: ed.championName,
        shortName: ed.championShortName,
        scope: ed.scope,
        tournamentName: ed.tournamentName,
        seasonLabel: ed.seasonLabel,
      });

      if (hasInvisibleNow) {
        edAwards.push({
          code: ed.scope === 'international' ? 'Seraphiem' : 'Invisible',
          teamId: ed.championId,
          teamName: ed.championName,
          shortName: ed.championShortName,
          scope: ed.scope,
          tournamentName: ed.tournamentName,
          seasonLabel: ed.seasonLabel,
        });
        if (prevWasInvisible && champKey === prevChampKey) {
          edAwards.push({
            code: ed.scope === 'international' ? 'All Greatest' : 'Greatest',
            teamId: ed.championId,
            teamName: ed.championName,
            shortName: ed.championShortName,
            scope: ed.scope,
            tournamentName: ed.tournamentName,
            seasonLabel: ed.seasonLabel,
          });
        }
      } else if (hasUnbeatenP1Now) {
        edAwards.push({
          code: ed.scope === 'international' ? 'World Honor' : 'Long Journey',
          teamId: ed.championId,
          teamName: ed.championName,
          shortName: ed.championShortName,
          scope: ed.scope,
          tournamentName: ed.tournamentName,
          seasonLabel: ed.seasonLabel,
        });
      }
    }

    out.push(...edAwards);

    // Update trackers for next edition
    if (champKey) everWon.add(champKey);
    for (const p of ed.participants ?? []) {
      const pk = p.trim().toLowerCase();
      if (pk) everPlayed.add(pk);
    }
    if (champKey) everPlayed.add(champKey);
    prevChampKey = champKey;
    prevWasInvisible = hasInvisibleNow;
  }

  return out;
}
