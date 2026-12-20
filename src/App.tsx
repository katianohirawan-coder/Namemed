import {
  Award,
  BarChart3,
  Flag,
  Globe2,
  History,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CalendarRoadmapBar } from './components/CalendarRoadmapBar';
import { ClubCupView } from './components/ClubCupView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CrossTable } from './components/CrossTable';
import { ExternalTournamentModal } from './components/ExternalTournamentModal';
import { HistoryView, type HistoryClubWinRecord } from './components/HistoryView';
import { MatchEditorModal } from './components/MatchEditorModal';
import { MatchScheduleGrid } from './components/MatchScheduleGrid';
import { MilpRankingView } from './components/MilpRankingView';
import {
  type IntlTournamentStatusMode,
  MscTournamentView,
} from './components/MscTournamentView';
import { MSeriesTournamentView } from './components/MSeriesTournamentView';
import { NationsCupView } from './components/NationsCupView';
import { PlayoffMatchModal } from './components/PlayoffMatchModal';
import { PlayoffsBracket } from './components/PlayoffsBracket';
import { RegionalLeagueView } from './components/RegionalLeagueView';
import { RegularSeasonTable } from './components/RegularSeasonTable';
import { SingleLegModal } from './components/SingleLegModal';
import type { HistoricalSeason } from './data/historyData';
import { EMPTY_PLAYOFF_SCORES, makePairKey, TEAMS } from './data/initialData';
import {
  createEmptyGslScores,
  createEmptyMscKnockoutScores,
  createEmptyMSeriesKnockoutScores,
} from './data/internationalData';
import { MPL_MY_TEAMS, MPL_PH_TEAMS } from './data/regionalData';
import type {
  CountryQuotaOverride,
  GslGroupScores,
  GslMatchId,
  IntlFormatType,
  IntlSeriesScore,
  IntlTeam,
  MscHistoryEdition,
  MSeriesHistoryEdition,
} from './types/international';
import type {
  CalendarPhase,
  LegScore,
  PairMatchup,
  PlayoffFormat,
  PlayoffMatchId,
  PlayoffScore,
  PlayoffScoresMap,
  RegionalSeriesMode,
  ResolvedPlayoffMatch,
  ScheduledMatchLeg,
  Team,
  TeamId,
  TournamentBadgeAward,
} from './types/mpl';
import {
  computeChronologicalStreakBadges,
  getHistoricalMplBadges,
  normalizeBadgeAwards,
} from './utils/badges';
import {
  type ArchivedNationsCupEdition,
  autoSimulateNationsCup,
  buildArchivedNationsCup,
  createInitialNationsCupState,
  type NationsCupScope,
  type NationsCupStateMap,
  resolveNationsCup,
} from './utils/nationsCup';
import {
  applyRegionalRepresentatives,
  buildDrawnTournamentPool,
  buildLockedIntlPool,
  buildVariedInternationalPool,
  computeCountryIntlQuotas,
  getIntlFormatMeta,
  type RegionalSlotQualifiers,
  resolveAllRegionalSlots,
  resolveUnifiedIntlTournament,
} from './utils/international';
import {
  autoCompleteIntlTournament,
  autoCompleteMplSeason,
  buildArchivedMplSeason,
  buildArchivedMscEdition,
  buildArchivedMSeriesEdition,
  type CompletedRegionalSnapshot,
  countPlayedLegs,
  hashSeed,
  maybeExpandRegionalTeams,
  mulberry32,
  syncRegionalLeague,
} from './utils/regionalSync';
import {
  createRandomizedEmptyMatchups,
  ensureScheduleDays,
  getMeetingsPerPair,
} from './utils/schedule';
import {
  ALL_MPL_PLAYOFF_FORMATS,
  computeStandings,
  getPlayoffFormatMeta,
  resolvePlayoffsBracket,
} from './utils/standings';
import {
  autoSimulateClubCup,
  buildArchivedClubCup,
  createClubCupState,
  createInitialClubCupMap,
  resolveClubCup,
  type ClubCupRegion,
  type ClubCupStateMap,
} from './utils/clubCups';
import {
  applyDynamicPowersToTeams,
  createInitialCampaignTeamStates,
  evolveAllTeamPowers,
  generateCampaignSeed,
  pickRandomizedIntlFormat,
  pickRandomizedPlayoffFormat,
  pickRandomizedSeriesMode,
  rollRegionalMeetings,
  type TeamPerformanceContext,
  type TeamTrendSnapshot,
} from './utils/teamTrends';
import { evaluateActivePhaseCompletion } from './utils/phaseCompletion';
import {
  type ArchivedRegionalTournament,
  buildMilpCatalog,
  commitMilpPhase,
  commitNationsCupCountryMilp,
  computeMilpSnapshot,
  COUNTRY_DISPLAY_LABELS,
  createEmptyMilpCommittedState,
  extractIntlPhaseMilpEvents,
  extractMplPhaseMilpEvents,
  type MilpCommittedState,
  type MilpMatchEvent,
  type MilpPodiumBonusEvent,
} from './utils/milpRanking';
import { mergeArchivesPreservingManual } from './utils/externalTournament';
import { isMscUnlocked, isMSeriesUnlocked } from './utils/seasonCalendar';

const HUB_STORAGE_KEY = 'mlbb_esports_hub_v7';
const LEGACY_KEYS = [
  'mlbb_esports_hub_v6',
  'mlbb_esports_hub_v5',
  'mlbb_esports_hub_v4',
  'mlbb_esports_hub_v3',
  'mpl_id_s19_live_v2',
  'mpl_intl_msc_v1',
  'mpl_intl_m8_v1',
];

interface IntlTournamentScoresState {
  groupA: GslGroupScores;
  groupB: GslGroupScores;
  rr: Record<string, IntlSeriesScore>;
  swiss: Record<string, IntlSeriesScore>;
  singleKo: Record<string, IntlSeriesScore>;
  doubleKo: Record<string, IntlSeriesScore>;
}

function createEmptyIntlScores(): IntlTournamentScoresState {
  return {
    groupA: createEmptyGslScores(),
    groupB: createEmptyGslScores(),
    rr: {},
    swiss: {},
    singleKo: createEmptyMscKnockoutScores(),
    doubleKo: createEmptyMSeriesKnockoutScores(),
  };
}

const EMPTY_INTL_SCORES = createEmptyIntlScores();

function countIntlPlayedScores(scores: IntlTournamentScoresState): number {
  let count = 0;
  const check = (s: IntlSeriesScore | undefined) => {
    if (s && s.topScore !== null && s.bottomScore !== null) count += 1;
  };
  Object.values(scores.groupA).forEach(check);
  Object.values(scores.groupB).forEach(check);
  Object.values(scores.rr).forEach(check);
  Object.values(scores.swiss).forEach(check);
  Object.values(scores.singleKo).forEach(check);
  Object.values(scores.doubleKo).forEach(check);
  return count;
}

interface HubPersistedState {
  campaignSeed: string;
  cycleYear: number;
  phase: CalendarPhase;
  mplIdSeason: number;
  phSeason: number;
  mySeason: number;
  mSeriesEdition: number;
  idMeetingsRolled?: 1 | 2;
  teamPowers: Record<TeamId, number>;
  teamTrajectories: Record<TeamId, TeamTrendSnapshot>;
  clubCups: ClubCupStateMap;
  idTeams: Team[];
  phTeams: Team[];
  myTeams: Team[];
  expansionNotices: Partial<Record<'ID' | 'PH' | 'MY', string>>;
  idSeriesModeOverride?: RegionalSeriesMode | null;
  phSeriesModeOverride?: RegionalSeriesMode | null;
  mySeriesModeOverride?: RegionalSeriesMode | null;
  idPlayoffFormatOverride?: PlayoffFormat | null;
  phPlayoffFormatOverride?: PlayoffFormat | null;
  myPlayoffFormatOverride?: PlayoffFormat | null;
  mscFormatOverride?: IntlFormatType | null;
  mseriesFormatOverride?: IntlFormatType | null;
  idMatchups: Record<string, PairMatchup>;
  idPlayoffScores: PlayoffScoresMap;
  idPreviousRanks: Record<TeamId, number>;
  phScheduleBase: Record<string, PairMatchup>;
  myScheduleBase: Record<string, PairMatchup>;
  mscScores: IntlTournamentScoresState;
  mseriesScores: IntlTournamentScoresState;
  oddQualifiersSnapshot: RegionalSlotQualifiers | null;
  evenQualifiersSnapshot: RegionalSlotQualifiers | null;
  completedPhSnapshot?: CompletedRegionalSnapshot | null;
  completedMySnapshot?: CompletedRegionalSnapshot | null;
  prevMscQualifiers: RegionalSlotQualifiers | null;
  prevMSeriesQualifiers: RegionalSlotQualifiers | null;
  archivedMplSeasons: HistoricalSeason[];
  archivedPhSeasons: HistoricalSeason[];
  archivedMySeasons: HistoricalSeason[];
  archivedMscEditions: MscHistoryEdition[];
  archivedMSeriesEditions: MSeriesHistoryEdition[];
  archivedRegionalTournaments: ArchivedRegionalTournament[];
  nationsCup: NationsCupStateMap;
  archivedNationsCups: ArchivedNationsCupEdition[];
  intlQuotaOverrides?: {
    msc?: Record<string, CountryQuotaOverride>;
    mseries?: Record<string, CountryQuotaOverride>;
  };
  milpState: MilpCommittedState;
}

function createInitialEmptyRanks(teams: Team[] = TEAMS): Record<TeamId, number> {
  const ranks: Record<TeamId, number> = {};
  teams.forEach((t, idx) => {
    ranks[t.id] = idx + 1;
  });
  return ranks;
}

function makeFreshRegionalSchedules(
  seedTag: string,
  phTeams: Team[] = MPL_PH_TEAMS,
  myTeams: Team[] = MPL_MY_TEAMS
) {
  return {
    phScheduleBase: createRandomizedEmptyMatchups(
      mulberry32(hashSeed(`${seedTag}:ph`)),
      phTeams.map((t) => t.id)
    ),
    myScheduleBase: createRandomizedEmptyMatchups(
      mulberry32(hashSeed(`${seedTag}:my`)),
      myTeams.map((t) => t.id)
    ),
  };
}

function buildSeasonTrendContexts(params: {
  idStandings: { team: Team }[];
  idBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  phStandings: { team: Team }[];
  phBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  myStandings: { team: Team }[];
  myBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  seasonLabel: string;
}): Record<TeamId, TeamPerformanceContext> {
  const map: Record<TeamId, TeamPerformanceContext> = {};
  const assignLeague = (
    standings: { team: Team }[],
    bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>,
    regionLabel: string
  ) => {
    const champId = bracket.grand_final.winner?.id;
    const runnerId = bracket.grand_final.loser?.id;
    standings.forEach((row, idx) => {
      const id = row.team.id;
      if (id === champId) {
        map[id] = { role: 'champion', lastFinishLabel: `Juara ${regionLabel} (${params.seasonLabel})` };
      } else if (id === runnerId) {
        map[id] = { role: 'finalist', lastFinishLabel: `Runner-Up ${regionLabel}` };
      } else if (idx < 5) {
        map[id] = { role: 'playoff', lastFinishLabel: `#${idx + 1} ${regionLabel}` };
      } else if (idx < Math.max(6, standings.length - 2)) {
        map[id] = { role: 'mid', lastFinishLabel: `#${idx + 1} ${regionLabel}` };
      } else {
        map[id] = { role: 'bottom', lastFinishLabel: `#${idx + 1} ${regionLabel}` };
      }
    });
  };
  assignLeague(params.idStandings, params.idBracket, 'MPL ID');
  assignLeague(params.phStandings, params.phBracket, 'MPL PH');
  assignLeague(params.myStandings, params.myBracket, 'MPL MY');
  return map;
}

function createFreshHubState(): HubPersistedState {
  const campaignSeed = generateCampaignSeed();
  const initialTrends = createInitialCampaignTeamStates(campaignSeed);
  const idTeams = applyDynamicPowersToTeams([...TEAMS], initialTrends.powers);
  const phTeams = applyDynamicPowersToTeams([...MPL_PH_TEAMS], initialTrends.powers);
  const myTeams = applyDynamicPowersToTeams([...MPL_MY_TEAMS], initialTrends.powers);
  const idMeetingsRolled = rollRegionalMeetings({
    region: 'ID',
    teamCount: idTeams.length,
    seasonSeed: `${campaignSeed}:0-S0:id`,
  });
  const freshReg = makeFreshRegionalSchedules(`${campaignSeed}:0-S0`, phTeams, myTeams);
  return {
    campaignSeed,
    cycleYear: 0,
    phase: 'mpl_odd',
    mplIdSeason: 0,
    phSeason: 0,
    mySeason: 0,
    mSeriesEdition: 0,
    idMeetingsRolled,
    teamPowers: initialTrends.powers,
    teamTrajectories: initialTrends.trajectories,
    clubCups: createInitialClubCupMap({
      campaignSeed,
      editionNumber: 0,
      idTeams,
      phTeams,
      myTeams,
    }),
    idTeams,
    phTeams,
    myTeams,
    expansionNotices: {},
    idSeriesModeOverride: null,
    phSeriesModeOverride: null,
    mySeriesModeOverride: null,
    idPlayoffFormatOverride: null,
    phPlayoffFormatOverride: null,
    myPlayoffFormatOverride: null,
    mscFormatOverride: null,
    mseriesFormatOverride: null,
    idMatchups: createRandomizedEmptyMatchups(
      mulberry32(hashSeed(`${campaignSeed}:0-S0:id`)),
      idTeams.map((t) => t.id),
      idMeetingsRolled
    ),
    idPlayoffScores: { ...EMPTY_PLAYOFF_SCORES },
    idPreviousRanks: createInitialEmptyRanks(idTeams),
    phScheduleBase: freshReg.phScheduleBase,
    myScheduleBase: freshReg.myScheduleBase,
    mscScores: createEmptyIntlScores(),
    mseriesScores: createEmptyIntlScores(),
    oddQualifiersSnapshot: null,
    evenQualifiersSnapshot: null,
    completedPhSnapshot: null,
    completedMySnapshot: null,
    prevMscQualifiers: null,
    prevMSeriesQualifiers: null,
    archivedMplSeasons: [],
    archivedPhSeasons: [],
    archivedMySeasons: [],
    archivedMscEditions: [],
    archivedMSeriesEditions: [],
    archivedRegionalTournaments: [],
    nationsCup: createInitialNationsCupState(0),
    archivedNationsCups: [],
    milpState: createEmptyMilpCommittedState({ idTeams, phTeams, myTeams }),
  };
}

function hydrateScheduleForRoster(
  saved: Record<string, PairMatchup> | undefined,
  expectedTeamIds: TeamId[],
  fallback: Record<string, PairMatchup>
): Record<string, PairMatchup> {
  if (!saved) return fallback;
  const expectedPairs = (expectedTeamIds.length * (expectedTeamIds.length - 1)) / 2;
  const values = Object.values(saved);
  if (values.length !== expectedPairs) return fallback;
  const allowed = new Set(expectedTeamIds);
  const allMatch = values.every((p) => allowed.has(p.team1Id) && allowed.has(p.team2Id));
  return allMatch ? ensureScheduleDays(saved) : fallback;
}

function hydrateIntlScores(saved: Partial<IntlTournamentScoresState> | undefined): IntlTournamentScoresState {
  return {
    groupA: { ...createEmptyGslScores(), ...(saved?.groupA ?? {}) },
    groupB: { ...createEmptyGslScores(), ...(saved?.groupB ?? {}) },
    rr: saved?.rr ?? {},
    swiss: saved?.swiss ?? {},
    singleKo: { ...createEmptyMscKnockoutScores(), ...(saved?.singleKo ?? {}) },
    doubleKo: { ...createEmptyMSeriesKnockoutScores(), ...(saved?.doubleKo ?? {}) },
  };
}

function loadInitialHubState(): HubPersistedState {
  try {
    const raw = localStorage.getItem(HUB_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<HubPersistedState>;
      if (p.idMatchups && p.idPlayoffScores) {
        const year = p.cycleYear ?? 0;
        const idSeason = p.mplIdSeason ?? 0;
        const idTeams = p.idTeams && p.idTeams.length >= 4 ? p.idTeams : [...TEAMS];
        const phTeams = p.phTeams && p.phTeams.length >= 4 ? p.phTeams : [...MPL_PH_TEAMS];
        const myTeams = p.myTeams && p.myTeams.length >= 4 ? p.myTeams : [...MPL_MY_TEAMS];
        const campaignSeed = p.campaignSeed || generateCampaignSeed();
        const fallbackTrends = createInitialCampaignTeamStates(campaignSeed);
        const teamPowers = p.teamPowers ?? fallbackTrends.powers;
        const teamTrajectories = p.teamTrajectories ?? fallbackTrends.trajectories;
        const idMeetingsRolled =
          p.idMeetingsRolled ??
          rollRegionalMeetings({
            region: 'ID',
            teamCount: idTeams.length,
            seasonSeed: `${campaignSeed}:${year}-S${idSeason}:id`,
          });
        const freshId = createRandomizedEmptyMatchups(
          mulberry32(hashSeed(`${campaignSeed}:${year}-S${idSeason}:id`)),
          idTeams.map((t) => t.id),
          idMeetingsRolled
        );
        const freshReg = makeFreshRegionalSchedules(`${campaignSeed}:${year}-S${idSeason}`, phTeams, myTeams);
        return {
          campaignSeed,
          cycleYear: year,
          phase: p.phase ?? 'mpl_odd',
          mplIdSeason: idSeason,
          phSeason: p.phSeason ?? 0,
          mySeason: p.mySeason ?? 0,
          mSeriesEdition: p.mSeriesEdition ?? 0,
          idMeetingsRolled,
          teamPowers,
          teamTrajectories,
          clubCups: p.clubCups
            ? {
                ...createInitialClubCupMap({
                  campaignSeed,
                  editionNumber: year,
                  idTeams,
                  phTeams,
                  myTeams,
                }),
                ...p.clubCups,
              }
            : createInitialClubCupMap({
                campaignSeed,
                editionNumber: year,
                idTeams,
                phTeams,
                myTeams,
              }),
          idTeams,
          phTeams,
          myTeams,
          expansionNotices: p.expansionNotices ?? {},
          idSeriesModeOverride: p.idSeriesModeOverride ?? null,
          phSeriesModeOverride: p.phSeriesModeOverride ?? null,
          mySeriesModeOverride: p.mySeriesModeOverride ?? null,
          idPlayoffFormatOverride: p.idPlayoffFormatOverride ?? null,
          phPlayoffFormatOverride: p.phPlayoffFormatOverride ?? null,
          myPlayoffFormatOverride: p.myPlayoffFormatOverride ?? null,
          mscFormatOverride: p.mscFormatOverride ?? null,
          mseriesFormatOverride: p.mseriesFormatOverride ?? null,
          idMatchups: hydrateScheduleForRoster(
            p.idMatchups,
            idTeams.map((t) => t.id),
            freshId
          ),
          idPlayoffScores: { ...EMPTY_PLAYOFF_SCORES, ...p.idPlayoffScores },
          idPreviousRanks: p.idPreviousRanks ?? createInitialEmptyRanks(idTeams),
          phScheduleBase: hydrateScheduleForRoster(
            p.phScheduleBase,
            phTeams.map((t) => t.id),
            freshReg.phScheduleBase
          ),
          myScheduleBase: hydrateScheduleForRoster(
            p.myScheduleBase,
            myTeams.map((t) => t.id),
            freshReg.myScheduleBase
          ),
          mscScores: hydrateIntlScores(p.mscScores),
          mseriesScores: hydrateIntlScores(p.mseriesScores),
          oddQualifiersSnapshot: p.oddQualifiersSnapshot ?? null,
          evenQualifiersSnapshot: p.evenQualifiersSnapshot ?? null,
          completedPhSnapshot: p.completedPhSnapshot ?? null,
          completedMySnapshot: p.completedMySnapshot ?? null,
          prevMscQualifiers: p.prevMscQualifiers ?? null,
          prevMSeriesQualifiers: p.prevMSeriesQualifiers ?? null,
          archivedMplSeasons: p.archivedMplSeasons ?? [],
          archivedPhSeasons: p.archivedPhSeasons ?? [],
          archivedMySeasons: p.archivedMySeasons ?? [],
          archivedMscEditions: p.archivedMscEditions ?? [],
          archivedMSeriesEditions: p.archivedMSeriesEditions ?? [],
          archivedRegionalTournaments: (p.archivedRegionalTournaments ?? []).filter(
            (r) => !/piala nusantara/i.test(r.name)
          ),
          nationsCup: p.nationsCup
            ? { ...createInitialNationsCupState(year), ...p.nationsCup }
            : createInitialNationsCupState(year),
          archivedNationsCups: p.archivedNationsCups ?? [],
          intlQuotaOverrides: p.intlQuotaOverrides ?? {},
          milpState: p.milpState
            ? {
                ...p.milpState,
                countryRecords: p.milpState.countryRecords ?? {},
              }
            : createEmptyMilpCommittedState({ idTeams, phTeams, myTeams }),
        };
      }
    }
  } catch {
    // Fallback to clean Season 0 initial state
  }

  return createFreshHubState();
}

export default function App() {
  const [hub, setHub] = useState<HubPersistedState>(() => loadInitialHubState());
  const [activeTab, setActiveTab] = useState<
    'mpl_id' | 'mpl_ph' | 'mpl_my' | 'club_cup' | 'msc' | 'mseries' | 'nations' | 'milp' | 'history'
  >('mpl_id');

  const [selectedTeamId, setSelectedTeamId] = useState<TeamId | null>(null);
  const [editingPair, setEditingPair] = useState<{
    rowTeamId: TeamId;
    colTeamId: TeamId;
  } | null>(null);
  const [editingSingleLeg, setEditingSingleLeg] = useState<ScheduledMatchLeg | null>(null);
  const [editingPlayoffId, setEditingPlayoffId] = useState<PlayoffMatchId | null>(null);
  const [confirmResetAllOpen, setConfirmResetAllOpen] = useState(false);
  const [confirmAdvanceOpen, setConfirmAdvanceOpen] = useState(false);
  const [historyJumpRequest, setHistoryJumpRequest] = useState<{
    nonce: number;
    query?: string;
  } | null>(null);
  const [editingExternalTarget, setEditingExternalTarget] = useState<{
    mode: 'edit' | 'scheduled';
    entry?: ArchivedRegionalTournament;
    name?: string;
    half?: 's1' | 's2';
  } | null>(null);
  const idTeamIdSet = useMemo(() => new Set(hub.idTeams.map((t) => t.id)), [hub.idTeams]);
  const externalCatalog = useMemo(
    () =>
      buildMilpCatalog({
        idTeams: hub.idTeams,
        phTeams: hub.phTeams,
        myTeams: hub.myTeams,
      }),
    [hub.idTeams, hub.phTeams, hub.myTeams]
  );

  const handleSaveExternalTournament = (record: ArchivedRegionalTournament) => {
    const keyName = record.name.trim().toLowerCase();
    setHub((prev) => ({
      ...prev,
      archivedRegionalTournaments: [
        ...prev.archivedRegionalTournaments.filter(
          (r) =>
            r.id !== record.id &&
            !(r.year === record.year && r.name.trim().toLowerCase() === keyName)
        ),
        record,
      ],
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(hub));
    } catch {
      // Ignore quota errors
    }
  }, [hub]);

  // Season numbers for Split 1 / Split 2 roadmap display
  const isOddPhase =
    hub.phase === 'mpl_odd' ||
    hub.phase === 'club_cup' ||
    hub.phase === 'asean_cup' ||
    hub.phase === 'msc';
  const oddIdSeason = isOddPhase ? hub.mplIdSeason : hub.mplIdSeason - 1;
  const evenIdSeason = oddIdSeason + 1;
  const phOddSeason = isOddPhase ? hub.phSeason : hub.phSeason - 1;
  const phEvenSeason = phOddSeason + 1;
  const myOddSeason = isOddPhase ? hub.mySeason : hub.mySeason - 1;
  const myEvenSeason = myOddSeason + 1;

  // Dynamic Randomized Playoff Bracket Format & Optional Bo2 Seri mode per campaign + season
  const idPlayoffFormat = useMemo(
    () =>
      hub.idPlayoffFormatOverride ??
      pickRandomizedPlayoffFormat('ID', hub.mplIdSeason, hub.campaignSeed),
    [hub.idPlayoffFormatOverride, hub.mplIdSeason, hub.campaignSeed]
  );
  const phPlayoffFormat = useMemo(
    () =>
      hub.phPlayoffFormatOverride ??
      pickRandomizedPlayoffFormat('PH', hub.phSeason, hub.campaignSeed),
    [hub.phPlayoffFormatOverride, hub.phSeason, hub.campaignSeed]
  );
  const myPlayoffFormat = useMemo(
    () =>
      hub.myPlayoffFormatOverride ??
      pickRandomizedPlayoffFormat('MY', hub.mySeason, hub.campaignSeed),
    [hub.myPlayoffFormatOverride, hub.mySeason, hub.campaignSeed]
  );
  const idAnyPlayoffScoreEntered = useMemo(
    () =>
      Object.values(hub.idPlayoffScores).some(
        (s) => s.topScore !== null || s.bottomScore !== null
      ),
    [hub.idPlayoffScores]
  );
  const canChangeMplPlayoffFormat =
    (hub.phase === 'mpl_odd' || hub.phase === 'mpl_even') && !idAnyPlayoffScoreEntered;
  const idSeriesMode: RegionalSeriesMode =
    hub.idSeriesModeOverride ?? pickRandomizedSeriesMode('ID', hub.mplIdSeason, hub.campaignSeed);
  const phSeriesMode: RegionalSeriesMode =
    hub.phSeriesModeOverride ?? pickRandomizedSeriesMode('PH', hub.phSeason, hub.campaignSeed);
  const mySeriesMode: RegionalSeriesMode =
    hub.mySeriesModeOverride ?? pickRandomizedSeriesMode('MY', hub.mySeason, hub.campaignSeed);

  const idFormatMeta = useMemo(
    () => getPlayoffFormatMeta(idPlayoffFormat, hub.idTeams.length),
    [idPlayoffFormat, hub.idTeams.length]
  );

  // Live MPL ID Standings & Bracket
  const idStandings = useMemo(
    () =>
      computeStandings(
        hub.idMatchups,
        hub.idPreviousRanks,
        hub.idTeams,
        idPlayoffFormat,
        idSeriesMode
      ),
    [hub.idMatchups, hub.idPreviousRanks, hub.idTeams, idPlayoffFormat, idSeriesMode]
  );

  const idBracket = useMemo(
    () => resolvePlayoffsBracket(idStandings, hub.idPlayoffScores, idPlayoffFormat, hub.mplIdSeason),
    [idStandings, hub.idPlayoffScores, idPlayoffFormat, hub.mplIdSeason]
  );

  const idProgress = useMemo(() => countPlayedLegs(hub.idMatchups), [hub.idMatchups]);
  const idMeetings: 1 | 2 =
    Object.values(hub.idMatchups)[0]?.meetings ??
    hub.idMeetingsRolled ??
    getMeetingsPerPair(hub.idTeams.length);
  const idTotalPairs = (hub.idTeams.length * (hub.idTeams.length - 1)) / 2;
  const idWeeksCount = Math.max(
    1,
    Math.ceil((idMeetings === 2 ? idTotalPairs * 2 : idTotalPairs) / 8)
  );
  const currentCycleSeed = `${hub.campaignSeed}:M${hub.cycleYear}-S${hub.mplIdSeason}`;

  // Live Synchronized MPL PH (frozen to archived snapshot after split advances so power evolution cannot alter finished results)
  const useFrozenRegionals = hub.phase !== 'mpl_odd' && hub.phase !== 'mpl_even';

  const phSynced = useMemo(() => {
    if (useFrozenRegionals && hub.completedPhSnapshot) {
      return hub.completedPhSnapshot;
    }
    return syncRegionalLeague({
      teams: hub.phTeams,
      scheduleBase: hub.phScheduleBase,
      cycleSeed: `${currentCycleSeed}:ph`,
      idPlayedCount: idProgress.played,
      idTotalCount: idProgress.total,
      idPlayoffScores: hub.idPlayoffScores,
      playoffFormat: phPlayoffFormat,
      idPlayoffFormat,
      idTeamCount: hub.idTeams.length,
      seriesMode: phSeriesMode,
      season: hub.phSeason,
      idSeason: hub.mplIdSeason,
      dynamicPowers: hub.teamPowers,
      trajectories: hub.teamTrajectories,
    });
  }, [
    useFrozenRegionals,
    hub.completedPhSnapshot,
    hub.phTeams,
    hub.phScheduleBase,
    currentCycleSeed,
    idProgress.played,
    idProgress.total,
    hub.idPlayoffScores,
    phPlayoffFormat,
    idPlayoffFormat,
    hub.idTeams.length,
    phSeriesMode,
    hub.phSeason,
    hub.mplIdSeason,
    hub.teamPowers,
    hub.teamTrajectories,
  ]);
  const phStandings = useMemo(
    () => computeStandings(phSynced.matchups, undefined, hub.phTeams, phPlayoffFormat, phSeriesMode),
    [phSynced.matchups, hub.phTeams, phPlayoffFormat, phSeriesMode]
  );
  const phBracket = useMemo(
    () => resolvePlayoffsBracket(phStandings, phSynced.playoffScores, phPlayoffFormat, hub.phSeason),
    [phStandings, phSynced.playoffScores, phPlayoffFormat, hub.phSeason]
  );
  const phProgress = useMemo(() => countPlayedLegs(phSynced.matchups), [phSynced.matchups]);

  // Live Synchronized MPL MY (frozen to archived snapshot after split advances)
  const mySynced = useMemo(() => {
    if (useFrozenRegionals && hub.completedMySnapshot) {
      return hub.completedMySnapshot;
    }
    return syncRegionalLeague({
      teams: hub.myTeams,
      scheduleBase: hub.myScheduleBase,
      cycleSeed: `${currentCycleSeed}:my`,
      idPlayedCount: idProgress.played,
      idTotalCount: idProgress.total,
      idPlayoffScores: hub.idPlayoffScores,
      playoffFormat: myPlayoffFormat,
      idPlayoffFormat,
      idTeamCount: hub.idTeams.length,
      seriesMode: mySeriesMode,
      season: hub.mySeason,
      idSeason: hub.mplIdSeason,
      dynamicPowers: hub.teamPowers,
      trajectories: hub.teamTrajectories,
    });
  }, [
    useFrozenRegionals,
    hub.completedMySnapshot,
    hub.myTeams,
    hub.myScheduleBase,
    currentCycleSeed,
    idProgress.played,
    idProgress.total,
    hub.idPlayoffScores,
    myPlayoffFormat,
    idPlayoffFormat,
    hub.idTeams.length,
    mySeriesMode,
    hub.mySeason,
    hub.mplIdSeason,
    hub.teamPowers,
    hub.teamTrajectories,
  ]);
  const myStandings = useMemo(
    () => computeStandings(mySynced.matchups, undefined, hub.myTeams, myPlayoffFormat, mySeriesMode),
    [mySynced.matchups, hub.myTeams, myPlayoffFormat, mySeriesMode]
  );
  const myBracket = useMemo(
    () => resolvePlayoffsBracket(myStandings, mySynced.playoffScores, myPlayoffFormat, hub.mySeason),
    [myStandings, mySynced.playoffScores, myPlayoffFormat, hub.mySeason]
  );
  const myProgress = useMemo(() => countPlayedLegs(mySynced.matchups), [mySynced.matchups]);

  // Live regional qualifiers for whichever split is currently active
  const currentSplitSlots = useMemo(
    () =>
      resolveAllRegionalSlots({
        idStandings,
        idBracket,
        phStandings,
        phBracket,
        myStandings,
        myBracket,
        idLabel: `MPL ID S${hub.mplIdSeason}`,
        phLabel: `MPL PH S${hub.phSeason}`,
        myLabel: `MPL MY S${hub.mySeason}`,
        idFormat: idPlayoffFormat,
        phFormat: phPlayoffFormat,
        myFormat: myPlayoffFormat,
      }),
    [
      idStandings,
      idBracket,
      phStandings,
      phBracket,
      myStandings,
      myBracket,
      hub.mplIdSeason,
      hub.phSeason,
      hub.mySeason,
      idPlayoffFormat,
      phPlayoffFormat,
      myPlayoffFormat,
    ]
  );

  // Varied International Formats & Participant Pools (12 / 16 / 20 / 24 Teams)
  const mscFormat =
    hub.mscFormatOverride ??
    pickRandomizedIntlFormat('msc', hub.cycleYear, hub.campaignSeed);
  const mscMeta = useMemo(() => getIntlFormatMeta(mscFormat), [mscFormat]);
  const mscEditionKey = `${hub.campaignSeed}:msc-S${hub.cycleYear}`;

  const mseriesFormat =
    hub.mseriesFormatOverride ??
    pickRandomizedIntlFormat('mseries', hub.mSeriesEdition, hub.campaignSeed);
  const mseriesMeta = useMemo(() => getIntlFormatMeta(mseriesFormat), [mseriesFormat]);
  const mseriesEditionKey = `${hub.campaignSeed}:mseries-M${hub.mSeriesEdition}-S${hub.cycleYear}`;

  const mscPool = useMemo(
    () =>
      buildVariedInternationalPool({
        tournament: 'msc',
        cycleYear: hub.cycleYear,
        editionKey: mscEditionKey,
        archivedMsc: hub.archivedMscEditions,
        archivedMSeries: hub.archivedMSeriesEditions,
        targetTeamCount: mscMeta.teamCount,
      }),
    [hub.cycleYear, mscEditionKey, hub.archivedMscEditions, hub.archivedMSeriesEditions, mscMeta.teamCount]
  );
  const mscGroupCount: 2 | 3 | 4 = mscMeta.groupType === 'gsl' ? 2 : (mscMeta.rrGroupCount ?? 4);
  const mscDrawnBase = useMemo(
    () =>
      buildDrawnTournamentPool({
        nonCoreTeams: mscPool.nonCoreTeams,
        editionKey: mscEditionKey,
        targetTeamCount: mscMeta.teamCount,
        groupCount: mscGroupCount,
      }),
    [mscPool.nonCoreTeams, mscEditionKey, mscMeta.teamCount, mscGroupCount]
  );

  const mseriesPool = useMemo(
    () =>
      buildVariedInternationalPool({
        tournament: 'mseries',
        cycleYear: hub.cycleYear,
        editionKey: mseriesEditionKey,
        archivedMsc: hub.archivedMscEditions,
        archivedMSeries: hub.archivedMSeriesEditions,
        targetTeamCount: mseriesMeta.teamCount,
      }),
    [
      hub.cycleYear,
      mseriesEditionKey,
      hub.archivedMscEditions,
      hub.archivedMSeriesEditions,
      mseriesMeta.teamCount,
    ]
  );
  const mseriesGroupCount: 2 | 3 | 4 =
    mseriesMeta.groupType === 'gsl' ? 2 : (mseriesMeta.rrGroupCount ?? 4);
  const mseriesDrawnBase = useMemo(
    () =>
      buildDrawnTournamentPool({
        nonCoreTeams: mseriesPool.nonCoreTeams,
        editionKey: mseriesEditionKey,
        targetTeamCount: mseriesMeta.teamCount,
        groupCount: mseriesGroupCount,
      }),
    [mseriesPool.nonCoreTeams, mseriesEditionKey, mseriesMeta.teamCount, mseriesGroupCount]
  );

  const idFinalDone = idBracket.grand_final.winner !== null;
  const mscUnlocked = isMscUnlocked(hub.mplIdSeason);
  const mscStatusMode: IntlTournamentStatusMode = !mscUnlocked
    ? 'locked_waiting'
    : hub.phase === 'mpl_odd' && !idFinalDone
      ? 'locked_waiting'
      : hub.phase === 'msc' ||
          hub.phase === 'asean_cup' ||
          hub.phase === 'club_cup' ||
          (hub.phase === 'mpl_odd' && idFinalDone)
        ? 'live'
        : 'archived';

  const mscStatusMessage = !mscUnlocked
    ? `Belum Debut · MSC / EWC dimulai saat MPL memasuki Season 2 (sekarang S${hub.mplIdSeason})`
    : mscStatusMode === 'locked_waiting'
      ? `Terkunci · Menunggu Final MPL ID S${oddIdSeason}`
      : mscStatusMode === 'live'
        ? hub.phase === 'msc'
          ? `Live · MSC S${hub.cycleYear}`
          : hub.phase === 'asean_cup'
            ? `Peserta Siap · Selesaikan ASEAN Cup sebelum MSC S${hub.cycleYear}`
            : hub.phase === 'club_cup'
              ? `Peserta Siap · Selesaikan Club Cup → ASEAN Cup sebelum MSC S${hub.cycleYear}`
              : `Peserta Siap · Lanjut ke Club Cup → ASEAN Cup → MSC S${hub.cycleYear}`
        : `Selesai & Diarsipkan · MSC S${hub.cycleYear}`;

  const lockedMscPool = useMemo(
    () => buildLockedIntlPool(mscPool.coefficients, mscMeta.teamCount),
    [mscPool.coefficients, mscMeta.teamCount]
  );
  const isMscLocked = mscStatusMode === 'locked_waiting';
  const mscDisplaySlots: RegionalSlotQualifiers = isMscLocked
    ? {
        id1: null,
        id2: null,
        id3: null,
        ph1: null,
        ph2: null,
        ph3: null,
        my1: null,
        my2: null,
        my3: null,
        sourceLabel: `Slot terkunci · Peserta resmi & undian pot internasional baru ditentukan setelah Final Split 1 (ID S${oddIdSeason})`,
      }
    : (hub.oddQualifiersSnapshot ?? currentSplitSlots);

  const mscEffectiveScores = isMscLocked ? EMPTY_INTL_SCORES : hub.mscScores;
  const canChangeMscFormat =
    mscStatusMode !== 'archived' && countIntlPlayedScores(hub.mscScores) === 0;

  const mscGroupATeams = useMemo(
    () =>
      isMscLocked
        ? lockedMscPool.groupATeams
        : applyRegionalRepresentatives(mscDrawnBase.groups[0] ?? [], mscDisplaySlots, null),
    [isMscLocked, lockedMscPool.groupATeams, mscDrawnBase.groups, mscDisplaySlots]
  );
  const mscGroupBTeams = useMemo(
    () =>
      isMscLocked
        ? lockedMscPool.groupBTeams
        : applyRegionalRepresentatives(mscDrawnBase.groups[1] ?? [], mscDisplaySlots, null),
    [isMscLocked, lockedMscPool.groupBTeams, mscDrawnBase.groups, mscDisplaySlots]
  );
  const mscTeams = useMemo(
    () =>
      isMscLocked
        ? lockedMscPool.teams
        : applyRegionalRepresentatives(mscDrawnBase.teams, mscDisplaySlots, null),
    [isMscLocked, lockedMscPool.teams, mscDrawnBase.teams, mscDisplaySlots]
  );
  const mscDrawnGroups = useMemo(() => {
    if (isMscLocked) {
      const buckets: IntlTeam[][] = Array.from({ length: mscGroupCount }, () => []);
      lockedMscPool.teams.forEach((t, idx) => buckets[idx % mscGroupCount].push(t));
      return buckets;
    }
    return mscDrawnBase.groups.map((grp) => applyRegionalRepresentatives(grp, mscDisplaySlots, null));
  }, [isMscLocked, mscGroupCount, lockedMscPool.teams, mscDrawnBase.groups, mscDisplaySlots]);
  const mscDisplayCoefficients = isMscLocked ? lockedMscPool.coefficients : mscPool.coefficients;

  const mscResolution = useMemo(
    () =>
      resolveUnifiedIntlTournament({
        format: mscFormat,
        editionKey: mscEditionKey,
        drawnGroups: mscDrawnGroups,
        teams: mscTeams,
        groupATeams: mscGroupATeams,
        groupBTeams: mscGroupBTeams,
        groupAScores: mscEffectiveScores.groupA,
        groupBScores: mscEffectiveScores.groupB,
        rrScores: mscEffectiveScores.rr,
        swissScores: mscEffectiveScores.swiss,
        singleKoScores: mscEffectiveScores.singleKo,
        doubleKoScores: mscEffectiveScores.doubleKo,
        enableKoDraw: true,
        editionNumber: hub.cycleYear,
      }),
    [
      mscFormat,
      mscEditionKey,
      mscDrawnGroups,
      mscTeams,
      mscGroupATeams,
      mscGroupBTeams,
      mscEffectiveScores,
      hub.cycleYear,
    ]
  );

  // M-Series Resolution
  const mseriesUnlocked = isMSeriesUnlocked(hub.mplIdSeason);
  const evenFinalDone = hub.phase === 'mpl_even' && idFinalDone;
  const mseriesStatusMode: IntlTournamentStatusMode = !mseriesUnlocked
    ? 'locked_waiting'
    : hub.phase === 'mseries' || evenFinalDone
      ? 'live'
      : 'locked_waiting';

  const mseriesStatusMessage = !mseriesUnlocked
    ? `Belum Debut · M-Series World dimulai saat MPL memasuki Season 4 (sekarang S${hub.mplIdSeason})`
    : mseriesStatusMode === 'locked_waiting'
      ? `Terkunci · Menunggu Final Split 2 (ID S${evenIdSeason})`
      : hub.phase === 'mseries'
        ? `Live · M${hub.mSeriesEdition} World`
        : `Peserta Siap · Lanjut ke M${hub.mSeriesEdition}`;

  const lockedMseriesPool = useMemo(
    () => buildLockedIntlPool(mseriesPool.coefficients, mseriesMeta.teamCount),
    [mseriesPool.coefficients, mseriesMeta.teamCount]
  );
  const isMseriesLocked = mseriesStatusMode === 'locked_waiting';
  const mseriesDisplaySlots: RegionalSlotQualifiers = isMseriesLocked
    ? {
        id1: null,
        id2: null,
        id3: null,
        ph1: null,
        ph2: null,
        ph3: null,
        my1: null,
        my2: null,
        my3: null,
        sourceLabel: `Slot terkunci · Peserta resmi & undian pot internasional baru ditentukan setelah Final Split 2 (ID S${evenIdSeason})`,
      }
    : hub.phase === 'mseries'
      ? (hub.evenQualifiersSnapshot ?? currentSplitSlots)
      : currentSplitSlots;

  const mseriesEffectiveScores = isMseriesLocked ? EMPTY_INTL_SCORES : hub.mseriesScores;
  const canChangeMseriesFormat = countIntlPlayedScores(hub.mseriesScores) === 0;

  const mseriesGroupATeams = useMemo(
    () =>
      isMseriesLocked
        ? lockedMseriesPool.groupATeams
        : applyRegionalRepresentatives(mseriesDrawnBase.groups[0] ?? [], mseriesDisplaySlots, null),
    [isMseriesLocked, lockedMseriesPool.groupATeams, mseriesDrawnBase.groups, mseriesDisplaySlots]
  );
  const mseriesGroupBTeams = useMemo(
    () =>
      isMseriesLocked
        ? lockedMseriesPool.groupBTeams
        : applyRegionalRepresentatives(mseriesDrawnBase.groups[1] ?? [], mseriesDisplaySlots, null),
    [isMseriesLocked, lockedMseriesPool.groupBTeams, mseriesDrawnBase.groups, mseriesDisplaySlots]
  );
  const mseriesTeams = useMemo(
    () =>
      isMseriesLocked
        ? lockedMseriesPool.teams
        : applyRegionalRepresentatives(mseriesDrawnBase.teams, mseriesDisplaySlots, null),
    [isMseriesLocked, lockedMseriesPool.teams, mseriesDrawnBase.teams, mseriesDisplaySlots]
  );
  const mseriesDrawnGroups = useMemo(() => {
    if (isMseriesLocked) {
      const buckets: IntlTeam[][] = Array.from({ length: mseriesGroupCount }, () => []);
      lockedMseriesPool.teams.forEach((t, idx) => buckets[idx % mseriesGroupCount].push(t));
      return buckets;
    }
    return mseriesDrawnBase.groups.map((grp) =>
      applyRegionalRepresentatives(grp, mseriesDisplaySlots, null)
    );
  }, [
    isMseriesLocked,
    mseriesGroupCount,
    lockedMseriesPool.teams,
    mseriesDrawnBase.groups,
    mseriesDisplaySlots,
  ]);
  const mseriesDisplayCoefficients = isMseriesLocked
    ? lockedMseriesPool.coefficients
    : mseriesPool.coefficients;

  const mseriesResolution = useMemo(
    () =>
      resolveUnifiedIntlTournament({
        format: mseriesFormat,
        editionKey: mseriesEditionKey,
        drawnGroups: mseriesDrawnGroups,
        teams: mseriesTeams,
        groupATeams: mseriesGroupATeams,
        groupBTeams: mseriesGroupBTeams,
        groupAScores: mseriesEffectiveScores.groupA,
        groupBScores: mseriesEffectiveScores.groupB,
        rrScores: mseriesEffectiveScores.rr,
        swissScores: mseriesEffectiveScores.swiss,
        singleKoScores: mseriesEffectiveScores.singleKo,
        doubleKoScores: mseriesEffectiveScores.doubleKo,
        enableKoDraw: true,
        editionNumber: hub.mSeriesEdition,
      }),
    [
      mseriesFormat,
      mseriesEditionKey,
      mseriesDrawnGroups,
      mseriesTeams,
      mseriesGroupATeams,
      mseriesGroupBTeams,
      mseriesEffectiveScores,
      hub.mSeriesEdition,
    ]
  );

  const clubCupProgress = useMemo(() => {
    const id = resolveClubCup(hub.clubCups.ID);
    const ph = resolveClubCup(hub.clubCups.PH);
    const my = resolveClubCup(hub.clubCups.MY);
    return {
      ID: { done: id.doneCount, total: id.totalCount, complete: id.isComplete },
      PH: { done: ph.doneCount, total: ph.totalCount, complete: ph.isComplete },
      MY: { done: my.doneCount, total: my.totalCount, complete: my.isComplete },
    };
  }, [hub.clubCups]);

  const aseanResolved = useMemo(
    () => resolveNationsCup(hub.nationsCup.asean_cup),
    [hub.nationsCup.asean_cup]
  );

  const aseanProgress = useMemo(() => {
    const totalGroup = aseanResolved.groups.reduce((s, g) => s + g.matches.length, 0);
    const doneGroup = aseanResolved.groups.reduce(
      (s, g) => s + g.matches.filter((m) => m.isCompleted).length,
      0
    );
    const totalKo = aseanResolved.koOrder.length;
    const doneKo = aseanResolved.koOrder.filter(
      (id) => aseanResolved.knockout[id]?.winner !== null
    ).length;
    return {
      doneGroup,
      totalGroup,
      doneKo,
      totalKo,
      isComplete: aseanResolved.isComplete,
    };
  }, [aseanResolved]);

  const phaseCompletion = useMemo(
    () =>
      evaluateActivePhaseCompletion({
        phase: hub.phase,
        cycleYear: hub.cycleYear,
        mplIdSeason: hub.mplIdSeason,
        evenIdSeason,
        mSeriesEdition: hub.mSeriesEdition,
        idPlayed: idProgress.played,
        idTotal: idProgress.total,
        idBracket,
        idPlayoffFormat,
        idTeamCount: hub.idTeams.length,
        clubCups: clubCupProgress,
        aseanProgress,
        mscMeta,
        mscGroupA: mscResolution.groupA,
        mscGroupB: mscResolution.groupB,
        mscRr: mscResolution.rr,
        mscSwiss: mscResolution.swiss,
        mscActiveKo: mscResolution.activeKoMatches,
        mseriesMeta,
        mseriesGroupA: mseriesResolution.groupA,
        mseriesGroupB: mseriesResolution.groupB,
        mseriesRr: mseriesResolution.rr,
        mseriesSwiss: mseriesResolution.swiss,
        mseriesActiveKo: mseriesResolution.activeKoMatches,
      }),
    [
      hub.phase,
      hub.cycleYear,
      hub.mplIdSeason,
      evenIdSeason,
      hub.mSeriesEdition,
      idProgress.played,
      idProgress.total,
      idBracket,
      idPlayoffFormat,
      hub.idTeams.length,
      clubCupProgress,
      aseanProgress,
      mscMeta,
      mscResolution,
      mseriesMeta,
      mseriesResolution,
    ]
  );

  // Live MILP World Ranking Snapshot (buffered mid-tournament, applied upon tournament completion)
  const milpSnapshot = useMemo(() => {
    const liveEvents: MilpMatchEvent[] = [];
    const liveBonuses: MilpPodiumBonusEvent[] = [];

    if (hub.phase === 'mpl_odd' || hub.phase === 'mpl_even') {
      const regProgressRatio =
        idProgress.total > 0 ? idProgress.played / idProgress.total : 0;
      const mplExtracted = extractMplPhaseMilpEvents({
        idSeason: hub.mplIdSeason,
        phSeason: hub.phSeason,
        mySeason: hub.mySeason,
        seasonYear: hub.cycleYear,
        splitLabel: `${hub.phase === 'mpl_odd' ? 'Split 1' : 'Split 2'} · Musim ${hub.cycleYear}`,
        idTeams: hub.idTeams,
        phTeams: hub.phTeams,
        myTeams: hub.myTeams,
        cycleSeed: currentCycleSeed,
        progressRatio: regProgressRatio,
        idMatchups: hub.idMatchups,
        phMatchups: phSynced.matchups,
        myMatchups: mySynced.matchups,
        idSeriesMode,
        phSeriesMode,
        mySeriesMode,
        idBracket,
        phBracket,
        myBracket,
        idPlayoffFormat,
        phPlayoffFormat,
        myPlayoffFormat,
      });
      liveEvents.push(...mplExtracted.events);
      liveBonuses.push(...mplExtracted.bonuses);

      if (hub.phase === 'mpl_odd' && mscStatusMode === 'live') {
        const mscLive = extractIntlPhaseMilpEvents({
          tournament: 'msc',
          editionLabel: `MSC S${hub.cycleYear}`,
          resolution: mscResolution,
        });
        liveEvents.push(...mscLive.events);
        liveBonuses.push(...mscLive.bonuses);
      } else if (hub.phase === 'mpl_even' && mseriesStatusMode === 'live') {
        const mSeriesLive = extractIntlPhaseMilpEvents({
          tournament: 'mseries',
          editionLabel: `M${hub.mSeriesEdition} World`,
          resolution: mseriesResolution,
        });
        liveEvents.push(...mSeriesLive.events);
        liveBonuses.push(...mSeriesLive.bonuses);
      }
    } else if (hub.phase === 'club_cup' || hub.phase === 'asean_cup') {
      // Split 1 MILP is already committed; avoid falling into live M-Series events during Club Cup / ASEAN Cup
    } else if (hub.phase === 'msc') {
      const mscLive = extractIntlPhaseMilpEvents({
        tournament: 'msc',
        editionLabel: `MSC S${hub.cycleYear}`,
        resolution: mscResolution,
      });
      liveEvents.push(...mscLive.events);
      liveBonuses.push(...mscLive.bonuses);
    } else {
      const mSeriesLive = extractIntlPhaseMilpEvents({
        tournament: 'mseries',
        editionLabel: `M${hub.mSeriesEdition} World`,
        resolution: mseriesResolution,
      });
      liveEvents.push(...mSeriesLive.events);
      liveBonuses.push(...mSeriesLive.bonuses);
    }

    return computeMilpSnapshot({
      committed: hub.milpState,
      liveEvents,
      liveBonuses,
      isTournamentCompleted: phaseCompletion.canAdvance,
      idTeams: hub.idTeams,
      phTeams: hub.phTeams,
      myTeams: hub.myTeams,
    });
  }, [
    hub.milpState,
    hub.phase,
    hub.cycleYear,
    hub.mplIdSeason,
    hub.phSeason,
    hub.mySeason,
    hub.mSeriesEdition,
    hub.idTeams,
    hub.phTeams,
    hub.myTeams,
    hub.idMatchups,
    phSynced.matchups,
    mySynced.matchups,
    idSeriesMode,
    phSeriesMode,
    mySeriesMode,
    idBracket,
    phBracket,
    myBracket,
    idPlayoffFormat,
    phPlayoffFormat,
    myPlayoffFormat,
    mscStatusMode,
    mscResolution,
    mseriesStatusMode,
    mseriesResolution,
    currentCycleSeed,
    idProgress.played,
    idProgress.total,
    phaseCompletion.canAdvance,
  ]);

  const allClubBadges = useMemo(() => {
    const out: TournamentBadgeAward[] = [];

    const enrichLeague = (
      seasons: HistoricalSeason[],
      labelPrefix: string
    ) => {
      const sorted = [...seasons].sort((a, b) => a.season - b.season);
      out.push(
        ...computeChronologicalStreakBadges(
          sorted.map((s) => ({
            championName: s.champion,
            participants: s.regularSeason.map((r) => r.teamName),
            tournamentName: labelPrefix,
            seasonLabel: `S${s.season}`,
            scope: 'local' as const,
            existingBadges: s.badges ?? getHistoricalMplBadges(s),
          }))
        )
      );
    };

    enrichLeague(hub.archivedMplSeasons, 'MPL ID');
    enrichLeague(hub.archivedPhSeasons, 'MPL PH');
    enrichLeague(hub.archivedMySeasons, 'MPL MY');

    const sortedMsc = [...hub.archivedMscEditions]
      .filter((e) => !e.cancelled)
      .sort((a, b) => a.year - b.year);
    out.push(
      ...computeChronologicalStreakBadges(
        sortedMsc.map((ed) => ({
          championName: ed.champion,
          participants: (ed.groupSummary ?? []).flatMap((g) => g.teams.map((t) => t.team)),
          tournamentName: ed.title || `MSC S${ed.year}`,
          seasonLabel: `MSC S${ed.year}`,
          scope: 'international' as const,
          existingBadges: ed.badges ? normalizeBadgeAwards(ed.badges) : [],
        }))
      )
    );

    const sortedMs = [...hub.archivedMSeriesEditions].sort((a, b) => a.edition - b.edition);
    out.push(
      ...computeChronologicalStreakBadges(
        sortedMs.map((ed) => ({
          championName: ed.champion,
          participants: ed.stageStandings.map((r) => r.team),
          tournamentName: `${ed.code} World Championship`,
          seasonLabel: ed.code,
          scope: 'international' as const,
          existingBadges: ed.badges ? normalizeBadgeAwards(ed.badges) : [],
        }))
      )
    );

    // Regional & Cup archives grouped by tournament base name
    const regByBase = new Map<string, ArchivedRegionalTournament[]>();
    for (const r of hub.archivedRegionalTournaments) {
      const base = r.name.replace(/\s+S\d+$/i, '').trim();
      const arr = regByBase.get(base) ?? [];
      arr.push(r);
      regByBase.set(base, arr);
    }
    for (const [base, list] of regByBase.entries()) {
      list.sort((a, b) => a.year - b.year);
      out.push(
        ...computeChronologicalStreakBadges(
          list.map((r) => ({
            championName: r.championName,
            championId: r.championId,
            championShortName: r.championShortName,
            tournamentName: base,
            seasonLabel: r.splitLabel,
            scope: 'local' as const,
            existingBadges: r.badges ? normalizeBadgeAwards(r.badges) : [],
          }))
        )
      );
    }

    return out;
  }, [
    hub.archivedMplSeasons,
    hub.archivedPhSeasons,
    hub.archivedMySeasons,
    hub.archivedMscEditions,
    hub.archivedMSeriesEditions,
    hub.archivedRegionalTournaments,
  ]);

  const intlBaseCountriesForQuotas = useMemo(() => {
    if (milpSnapshot.countries.length > 0) {
      // Include MILP-ranked countries first, then append any unranked coefficient regions at the bottom
      const ranked: { country: string; label: string; rank: number; rating: number }[] =
        milpSnapshot.countries.map((c) => ({
          country: c.country,
          label: COUNTRY_DISPLAY_LABELS[c.country] ?? c.country,
          rank: c.rank,
          rating: c.rating,
        }));
      const seen = new Set<string>(ranked.map((r) => r.country));
      let nextRank = ranked.length + 1;
      for (const c of mscDisplayCoefficients) {
        if (!seen.has(c.region)) {
          seen.add(c.region);
          ranked.push({
            country: c.region,
            label: c.label,
            rank: nextRank++,
            rating: 0,
          });
        }
      }
      return ranked;
    }
    return mscDisplayCoefficients.map((c) => ({
      country: c.region,
      label: c.label,
      rank: c.rank,
      rating: c.points,
    }));
  }, [milpSnapshot.countries, mscDisplayCoefficients]);

  const mscCountryQuotas = useMemo(
    () =>
      computeCountryIntlQuotas({
        countries: intlBaseCountriesForQuotas,
        overrides: hub.intlQuotaOverrides?.msc,
        tournamentSize: mscMeta.teamCount,
      }),
    [intlBaseCountriesForQuotas, hub.intlQuotaOverrides?.msc, mscMeta.teamCount]
  );

  const mseriesCountryQuotas = useMemo(
    () =>
      computeCountryIntlQuotas({
        countries: intlBaseCountriesForQuotas,
        overrides: hub.intlQuotaOverrides?.mseries,
        tournamentSize: mseriesMeta.teamCount,
      }),
    [intlBaseCountriesForQuotas, hub.intlQuotaOverrides?.mseries, mseriesMeta.teamCount]
  );

  const handleUpdateQuotaOverride = (
    scope: 'msc' | 'mseries',
    country: string,
    next: CountryQuotaOverride
  ) => {
    setHub((prev) => ({
      ...prev,
      intlQuotaOverrides: {
        ...prev.intlQuotaOverrides,
        [scope]: {
          ...(prev.intlQuotaOverrides?.[scope] ?? {}),
          [country]: next,
        },
      },
    }));
  };

  const handleResetQuotaOverrides = (scope: 'msc' | 'mseries') => {
    setHub((prev) => ({
      ...prev,
      intlQuotaOverrides: {
        ...prev.intlQuotaOverrides,
        [scope]: undefined,
      },
    }));
  };

  const nationsCupCountryWins = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ed of hub.archivedNationsCups) {
      for (const [code, wins] of Object.entries(ed.countryMatchWins ?? {})) {
        map[code] = (map[code] ?? 0) + wins;
      }
    }
    return map;
  }, [hub.archivedNationsCups]);

  const historyClubWinRecords = useMemo<HistoryClubWinRecord[]>(() => {
    const byKey = new Map<string, TournamentBadgeAward[]>();
    for (const b of allClubBadges) {
      const k1 = (b.teamId ?? '').trim().toLowerCase();
      if (k1) {
        const arr = byKey.get(k1) ?? [];
        arr.push(b);
        byKey.set(k1, arr);
      }
      const k2 = `name:${b.teamName.trim().toLowerCase()}`;
      const arr2 = byKey.get(k2) ?? [];
      arr2.push(b);
      byKey.set(k2, arr2);
    }

    return [...milpSnapshot.clubs]
      .filter((c) => c.matchesPlayed > 0)
      .sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        return b.rating - a.rating;
      })
      .map((c) => {
        const b1 = byKey.get(c.id.toLowerCase()) ?? [];
        const b2 = byKey.get(`name:${c.name.toLowerCase()}`) ?? [];
        const seen = new Set<string>();
        const merged: TournamentBadgeAward[] = [];
        for (const b of [...b1, ...b2]) {
          const sig = `${b.code}|${b.tournamentName}|${b.seasonLabel}`;
          if (!seen.has(sig)) {
            seen.add(sig);
            merged.push(b);
          }
        }
        return {
          id: c.id,
          logoTeamId: c.logoTeamId,
          name: c.name,
          shortName: c.shortName,
          region: c.region,
          color: c.color,
          wins: c.wins,
          draws: c.draws,
          losses: c.losses,
          winRate: c.winRate,
          totalTitles: c.totalTitles,
          badges: merged,
        };
      });
  }, [milpSnapshot.clubs, allClubBadges]);

  const captureRankSnapshot = (
    prevMatchups: Record<string, PairMatchup>,
    prevRanks: Record<TeamId, number>,
    teams: Team[]
  ) => {
    const curStandings = computeStandings(
      prevMatchups,
      prevRanks,
      teams,
      idPlayoffFormat,
      idSeriesMode
    );
    const snap: Record<TeamId, number> = {};
    for (const row of curStandings) snap[row.team.id] = row.rank;
    return snap;
  };

  const handleSavePairMatchup = (
    rowTeamId: TeamId,
    colTeamId: TeamId,
    leg1: LegScore | null,
    leg2: LegScore | null
  ) => {
    const key = makePairKey(rowTeamId, colTeamId);
    setHub((prev) => ({
      ...prev,
      idPreviousRanks: captureRankSnapshot(prev.idMatchups, prev.idPreviousRanks, prev.idTeams),
      idMatchups: {
        ...prev.idMatchups,
        [key]: { ...prev.idMatchups[key], leg1, leg2 },
      },
    }));
  };

  const handleUpdateSingleLeg = (
    pairKey: string,
    leg: 'leg1' | 'leg2',
    score: LegScore | null
  ) => {
    setHub((prev) => ({
      ...prev,
      idPreviousRanks: captureRankSnapshot(prev.idMatchups, prev.idPreviousRanks, prev.idTeams),
      idMatchups: {
        ...prev.idMatchups,
        [pairKey]: { ...prev.idMatchups[pairKey], [leg]: score },
      },
    }));
  };

  const handleSavePlayoffScore = (matchId: PlayoffMatchId, score: PlayoffScore) => {
    setHub((prev) => ({
      ...prev,
      idPlayoffScores: { ...prev.idPlayoffScores, [matchId]: score },
    }));
  };

  const handleResetAllHub = () => {
    try {
      localStorage.removeItem(HUB_STORAGE_KEY);
      for (const k of LEGACY_KEYS) localStorage.removeItem(k);
    } catch {
      // Ignore storage errors
    }
    setHub(createFreshHubState());
    setSelectedTeamId(null);
    setActiveTab('mpl_id');
    setConfirmResetAllOpen(false);
  };

  const handleAutoSimulateMplId = () => {
    const salt = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setHub((prev) => {
      const simulated = autoCompleteMplSeason({
        teams: prev.idTeams,
        matchups: prev.idMatchups,
        playoffScores: prev.idPlayoffScores,
        cycleSeed: `${currentCycleSeed}:id:btn:${salt}`,
        playoffFormat: idPlayoffFormat,
        seriesMode: idSeriesMode,
        season: prev.mplIdSeason,
        dynamicPowers: prev.teamPowers,
        trajectories: prev.teamTrajectories,
      });
      return {
        ...prev,
        idPreviousRanks: captureRankSnapshot(prev.idMatchups, prev.idPreviousRanks, prev.idTeams),
        idMatchups: simulated.matchups,
        idPlayoffScores: simulated.playoffScores,
      };
    });
  };

  const handleUpdateClubCupScore = (
    region: ClubCupRegion,
    matchId: string,
    score: IntlSeriesScore
  ) => {
    setHub((prev) => ({
      ...prev,
      clubCups: {
        ...prev.clubCups,
        [region]: {
          ...prev.clubCups[region],
          scores: {
            ...prev.clubCups[region].scores,
            [matchId]: score,
          },
        },
      },
    }));
  };

  const handleAutoSimulateClubCup = (region: ClubCupRegion) => {
    const salt = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setHub((prev) => ({
      ...prev,
      clubCups: {
        ...prev.clubCups,
        [region]: autoSimulateClubCup({
          state: prev.clubCups[region],
          dynamicPowers: prev.teamPowers,
          trajectories: prev.teamTrajectories,
          salt,
        }),
      },
    }));
  };

  const handleResetClubCupScores = (region: ClubCupRegion) => {
    setHub((prev) => ({
      ...prev,
      clubCups: {
        ...prev.clubCups,
        [region]: {
          ...prev.clubCups[region],
          scores: {},
          archived: false,
        },
      },
    }));
  };

  const handleRerollClubCup = (region: ClubCupRegion, teamCount?: 5 | 6 | 7 | 8 | 9) => {
    const salt = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setHub((prev) => {
      const activeTeams =
        region === 'ID' ? prev.idTeams : region === 'PH' ? prev.phTeams : prev.myTeams;
      return {
        ...prev,
        clubCups: {
          ...prev.clubCups,
          [region]: createClubCupState({
            region,
            editionNumber: prev.cycleYear,
            campaignSeed: prev.campaignSeed,
            activeTeams,
            forceTeamCount: teamCount,
            salt,
          }),
        },
      };
    });
  };

  const handleArchiveClubCup = (region: ClubCupRegion) => {
    setHub((prev) => {
      const cup = prev.clubCups[region];
      if (cup.archived) return prev;
      const archived = buildArchivedClubCup(cup, prev.cycleYear);
      if (!archived) return prev;
      return {
        ...prev,
        clubCups: {
          ...prev.clubCups,
          [region]: { ...cup, archived: true },
        },
        archivedRegionalTournaments: [
          ...prev.archivedRegionalTournaments.filter((r) => r.id !== archived.id),
          archived,
        ],
      };
    });
  };



  const handleConfirmAdvancePhase = () => {
    setConfirmAdvanceOpen(false);
    if (!phaseCompletion.canAdvance) return;

    if (hub.phase === 'mpl_odd') {
      const completedId = autoCompleteMplSeason({
        teams: hub.idTeams,
        matchups: hub.idMatchups,
        playoffScores: hub.idPlayoffScores,
        cycleSeed: `${currentCycleSeed}:id`,
        playoffFormat: idPlayoffFormat,
        seriesMode: idSeriesMode,
        season: hub.mplIdSeason,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });
      const completedIdProgress = countPlayedLegs(completedId.matchups);
      const completedPh = syncRegionalLeague({
        teams: hub.phTeams,
        scheduleBase: hub.phScheduleBase,
        cycleSeed: `${currentCycleSeed}:ph`,
        idPlayedCount: completedIdProgress.played,
        idTotalCount: completedIdProgress.total,
        idPlayoffScores: completedId.playoffScores,
        playoffFormat: phPlayoffFormat,
        idPlayoffFormat,
        idTeamCount: hub.idTeams.length,
        seriesMode: phSeriesMode,
        season: hub.phSeason,
        idSeason: hub.mplIdSeason,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });
      const completedMy = syncRegionalLeague({
        teams: hub.myTeams,
        scheduleBase: hub.myScheduleBase,
        cycleSeed: `${currentCycleSeed}:my`,
        idPlayedCount: completedIdProgress.played,
        idTotalCount: completedIdProgress.total,
        idPlayoffScores: completedId.playoffScores,
        playoffFormat: myPlayoffFormat,
        idPlayoffFormat,
        idTeamCount: hub.idTeams.length,
        seriesMode: mySeriesMode,
        season: hub.mySeason,
        idSeason: hub.mplIdSeason,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });

      const finalIdStandings = computeStandings(
        completedId.matchups,
        undefined,
        hub.idTeams,
        idPlayoffFormat,
        idSeriesMode
      );
      const finalIdBracket = resolvePlayoffsBracket(
        finalIdStandings,
        completedId.playoffScores,
        idPlayoffFormat,
        hub.mplIdSeason
      );
      const finalPhStandings = computeStandings(
        completedPh.matchups,
        undefined,
        hub.phTeams,
        phPlayoffFormat,
        phSeriesMode
      );
      const finalPhBracket = resolvePlayoffsBracket(
        finalPhStandings,
        completedPh.playoffScores,
        phPlayoffFormat,
        hub.phSeason
      );
      const finalMyStandings = computeStandings(
        completedMy.matchups,
        undefined,
        hub.myTeams,
        myPlayoffFormat,
        mySeriesMode
      );
      const finalMyBracket = resolvePlayoffsBracket(
        finalMyStandings,
        completedMy.playoffScores,
        myPlayoffFormat,
        hub.mySeason
      );

      const lockedQualifiers = resolveAllRegionalSlots({
        idStandings: finalIdStandings,
        idBracket: finalIdBracket,
        phStandings: finalPhStandings,
        phBracket: finalPhBracket,
        myStandings: finalMyStandings,
        myBracket: finalMyBracket,
        idLabel: `MPL ID S${hub.mplIdSeason}`,
        phLabel: `MPL PH S${hub.phSeason}`,
        myLabel: `MPL MY S${hub.mySeason}`,
        idFormat: idPlayoffFormat,
        phFormat: phPlayoffFormat,
        myFormat: myPlayoffFormat,
      });

      const archivedSeason = buildArchivedMplSeason({
        season: hub.mplIdSeason,
        region: 'ID',
        year: hub.cycleYear,
        splitLabel: 'Split 1 · Kualifikasi MSC',
        teams: hub.idTeams,
        matchups: completedId.matchups,
        playoffScores: completedId.playoffScores,
        playoffFormat: idPlayoffFormat,
        seriesMode: idSeriesMode,
        phSummary: `PH S${hub.phSeason}: ${finalPhBracket.grand_final.winner?.shortName ?? '—'}`,
        mySummary: `MY S${hub.mySeason}: ${finalMyBracket.grand_final.winner?.shortName ?? '—'}`,
      });
      const archivedPhSeason = buildArchivedMplSeason({
        season: hub.phSeason,
        region: 'PH',
        year: hub.cycleYear,
        splitLabel: 'Split 1 · Kualifikasi MSC',
        teams: hub.phTeams,
        matchups: completedPh.matchups,
        playoffScores: completedPh.playoffScores,
        playoffFormat: phPlayoffFormat,
        seriesMode: phSeriesMode,
      });
      const archivedMySeason = buildArchivedMplSeason({
        season: hub.mySeason,
        region: 'MY',
        year: hub.cycleYear,
        splitLabel: 'Split 1 · Kualifikasi MSC',
        teams: hub.myTeams,
        matchups: completedMy.matchups,
        playoffScores: completedMy.playoffScores,
        playoffFormat: myPlayoffFormat,
        seriesMode: mySeriesMode,
      });

      const mplMilp = extractMplPhaseMilpEvents({
        idSeason: hub.mplIdSeason,
        phSeason: hub.phSeason,
        mySeason: hub.mySeason,
        seasonYear: hub.cycleYear,
        splitLabel: `Split 1 · Musim ${hub.cycleYear}`,
        idTeams: hub.idTeams,
        phTeams: hub.phTeams,
        myTeams: hub.myTeams,
        cycleSeed: currentCycleSeed,
        progressRatio: 1,
        idMatchups: completedId.matchups,
        phMatchups: completedPh.matchups,
        myMatchups: completedMy.matchups,
        idSeriesMode,
        phSeriesMode,
        mySeriesMode,
        idBracket: finalIdBracket,
        phBracket: finalPhBracket,
        myBracket: finalMyBracket,
        idPlayoffFormat,
        phPlayoffFormat,
        myPlayoffFormat,
      });

      // Exclude auto-skipped Club Cup archives — users must complete Club Cups interactively in the club_cup phase
      const filteredMplArchives = mplMilp.regionalArchives.filter(
        (r) => !/club cup|piala presiden|national cup|piala nusantara/i.test(r.name)
      );

      const trendContexts = buildSeasonTrendContexts({
        idStandings: finalIdStandings,
        idBracket: finalIdBracket,
        phStandings: finalPhStandings,
        phBracket: finalPhBracket,
        myStandings: finalMyStandings,
        myBracket: finalMyBracket,
        seasonLabel: `S${hub.mplIdSeason}`,
      });

      const evolvedOdd = evolveAllTeamPowers({
        campaignSeed: hub.campaignSeed,
        cycleTag: `Y${hub.cycleYear}-odd-S${hub.mplIdSeason}`,
        currentPowers: hub.teamPowers,
        contexts: trendContexts,
        extraTeams: [...hub.idTeams, ...hub.phTeams, ...hub.myTeams],
      });

      setHub((prev) => ({
        ...prev,
        phase: 'club_cup',
        teamPowers: evolvedOdd.powers,
        teamTrajectories: evolvedOdd.trajectories,
        idTeams: applyDynamicPowersToTeams(prev.idTeams, evolvedOdd.powers),
        phTeams: applyDynamicPowersToTeams(prev.phTeams, evolvedOdd.powers),
        myTeams: applyDynamicPowersToTeams(prev.myTeams, evolvedOdd.powers),
        idMatchups: completedId.matchups,
        idPlayoffScores: completedId.playoffScores,
        oddQualifiersSnapshot: lockedQualifiers,
        completedPhSnapshot: completedPh,
        completedMySnapshot: completedMy,
        archivedMplSeasons: [
          ...prev.archivedMplSeasons.filter((s) => s.season !== archivedSeason.season),
          archivedSeason,
        ],
        archivedPhSeasons: [
          ...prev.archivedPhSeasons.filter((s) => s.season !== archivedPhSeason.season),
          archivedPhSeason,
        ],
        archivedMySeasons: [
          ...prev.archivedMySeasons.filter((s) => s.season !== archivedMySeason.season),
          archivedMySeason,
        ],
        archivedRegionalTournaments: mergeArchivesPreservingManual(
          prev.archivedRegionalTournaments,
          filteredMplArchives
        ),
        milpState: commitMilpPhase({
          committed: prev.milpState,
          events: mplMilp.events,
          bonuses: mplMilp.bonuses,
          phaseLabel: `Split 1 (ID S${hub.mplIdSeason})`,
          idTeams: prev.idTeams,
          phTeams: prev.phTeams,
          myTeams: prev.myTeams,
        }),
      }));
      setActiveTab('club_cup');
      return;
    }

    if (hub.phase === 'club_cup') {
      const completedCupArchives: ArchivedRegionalTournament[] = [];
      const nextClubCups: ClubCupStateMap = { ...hub.clubCups };
      (['ID', 'PH', 'MY'] as ClubCupRegion[]).forEach((r) => {
        const cup = nextClubCups[r];
        if (!cup.archived) {
          const built = buildArchivedClubCup(cup, hub.cycleYear);
          if (built) {
            completedCupArchives.push(built);
            nextClubCups[r] = { ...cup, archived: true };
          }
        }
      });

      // Strict schedule: ALWAYS proceed to ASEAN Cup after Club Cup finishes
      setHub((prev) => ({
        ...prev,
        phase: 'asean_cup',
        clubCups: nextClubCups,
        archivedRegionalTournaments: [
          ...prev.archivedRegionalTournaments.filter(
            (r) => !completedCupArchives.some((nr) => nr.id === r.id)
          ),
          ...completedCupArchives,
        ],
      }));
      setActiveTab('nations');
      return;
    }

    if (hub.phase === 'asean_cup') {
      const curAsean = hub.nationsCup.asean_cup;
      const archivedAsean = buildArchivedNationsCup(curAsean);
      const nextNationsCup: NationsCupStateMap = archivedAsean
        ? {
            ...hub.nationsCup,
            asean_cup: {
              scope: 'asean_cup',
              editionNumber: curAsean.editionNumber + 1,
              rrScores: {},
              koScores: {},
            },
          }
        : hub.nationsCup;

      if (!isMscUnlocked(hub.mplIdSeason)) {
        // Before MPL S2: MSC/EWC has not debuted yet, proceed to Split 2 after ASEAN Cup finishes
        const nextIdSeason = hub.mplIdSeason + 1;
        const nextPhSeason = hub.phSeason + 1;
        const nextMySeason = hub.mySeason + 1;
        const idExp = maybeExpandRegionalTeams({
          region: 'ID',
          currentTeams: hub.idTeams,
          cycleSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}:ID`,
        });
        const phExp = maybeExpandRegionalTeams({
          region: 'PH',
          currentTeams: hub.phTeams,
          cycleSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextPhSeason}:PH`,
        });
        const myExp = maybeExpandRegionalTeams({
          region: 'MY',
          currentTeams: hub.myTeams,
          cycleSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextMySeason}:MY`,
        });
        const nextIdTeams = applyDynamicPowersToTeams(idExp.teams, hub.teamPowers);
        const nextPhTeams = applyDynamicPowersToTeams(phExp.teams, hub.teamPowers);
        const nextMyTeams = applyDynamicPowersToTeams(myExp.teams, hub.teamPowers);
        const nextIdMeetings = rollRegionalMeetings({
          region: 'ID',
          teamCount: nextIdTeams.length,
          seasonSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}:id`,
        });
        const freshReg = makeFreshRegionalSchedules(
          `${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}`,
          nextPhTeams,
          nextMyTeams
        );

        setHub((prev) => ({
          ...prev,
          phase: 'mpl_even',
          mplIdSeason: nextIdSeason,
          phSeason: nextPhSeason,
          mySeason: nextMySeason,
          idMeetingsRolled: nextIdMeetings,
          nationsCup: nextNationsCup,
          archivedNationsCups: archivedAsean
            ? [...prev.archivedNationsCups, archivedAsean]
            : prev.archivedNationsCups,
          milpState: archivedAsean
            ? commitNationsCupCountryMilp({
                committed: prev.milpState,
                editionLabel: `${archivedAsean.tournamentName} ${archivedAsean.editionLabel}`,
                championCountryCode: archivedAsean.championCountryCode,
                runnerUpCountryCode: archivedAsean.runnerUpCountryCode,
                thirdPlaceCountryCode: archivedAsean.thirdPlaceCountryCode,
                countryMatchWins: archivedAsean.countryMatchWins ?? {},
              })
            : prev.milpState,
          idTeams: nextIdTeams,
          phTeams: nextPhTeams,
          myTeams: nextMyTeams,
          expansionNotices: {
            ID: idExp.addedTeam?.name,
            PH: phExp.addedTeam?.name,
            MY: myExp.addedTeam?.name,
          },
          idSeriesModeOverride: null,
          phSeriesModeOverride: null,
          mySeriesModeOverride: null,
          idPlayoffFormatOverride: null,
          phPlayoffFormatOverride: null,
          myPlayoffFormatOverride: null,
          idMatchups: createRandomizedEmptyMatchups(
            mulberry32(hashSeed(`${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}:id`)),
            nextIdTeams.map((t) => t.id),
            nextIdMeetings
          ),
          idPlayoffScores: { ...EMPTY_PLAYOFF_SCORES },
          idPreviousRanks: createInitialEmptyRanks(nextIdTeams),
          phScheduleBase: freshReg.phScheduleBase,
          myScheduleBase: freshReg.myScheduleBase,
          completedPhSnapshot: null,
          completedMySnapshot: null,
        }));
        setActiveTab('mpl_id');
        return;
      }

      setHub((prev) => ({
        ...prev,
        phase: 'msc',
        nationsCup: nextNationsCup,
        archivedNationsCups: archivedAsean
          ? [...prev.archivedNationsCups, archivedAsean]
          : prev.archivedNationsCups,
        milpState: archivedAsean
          ? commitNationsCupCountryMilp({
              committed: prev.milpState,
              editionLabel: `${archivedAsean.tournamentName} ${archivedAsean.editionLabel}`,
              championCountryCode: archivedAsean.championCountryCode,
              runnerUpCountryCode: archivedAsean.runnerUpCountryCode,
              thirdPlaceCountryCode: archivedAsean.thirdPlaceCountryCode,
              countryMatchWins: archivedAsean.countryMatchWins ?? {},
            })
          : prev.milpState,
      }));
      setActiveTab('msc');
      return;
    }

    if (hub.phase === 'msc') {
      const mscSlotsFinal = hub.oddQualifiersSnapshot ?? currentSplitSlots;
      const liveGroupA = applyRegionalRepresentatives(
        mscDrawnBase.groups[0] ?? [],
        mscSlotsFinal,
        null
      );
      const liveGroupB = applyRegionalRepresentatives(
        mscDrawnBase.groups[1] ?? [],
        mscSlotsFinal,
        null
      );
      const liveDrawnGroups = mscDrawnBase.groups.map((grp) =>
        applyRegionalRepresentatives(grp, mscSlotsFinal, null)
      );
      const liveTeams = applyRegionalRepresentatives(
        mscDrawnBase.teams,
        mscSlotsFinal,
        null
      );

      const mscFinal = autoCompleteIntlTournament({
        format: mscFormat,
        teams: liveTeams,
        drawnGroups: liveDrawnGroups,
        groupATeams: liveGroupA,
        groupBTeams: liveGroupB,
        groupAScores: hub.mscScores.groupA,
        groupBScores: hub.mscScores.groupB,
        rrScores: hub.mscScores.rr,
        swissScores: hub.mscScores.swiss,
        singleKoScores: hub.mscScores.singleKo,
        doubleKoScores: hub.mscScores.doubleKo,
        seedKey: mscEditionKey,
        editionKey: mscEditionKey,
        enableKoDraw: true,
        editionNumber: hub.cycleYear,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });
      const archivedMsc = buildArchivedMscEdition({
        year: hub.cycleYear,
        format: mscFormat,
        teams: liveTeams,
        drawnGroups: liveDrawnGroups,
        editionKey: mscEditionKey,
        enableKoDraw: true,
        groupATeams: liveGroupA,
        groupBTeams: liveGroupB,
        groupAScores: mscFinal.groupAScores,
        groupBScores: mscFinal.groupBScores,
        rrScores: mscFinal.rrScores,
        swissScores: mscFinal.swissScores,
        knockoutScores: mscFinal.singleKoScores,
        doubleKnockoutScores: mscFinal.doubleKoScores,
      });

      const nextIdSeason = hub.mplIdSeason + 1;
      const nextPhSeason = hub.phSeason + 1;
      const nextMySeason = hub.mySeason + 1;

      const idExp = maybeExpandRegionalTeams({
        region: 'ID',
        currentTeams: hub.idTeams,
        cycleSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}:ID`,
      });
      const phExp = maybeExpandRegionalTeams({
        region: 'PH',
        currentTeams: hub.phTeams,
        cycleSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextPhSeason}:PH`,
      });
      const myExp = maybeExpandRegionalTeams({
        region: 'MY',
        currentTeams: hub.myTeams,
        cycleSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextMySeason}:MY`,
      });
      const nextIdTeams = applyDynamicPowersToTeams(idExp.teams, hub.teamPowers);
      const nextPhTeams = applyDynamicPowersToTeams(phExp.teams, hub.teamPowers);
      const nextMyTeams = applyDynamicPowersToTeams(myExp.teams, hub.teamPowers);
      const nextIdMeetings = rollRegionalMeetings({
        region: 'ID',
        teamCount: nextIdTeams.length,
        seasonSeed: `${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}:id`,
      });
      const freshReg = makeFreshRegionalSchedules(
        `${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}`,
        nextPhTeams,
        nextMyTeams
      );

      const mscFinalResolution = resolveUnifiedIntlTournament({
        format: mscFormat,
        editionKey: mscEditionKey,
        drawnGroups: liveDrawnGroups,
        teams: liveTeams,
        groupATeams: liveGroupA,
        groupBTeams: liveGroupB,
        groupAScores: mscFinal.groupAScores,
        groupBScores: mscFinal.groupBScores,
        rrScores: mscFinal.rrScores,
        swissScores: mscFinal.swissScores,
        singleKoScores: mscFinal.singleKoScores,
        doubleKoScores: mscFinal.doubleKoScores,
        enableKoDraw: true,
        editionNumber: hub.cycleYear,
      });
      const mscMilp = extractIntlPhaseMilpEvents({
        tournament: 'msc',
        editionLabel: `MSC S${hub.cycleYear}`,
        resolution: mscFinalResolution,
      });

      setHub((prev) => ({
        ...prev,
        phase: 'mpl_even',
        mplIdSeason: nextIdSeason,
        phSeason: nextPhSeason,
        mySeason: nextMySeason,
        idMeetingsRolled: nextIdMeetings,
        idTeams: nextIdTeams,
        phTeams: nextPhTeams,
        myTeams: nextMyTeams,
        expansionNotices: {
          ID: idExp.addedTeam?.name,
          PH: phExp.addedTeam?.name,
          MY: myExp.addedTeam?.name,
        },
        idSeriesModeOverride: null,
        phSeriesModeOverride: null,
        mySeriesModeOverride: null,
        idPlayoffFormatOverride: null,
        phPlayoffFormatOverride: null,
        myPlayoffFormatOverride: null,
        mscFormatOverride: null,
        idMatchups: createRandomizedEmptyMatchups(
          mulberry32(hashSeed(`${hub.campaignSeed}:${hub.cycleYear}-S${nextIdSeason}:id`)),
          nextIdTeams.map((t) => t.id),
          nextIdMeetings
        ),
        idPlayoffScores: { ...EMPTY_PLAYOFF_SCORES },
        idPreviousRanks: createInitialEmptyRanks(nextIdTeams),
        phScheduleBase: freshReg.phScheduleBase,
        myScheduleBase: freshReg.myScheduleBase,
        completedPhSnapshot: null,
        completedMySnapshot: null,
        prevMscQualifiers: prev.oddQualifiersSnapshot ?? prev.prevMscQualifiers,
        mscScores: {
          groupA: mscFinal.groupAScores,
          groupB: mscFinal.groupBScores,
          rr: mscFinal.rrScores,
          swiss: mscFinal.swissScores,
          singleKo: mscFinal.singleKoScores,
          doubleKo: mscFinal.doubleKoScores,
        },
        archivedMscEditions: [
          ...prev.archivedMscEditions.filter((e) => e.year !== archivedMsc.year),
          archivedMsc,
        ],
        milpState: commitMilpPhase({
          committed: prev.milpState,
          events: mscMilp.events,
          bonuses: mscMilp.bonuses,
          phaseLabel: `MSC S${hub.cycleYear}`,
          idTeams: idExp.teams,
          phTeams: phExp.teams,
          myTeams: myExp.teams,
        }),
      }));
      setActiveTab('mpl_id');
      return;
    }

    if (hub.phase === 'mpl_even') {
      const completedId = autoCompleteMplSeason({
        teams: hub.idTeams,
        matchups: hub.idMatchups,
        playoffScores: hub.idPlayoffScores,
        cycleSeed: `${currentCycleSeed}:id`,
        playoffFormat: idPlayoffFormat,
        seriesMode: idSeriesMode,
        season: hub.mplIdSeason,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });
      const completedIdProgress = countPlayedLegs(completedId.matchups);
      const completedPh = syncRegionalLeague({
        teams: hub.phTeams,
        scheduleBase: hub.phScheduleBase,
        cycleSeed: `${currentCycleSeed}:ph`,
        idPlayedCount: completedIdProgress.played,
        idTotalCount: completedIdProgress.total,
        idPlayoffScores: completedId.playoffScores,
        playoffFormat: phPlayoffFormat,
        idPlayoffFormat,
        idTeamCount: hub.idTeams.length,
        seriesMode: phSeriesMode,
        season: hub.phSeason,
        idSeason: hub.mplIdSeason,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });
      const completedMy = syncRegionalLeague({
        teams: hub.myTeams,
        scheduleBase: hub.myScheduleBase,
        cycleSeed: `${currentCycleSeed}:my`,
        idPlayedCount: completedIdProgress.played,
        idTotalCount: completedIdProgress.total,
        idPlayoffScores: completedId.playoffScores,
        playoffFormat: myPlayoffFormat,
        idPlayoffFormat,
        idTeamCount: hub.idTeams.length,
        seriesMode: mySeriesMode,
        season: hub.mySeason,
        idSeason: hub.mplIdSeason,
        dynamicPowers: hub.teamPowers,
        trajectories: hub.teamTrajectories,
      });

      const finalIdStandings = computeStandings(
        completedId.matchups,
        undefined,
        hub.idTeams,
        idPlayoffFormat,
        idSeriesMode
      );
      const finalIdBracket = resolvePlayoffsBracket(
        finalIdStandings,
        completedId.playoffScores,
        idPlayoffFormat,
        hub.mplIdSeason
      );
      const finalPhStandings = computeStandings(
        completedPh.matchups,
        undefined,
        hub.phTeams,
        phPlayoffFormat,
        phSeriesMode
      );
      const finalPhBracket = resolvePlayoffsBracket(
        finalPhStandings,
        completedPh.playoffScores,
        phPlayoffFormat,
        hub.phSeason
      );
      const finalMyStandings = computeStandings(
        completedMy.matchups,
        undefined,
        hub.myTeams,
        myPlayoffFormat,
        mySeriesMode
      );
      const finalMyBracket = resolvePlayoffsBracket(
        finalMyStandings,
        completedMy.playoffScores,
        myPlayoffFormat,
        hub.mySeason
      );

      const lockedQualifiers = resolveAllRegionalSlots({
        idStandings: finalIdStandings,
        idBracket: finalIdBracket,
        phStandings: finalPhStandings,
        phBracket: finalPhBracket,
        myStandings: finalMyStandings,
        myBracket: finalMyBracket,
        idLabel: `MPL ID S${hub.mplIdSeason}`,
        phLabel: `MPL PH S${hub.phSeason}`,
        myLabel: `MPL MY S${hub.mySeason}`,
        idFormat: idPlayoffFormat,
        phFormat: phPlayoffFormat,
        myFormat: myPlayoffFormat,
      });

      const archivedSeason = buildArchivedMplSeason({
        season: hub.mplIdSeason,
        region: 'ID',
        year: hub.cycleYear,
        splitLabel: 'Split 2 · Kualifikasi World',
        teams: hub.idTeams,
        matchups: completedId.matchups,
        playoffScores: completedId.playoffScores,
        playoffFormat: idPlayoffFormat,
        seriesMode: idSeriesMode,
        phSummary: `PH S${hub.phSeason}: ${finalPhBracket.grand_final.winner?.shortName ?? '—'}`,
        mySummary: `MY S${hub.mySeason}: ${finalMyBracket.grand_final.winner?.shortName ?? '—'}`,
      });
      const archivedPhSeason = buildArchivedMplSeason({
        season: hub.phSeason,
        region: 'PH',
        year: hub.cycleYear,
        splitLabel: 'Split 2 · Kualifikasi World',
        teams: hub.phTeams,
        matchups: completedPh.matchups,
        playoffScores: completedPh.playoffScores,
        playoffFormat: phPlayoffFormat,
        seriesMode: phSeriesMode,
      });
      const archivedMySeason = buildArchivedMplSeason({
        season: hub.mySeason,
        region: 'MY',
        year: hub.cycleYear,
        splitLabel: 'Split 2 · Kualifikasi World',
        teams: hub.myTeams,
        matchups: completedMy.matchups,
        playoffScores: completedMy.playoffScores,
        playoffFormat: myPlayoffFormat,
        seriesMode: mySeriesMode,
      });

      const mplMilp = extractMplPhaseMilpEvents({
        idSeason: hub.mplIdSeason,
        phSeason: hub.phSeason,
        mySeason: hub.mySeason,
        seasonYear: hub.cycleYear,
        splitLabel: `Split 2 · Musim ${hub.cycleYear}`,
        idTeams: hub.idTeams,
        phTeams: hub.phTeams,
        myTeams: hub.myTeams,
        cycleSeed: currentCycleSeed,
        progressRatio: 1,
        idMatchups: completedId.matchups,
        phMatchups: completedPh.matchups,
        myMatchups: completedMy.matchups,
        idSeriesMode,
        phSeriesMode,
        mySeriesMode,
        idBracket: finalIdBracket,
        phBracket: finalPhBracket,
        myBracket: finalMyBracket,
        idPlayoffFormat,
        phPlayoffFormat,
        myPlayoffFormat,
      });

      const filteredEvenArchives = mplMilp.regionalArchives.filter(
        (r) => !/club cup|piala presiden|national cup|piala nusantara/i.test(r.name)
      );
      const evenCupArchives: ArchivedRegionalTournament[] = [];
      (['ID', 'PH', 'MY'] as ClubCupRegion[]).forEach((r) => {
        const cup = hub.clubCups[r];
        if (!cup.archived) {
          const built = buildArchivedClubCup(cup, hub.cycleYear);
          if (built) evenCupArchives.push(built);
        }
      });

      const evenTrendContexts = buildSeasonTrendContexts({
        idStandings: finalIdStandings,
        idBracket: finalIdBracket,
        phStandings: finalPhStandings,
        phBracket: finalPhBracket,
        myStandings: finalMyStandings,
        myBracket: finalMyBracket,
        seasonLabel: `S${hub.mplIdSeason}`,
      });

      if (!isMSeriesUnlocked(hub.mplIdSeason)) {
        // Before MPL S4: M-Series World has not debuted yet, advance directly to next calendar year
        const nextYear = hub.cycleYear + 1;
        const nextIdSeason = hub.mplIdSeason + 1;
        const nextPhSeason = hub.phSeason + 1;
        const nextMySeason = hub.mySeason + 1;
        const idExp = maybeExpandRegionalTeams({
          region: 'ID',
          currentTeams: hub.idTeams,
          cycleSeed: `${hub.campaignSeed}:${nextYear}-S${nextIdSeason}:ID`,
        });
        const phExp = maybeExpandRegionalTeams({
          region: 'PH',
          currentTeams: hub.phTeams,
          cycleSeed: `${hub.campaignSeed}:${nextYear}-S${nextPhSeason}:PH`,
        });
        const myExp = maybeExpandRegionalTeams({
          region: 'MY',
          currentTeams: hub.myTeams,
          cycleSeed: `${hub.campaignSeed}:${nextYear}-S${nextMySeason}:MY`,
        });
        const evolvedNextYear = evolveAllTeamPowers({
          campaignSeed: hub.campaignSeed,
          cycleTag: `Y${hub.cycleYear}-even-S${hub.mplIdSeason}`,
          currentPowers: hub.teamPowers,
          contexts: evenTrendContexts,
          extraTeams: [...idExp.teams, ...phExp.teams, ...myExp.teams],
        });
        const nextIdTeams = applyDynamicPowersToTeams(idExp.teams, evolvedNextYear.powers);
        const nextPhTeams = applyDynamicPowersToTeams(phExp.teams, evolvedNextYear.powers);
        const nextMyTeams = applyDynamicPowersToTeams(myExp.teams, evolvedNextYear.powers);
        const nextIdMeetings = rollRegionalMeetings({
          region: 'ID',
          teamCount: nextIdTeams.length,
          seasonSeed: `${hub.campaignSeed}:${nextYear}-S${nextIdSeason}:id`,
        });
        const freshReg = makeFreshRegionalSchedules(
          `${hub.campaignSeed}:${nextYear}-S${nextIdSeason}`,
          nextPhTeams,
          nextMyTeams
        );

        setHub((prev) => ({
          ...prev,
          cycleYear: nextYear,
          phase: 'mpl_odd',
          mplIdSeason: nextIdSeason,
          phSeason: nextPhSeason,
          mySeason: nextMySeason,
          idMeetingsRolled: nextIdMeetings,
          teamPowers: evolvedNextYear.powers,
          teamTrajectories: evolvedNextYear.trajectories,
          clubCups: createInitialClubCupMap({
            campaignSeed: prev.campaignSeed,
            editionNumber: nextYear,
            idTeams: nextIdTeams,
            phTeams: nextPhTeams,
            myTeams: nextMyTeams,
          }),
          idTeams: nextIdTeams,
          phTeams: nextPhTeams,
          myTeams: nextMyTeams,
          expansionNotices: {
            ID: idExp.addedTeam?.name,
            PH: phExp.addedTeam?.name,
            MY: myExp.addedTeam?.name,
          },
          idSeriesModeOverride: null,
          phSeriesModeOverride: null,
          mySeriesModeOverride: null,
          idPlayoffFormatOverride: null,
          phPlayoffFormatOverride: null,
          myPlayoffFormatOverride: null,
          mscFormatOverride: null,
          mseriesFormatOverride: null,
          idMatchups: createRandomizedEmptyMatchups(
            mulberry32(hashSeed(`${hub.campaignSeed}:${nextYear}-S${nextIdSeason}:id`)),
            nextIdTeams.map((t) => t.id),
            nextIdMeetings
          ),
          idPlayoffScores: { ...EMPTY_PLAYOFF_SCORES },
          idPreviousRanks: createInitialEmptyRanks(nextIdTeams),
          phScheduleBase: freshReg.phScheduleBase,
          myScheduleBase: freshReg.myScheduleBase,
          prevMscQualifiers: prev.oddQualifiersSnapshot ?? prev.prevMscQualifiers,
          prevMSeriesQualifiers: lockedQualifiers,
          mscScores: createEmptyIntlScores(),
          mseriesScores: createEmptyIntlScores(),
          oddQualifiersSnapshot: null,
          evenQualifiersSnapshot: null,
          completedPhSnapshot: null,
          completedMySnapshot: null,
          archivedMplSeasons: [
            ...prev.archivedMplSeasons.filter((s) => s.season !== archivedSeason.season),
            archivedSeason,
          ],
          archivedPhSeasons: [
            ...prev.archivedPhSeasons.filter((s) => s.season !== archivedPhSeason.season),
            archivedPhSeason,
          ],
          archivedMySeasons: [
            ...prev.archivedMySeasons.filter((s) => s.season !== archivedMySeason.season),
            archivedMySeason,
          ],
          archivedRegionalTournaments: mergeArchivesPreservingManual(
            prev.archivedRegionalTournaments,
            [...filteredEvenArchives, ...evenCupArchives]
          ),
          milpState: commitMilpPhase({
            committed: prev.milpState,
            events: mplMilp.events,
            bonuses: mplMilp.bonuses,
            phaseLabel: `Split 2 (ID S${hub.mplIdSeason})`,
            idTeams: nextIdTeams,
            phTeams: nextPhTeams,
            myTeams: nextMyTeams,
          }),
        }));
        setActiveTab('mpl_id');
        return;
      }

      const evolvedEven = evolveAllTeamPowers({
        campaignSeed: hub.campaignSeed,
        cycleTag: `Y${hub.cycleYear}-even-S${hub.mplIdSeason}`,
        currentPowers: hub.teamPowers,
        contexts: evenTrendContexts,
        extraTeams: [...hub.idTeams, ...hub.phTeams, ...hub.myTeams],
      });

      setHub((prev) => ({
        ...prev,
        phase: 'mseries',
        teamPowers: evolvedEven.powers,
        teamTrajectories: evolvedEven.trajectories,
        idTeams: applyDynamicPowersToTeams(prev.idTeams, evolvedEven.powers),
        phTeams: applyDynamicPowersToTeams(prev.phTeams, evolvedEven.powers),
        myTeams: applyDynamicPowersToTeams(prev.myTeams, evolvedEven.powers),
        idMatchups: completedId.matchups,
        idPlayoffScores: completedId.playoffScores,
        evenQualifiersSnapshot: lockedQualifiers,
        completedPhSnapshot: completedPh,
        completedMySnapshot: completedMy,
        archivedMplSeasons: [
          ...prev.archivedMplSeasons.filter((s) => s.season !== archivedSeason.season),
          archivedSeason,
        ],
        archivedPhSeasons: [
          ...prev.archivedPhSeasons.filter((s) => s.season !== archivedPhSeason.season),
          archivedPhSeason,
        ],
        archivedMySeasons: [
          ...prev.archivedMySeasons.filter((s) => s.season !== archivedMySeason.season),
          archivedMySeason,
        ],
        archivedRegionalTournaments: mergeArchivesPreservingManual(
          prev.archivedRegionalTournaments,
          [...filteredEvenArchives, ...evenCupArchives]
        ),
        milpState: commitMilpPhase({
          committed: prev.milpState,
          events: mplMilp.events,
          bonuses: mplMilp.bonuses,
          phaseLabel: `Split 2 (ID S${hub.mplIdSeason})`,
          idTeams: prev.idTeams,
          phTeams: prev.phTeams,
          myTeams: prev.myTeams,
        }),
      }));
      setActiveTab('mseries');
      return;
    }

    // phase === 'mseries' -> Archive M-Series and advance to next year's Split 1!
    const mFinal = autoCompleteIntlTournament({
      format: mseriesFormat,
      teams: mseriesTeams,
      drawnGroups: mseriesDrawnGroups,
      groupATeams: mseriesGroupATeams,
      groupBTeams: mseriesGroupBTeams,
      groupAScores: hub.mseriesScores.groupA,
      groupBScores: hub.mseriesScores.groupB,
      rrScores: hub.mseriesScores.rr,
      swissScores: hub.mseriesScores.swiss,
      singleKoScores: hub.mseriesScores.singleKo,
      doubleKoScores: hub.mseriesScores.doubleKo,
      seedKey: mseriesEditionKey,
      editionKey: mseriesEditionKey,
      enableKoDraw: true,
      editionNumber: hub.mSeriesEdition,
      dynamicPowers: hub.teamPowers,
      trajectories: hub.teamTrajectories,
    });
    const archivedMSeries = buildArchivedMSeriesEdition({
      edition: hub.mSeriesEdition,
      year: hub.cycleYear,
      format: mseriesFormat,
      teams: mseriesTeams,
      drawnGroups: mseriesDrawnGroups,
      editionKey: mseriesEditionKey,
      enableKoDraw: true,
      groupATeams: mseriesGroupATeams,
      groupBTeams: mseriesGroupBTeams,
      groupAScores: mFinal.groupAScores,
      groupBScores: mFinal.groupBScores,
      rrScores: mFinal.rrScores,
      swissScores: mFinal.swissScores,
      knockoutScores: mFinal.doubleKoScores,
      singleKnockoutScores: mFinal.singleKoScores,
    });

    const nextYear = hub.cycleYear + 1;
    const nextIdSeason = hub.mplIdSeason + 1;
    const nextPhSeason = hub.phSeason + 1;
    const nextMySeason = hub.mySeason + 1;
    const nextMSeries = hub.mSeriesEdition + 1;

    const idExp = maybeExpandRegionalTeams({
      region: 'ID',
      currentTeams: hub.idTeams,
      cycleSeed: `${hub.campaignSeed}:${nextYear}-S${nextIdSeason}:ID`,
    });
    const phExp = maybeExpandRegionalTeams({
      region: 'PH',
      currentTeams: hub.phTeams,
      cycleSeed: `${hub.campaignSeed}:${nextYear}-S${nextPhSeason}:PH`,
    });
    const myExp = maybeExpandRegionalTeams({
      region: 'MY',
      currentTeams: hub.myTeams,
      cycleSeed: `${hub.campaignSeed}:${nextYear}-S${nextMySeason}:MY`,
    });
    const nextIdTeams = applyDynamicPowersToTeams(idExp.teams, hub.teamPowers);
    const nextPhTeams = applyDynamicPowersToTeams(phExp.teams, hub.teamPowers);
    const nextMyTeams = applyDynamicPowersToTeams(myExp.teams, hub.teamPowers);
    const nextIdMeetings = rollRegionalMeetings({
      region: 'ID',
      teamCount: nextIdTeams.length,
      seasonSeed: `${hub.campaignSeed}:${nextYear}-S${nextIdSeason}:id`,
    });
    const freshReg = makeFreshRegionalSchedules(
      `${hub.campaignSeed}:${nextYear}-S${nextIdSeason}`,
      nextPhTeams,
      nextMyTeams
    );

    const mseriesCupArchives: ArchivedRegionalTournament[] = [];
    (['ID', 'PH', 'MY'] as ClubCupRegion[]).forEach((r) => {
      const cup = hub.clubCups[r];
      if (!cup.archived) {
        const built = buildArchivedClubCup(cup, hub.cycleYear);
        if (built) mseriesCupArchives.push(built);
      }
    });

    const mFinalResolution = resolveUnifiedIntlTournament({
      format: mseriesFormat,
      editionKey: mseriesEditionKey,
      drawnGroups: mseriesDrawnGroups,
      teams: mseriesTeams,
      groupATeams: mseriesGroupATeams,
      groupBTeams: mseriesGroupBTeams,
      groupAScores: mFinal.groupAScores,
      groupBScores: mFinal.groupBScores,
      rrScores: mFinal.rrScores,
      swissScores: mFinal.swissScores,
      singleKoScores: mFinal.singleKoScores,
      doubleKoScores: mFinal.doubleKoScores,
      enableKoDraw: true,
      editionNumber: hub.mSeriesEdition,
    });
    const mseriesMilp = extractIntlPhaseMilpEvents({
      tournament: 'mseries',
      editionLabel: `M${hub.mSeriesEdition} World`,
      resolution: mFinalResolution,
    });

    setHub((prev) => ({
      ...prev,
      cycleYear: nextYear,
      phase: 'mpl_odd',
      mplIdSeason: nextIdSeason,
      phSeason: nextPhSeason,
      mySeason: nextMySeason,
      mSeriesEdition: nextMSeries,
      idMeetingsRolled: nextIdMeetings,
      clubCups: createInitialClubCupMap({
        campaignSeed: prev.campaignSeed,
        editionNumber: nextYear,
        idTeams: nextIdTeams,
        phTeams: nextPhTeams,
        myTeams: nextMyTeams,
      }),
      idTeams: nextIdTeams,
      phTeams: nextPhTeams,
      myTeams: nextMyTeams,
      expansionNotices: {
        ID: idExp.addedTeam?.name,
        PH: phExp.addedTeam?.name,
        MY: myExp.addedTeam?.name,
      },
      idSeriesModeOverride: null,
      phSeriesModeOverride: null,
      mySeriesModeOverride: null,
      idPlayoffFormatOverride: null,
      phPlayoffFormatOverride: null,
      myPlayoffFormatOverride: null,
      mscFormatOverride: null,
      mseriesFormatOverride: null,
      idMatchups: createRandomizedEmptyMatchups(
        mulberry32(hashSeed(`${hub.campaignSeed}:${nextYear}-S${nextIdSeason}:id`)),
        nextIdTeams.map((t) => t.id),
        nextIdMeetings
      ),
      idPlayoffScores: { ...EMPTY_PLAYOFF_SCORES },
      idPreviousRanks: createInitialEmptyRanks(nextIdTeams),
      phScheduleBase: freshReg.phScheduleBase,
      myScheduleBase: freshReg.myScheduleBase,
      prevMscQualifiers: prev.oddQualifiersSnapshot ?? prev.prevMscQualifiers,
      prevMSeriesQualifiers: prev.evenQualifiersSnapshot ?? prev.prevMSeriesQualifiers,
      mscScores: createEmptyIntlScores(),
      mseriesScores: createEmptyIntlScores(),
      oddQualifiersSnapshot: null,
      evenQualifiersSnapshot: null,
      completedPhSnapshot: null,
      completedMySnapshot: null,
      archivedMSeriesEditions: [
        ...prev.archivedMSeriesEditions.filter((e) => e.edition !== archivedMSeries.edition),
        archivedMSeries,
      ],
      archivedRegionalTournaments: [
        ...prev.archivedRegionalTournaments.filter(
          (r) => !mseriesCupArchives.some((nr) => nr.id === r.id)
        ),
        ...mseriesCupArchives,
      ],
      milpState: commitMilpPhase({
        committed: prev.milpState,
        events: mseriesMilp.events,
        bonuses: mseriesMilp.bonuses,
        phaseLabel: `M${hub.mSeriesEdition} World`,
        idTeams: nextIdTeams,
        phTeams: nextPhTeams,
        myTeams: nextMyTeams,
      }),
    }));
    setActiveTab('mpl_id');
  };

  // Generic state updaters for MSC & M-Series
  const updateIntlScore = (
    target: 'mscScores' | 'mseriesScores',
    updater: (cur: IntlTournamentScoresState) => IntlTournamentScoresState
  ) => {
    setHub((prev) => ({
      ...prev,
      [target]: updater(prev[target]),
    }));
  };

  // Nations Cup handlers
  const handleUpdateNationsRrScore = (
    scope: NationsCupScope,
    matchId: string,
    score: IntlSeriesScore
  ) => {
    setHub((prev) => ({
      ...prev,
      nationsCup: {
        ...prev.nationsCup,
        [scope]: {
          ...prev.nationsCup[scope],
          rrScores: { ...prev.nationsCup[scope].rrScores, [matchId]: score },
        },
      },
    }));
  };

  const handleUpdateNationsKoScore = (
    scope: NationsCupScope,
    matchId: string,
    score: IntlSeriesScore
  ) => {
    setHub((prev) => ({
      ...prev,
      nationsCup: {
        ...prev.nationsCup,
        [scope]: {
          ...prev.nationsCup[scope],
          koScores: { ...prev.nationsCup[scope].koScores, [matchId]: score },
        },
      },
    }));
  };

  const handleAutoSimulateNations = (scope: NationsCupScope) => {
    const salt = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setHub((prev) => ({
      ...prev,
      nationsCup: {
        ...prev.nationsCup,
        [scope]: autoSimulateNationsCup(prev.nationsCup[scope], salt),
      },
    }));
  };

  const handleResetNations = (scope: NationsCupScope) => {
    setHub((prev) => ({
      ...prev,
      nationsCup: {
        ...prev.nationsCup,
        [scope]: {
          ...prev.nationsCup[scope],
          rrScores: {},
          koScores: {},
        },
      },
    }));
  };

  const handleArchiveAndAdvanceNations = (scope: NationsCupScope) => {
    if (scope === 'asean_cup' && hub.phase === 'asean_cup') {
      if (aseanResolved.isComplete) {
        setConfirmAdvanceOpen(true);
      }
      return;
    }
    setHub((prev) => {
      const curScope = prev.nationsCup[scope];
      const archived = buildArchivedNationsCup(curScope);
      if (!archived) return prev;
      return {
        ...prev,
        archivedNationsCups: [...prev.archivedNationsCups, archived],
        milpState: commitNationsCupCountryMilp({
          committed: prev.milpState,
          editionLabel: `${archived.tournamentName} ${archived.editionLabel}`,
          championCountryCode: archived.championCountryCode,
          runnerUpCountryCode: archived.runnerUpCountryCode,
          thirdPlaceCountryCode: archived.thirdPlaceCountryCode,
          countryMatchWins: archived.countryMatchWins ?? {},
        }),
        nationsCup: {
          ...prev.nationsCup,
          [scope]: {
            scope,
            editionNumber: curScope.editionNumber + 1,
            rrScores: {},
            koScores: {},
          },
        },
      };
    });
  };

  const activePair = editingPair
    ? hub.idMatchups[makePairKey(editingPair.rowTeamId, editingPair.colTeamId)]
    : null;
  const activeSinglePair = editingSingleLeg ? hub.idMatchups[editingSingleLeg.pairKey] : null;
  const activePlayoffMatch = editingPlayoffId ? idBracket[editingPlayoffId] : null;

  const mscChampion = mscResolution.grandFinal?.winner ?? null;
  const mseriesChampion = mseriesResolution.grandFinal?.winner ?? null;

  const advanceModalInfo = useMemo(() => {
    if (hub.phase === 'mpl_odd') {
      const afterAseanTarget = isMscUnlocked(hub.mplIdSeason)
        ? `MSC S${hub.cycleYear}`
        : `Split 2 (ID S${evenIdSeason})`;
      return {
        title: `Lanjut ke Club Cup?`,
        message: `MPL ID S${hub.mplIdSeason}, MPL PH S${hub.phSeason}, dan MPL MY S${hub.mySeason} sudah selesai dan akan diarsipkan ke History. Berikutnya masuk ke Club Cup (ID, PH, MY) lalu ASEAN Cup sebelum lanjut ke ${afterAseanTarget}.`,
        confirmLabel: `Lanjut ke Club Cup`,
      };
    }
    if (hub.phase === 'club_cup') {
      const afterAseanTarget = isMscUnlocked(hub.mplIdSeason)
        ? `MSC S${hub.cycleYear}`
        : `Split 2 (ID S${evenIdSeason})`;
      return {
        title: `Arsipkan Club Cup & Lanjut ke ASEAN Cup?`,
        message: `Seluruh Club Cup (ID, PH, MY) sudah selesai dan akan diarsipkan ke History. Sesuai jadwal tahunan, berikutnya masuk ke ASEAN Cup (9 negara Asia Tenggara) yang wajib diselesaikan sebelum lanjut ke ${afterAseanTarget}.`,
        confirmLabel: `Lanjut ke ASEAN Cup`,
      };
    }
    if (hub.phase === 'asean_cup') {
      const champText = aseanResolved.champion?.countryName ?? 'TBD';
      if (!isMscUnlocked(hub.mplIdSeason)) {
        return {
          title: `Arsipkan ASEAN Cup & Mulai Split 2 (ID S${evenIdSeason})?`,
          message: `ASEAN Cup (${aseanResolved.editionLabel}, juara ${champText}) sudah selesai dan akan diarsipkan ke History beserta poin MILP Negara. MSC / EWC baru resmi dimulai pada MPL Season 2, sehingga jadwal lanjut ke Split 2 (ID S${evenIdSeason}).`,
          confirmLabel: `Mulai Split 2 (ID S${evenIdSeason})`,
        };
      }
      return {
        title: `Arsipkan ASEAN Cup & Lanjut ke MSC S${hub.cycleYear}?`,
        message: `ASEAN Cup (${aseanResolved.editionLabel}, juara ${champText}) sudah selesai dan akan diarsipkan ke History beserta poin MILP Negara. Berikutnya masuk ke MSC S${hub.cycleYear}.`,
        confirmLabel: `Lanjut ke MSC S${hub.cycleYear}`,
      };
    }
    if (hub.phase === 'msc') {
      return {
        title: `Arsipkan MSC S${hub.cycleYear} & Mulai MPL ID S${evenIdSeason}?`,
        message: `Juara MSC S${hub.cycleYear} (${mscChampion?.name ?? 'TBD'}) akan diarsipkan ke History, lalu Split 2 (ID S${evenIdSeason}, PH S${phEvenSeason}, MY S${myEvenSeason}) dimulai dari 0-0 sebagai jalur menuju M${hub.mSeriesEdition}.`,
        confirmLabel: `Mulai MPL ID S${evenIdSeason}`,
      };
    }
    if (hub.phase === 'mpl_even') {
      if (!isMSeriesUnlocked(hub.mplIdSeason)) {
        return {
          title: `Arsipkan Split 2 & Mulai Tahun ${hub.cycleYear + 1}?`,
          message: `Split 2 (ID S${hub.mplIdSeason}, PH S${hub.phSeason}, MY S${hub.mySeason}) sudah selesai. M-Series World baru resmi dimulai pada MPL Season 4, sehingga jadwal langsung lanjut ke Tahun ${hub.cycleYear + 1} (ID S${hub.mplIdSeason + 1}).`,
          confirmLabel: `Mulai Tahun ${hub.cycleYear + 1}`,
        };
      }
      return {
        title: `Lanjut ke M${hub.mSeriesEdition} World Championship?`,
        message: `Split 2 (ID S${hub.mplIdSeason}, PH S${hub.phSeason}, MY S${hub.mySeason}) sudah selesai dan akan diarsipkan ke History. Wakil tiap wilayah langsung mengisi slot M${hub.mSeriesEdition} World.`,
        confirmLabel: `Lanjut ke M${hub.mSeriesEdition} World`,
      };
    }
    return {
      title: `Arsipkan M${hub.mSeriesEdition} & Lanjut ke Musim ${hub.cycleYear + 1}?`,
      message: `Juara M${hub.mSeriesEdition} (${mseriesChampion?.name ?? 'TBD'}) akan diarsipkan ke History, lalu Musim ${hub.cycleYear + 1} dimulai dari MPL ID S${hub.mplIdSeason + 1}.`,
      confirmLabel: `Mulai Musim ${hub.cycleYear + 1}`,
    };
  }, [
    hub.phase,
    hub.cycleYear,
    hub.mplIdSeason,
    hub.phSeason,
    hub.mySeason,
    hub.mSeriesEdition,
    evenIdSeason,
    phEvenSeason,
    myEvenSeason,
    mscChampion,
    mseriesChampion,
    aseanResolved.champion?.countryName,
    aseanResolved.editionLabel,
  ]);

  const currentMplIntlTarget = isOddPhase
    ? `MSC S${hub.cycleYear}`
    : `M${hub.mSeriesEdition} World`;
  const regionalIntlQuotaCount = (isOddPhase ? mscMeta.teamCount : mseriesMeta.teamCount) >= 24 ? 3 : 2;

  return (
    <div className="min-h-screen bg-[#141518] text-[#e1e4e8]">
      {/* Liquipedia-styled Top Bar */}
      <header className="border-b border-[#2d3036] bg-[#1a1c20]">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
            <h1 className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
              MLBB Esports Hub
            </h1>

            {/* Primary Tournament Navigation */}
            <nav
              aria-label="Navigasi Turnamen"
              className="flex flex-wrap items-center gap-1 rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5"
            >
              <button
                type="button"
                data-testid="tab-s19"
                onClick={() => setActiveTab('mpl_id')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'mpl_id'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <Trophy className="h-3.5 w-3.5 text-[#70b0ff]" />
                <span>MPL ID S{hub.mplIdSeason}</span>
              </button>
              <button
                type="button"
                data-testid="tab-ph"
                onClick={() => setActiveTab('mpl_ph')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'mpl_ph'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <span className="text-[10.5px] font-bold text-[#60a5fa]">PH</span>
                <span>MPL PH S{hub.phSeason}</span>
              </button>
              <button
                type="button"
                data-testid="tab-my"
                onClick={() => setActiveTab('mpl_my')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'mpl_my'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <span className="text-[10.5px] font-bold text-[#f87171]">MY</span>
                <span>MPL MY S{hub.mySeason}</span>
              </button>
              <button
                type="button"
                data-testid="tab-club-cup"
                onClick={() => setActiveTab('club_cup')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'club_cup'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <Trophy className="h-3.5 w-3.5 text-[#fbbf24]" />
                <span>Club Cup</span>
              </button>
              <button
                type="button"
                data-testid="tab-msc"
                onClick={() => setActiveTab('msc')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'msc'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <Award className="h-3.5 w-3.5 text-[#38bdf8]" />
                <span>MSC S{hub.cycleYear}</span>
              </button>
              <button
                type="button"
                data-testid="tab-mseries"
                onClick={() => setActiveTab('mseries')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'mseries'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <Globe2 className="h-3.5 w-3.5 text-[#f472b6]" />
                <span>M{hub.mSeriesEdition} World</span>
              </button>
              <button
                type="button"
                data-testid="tab-nations"
                onClick={() => setActiveTab('nations')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'nations'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <Flag className="h-3.5 w-3.5 text-[#38bdf8]" />
                <span>Turnamen Negara</span>
              </button>
              <button
                type="button"
                data-testid="tab-milp"
                onClick={() => setActiveTab('milp')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'milp'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 text-[#4ade80]" />
                <span>MILP Ranking</span>
              </button>
              <button
                type="button"
                data-testid="tab-history"
                onClick={() => setActiveTab('history')}
                className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                  activeTab === 'history'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                <History className="h-3.5 w-3.5 text-[#fbbf24]" />
                <span>History</span>
              </button>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setConfirmResetAllOpen(true)}
            data-testid="reset-all-btn"
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#3a3d42] bg-[#24272d] px-3 py-1.5 text-[12px] font-medium text-[#e5e7eb] whitespace-nowrap transition-colors hover:border-[#991b1b] hover:bg-[#3a1a1a]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Semua Season</span>
          </button>
        </div>
      </header>

      {/* Non-Colliding Season Calendar Roadmap + Next Season Button */}
      <CalendarRoadmapBar
        year={hub.cycleYear}
        phase={hub.phase}
        oddIdSeason={oddIdSeason}
        evenIdSeason={evenIdSeason}
        phOddSeason={phOddSeason}
        phEvenSeason={phEvenSeason}
        myOddSeason={myOddSeason}
        myEvenSeason={myEvenSeason}
        mSeriesEdition={hub.mSeriesEdition}
        archivedRegionalTournaments={hub.archivedRegionalTournaments}
        idTeamIds={idTeamIdSet}
        canAdvance={phaseCompletion.canAdvance}
        blockReason={phaseCompletion.reason}
        progressText={phaseCompletion.progressText}
        onAdvancePhase={() => {
          if (phaseCompletion.canAdvance) setConfirmAdvanceOpen(true);
        }}
        onJumpToTab={(t) => setActiveTab(t)}
        onOpenExternalTournament={(tournamentName, half) => {
          const existing = hub.archivedRegionalTournaments.find(
            (r) =>
              r.year === hub.cycleYear &&
              r.name.trim().toLowerCase() === tournamentName.trim().toLowerCase()
          );
          if (existing) {
            setEditingExternalTarget({ mode: 'edit', entry: existing, half });
          } else {
            setEditingExternalTarget({ mode: 'scheduled', name: tournamentName, half });
          }
        }}
      />

      <main className="mx-auto max-w-[1260px] space-y-6 px-4 py-5">
        {activeTab === 'mpl_id' ? (
          <>
            {/* Section 1: Regular Season Standings + Cross Table */}
            <section aria-label="Regular Season Standings and Cross Table">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#9ca3af]">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    MPL Indonesia Season {hub.mplIdSeason} · {hub.idTeams.length} Teams · Kuota{' '}
                    {currentMplIntlTarget} (Top {regionalIntlQuotaCount})
                  </span>
                  {hub.expansionNotices.ID && (
                    <span
                      data-testid="expansion-badge-id"
                      className="inline-flex items-center rounded-[2px] border border-[#1d4ed8] bg-[#172554] px-2 py-0.5 text-[11px] font-semibold text-[#93c5fd]"
                    >
                      + Tim Baru: {hub.expansionNotices.ID}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="id-sim-btn"
                    onClick={handleAutoSimulateMplId}
                    className="inline-flex items-center gap-1 rounded-[2px] border border-[#2c4a6e] bg-[#19283d] px-2.5 py-0.5 text-[11px] font-semibold text-[#93c5fd] transition-colors hover:border-[#70b0ff] hover:bg-[#213552]"
                  >
                    <Play className="h-3 w-3" />
                    <span>Simulasikan MPL ID</span>
                  </button>
                  {idMeetings === 2 && hub.idTeams.length > 9 && (
                    <span
                      data-testid="id-double-leg-badge"
                      className="inline-flex items-center rounded-[2px] border border-[#1d4ed8]/70 bg-[#172554] px-2 py-0.5 text-[10.5px] font-semibold text-[#93c5fd]"
                    >
                      Leg 1 &amp; 2 (15% roll)
                    </span>
                  )}
                  {idProgress.played === 0 ? (
                    <select
                      aria-label="Format Seri Regular Season MPL ID"
                      data-testid="id-series-select"
                      value={idSeriesMode}
                      onChange={(e) =>
                        setHub((prev) => ({
                          ...prev,
                          idSeriesModeOverride: e.target.value as RegionalSeriesMode,
                        }))
                      }
                      className="rounded-[2px] border border-[#3a3d42] bg-[#1a1c20] px-2 py-0.5 text-[11px] font-medium text-[#fde68a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]"
                    >
                      <option value="bo3">Format Reg: Bo3</option>
                      <option value="bo2">Format Reg: Bo2 (Bisa Seri)</option>
                    </select>
                  ) : (
                    <span
                      data-testid="id-series-badge"
                      className={`inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[10.5px] font-medium ${
                        idSeriesMode === 'bo2'
                          ? 'border-[#854d0e] bg-[#2a220e] text-[#fde68a]'
                          : 'border-[#3a3d42] bg-[#1e2025] text-[#cbd5e1]'
                      }`}
                    >
                      {idSeriesMode === 'bo2' ? 'Bo2 · Bisa Seri' : 'Bo3'}
                    </span>
                  )}
                  {canChangeMplPlayoffFormat ? (
                    <select
                      aria-label="Format Bracket Playoff MPL ID"
                      data-testid="id-format-select"
                      value={idPlayoffFormat}
                      onChange={(e) =>
                        setHub((prev) => ({
                          ...prev,
                          idPlayoffFormatOverride: e.target.value as PlayoffFormat,
                        }))
                      }
                      className="rounded-[2px] border border-[#3a3d42] bg-[#1a1c20] px-2 py-0.5 text-[11px] font-medium text-[#93c5fd] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]"
                    >
                      {ALL_MPL_PLAYOFF_FORMATS.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          Bracket: {getPlayoffFormatMeta(fmt, hub.idTeams.length).shortLabel}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      data-testid="id-format-badge"
                      className="inline-flex items-center rounded-[2px] border border-[#3f444d] bg-[#1e2127] px-2 py-0.5 text-[10.5px] font-medium text-[#93c5fd]"
                    >
                      {idFormatMeta.shortLabel}
                    </span>
                  )}
                  <span data-testid="id-schedule-summary">
                    {idMeetings === 1 ? 'Single Round Robin' : 'Double Round Robin'}{' '}
                    {idSeriesMode === 'bo2' ? 'Bo2 Seri' : 'Bo3'} ({idMeetings}×) · Week 1–
                    {idWeeksCount} ({idProgress.played}/{idProgress.total} Match)
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-start gap-4 xl:flex-row">
                <div className="w-full xl:w-[468px] xl:shrink-0">
                  <RegularSeasonTable
                    standings={idStandings}
                    selectedTeamId={selectedTeamId}
                    playoffFormat={idPlayoffFormat}
                    seriesMode={idSeriesMode}
                    teamPowers={hub.teamPowers}
                    onSelectTeam={(id) => setSelectedTeamId((p) => (p === id ? null : id))}
                  />
                </div>

                <div className="w-full min-w-0 flex-1">
                  <CrossTable
                    teams={hub.idTeams}
                    matchups={hub.idMatchups}
                    selectedTeamId={selectedTeamId}
                    onEditMatchup={(rowTeamId, colTeamId) =>
                      setEditingPair({ rowTeamId, colTeamId })
                    }
                  />
                  <p className="mt-2 text-[11.5px] text-[#8b949e]">
                    Klik sel pada Cross Table atau klik ikon <span className="font-bold">ⓘ</span> pada
                    jadwal Week 1–{idWeeksCount} untuk mengubah skor. Liga PH &amp; MY ikut berjalan
                    otomatis seiring progres MPL ID.
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: Liquipedia Week / Day Match Schedule Grid */}
            <section aria-label="Week by Week Schedule">
              <MatchScheduleGrid
                teams={hub.idTeams}
                matchups={hub.idMatchups}
                selectedTeamId={selectedTeamId}
                seriesMode={idSeriesMode}
                onEditLeg={(match) => setEditingSingleLeg(match)}
              />
            </section>

            {/* Section 3: Varied Play-In & Playoffs Bracket */}
            <section aria-label="Playoffs Bracket" className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold text-[#eceff4]">
                  {idFormatMeta.label} — MPL ID Season {hub.mplIdSeason}
                </h2>
                <span className="text-[11.5px] text-[#8b949e]">
                  {idFormatMeta.description} · Klik match untuk edit skor
                </span>
              </div>
              <PlayoffsBracket
                bracket={idBracket}
                playoffFormat={idPlayoffFormat}
                onEditPlayoffMatch={(matchId) => setEditingPlayoffId(matchId)}
              />
            </section>
          </>
        ) : activeTab === 'mpl_ph' ? (
          <RegionalLeagueView
            leagueTitle="MPL Philippines"
            regionCode="PH"
            seasonNumber={hub.phSeason}
            teams={hub.phTeams}
            matchups={phSynced.matchups}
            standings={phStandings}
            bracket={phBracket}
            playoffFormat={phPlayoffFormat}
            seriesMode={phSeriesMode}
            canChangeSeriesMode={idProgress.played === 0}
            onChangeSeriesMode={(mode) =>
              setHub((prev) => ({ ...prev, phSeriesModeOverride: mode }))
            }
            canChangePlayoffFormat={canChangeMplPlayoffFormat}
            onChangePlayoffFormat={(fmt) =>
              setHub((prev) => ({ ...prev, phPlayoffFormatOverride: fmt }))
            }
            regionalPlayed={phProgress.played}
            regionalTotal={phProgress.total}
            idPlayed={idProgress.played}
            idTotal={idProgress.total}
            targetIntlEvent={currentMplIntlTarget}
            expansionNotice={hub.expansionNotices.PH}
            teamPowers={hub.teamPowers}
            teamTrajectories={hub.teamTrajectories}
          />
        ) : activeTab === 'mpl_my' ? (
          <RegionalLeagueView
            leagueTitle="MPL Malaysia"
            regionCode="MY"
            seasonNumber={hub.mySeason}
            teams={hub.myTeams}
            matchups={mySynced.matchups}
            standings={myStandings}
            bracket={myBracket}
            playoffFormat={myPlayoffFormat}
            seriesMode={mySeriesMode}
            canChangeSeriesMode={idProgress.played === 0}
            onChangeSeriesMode={(mode) =>
              setHub((prev) => ({ ...prev, mySeriesModeOverride: mode }))
            }
            canChangePlayoffFormat={canChangeMplPlayoffFormat}
            onChangePlayoffFormat={(fmt) =>
              setHub((prev) => ({ ...prev, myPlayoffFormatOverride: fmt }))
            }
            regionalPlayed={myProgress.played}
            regionalTotal={myProgress.total}
            idPlayed={idProgress.played}
            idTotal={idProgress.total}
            targetIntlEvent={currentMplIntlTarget}
            expansionNotice={hub.expansionNotices.MY}
            teamPowers={hub.teamPowers}
            teamTrajectories={hub.teamTrajectories}
          />
        ) : activeTab === 'club_cup' ? (
          <ClubCupView
            clubCups={hub.clubCups}
            teamPowers={hub.teamPowers}
            teamTrajectories={hub.teamTrajectories}
            onUpdateScore={handleUpdateClubCupScore}
            onAutoSimulate={handleAutoSimulateClubCup}
            onResetScores={handleResetClubCupScores}
            onRerollCup={handleRerollClubCup}
            onArchiveCup={handleArchiveClubCup}
          />
        ) : activeTab === 'msc' ? (
          <MscTournamentView
            year={hub.cycleYear}
            format={mscFormat}
            canChangeFormat={canChangeMscFormat}
            onChangeFormat={(fmt) => setHub((prev) => ({ ...prev, mscFormatOverride: fmt }))}
            statusMode={mscStatusMode}
            statusMessage={mscStatusMessage}
            groupA={mscResolution.groupA}
            groupB={mscResolution.groupB}
            rr4x4={mscResolution.rr}
            swiss={mscResolution.swiss}
            ko4={mscResolution.ko4}
            ko6={mscResolution.ko6}
            singleKo={mscResolution.singleKo}
            doubleKo={mscResolution.doubleKo}
            ko12={mscResolution.ko12}
            ko16={mscResolution.ko16}
            regionalSlots={mscDisplaySlots}
            coefficients={mscDisplayCoefficients}
            countryQuotas={mscCountryQuotas}
            hasQuotaOverrides={Boolean(
              hub.intlQuotaOverrides?.msc &&
                Object.keys(hub.intlQuotaOverrides.msc).length > 0
            )}
            onUpdateQuotaOverride={(country, next) =>
              handleUpdateQuotaOverride('msc', country, next)
            }
            onResetQuotaOverrides={() => handleResetQuotaOverrides('msc')}
            participants={mscTeams}
            onUpdateGslMatch={(group, matchId, score) => {
              if (mscStatusMode !== 'live') return;
              updateIntlScore('mscScores', (cur) => ({
                ...cur,
                [group === 'A' ? 'groupA' : 'groupB']: {
                  ...cur[group === 'A' ? 'groupA' : 'groupB'],
                  [matchId]: score,
                },
              }));
            }}
            onUpdateRrMatch={(matchId, score) => {
              if (mscStatusMode !== 'live') return;
              updateIntlScore('mscScores', (cur) => ({
                ...cur,
                rr: { ...cur.rr, [matchId]: score },
              }));
            }}
            onUpdateSwissMatch={(matchId, score) => {
              if (mscStatusMode !== 'live') return;
              updateIntlScore('mscScores', (cur) => ({
                ...cur,
                swiss: { ...cur.swiss, [matchId]: score },
              }));
            }}
            onUpdateSingleKoMatch={(matchId, score) => {
              if (mscStatusMode !== 'live') return;
              updateIntlScore('mscScores', (cur) => ({
                ...cur,
                singleKo: { ...cur.singleKo, [matchId]: score },
              }));
            }}
            onUpdateDoubleKoMatch={(matchId, score) => {
              if (mscStatusMode !== 'live') return;
              updateIntlScore('mscScores', (cur) => ({
                ...cur,
                doubleKo: { ...cur.doubleKo, [matchId]: score },
              }));
            }}
          />
        ) : activeTab === 'mseries' ? (
          <MSeriesTournamentView
            edition={hub.mSeriesEdition}
            year={hub.cycleYear}
            format={mseriesFormat}
            canChangeFormat={canChangeMseriesFormat}
            onChangeFormat={(fmt) => setHub((prev) => ({ ...prev, mseriesFormatOverride: fmt }))}
            statusMode={mseriesStatusMode}
            statusMessage={mseriesStatusMessage}
            groupA={mseriesResolution.groupA}
            groupB={mseriesResolution.groupB}
            rr4x4={mseriesResolution.rr}
            swiss={mseriesResolution.swiss}
            ko4={mseriesResolution.ko4}
            ko6={mseriesResolution.ko6}
            singleKo={mseriesResolution.singleKo}
            doubleKo={mseriesResolution.doubleKo}
            ko12={mseriesResolution.ko12}
            ko16={mseriesResolution.ko16}
            regionalSlots={mseriesDisplaySlots}
            coefficients={mseriesDisplayCoefficients}
            countryQuotas={mseriesCountryQuotas}
            hasQuotaOverrides={Boolean(
              hub.intlQuotaOverrides?.mseries &&
                Object.keys(hub.intlQuotaOverrides.mseries).length > 0
            )}
            onUpdateQuotaOverride={(country, next) =>
              handleUpdateQuotaOverride('mseries', country, next)
            }
            onResetQuotaOverrides={() => handleResetQuotaOverrides('mseries')}
            participants={mseriesTeams}
            onUpdateGslMatch={(group, matchId, score) => {
              if (mseriesStatusMode !== 'live') return;
              updateIntlScore('mseriesScores', (cur) => ({
                ...cur,
                [group === 'A' ? 'groupA' : 'groupB']: {
                  ...cur[group === 'A' ? 'groupA' : 'groupB'],
                  [matchId]: score,
                },
              }));
            }}
            onUpdateRrMatch={(matchId, score) => {
              if (mseriesStatusMode !== 'live') return;
              updateIntlScore('mseriesScores', (cur) => ({
                ...cur,
                rr: { ...cur.rr, [matchId]: score },
              }));
            }}
            onUpdateSwissMatch={(matchId, score) => {
              if (mseriesStatusMode !== 'live') return;
              updateIntlScore('mseriesScores', (cur) => ({
                ...cur,
                swiss: { ...cur.swiss, [matchId]: score },
              }));
            }}
            onUpdateSingleKoMatch={(matchId, score) => {
              if (mseriesStatusMode !== 'live') return;
              updateIntlScore('mseriesScores', (cur) => ({
                ...cur,
                singleKo: { ...cur.singleKo, [matchId]: score },
              }));
            }}
            onUpdateDoubleKoMatch={(matchId, score) => {
              if (mseriesStatusMode !== 'live') return;
              updateIntlScore('mseriesScores', (cur) => ({
                ...cur,
                doubleKo: { ...cur.doubleKo, [matchId]: score },
              }));
            }}
          />
        ) : activeTab === 'nations' ? (
          <NationsCupView
            nationsCupState={hub.nationsCup}
            archivedNationsCups={hub.archivedNationsCups}
            isMandatoryPhase={hub.phase === 'asean_cup'}
            nextPhaseLabel={
              isMscUnlocked(hub.mplIdSeason)
                ? `MSC S${hub.cycleYear}`
                : `Split 2 (ID S${evenIdSeason})`
            }
            onUpdateRrScore={handleUpdateNationsRrScore}
            onUpdateKoScore={handleUpdateNationsKoScore}
            onAutoSimulateScope={handleAutoSimulateNations}
            onResetScope={handleResetNations}
            onArchiveAndAdvanceScope={handleArchiveAndAdvanceNations}
          />
        ) : activeTab === 'milp' ? (
          <MilpRankingView
            snapshot={milpSnapshot}
            cycleYear={hub.cycleYear}
            mplIdSeason={hub.mplIdSeason}
            clubBadges={allClubBadges}
            nationsCupCountryWins={nationsCupCountryWins}
          />
        ) : (
          <HistoryView
            archivedMplSeasons={hub.archivedMplSeasons}
            archivedPhSeasons={hub.archivedPhSeasons}
            archivedMySeasons={hub.archivedMySeasons}
            archivedMscEditions={hub.archivedMscEditions}
            archivedMSeriesEditions={hub.archivedMSeriesEditions}
            archivedRegionalTournaments={hub.archivedRegionalTournaments}
            archivedNationsCups={hub.archivedNationsCups}
            clubWinRecords={historyClubWinRecords}
            requestedRegionalJump={historyJumpRequest}
            onEditExternalTournament={(entry) =>
              setEditingExternalTarget({ mode: 'edit', entry })
            }
          />
        )}
      </main>

      {/* Regular Season Pair Modal (from Cross Table) */}
      {editingPair && activePair && (
        <MatchEditorModal
          rowTeamId={editingPair.rowTeamId}
          colTeamId={editingPair.colTeamId}
          pair={activePair}
          teams={hub.idTeams}
          seriesMode={idSeriesMode}
          onSave={(leg1, leg2) =>
            handleSavePairMatchup(editingPair.rowTeamId, editingPair.colTeamId, leg1, leg2)
          }
          onClose={() => setEditingPair(null)}
        />
      )}

      {/* Single Leg Modal (from Liquipedia Week/Day Match Grid) */}
      {editingSingleLeg && activeSinglePair && (
        <SingleLegModal
          match={editingSingleLeg}
          pair={activeSinglePair}
          teams={hub.idTeams}
          seriesMode={idSeriesMode}
          onSave={(score) =>
            handleUpdateSingleLeg(editingSingleLeg.pairKey, editingSingleLeg.leg, score)
          }
          onClose={() => setEditingSingleLeg(null)}
        />
      )}

      {/* Playoff Series Editor Modal */}
      {activePlayoffMatch && (
        <PlayoffMatchModal
          match={activePlayoffMatch}
          onSave={(score) => handleSavePlayoffScore(activePlayoffMatch.id, score)}
          onClose={() => setEditingPlayoffId(null)}
        />
      )}

      {/* Confirm Global Reset Semua Season */}
      {confirmResetAllOpen && (
        <ConfirmDialog
          title="Reset Semua Season & Turnamen?"
          message="Seluruh progres liga (MPL ID, PH, MY), turnamen internasional (MSC & M-Series), dan arsip history akan dikembalikan ke awal Season 0."
          confirmLabel="Ya, Reset Semua Season"
          onConfirm={handleResetAllHub}
          onCancel={() => setConfirmResetAllOpen(false)}
        />
      )}

      {/* Confirm Next Phase / Next Season */}
      {confirmAdvanceOpen && (
        <ConfirmDialog
          title={advanceModalInfo.title}
          message={advanceModalInfo.message}
          confirmLabel={advanceModalInfo.confirmLabel}
          onConfirm={handleConfirmAdvancePhase}
          onCancel={() => setConfirmAdvanceOpen(false)}
        />
      )}

      {/* External Indonesian-Club Tournament Editor */}
      {editingExternalTarget && (
        <ExternalTournamentModal
          existing={editingExternalTarget.mode === 'edit' ? editingExternalTarget.entry ?? null : null}
          scheduledName={
            editingExternalTarget.mode === 'scheduled' ? editingExternalTarget.name : undefined
          }
          year={editingExternalTarget.entry?.year ?? hub.cycleYear}
          oddIdSeason={oddIdSeason}
          evenIdSeason={evenIdSeason}
          initialHalf={editingExternalTarget.half}
          catalog={externalCatalog}
          defaultIdTeamIds={idStandings.map((s) => s.team.id)}
          defaultPhTeamIds={phStandings.map((s) => s.team.id)}
          defaultMyTeamIds={myStandings.map((s) => s.team.id)}
          onSave={handleSaveExternalTournament}
          onJumpToHistory={(tournamentName) => {
            setHistoryJumpRequest({ nonce: Date.now(), query: tournamentName });
            setActiveTab('history');
          }}
          onClose={() => setEditingExternalTarget(null)}
        />
      )}
    </div>
  );
}
