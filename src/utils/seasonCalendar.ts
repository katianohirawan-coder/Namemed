import { hashSeed, mulberry32 } from './regionalSync';

export const MSC_UNLOCK_MPL_SEASON = 2;
export const MSERIES_UNLOCK_MPL_SEASON = 4;

export interface TierARegionalQualifier {
  code: string;
  name: string;
  regionLabel: string;
}

/** Real Tier-A regional pro leagues that qualify clubs to international MLBB events */
export const TIER_A_REGIONAL_QUALIFIERS: TierARegionalQualifier[] = [
  { code: 'ID', name: 'MPL Indonesia', regionLabel: 'Indonesia' },
  { code: 'PH', name: 'MPL Philippines', regionLabel: 'Philippines' },
  { code: 'MY', name: 'MPL Malaysia', regionLabel: 'Malaysia' },
  { code: 'EECA', name: 'MCC (EECA)', regionLabel: 'Rusia & Asia Tengah' },
  { code: 'TR', name: 'MTC Türkiye', regionLabel: 'Türkiye' },
  { code: 'MENA', name: 'MPL MENA', regionLabel: 'Timur Tengah & Afrika Utara' },
  { code: 'KH', name: 'MPL Cambodia', regionLabel: 'Kamboja' },
  { code: 'SG', name: 'MPL Singapore', regionLabel: 'Singapura' },
  { code: 'LATAM', name: 'MPL LATAM', regionLabel: 'Amerika Latin' },
];

export type CoreSeasonSlotId =
  | 'regional_s1'
  | 'club_cup'
  | 'asean_games'
  | 'msc'
  | 'regional_s2'
  | 'mseries';

export type SeasonSlotId = CoreSeasonSlotId | `extra_${string}`;

export interface ExtraCalendarTournamentInput {
  id: string;
  year: number;
  name: string;
  splitLabel?: string;
  tier: 'A' | 'B' | string;
  championName?: string;
  championRegion?: string;
  runnerUpRegion?: string;
  participantIds?: string[];
  participantRegions?: string[];
  indonesianParticipants?: { id: string; shortName: string; name: string }[];
  bracket?: {
    team1Name?: string;
    team1ShortName?: string;
    team1Region?: string;
    team2Name?: string;
    team2ShortName?: string;
    team2Region?: string;
  }[];
}

export interface ExtraCalendarTournament {
  id: string;
  name: string;
  shortTitle: string;
  tierLabel: string;
  half: 's1' | 's2';
  clubShortNames: string[];
  status: 'scheduled' | 'completed';
  championName?: string;
}

export interface SeasonCalendarSlot {
  id: SeasonSlotId;
  title: string;
  shortTitle: string;
  subtitle: string;
  tierLabel: string;
  startMonth: number; // 1 = Jan ... 15 = Mar (+1)
  endMonth: number;
  monthRangeLabel: string;
  active: boolean;
  unlockLabel?: string;
  isExtra?: boolean;
  extraStatus?: 'scheduled' | 'completed';
  extraTournamentName?: string;
  extraClubLabels?: string[];
  targetTab: 'mpl_id' | 'club_cup' | 'msc' | 'mseries' | 'nations' | 'history';
}

export interface AnnualSeasonCalendar {
  cycleYear: number;
  totalMonths: number; // 12..15 randomized per year
  durationLabel: string;
  slots: SeasonCalendarSlot[];
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agt',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function formatMonthIndex(monthNum: number): string {
  const zeroBased = Math.max(0, monthNum - 1);
  const m = MONTH_NAMES[zeroBased % 12];
  const yearOffset = Math.floor(zeroBased / 12);
  return yearOffset > 0 ? `${m} (+${yearOffset})` : m;
}

export function formatMonthRange(startMonth: number, endMonth: number): string {
  if (startMonth === endMonth) return formatMonthIndex(startMonth);
  return `${formatMonthIndex(startMonth)}–${formatMonthIndex(endMonth)}`;
}

export function isMscUnlocked(mplIdSeason: number): boolean {
  return mplIdSeason >= MSC_UNLOCK_MPL_SEASON;
}

export function isMSeriesUnlocked(mplIdSeason: number): boolean {
  return mplIdSeason >= MSERIES_UNLOCK_MPL_SEASON;
}

/**
 * Returns true if a tournament belongs to the core/excluded set
 * (Club Cup, MPL/regional pro leagues, MSC/EWC, or M-Series World)
 * and therefore should NOT be added as an extra calendar slot.
 */
export function isExcludedFromExtraCalendar(name: string, id?: string): boolean {
  if (id && /^cup-/i.test(id)) return true;
  return /\b(club cup|piala presiden|piala nusantara|indonesia national cup|indonesia masters cup|garuda invitational|national cup|mpl|mdl|mcc|mtc|msc|ewc|m-?series|m\d+\s*world)\b/i.test(
    name
  );
}

/**
 * Shortens external tournament titles cleanly for the compact annual roadmap bar.
 */
export function shortenExtraTournamentTitle(name: string): string {
  const trimmed = name.trim();
  if (/^SPS Asia Challenge/i.test(trimmed)) {
    return trimmed.replace(/^SPS Asia Challenge/i, 'SPS Asia');
  }
  if (/^Continental Masters/i.test(trimmed)) {
    return trimmed.replace(/^Continental Masters/i, 'Cont. Masters');
  }
  if (/^Asia-LATAM Open Cup/i.test(trimmed)) {
    return trimmed.replace(/^Asia-LATAM Open Cup/i, 'Asia-LATAM');
  }
  const compact = trimmed.replace(/\bInvitational\b/i, 'Inv.');
  if (compact.length <= 16) return compact;
  return `${compact.slice(0, 14).trim()}…`;
}

/**
 * Detects Indonesian club participants from a tournament archive record,
 * supporting both modern metadata fields and legacy bracket-only records.
 */
export function getIndonesianParticipantsFromArchive(
  entry: ExtraCalendarTournamentInput,
  idTeamIds?: ReadonlySet<string>
): string[] {
  if (entry.indonesianParticipants && entry.indonesianParticipants.length > 0) {
    return Array.from(new Set(entry.indonesianParticipants.map((p) => p.shortName || p.name)));
  }

  const fromBracket = new Set<string>();
  if (entry.bracket) {
    for (const m of entry.bracket) {
      if (m.team1Region === 'ID') {
        const label = m.team1ShortName || m.team1Name;
        if (label) fromBracket.add(label);
      }
      if (m.team2Region === 'ID') {
        const label = m.team2ShortName || m.team2Name;
        if (label) fromBracket.add(label);
      }
    }
  }
  if (fromBracket.size > 0) return Array.from(fromBracket);

  const hasIdFlag =
    entry.participantRegions?.includes('ID') ||
    entry.championRegion === 'ID' ||
    entry.runnerUpRegion === 'ID' ||
    (idTeamIds ? Boolean(entry.participantIds?.some((id) => idTeamIds.has(id))) : false);

  return hasIdFlag ? ['Klub ID'] : [];
}

function inferCalendarHalf(
  entry: ExtraCalendarTournamentInput,
  oddIdSeason: number,
  evenIdSeason: number
): 's1' | 's2' {
  const splitText = entry.splitLabel ?? '';
  if (/\b(split\s*2|even|s2)\b/i.test(splitText)) return 's2';
  if (/\b(split\s*1|odd|s1)\b/i.test(splitText)) return 's1';

  const seasonMatch = entry.name.match(/\bS(\d+)\b/i);
  if (seasonMatch) {
    const sNum = Number.parseInt(seasonMatch[1], 10);
    if (sNum === evenIdSeason) return 's2';
    if (sNum === oddIdSeason) return 's1';
  }
  return 's1';
}

/**
 * Extracts all non-MPL, non-Club-Cup, non-MSC, non-M-Series tournaments in `cycleYear`
 * that feature at least one Indonesian club so they appear inside the annual calendar.
 */
export function extractExtraIdClubTournamentsForCalendar(params: {
  cycleYear: number;
  oddIdSeason: number;
  evenIdSeason: number;
  tournaments: ExtraCalendarTournamentInput[];
  idTeamIds?: ReadonlySet<string>;
  includeUpcomingSps?: boolean;
  phase?: 'mpl_odd' | 'club_cup' | 'asean_cup' | 'msc' | 'mpl_even' | 'mseries';
}): ExtraCalendarTournament[] {
  const results: ExtraCalendarTournament[] = [];
  const seenKeys = new Set<string>();

  for (const t of params.tournaments) {
    if (t.year !== params.cycleYear) continue;
    if (isExcludedFromExtraCalendar(t.name, t.id)) continue;

    const idClubs = getIndonesianParticipantsFromArchive(t, params.idTeamIds);
    if (idClubs.length === 0) continue;

    const dedupeKey = t.name.trim().toLowerCase();
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    results.push({
      id: t.id,
      name: t.name,
      shortTitle: shortenExtraTournamentTitle(t.name),
      tierLabel: t.tier === 'A' ? 'A-Tier' : t.tier === 'B' ? 'B-Tier' : String(t.tier),
      half: inferCalendarHalf(t, params.oddIdSeason, params.evenIdSeason),
      clubShortNames: idClubs,
      status: 'completed',
      championName: t.championName,
    });
  }

  // Optionally show upcoming confirmed SPS Asia Challenge invitations before archiving completes
  if (params.includeUpcomingSps) {
    const s1Name = `SPS Asia Challenge S${params.oddIdSeason}`;
    if (!seenKeys.has(s1Name.toLowerCase())) {
      results.unshift({
        id: `scheduled-sps-s${params.oddIdSeason}`,
        name: s1Name,
        shortTitle: shortenExtraTournamentTitle(s1Name),
        tierLabel: 'A-Tier',
        half: 's1',
        clubShortNames: ['Klub ID'],
        status: 'scheduled',
      });
    }

    const inSecondHalf =
      params.phase === 'mpl_even' || params.phase === 'mseries';
    const s2Name = `SPS Asia Challenge S${params.evenIdSeason}`;
    if (inSecondHalf && !seenKeys.has(s2Name.toLowerCase())) {
      results.push({
        id: `scheduled-sps-s${params.evenIdSeason}`,
        name: s2Name,
        shortTitle: shortenExtraTournamentTitle(s2Name),
        tierLabel: 'A-Tier',
        half: 's2',
        clubShortNames: ['Klub ID'],
        status: 'scheduled',
      });
    }
  }

  return results;
}

/**
 * Generates a deterministic randomized annual esports calendar spanning 12–15 months:
 * - Always starts in Jan–Feb with Tier-A regional qualifiers (MPL, MCC EECA, MTC, etc.)
 * - Pre-international gap: 1 domestic national Club Cup
 * - Adjusted ASEAN Games / ASEAN Cup national tournament window
 * - Any external tournaments involving Indonesian clubs (e.g., SPS Asia Challenge, etc.)
 * - MSC / EWC active starting when MPL reaches Season 2
 * - Split 2 regional qualifiers
 * - M-Series World active starting when MPL reaches Season 4
 */
export function generateAnnualSeasonCalendar(params: {
  cycleYear: number;
  oddIdSeason: number;
  evenIdSeason: number;
  phOddSeason: number;
  phEvenSeason: number;
  myOddSeason: number;
  myEvenSeason: number;
  mSeriesEdition: number;
  extraIdTournaments?: ExtraCalendarTournament[];
}): AnnualSeasonCalendar {
  const rng = mulberry32(hashSeed(`season-calendar-v1:${params.cycleYear}`));
  // Total annual duration varies naturally between 12 and 15 months
  const totalMonths = 12 + Math.floor(rng() * 4); // 12 | 13 | 14 | 15

  const regionalS1Start = 1;
  const regionalS1End = 2; // Fixed Jan–Feb opening

  const extraMonths = totalMonths - 12; // 0..3
  const cupSpan = 1;
  const aseanSpan = extraMonths >= 2 && rng() > 0.45 ? 2 : 1;
  const mscSpan = extraMonths >= 1 && rng() > 0.5 ? 2 : 1;
  const split2Span = 2;
  const mseriesSpan = 1;

  // Gap before international
  const clubCupStart = regionalS1End + 1;
  const clubCupEnd = clubCupStart + cupSpan - 1;

  // ASEAN Games slot adjusted cleanly before or right around mid-year
  const aseanStart = clubCupEnd + 1;
  const aseanEnd = aseanStart + aseanSpan - 1;

  // MSC / EWC window
  const mscStart = aseanEnd + 1;
  const mscEnd = Math.min(totalMonths - 3, mscStart + mscSpan - 1);

  // Split 2 Regional
  const regionalS2Start = mscEnd + 1;
  const regionalS2End = Math.min(totalMonths - 1, regionalS2Start + split2Span - 1);

  // M-Series World closes the annual calendar (up to month 12..15)
  const mseriesStart = Math.max(regionalS2End + 1, totalMonths - mseriesSpan + 1);
  const mseriesEnd = totalMonths;

  const mscActive = isMscUnlocked(params.oddIdSeason);
  const mseriesActive = isMSeriesUnlocked(params.evenIdSeason);

  const extras = params.extraIdTournaments ?? [];
  const s1Extras = extras.filter((e) => e.half === 's1');
  const s2Extras = extras.filter((e) => e.half === 's2');

  const toExtraSlot = (t: ExtraCalendarTournament, startMonth: number): SeasonCalendarSlot => {
    const safeMonth = Math.min(totalMonths, Math.max(1, startMonth));
    const clubText =
      t.clubShortNames.length > 0 ? `Klub ID: ${t.clubShortNames.join(', ')}` : 'Klub ID';
    return {
      id: `extra_${t.id}`,
      title: t.name,
      shortTitle: t.shortTitle,
      subtitle:
        t.status === 'completed' && t.championName
          ? `${clubText} · Juara: ${t.championName}`
          : `${clubText} · Turnamen eksternal`,
      tierLabel: t.tierLabel,
      startMonth: safeMonth,
      endMonth: safeMonth,
      monthRangeLabel: formatMonthRange(safeMonth, safeMonth),
      active: true,
      isExtra: true,
      extraStatus: t.status,
      extraTournamentName: t.name,
      extraClubLabels: t.clubShortNames,
      targetTab: 'history',
    };
  };

  const s1ExtraMonth = Math.min(mscStart, Math.max(clubCupEnd, aseanEnd));
  const s2ExtraMonth = Math.min(mseriesStart, Math.max(regionalS2End, mseriesStart - 1));

  const slots: SeasonCalendarSlot[] = [
    {
      id: 'regional_s1',
      title: `Regional S1 (ID S${params.oddIdSeason})`,
      shortTitle: `ID S${params.oddIdSeason}`,
      subtitle: `PH S${params.phOddSeason} · MY S${params.myOddSeason} · MCC/MTC`,
      tierLabel: 'A-Tier',
      startMonth: regionalS1Start,
      endMonth: regionalS1End,
      monthRangeLabel: formatMonthRange(regionalS1Start, regionalS1End),
      active: true,
      targetTab: 'mpl_id',
    },
    {
      id: 'club_cup',
      title: 'Cup Nasional Klub',
      shortTitle: 'Club Cup',
      subtitle: 'Turnamen klub domestik',
      tierLabel: 'A/B-Tier',
      startMonth: clubCupStart,
      endMonth: clubCupEnd,
      monthRangeLabel: formatMonthRange(clubCupStart, clubCupEnd),
      active: true,
      targetTab: 'club_cup',
    },
    {
      id: 'asean_games',
      title: 'ASEAN Cup (Negara)',
      shortTitle: 'ASEAN Cup',
      subtitle: '9 negara Asia Tenggara',
      tierLabel: 'Negara',
      startMonth: aseanStart,
      endMonth: aseanEnd,
      monthRangeLabel: formatMonthRange(aseanStart, aseanEnd),
      active: true,
      targetTab: 'nations',
    },
    ...s1Extras.map((t) => toExtraSlot(t, s1ExtraMonth)),
    {
      id: 'msc',
      title: `MSC / EWC S${params.cycleYear}`,
      shortTitle: `MSC S${params.cycleYear}`,
      subtitle: mscActive ? `Dari ID S${params.oddIdSeason}` : 'Mulai MPL S2',
      tierLabel: 'S-Tier',
      startMonth: mscStart,
      endMonth: mscEnd,
      monthRangeLabel: formatMonthRange(mscStart, mscEnd),
      active: mscActive,
      unlockLabel: mscActive ? undefined : 'Mulai MPL S2',
      targetTab: 'msc',
    },
    {
      id: 'regional_s2',
      title: `Regional S2 (ID S${params.evenIdSeason})`,
      shortTitle: `ID S${params.evenIdSeason}`,
      subtitle: `PH S${params.phEvenSeason} · MY S${params.myEvenSeason} · MCC/MTC`,
      tierLabel: 'A-Tier',
      startMonth: regionalS2Start,
      endMonth: regionalS2End,
      monthRangeLabel: formatMonthRange(regionalS2Start, regionalS2End),
      active: true,
      targetTab: 'mpl_id',
    },
    ...s2Extras.map((t) => toExtraSlot(t, s2ExtraMonth)),
    {
      id: 'mseries',
      title: `M${params.mSeriesEdition} World`,
      shortTitle: `M${params.mSeriesEdition} World`,
      subtitle: mseriesActive ? `Dari ID S${params.evenIdSeason}` : 'Mulai MPL S4',
      tierLabel: 'S-Tier',
      startMonth: mseriesStart,
      endMonth: mseriesEnd,
      monthRangeLabel: formatMonthRange(mseriesStart, mseriesEnd),
      active: mseriesActive,
      unlockLabel: mseriesActive ? undefined : 'Mulai MPL S4',
      targetTab: 'mseries',
    },
  ];

  return {
    cycleYear: params.cycleYear,
    totalMonths,
    durationLabel: `${totalMonths} bulan`,
    slots,
  };
}
