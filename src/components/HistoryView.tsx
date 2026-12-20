import { ChevronLeft, ChevronRight, Crown, Globe2, Medal, Pencil, Search, Shield, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { HistoricalBracketMatch, HistoricalSeason } from '../data/historyData';
import type { MscHistoryEdition, MSeriesHistoryEdition } from '../types/international';
import type { TournamentBadgeAward } from '../types/mpl';
import { getBadgeMeta, getHistoricalMplBadges, sortBadgesByPrestige } from '../utils/badges';
import { getIntlFormatMeta } from '../utils/international';
import {
  type ArchivedRegionalTournament,
  buildRegionalArchiveBracket,
  COUNTRY_DISPLAY_LABELS,
  getRegionalBracketFormatLabel,
  type MilpCountryCode,
  resolveTeamCountry,
} from '../utils/milpRanking';
import { type ArchivedNationsCupEdition, NATIONS_COUNTRY_INFO } from '../utils/nationsCup';
import { isExcludedFromExtraCalendar } from '../utils/seasonCalendar';
import { isUnbeatenMatchRecord } from '../utils/standings';
import { ClubCupBracket, type ClubCupBracketEntry, type ExtendedBracketFormat } from './ClubCupBracket';
import { HistoricalTeamLogo, IntlTeamBadge } from './TeamLogo';

const CARD_W = 216;
const CARD_H = 58;

function HistoricalBracketCard({
  match,
  x,
  y,
}: {
  match: HistoricalBracketMatch;
  x: number;
  y: number;
}) {
  const topWon = match.winner === 'top';
  const bottomWon = match.winner === 'bottom';

  return (
    <div
      style={{ left: `${x}px`, top: `${y}px`, width: `${CARD_W}px`, height: `${CARD_H}px` }}
      className="absolute flex flex-col rounded-[2px] border border-[#3f434a] bg-[#1e2025] select-none"
    >
      <div className="flex h-[28px] w-full items-center justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
          <HistoricalTeamLogo teamName={match.topTeam} size={18} />
          <span
            className={`truncate text-[12.5px] ${
              topWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
            }`}
          >
            {match.topTeam}
          </span>
        </div>
        <div
          className={`flex h-full w-[28px] shrink-0 items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
            topWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
          }`}
        >
          {match.topScore}
        </div>
      </div>

      <div className="flex h-[29px] w-full items-center justify-between border-t border-[#33373d]">
        <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
          <HistoricalTeamLogo teamName={match.bottomTeam} size={18} />
          <span
            className={`truncate text-[12.5px] ${
              bottomWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
            }`}
          >
            {match.bottomTeam}
          </span>
        </div>
        <div
          className={`flex h-full w-[28px] shrink-0 items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
            bottomWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
          }`}
        >
          {match.bottomScore}
        </div>
      </div>
    </div>
  );
}

function HistoricalRoundHeader({ label, x, y }: { label: string; x: number; y: number }) {
  return (
    <div
      style={{ left: `${x}px`, top: `${y}px`, width: `${CARD_W}px` }}
      className="absolute flex h-[28px] items-center justify-center rounded-[3px] border border-[#3d4148] bg-[#25282e] px-2 text-[13px] font-normal text-[#e5e7eb]"
    >
      {label}
    </div>
  );
}

function HistoricalPlayoffsBracket({
  bracket,
}: {
  bracket: NonNullable<HistoricalSeason['bracket']>;
}) {
  const col1X = 12;
  const col2X = 276;
  const col3X = 540;
  const col4X = 804;

  const r2m1Y = 40;
  const r1m1Y = 54;
  const r2m2Y = 136;
  const r1m2Y = 150;
  const ubFinalY = 88;
  const lbSemiY = 272;
  const lbFinalY = 257;
  const grandFinalY = 172;
  const lineColor = '#8a909a';

  return (
    <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
      <div className="relative mx-auto h-[350px] w-[1032px]">
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 1032 350"
          fill="none"
          aria-hidden="true"
        >
          <line x1={col2X - 14} y1={r2m1Y + 14} x2={col2X} y2={r2m1Y + 14} stroke={lineColor} strokeWidth="1.5" />
          <line x1={col2X - 14} y1={r2m2Y + 14} x2={col2X} y2={r2m2Y + 14} stroke={lineColor} strokeWidth="1.5" />
          <line x1={col3X - 14} y1={lbFinalY + 14} x2={col3X} y2={lbFinalY + 14} stroke={lineColor} strokeWidth="1.5" />
          <line x1={col1X + CARD_W} y1={r1m1Y + CARD_H / 2} x2={col2X} y2={r2m1Y + 43} stroke={lineColor} strokeWidth="1.5" />
          <line x1={col1X + CARD_W} y1={r1m2Y + CARD_H / 2} x2={col2X} y2={r2m2Y + 43} stroke={lineColor} strokeWidth="1.5" />
          <path d={`M ${col2X + CARD_W} ${r2m1Y + CARD_H / 2} H ${col2X + CARD_W + 24} V ${ubFinalY + 14} H ${col3X}`} stroke={lineColor} strokeWidth="1.5" />
          <path d={`M ${col2X + CARD_W} ${r2m2Y + CARD_H / 2} H ${col2X + CARD_W + 24} V ${ubFinalY + 43} H ${col3X}`} stroke={lineColor} strokeWidth="1.5" />
          <line x1={col2X + CARD_W} y1={lbSemiY + CARD_H / 2} x2={col3X} y2={lbFinalY + 43} stroke={lineColor} strokeWidth="1.5" />
          <path d={`M ${col3X + CARD_W} ${ubFinalY + CARD_H / 2} H ${col3X + CARD_W + 24} V ${grandFinalY + 14} H ${col4X}`} stroke={lineColor} strokeWidth="1.5" />
          <path d={`M ${col3X + CARD_W} ${lbFinalY + CARD_H / 2} H ${col3X + CARD_W + 24} V ${grandFinalY + 43} H ${col4X}`} stroke={lineColor} strokeWidth="1.5" />
        </svg>

        <HistoricalRoundHeader label="Round 1" x={col1X} y={0} />
        <HistoricalRoundHeader label="Round 2" x={col2X} y={0} />
        <HistoricalRoundHeader label="Upper Bracket Final" x={col3X} y={0} />
        <HistoricalRoundHeader label="Grand Final" x={col4X} y={0} />
        <HistoricalRoundHeader label="Lower Bracket Semifinals" x={col2X} y={228} />
        <HistoricalRoundHeader label="Lower Bracket Final" x={col3X} y={228} />

        <HistoricalBracketCard match={bracket.r1_m1} x={col1X} y={r1m1Y} />
        <HistoricalBracketCard match={bracket.r1_m2} x={col1X} y={r1m2Y} />
        <HistoricalBracketCard match={bracket.r2_m1} x={col2X} y={r2m1Y} />
        <HistoricalBracketCard match={bracket.r2_m2} x={col2X} y={r2m2Y} />
        <HistoricalBracketCard match={bracket.ub_final} x={col3X} y={ubFinalY} />
        <HistoricalBracketCard match={bracket.lb_semi} x={col2X} y={lbSemiY} />
        <HistoricalBracketCard match={bracket.lb_final} x={col3X} y={lbFinalY} />
        <HistoricalBracketCard match={bracket.grand_final} x={col4X} y={grandFinalY} />
      </div>
    </div>
  );
}

function SeriesCardsGrid({
  series,
}: {
  series: MscHistoryEdition['playoffSeries'] | NonNullable<HistoricalSeason['playoffSeries']>;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-3 md:grid-cols-2 lg:grid-cols-3">
      {series.map((match, idx) => (
        <div
          key={`${match.stage}-${idx}`}
          className="rounded-[3px] border border-[#3f434a] bg-[#1e2025]"
        >
          <div className="border-b border-[#33373d] bg-[#25282e] px-3 py-1 text-[11.5px] font-medium text-[#d1d5db]">
            {match.stage}
          </div>
          <div className="flex h-[30px] items-center justify-between border-b border-[#33373d]">
            <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
              <HistoricalTeamLogo teamName={match.team1} size={18} />
              <span
                className={`truncate text-[12.5px] ${
                  match.winner === 1 ? 'font-bold text-white' : 'text-[#c5cad3]'
                }`}
              >
                {match.team1}
              </span>
            </div>
            <div
              className={`flex h-full w-[32px] items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
                match.winner === 1 ? 'font-bold text-white' : 'text-[#c5cad3]'
              }`}
            >
              {match.score1}
            </div>
          </div>
          <div className="flex h-[30px] items-center justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
              <HistoricalTeamLogo teamName={match.team2} size={18} />
              <span
                className={`truncate text-[12.5px] ${
                  match.winner === 2 ? 'font-bold text-white' : 'text-[#c5cad3]'
                }`}
              >
                {match.team2}
              </span>
            </div>
            <div
              className={`flex h-full w-[32px] items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
                match.winner === 2 ? 'font-bold text-white' : 'text-[#c5cad3]'
              }`}
            >
              {match.score2}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyHistoryState({ scopeLabel }: { scopeLabel: string }) {
  return (
    <div
      data-testid="history-empty-state"
      className="flex flex-col items-center justify-center rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-6 py-12 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#3f434a] bg-[#22252b] text-[#fbbf24]">
        <Trophy className="h-5 w-5" />
      </div>
      <h3 className="text-[14.5px] font-bold text-white">Belum Ada Arsip {scopeLabel}</h3>
      <p className="mt-1 max-w-md text-[12.5px] text-[#9ca3af]">
        Simulasi baru dimulai dari Season 0 tanpa riwayat bawaan. Selesaikan satu turnamen hingga tuntas lalu tekan tombol{' '}
        <span className="font-semibold text-[#86efac]">Lanjut</span> pada jadwal musim untuk mencatat daftar pemenang di sini.
      </p>
    </div>
  );
}

function ChampionsSummaryStrip({
  totalCount,
  unitLabel,
  latestTitle,
  latestChampion,
  latestScore,
  topWinner,
  topCount,
}: {
  totalCount: number;
  unitLabel: string;
  latestTitle: string;
  latestChampion: string;
  latestScore: string;
  topWinner: string;
  topCount: number;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3" data-testid="winners-summary-cards">
      <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9ca3af]">
          Total Edisi Selesai
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-[20px] font-bold text-white tabular-nums">{totalCount}</span>
          <span className="text-[12px] text-[#9ca3af]">{unitLabel}</span>
        </div>
      </div>

      <div className="rounded-[4px] border border-[#4a3a18] bg-[#1e1b13] px-4 py-3">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#fbbf24]">
          <span>Juara Terakhir</span>
          <span className="tabular-nums">{latestTitle}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <HistoricalTeamLogo teamName={latestChampion} size={22} />
            <span className="truncate text-[14px] font-bold text-white">{latestChampion}</span>
          </div>
          <span className="shrink-0 rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-2 py-0.5 text-[11.5px] font-bold text-[#fbbf24] tabular-nums">
            GF {latestScore}
          </span>
        </div>
      </div>

      <div className="rounded-[4px] border border-[#2d3e55] bg-[#161e29] px-4 py-3">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#70b0ff]">
          <span>Pengoleksi Gelar Terbanyak</span>
          <Crown className="h-3.5 w-3.5" />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <HistoricalTeamLogo teamName={topWinner} size={22} />
            <span className="truncate text-[14px] font-bold text-white">{topWinner}</span>
          </div>
          <span className="shrink-0 rounded-[2px] border border-[#2c4a6e] bg-[#1a2c44] px-2 py-0.5 text-[11.5px] font-bold text-[#93c5fd] tabular-nums">
            {topCount}× Juara
          </span>
        </div>
      </div>
    </div>
  );
}

function getMostTitles(names: string[]): { team: string; count: number } {
  const counts = new Map<string, number>();
  for (const name of names) {
    if (!name || name === 'TBD' || name === '—') continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  let bestTeam = names[0] ?? '—';
  let bestCount = 0;
  for (const [team, count] of counts.entries()) {
    if (count > bestCount) {
      bestTeam = team;
      bestCount = count;
    }
  }
  return { team: bestTeam, count: bestCount };
}

function shortMplFormatLabel(rawFormat: string): string {
  const firstSegment = rawFormat.split('·')[0]?.trim() ?? rawFormat;
  if (firstSegment.includes('Play-In')) return 'Hybrid + Play-In';
  if (firstSegment.includes('8-Team Full Double')) return 'Double Elim 8-Tim';
  if (firstSegment.includes('Full Double')) return 'Double Elim 6-Tim';
  if (firstSegment.includes('4-Team Double')) return 'Double Elim 4-Tim';
  if (firstSegment.includes('Page Playoff')) return 'Page Playoff 4-Tim';
  if (firstSegment.includes('8-Team Step-Ladder Gauntlet')) return 'Gauntlet 8-Tim';
  if (firstSegment.includes('Gauntlet')) return 'Step-Ladder Gauntlet';
  if (firstSegment.includes('8-Team Hybrid')) return 'Hybrid 8-Tim';
  if (firstSegment.includes('Hybrid')) return 'Hybrid 6-Tim';
  if (firstSegment.includes('Single Elimination')) return '8-Tim Single Elim';
  return firstSegment;
}

function BadgeChipList({
  badges,
  showTeamName = false,
}: {
  badges: TournamentBadgeAward[];
  showTeamName?: boolean;
}) {
  if (!badges || badges.length === 0) {
    return <span className="text-[11px] text-[#6b7280]">—</span>;
  }
  const sortedBadges = sortBadgesByPrestige(badges);
  return (
    <div className="flex flex-wrap items-center gap-1">
      {sortedBadges.map((b, idx) => {
        const meta = getBadgeMeta(b.code);
        return (
          <span
            key={`${b.code}-${b.teamId}-${idx}`}
            title={`${meta.label} [Tier ${meta.tier} · ${meta.tierLabel}] · ${b.teamName} (${meta.shortDesc})`}
            className={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold whitespace-nowrap ${meta.containerClass}`}
          >
            <Shield className="h-2.5 w-2.5 shrink-0" />
            <span className="opacity-80">{meta.tier}</span>
            <span>{meta.label}</span>
            {showTeamName && (
              <span className="opacity-80">({b.shortName || b.teamName})</span>
            )}
          </span>
        );
      })}
    </div>
  );
}

type MplHistoryScope = 'mpl_id' | 'mpl_ph' | 'mpl_my';
type HistoryScope = MplHistoryScope | 'msc' | 'mseries' | 'regional' | 'nations' | 'team_records';

const MPL_SCOPE_META: Record<
  MplHistoryScope,
  {
    fullTitle: string;
    shortTitle: string;
    unitLabel: string;
    tableTestId: string;
    selectTestId: string;
    selectAria: string;
  }
> = {
  mpl_id: {
    fullTitle: 'MPL Indonesia',
    shortTitle: 'MPL ID',
    unitLabel: 'Season MPL ID',
    tableTestId: 'winners-table-mpl',
    selectTestId: 'history-select-mpl',
    selectAria: 'Pilih Season MPL ID',
  },
  mpl_ph: {
    fullTitle: 'MPL Philippines',
    shortTitle: 'MPL PH',
    unitLabel: 'Season MPL PH',
    tableTestId: 'winners-table-ph',
    selectTestId: 'history-select-ph',
    selectAria: 'Pilih Season MPL PH',
  },
  mpl_my: {
    fullTitle: 'MPL Malaysia',
    shortTitle: 'MPL MY',
    unitLabel: 'Season MPL MY',
    tableTestId: 'winners-table-my',
    selectTestId: 'history-select-my',
    selectAria: 'Pilih Season MPL MY',
  },
};

function isMplScope(scope: HistoryScope): scope is MplHistoryScope {
  return scope === 'mpl_id' || scope === 'mpl_ph' || scope === 'mpl_my';
}

export interface HistoryClubWinRecord {
  id: string;
  logoTeamId: string;
  name: string;
  shortName: string;
  region: string;
  color: string;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  totalTitles: number;
  badges: TournamentBadgeAward[];
}

interface HistoryViewProps {
  archivedMplSeasons?: HistoricalSeason[];
  archivedPhSeasons?: HistoricalSeason[];
  archivedMySeasons?: HistoricalSeason[];
  archivedMscEditions?: MscHistoryEdition[];
  archivedMSeriesEditions?: MSeriesHistoryEdition[];
  archivedRegionalTournaments?: ArchivedRegionalTournament[];
  archivedNationsCups?: ArchivedNationsCupEdition[];
  clubWinRecords?: HistoryClubWinRecord[];
  requestedRegionalJump?: { nonce: number; query?: string } | null;
  onEditExternalTournament?: (entry: ArchivedRegionalTournament) => void;
}

export function HistoryView({
  archivedMplSeasons = [],
  archivedPhSeasons = [],
  archivedMySeasons = [],
  archivedMscEditions = [],
  archivedMSeriesEditions = [],
  archivedRegionalTournaments = [],
  archivedNationsCups = [],
  clubWinRecords = [],
  requestedRegionalJump = null,
  onEditExternalTournament,
}: HistoryViewProps) {
  const [historyScope, setHistoryScope] = useState<HistoryScope>('mpl_id');
  const [viewMode, setViewMode] = useState<'champions' | 'detail'>('champions');
  const [regionalTierFilter, setRegionalTierFilter] = useState<'ALL' | 'A' | 'B'>('ALL');
  const [regionalCountryPage, setRegionalCountryPage] = useState<string>('ALL');
  const [regionalSeasonFilter, setRegionalSeasonFilter] = useState<string>('ALL');
  const [regionalQuery, setRegionalQuery] = useState('');
  const [bracketModalEntry, setBracketModalEntry] = useState<ArchivedRegionalTournament | null>(null);
  const [selectedNationsId, setSelectedNationsId] = useState<string | null>(null);
  const [recordQuery, setRecordQuery] = useState('');
  const [mplDetailTab, setMplDetailTab] = useState<'standings' | 'playoffs'>('standings');
  const [mscDetailTab, setMscDetailTab] = useState<'playoffs' | 'groups'>('playoffs');
  const [mseriesDetailTab, setMseriesDetailTab] = useState<'playoffs' | 'standings'>('playoffs');

  useEffect(() => {
    if (!requestedRegionalJump) return;
    setHistoryScope('regional');
    setViewMode('champions');
    setRegionalTierFilter('ALL');
    setRegionalCountryPage('ALL');
    setRegionalSeasonFilter('ALL');
    setRegionalQuery(requestedRegionalJump.query ?? '');
  }, [requestedRegionalJump]);

  const idSeasonsDesc = useMemo(
    () => [...archivedMplSeasons].sort((a, b) => b.season - a.season),
    [archivedMplSeasons]
  );
  const phSeasonsDesc = useMemo(
    () => [...archivedPhSeasons].sort((a, b) => b.season - a.season),
    [archivedPhSeasons]
  );
  const mySeasonsDesc = useMemo(
    () => [...archivedMySeasons].sort((a, b) => b.season - a.season),
    [archivedMySeasons]
  );

  const allMscDesc = useMemo(
    () => [...archivedMscEditions].sort((a, b) => b.year - a.year),
    [archivedMscEditions]
  );

  const allMSeriesDesc = useMemo(
    () => [...archivedMSeriesEditions].sort((a, b) => b.edition - a.edition),
    [archivedMSeriesEditions]
  );

  const getArchiveCountryKey = (item: ArchivedRegionalTournament): string => {
    if (item.region === 'CROSS') return 'CROSS';
    return resolveTeamCountry(item.championId, item.region);
  };

  const getCountryPageLabel = (key: string): string => {
    if (key === 'ALL') return 'Semua Negara';
    if (key === 'CROSS') return 'Lintas Negara (CROSS)';
    const label = COUNTRY_DISPLAY_LABELS[key as MilpCountryCode];
    return label ? `${key} · ${label}` : key;
  };

  const regionalCountryPages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of archivedRegionalTournaments) {
      const k = getArchiveCountryKey(item);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [archivedRegionalTournaments]);

  const regionalSeasonOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of [...archivedRegionalTournaments].reverse()) {
      if (!seen.has(item.splitLabel)) {
        seen.add(item.splitLabel);
        out.push(item.splitLabel);
      }
    }
    return out;
  }, [archivedRegionalTournaments]);

  const activeCountryPage =
    regionalCountryPage === 'ALL' ||
    regionalCountryPages.some(([k]) => k === regionalCountryPage)
      ? regionalCountryPage
      : 'ALL';

  const regionalCountryKeysList = useMemo(
    () => ['ALL', ...regionalCountryPages.map(([k]) => k)],
    [regionalCountryPages]
  );
  const activeCountryPageIdx = Math.max(0, regionalCountryKeysList.indexOf(activeCountryPage));

  const regionalDesc = useMemo(() => {
    const q = regionalQuery.trim().toLowerCase();
    const filtered = archivedRegionalTournaments.filter((item) => {
      if (regionalTierFilter !== 'ALL' && item.tier !== regionalTierFilter) return false;
      if (activeCountryPage !== 'ALL' && getArchiveCountryKey(item) !== activeCountryPage) return false;
      if (regionalSeasonFilter !== 'ALL' && item.splitLabel !== regionalSeasonFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.splitLabel} ${item.region} ${item.championName} ${item.runnerUpName} ${item.championRegion} ${item.runnerUpRegion}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...filtered].reverse();
  }, [
    archivedRegionalTournaments,
    regionalTierFilter,
    activeCountryPage,
    regionalSeasonFilter,
    regionalQuery,
  ]);

  const [selectedSeasonByScope, setSelectedSeasonByScope] = useState<
    Record<MplHistoryScope, number>
  >({
    mpl_id: 0,
    mpl_ph: 0,
    mpl_my: 0,
  });
  const [selectedMscYear, setSelectedMscYear] = useState<number>(0);
  const [selectedMSeriesEd, setSelectedMSeriesEd] = useState<number>(0);

  const activeMplScope: MplHistoryScope = isMplScope(historyScope) ? historyScope : 'mpl_id';
  const activeMplMeta = MPL_SCOPE_META[activeMplScope];
  const activeMplSeasonsDesc =
    activeMplScope === 'mpl_ph'
      ? phSeasonsDesc
      : activeMplScope === 'mpl_my'
        ? mySeasonsDesc
        : idSeasonsDesc;

  const currentSeason = useMemo(() => {
    const targetSeason = selectedSeasonByScope[activeMplScope];
    return (
      activeMplSeasonsDesc.find((s) => s.season === targetSeason) ?? activeMplSeasonsDesc[0] ?? null
    );
  }, [activeMplSeasonsDesc, activeMplScope, selectedSeasonByScope]);

  const currentMsc = useMemo(
    () => allMscDesc.find((e) => e.year === selectedMscYear) ?? allMscDesc[0] ?? null,
    [allMscDesc, selectedMscYear]
  );
  const currentMSeries = useMemo(
    () => allMSeriesDesc.find((e) => e.edition === selectedMSeriesEd) ?? allMSeriesDesc[0] ?? null,
    [allMSeriesDesc, selectedMSeriesEd]
  );

  const mplIndex = currentSeason
    ? activeMplSeasonsDesc.findIndex((s) => s.season === currentSeason.season)
    : -1;
  const mscIndex = currentMsc
    ? allMscDesc.findIndex((e) => e.year === currentMsc.year)
    : -1;
  const mseriesIndex = currentMSeries
    ? allMSeriesDesc.findIndex((e) => e.edition === currentMSeries.edition)
    : -1;

  const setActiveSeasonNum = (season: number) => {
    setSelectedSeasonByScope((prev) => ({ ...prev, [activeMplScope]: season }));
  };

  const stepPrev = () => {
    if (isMplScope(historyScope) && mplIndex >= 0 && mplIndex < activeMplSeasonsDesc.length - 1) {
      setActiveSeasonNum(activeMplSeasonsDesc[mplIndex + 1].season);
    } else if (historyScope === 'msc' && mscIndex >= 0 && mscIndex < allMscDesc.length - 1) {
      setSelectedMscYear(allMscDesc[mscIndex + 1].year);
    } else if (historyScope === 'mseries' && mseriesIndex >= 0 && mseriesIndex < allMSeriesDesc.length - 1) {
      setSelectedMSeriesEd(allMSeriesDesc[mseriesIndex + 1].edition);
    }
  };

  const stepNext = () => {
    if (isMplScope(historyScope) && mplIndex > 0) {
      setActiveSeasonNum(activeMplSeasonsDesc[mplIndex - 1].season);
    } else if (historyScope === 'msc' && mscIndex > 0) {
      setSelectedMscYear(allMscDesc[mscIndex - 1].year);
    } else if (historyScope === 'mseries' && mseriesIndex > 0) {
      setSelectedMSeriesEd(allMSeriesDesc[mseriesIndex - 1].edition);
    }
  };

  const hasPrev = isMplScope(historyScope)
    ? mplIndex >= 0 && mplIndex < activeMplSeasonsDesc.length - 1
    : historyScope === 'msc'
      ? mscIndex >= 0 && mscIndex < allMscDesc.length - 1
      : mseriesIndex >= 0 && mseriesIndex < allMSeriesDesc.length - 1;

  const hasNext = isMplScope(historyScope)
    ? mplIndex > 0
    : historyScope === 'msc'
      ? mscIndex > 0
      : mseriesIndex > 0;

  const hasGameCol = currentSeason ? currentSeason.regularSeason.some((r) => r.gameRecord) : false;
  const hasPtsCol = currentSeason ? currentSeason.regularSeason.some((r) => r.points) : false;
  const hasGdCol = currentSeason ? currentSeason.regularSeason.some((r) => r.gd) : false;

  const mplTop = useMemo(
    () => getMostTitles(activeMplSeasonsDesc.map((s) => s.champion)),
    [activeMplSeasonsDesc]
  );
  const mscTop = useMemo(
    () => getMostTitles(allMscDesc.filter((e) => !e.cancelled).map((e) => e.champion)),
    [allMscDesc]
  );
  const mseriesTop = useMemo(
    () => getMostTitles(allMSeriesDesc.map((e) => e.champion)),
    [allMSeriesDesc]
  );

  return (
    <div className="space-y-4" data-testid="history-view">
      {/* Compact Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
            <button
              type="button"
              data-testid="history-scope-mpl"
              onClick={() => setHistoryScope('mpl_id')}
              className={`rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'mpl_id' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              MPL ID ({idSeasonsDesc.length})
            </button>
            <button
              type="button"
              data-testid="history-scope-ph"
              onClick={() => setHistoryScope('mpl_ph')}
              className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'mpl_ph' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              <span className="text-[10px] font-bold text-[#38bdf8]">PH</span>
              <span>MPL PH ({phSeasonsDesc.length})</span>
            </button>
            <button
              type="button"
              data-testid="history-scope-my"
              onClick={() => setHistoryScope('mpl_my')}
              className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'mpl_my' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              <span className="text-[10px] font-bold text-[#f87171]">MY</span>
              <span>MPL MY ({mySeasonsDesc.length})</span>
            </button>
            <button
              type="button"
              data-testid="history-scope-msc"
              onClick={() => setHistoryScope('msc')}
              className={`rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'msc' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              MSC ({allMscDesc.length})
            </button>
            <button
              type="button"
              data-testid="history-scope-mseries"
              onClick={() => setHistoryScope('mseries')}
              className={`rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'mseries'
                  ? 'bg-[#252a33] text-white'
                  : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              M-Series ({allMSeriesDesc.length})
            </button>
            <button
              type="button"
              data-testid="history-scope-regional"
              onClick={() => setHistoryScope('regional')}
              className={`rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'regional'
                  ? 'bg-[#252a33] text-white'
                  : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              Regional &amp; Cup ({archivedRegionalTournaments.length})
            </button>
            <button
              type="button"
              data-testid="history-scope-nations"
              onClick={() => setHistoryScope('nations')}
              className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'nations'
                  ? 'bg-[#252a33] text-white'
                  : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5 text-[#38bdf8]" />
              <span>Antar Negara ({archivedNationsCups.length})</span>
            </button>
            <button
              type="button"
              data-testid="history-scope-records"
              onClick={() => setHistoryScope('team_records')}
              className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                historyScope === 'team_records'
                  ? 'bg-[#252a33] text-white'
                  : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-[#4ade80]" />
              <span>Kemenangan &amp; Badge</span>
            </button>
          </div>

          {(isMplScope(historyScope) || historyScope === 'msc' || historyScope === 'mseries') && (
            <div className="flex items-center gap-1 rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
              <button
                type="button"
                data-testid="history-mode-champions"
                onClick={() => setViewMode('champions')}
                className={`rounded-[3px] px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  viewMode === 'champions'
                    ? 'bg-[#252a33] text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                Daftar Pemenang
              </button>
              <button
                type="button"
                data-testid="history-mode-detail"
                onClick={() => setViewMode('detail')}
                className={`rounded-[3px] px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  viewMode === 'detail' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                Detail Edisi
              </button>
            </div>
          )}
        </div>

        {viewMode === 'detail' &&
          ((isMplScope(historyScope) && currentSeason) ||
            (historyScope === 'msc' && currentMsc) ||
            (historyScope === 'mseries' && currentMSeries)) && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={stepPrev}
                disabled={!hasPrev}
                aria-label="Edisi Sebelumnya"
                className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#3a3d42] bg-[#22252b] text-[#d1d5db] hover:bg-[#2c3038] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {isMplScope(historyScope) && currentSeason && (
                <select
                  aria-label={activeMplMeta.selectAria}
                  data-testid={activeMplMeta.selectTestId}
                  value={currentSeason.season}
                  onChange={(e) => setActiveSeasonNum(Number(e.target.value))}
                  className="h-7 rounded-[3px] border border-[#3a3d42] bg-[#141518] px-2.5 text-[12px] font-semibold text-white focus:border-[#70b0ff] focus:outline-none"
                >
                  {activeMplSeasonsDesc.map((s) => (
                    <option key={s.season} value={s.season}>
                      {activeMplMeta.shortTitle} S{s.season} ({s.year})
                    </option>
                  ))}
                </select>
              )}

              {historyScope === 'msc' && currentMsc && (
                <select
                  aria-label="Pilih Edisi MSC"
                  data-testid="history-select-msc"
                  value={currentMsc.year}
                  onChange={(e) => setSelectedMscYear(Number(e.target.value))}
                  className="h-7 rounded-[3px] border border-[#3a3d42] bg-[#141518] px-2.5 text-[12px] font-semibold text-white focus:border-[#70b0ff] focus:outline-none"
                >
                  {allMscDesc.map((ed) => (
                    <option key={ed.year} value={ed.year}>
                      MSC S{ed.year} — {ed.champion}
                    </option>
                  ))}
                </select>
              )}

              {historyScope === 'mseries' && currentMSeries && (
                <select
                  aria-label="Pilih Edisi M-Series"
                  data-testid="history-select-mseries"
                  value={currentMSeries.edition}
                  onChange={(e) => setSelectedMSeriesEd(Number(e.target.value))}
                  className="h-7 rounded-[3px] border border-[#3a3d42] bg-[#141518] px-2.5 text-[12px] font-semibold text-white focus:border-[#70b0ff] focus:outline-none"
                >
                  {allMSeriesDesc.map((ed) => (
                    <option key={ed.edition} value={ed.edition}>
                      {ed.code} ({ed.year}) — {ed.champion}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={stepNext}
                disabled={!hasNext}
                aria-label="Edisi Berikutnya"
                className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#3a3d42] bg-[#22252b] text-[#d1d5db] hover:bg-[#2c3038] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
      </div>

      {/* Scope: MPL ID / MPL PH / MPL MY */}
      {isMplScope(historyScope) &&
        (activeMplSeasonsDesc.length === 0 || !currentSeason ? (
          <EmptyHistoryState scopeLabel={activeMplMeta.fullTitle} />
        ) : viewMode === 'champions' ? (
          <div className="space-y-4">
            <ChampionsSummaryStrip
              totalCount={activeMplSeasonsDesc.length}
              unitLabel={activeMplMeta.unitLabel}
              latestTitle={`Season ${activeMplSeasonsDesc[0].season}`}
              latestChampion={activeMplSeasonsDesc[0].champion}
              latestScore={activeMplSeasonsDesc[0].grandFinalScore}
              topWinner={mplTop.team}
              topCount={mplTop.count}
            />

            <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
              <div className="flex items-center justify-between border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2">
                <span className="text-[13.5px] font-bold text-[#eceff4]">
                  Daftar Pemenang {activeMplMeta.fullTitle}
                </span>
                <span className="text-[11px] text-[#9ca3af]">Klik edisi untuk lihat klasemen &amp; bagan</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px]" data-testid={activeMplMeta.tableTestId}>
                  <thead>
                    <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                      <th className="px-3 py-2">Season &amp; Sistem</th>
                      <th className="px-3 py-2">Juara 1 (Champion)</th>
                      <th className="px-3 py-2 text-center">Skor GF</th>
                      <th className="px-3 py-2">Runner-Up (2nd)</th>
                      <th className="px-3 py-2">Juara 3 (3rd)</th>
                      <th className="px-3 py-2">#1 Regular Season</th>
                      <th className="px-3 py-2">Badge Prestasi</th>
                      <th className="px-3 py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeMplSeasonsDesc.map((s) => {
                      const regTop = s.regularSeason[0];
                      const isUnbeaten = isUnbeatenMatchRecord(regTop?.matchRecord);
                      const badges = s.badges ?? getHistoricalMplBadges(s);
                      return (
                        <tr
                          key={s.season}
                          className="border-b border-[#2b2e34] transition-colors last:border-b-0 hover:bg-[#21242a]"
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-bold text-white whitespace-nowrap">
                                {activeMplMeta.shortTitle} Season {s.season}
                              </span>
                              <span className="text-[10.5px] text-[#9ca3af] whitespace-nowrap">
                                {s.year} · {shortMplFormatLabel(s.format)}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Medal className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                              <HistoricalTeamLogo teamName={s.champion} size={20} />
                              <span className="font-bold text-white">{s.champion}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-flex rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-2 py-0.5 text-[11.5px] font-bold text-[#fbbf24] tabular-nums">
                              {s.grandFinalScore}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 text-[#e5e7eb] whitespace-nowrap">
                              <HistoricalTeamLogo teamName={s.runnerUp} size={18} />
                              <span>{s.runnerUp}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 text-[#cbd5e1] whitespace-nowrap">
                              <HistoricalTeamLogo teamName={s.thirdPlace} size={18} />
                              <span>{s.thirdPlace}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            {regTop ? (
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <HistoricalTeamLogo teamName={regTop.teamName} size={18} />
                                <span className="text-[#86efac]">{regTop.teamName}</span>
                                <span className="rounded-[2px] border border-[#2f452d] bg-[#162715] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#86efac] tabular-nums">
                                  {regTop.matchRecord}
                                </span>
                                {isUnbeaten && (
                                  <span className="rounded-[2px] border border-[#ca8a04] bg-[#2c2108] px-1.5 py-0.5 text-[10px] font-bold text-[#fde047]">
                                    Unbeaten
                                  </span>
                                )}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <BadgeChipList badges={badges} showTeamName />
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSeasonNum(s.season);
                                setViewMode('detail');
                              }}
                              className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1 text-[11.5px] font-semibold text-[#70b0ff] hover:border-[#70b0ff] hover:bg-[#24344d]"
                            >
                              Detail →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15.5px] font-bold text-white">
                    {activeMplMeta.fullTitle} Season {currentSeason.season} ({currentSeason.year})
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[#9ca3af]">
                    {currentSeason.dates} · {currentSeason.format}
                  </p>
                  <div className="mt-1.5">
                    <BadgeChipList
                      badges={currentSeason.badges ?? getHistoricalMplBadges(currentSeason)}
                      showTeamName
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[12px]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#fbbf24]">1st</span>
                    <HistoricalTeamLogo teamName={currentSeason.champion} size={18} />
                    <span className="font-bold text-white">{currentSeason.champion}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#d1d5db]">2nd</span>
                    <HistoricalTeamLogo teamName={currentSeason.runnerUp} size={17} />
                    <span className="text-[#e5e7eb]">{currentSeason.runnerUp}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#cd7f32]">3rd</span>
                    <HistoricalTeamLogo teamName={currentSeason.thirdPlace} size={17} />
                    <span className="text-[#d1d5db]">{currentSeason.thirdPlace}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[#2d3036] pt-2.5">
                <button
                  type="button"
                  onClick={() => setMplDetailTab('standings')}
                  className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                    mplDetailTab === 'standings'
                      ? 'bg-[#252a33] text-white'
                      : 'text-[#9ca3af] hover:text-white'
                  }`}
                >
                  Klasemen Regular
                </button>
                <button
                  type="button"
                  onClick={() => setMplDetailTab('playoffs')}
                  className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                    mplDetailTab === 'playoffs'
                      ? 'bg-[#252a33] text-white'
                      : 'text-[#9ca3af] hover:text-white'
                  }`}
                >
                  Playoffs ({currentSeason.grandFinalScore})
                </button>
              </div>
            </div>

            {mplDetailTab === 'playoffs' ? (
              currentSeason.bracket ? (
                <HistoricalPlayoffsBracket bracket={currentSeason.bracket} />
              ) : (
                <SeriesCardsGrid series={currentSeason.playoffSeries ?? []} />
              )
            ) : (
              <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#34373d] bg-[#1e2024] text-[12px] font-bold text-[#d8dce3]">
                        <th className="w-[40px] py-2 text-center">#</th>
                        <th className="py-2 pl-2 pr-2 text-left">Participant</th>
                        <th className="min-w-[60px] px-1.5 py-2 text-center">Match</th>
                        {hasGameCol && <th className="min-w-[60px] px-1.5 py-2 text-center">Game</th>}
                        {hasPtsCol && <th className="min-w-[44px] px-1.5 py-2 text-center">Pts</th>}
                        {hasGdCol && <th className="min-w-[46px] px-1.5 py-2 text-center">GD</th>}
                        <th className="min-w-[96px] px-2.5 py-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentSeason.regularSeason.map((row) => {
                        const rowBg = row.qualified
                          ? 'bg-[#172e13] border-b border-[#253e20]'
                          : 'bg-[#331515] border-b border-[#462020]';
                        const rankBadgeBg = row.qualified ? 'bg-[#188818]' : 'bg-[#991818]';

                        return (
                          <tr key={row.rank} className={`${rowBg} last:border-b-0`}>
                            <td className="px-1.5 py-1.5 text-center">
                              <span
                                className={`inline-flex h-[22px] w-[24px] items-center justify-center rounded-[2px] text-[12px] font-bold text-white tabular-nums ${rankBadgeBg}`}
                              >
                                {row.rank}
                              </span>
                            </td>
                            <td className="py-1.5 pl-2 pr-2">
                              <div className="flex items-center gap-2">
                                <HistoricalTeamLogo teamName={row.teamName} size={20} />
                                <span className="whitespace-nowrap text-[13px] text-[#70b0ff]">
                                  {row.teamName}
                                </span>
                              </div>
                            </td>
                            <td className="px-1.5 py-1.5 text-center text-[13px] text-[#e5e7eb] tabular-nums whitespace-nowrap">
                              {row.matchRecord}
                            </td>
                            {hasGameCol && (
                              <td className="px-1.5 py-1.5 text-center text-[13px] text-[#e5e7eb] tabular-nums whitespace-nowrap">
                                {row.gameRecord ?? '—'}
                              </td>
                            )}
                            {hasPtsCol && (
                              <td className="px-1.5 py-1.5 text-center text-[13px] font-bold text-white tabular-nums">
                                {row.points ?? '—'}
                              </td>
                            )}
                            {hasGdCol && (
                              <td className="px-1.5 py-1.5 text-center text-[13px] text-[#e5e7eb] tabular-nums">
                                {row.gd ?? '—'}
                              </td>
                            )}
                            <td className="px-2.5 py-1.5 text-center text-[12px] whitespace-nowrap">
                              {row.qualified ? (
                                <span className="text-[#86efac]">Playoffs</span>
                              ) : (
                                <span className="text-[#fca5a5]">Eliminated</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ))}

      {/* Scope: MSC */}
      {historyScope === 'msc' &&
        (allMscDesc.length === 0 || !currentMsc ? (
          <EmptyHistoryState scopeLabel="MSC" />
        ) : viewMode === 'champions' ? (
          <div className="space-y-4">
            <ChampionsSummaryStrip
              totalCount={allMscDesc.length}
              unitLabel="Edisi MSC"
              latestTitle={`MSC S${allMscDesc[0].year}`}
              latestChampion={allMscDesc[0].champion}
              latestScore={allMscDesc[0].grandFinalScore}
              topWinner={mscTop.team}
              topCount={mscTop.count}
            />

            <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
              <div className="flex items-center justify-between border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2">
                <span className="text-[13.5px] font-bold text-[#eceff4]">
                  Daftar Pemenang MSC (Esports World Cup)
                </span>
                <span className="text-[11px] text-[#9ca3af]">Klik edisi untuk lihat grup &amp; knockout</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px]" data-testid="winners-table-msc">
                  <thead>
                    <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                      <th className="px-3 py-2">Edisi &amp; Format</th>
                      <th className="px-3 py-2">Juara 1 (Champion)</th>
                      <th className="px-3 py-2 text-center">Skor GF</th>
                      <th className="px-3 py-2">Runner-Up (2nd)</th>
                      <th className="px-3 py-2">Juara 3 (3rd)</th>
                      <th className="px-3 py-2">Badge Prestasi</th>
                      <th className="px-3 py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allMscDesc.map((ed) => {
                      const fmtShort = ed.formatCode
                        ? getIntlFormatMeta(ed.formatCode).shortLabel
                        : ed.format;
                      return (
                        <tr
                          key={ed.year}
                          className="border-b border-[#2b2e34] transition-colors last:border-b-0 hover:bg-[#21242a]"
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-bold text-white tabular-nums">MSC S{ed.year}</span>
                              <span className="text-[10.5px] text-[#9ca3af] whitespace-nowrap">
                                Musim {ed.year} · {fmtShort}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Medal className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                              <HistoricalTeamLogo teamName={ed.champion} size={20} />
                              <span className="font-bold text-white">{ed.champion}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-flex rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-2 py-0.5 text-[11.5px] font-bold text-[#fbbf24] tabular-nums">
                              {ed.grandFinalScore}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 text-[#e5e7eb] whitespace-nowrap">
                              <HistoricalTeamLogo teamName={ed.runnerUp} size={18} />
                              <span>{ed.runnerUp}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            {ed.thirdPlace && ed.thirdPlace !== '—' && !ed.thirdPlace.includes(' / ') ? (
                              <div className="flex items-center gap-2 text-[#cbd5e1] whitespace-nowrap">
                                <HistoricalTeamLogo teamName={ed.thirdPlace} size={18} />
                                <span>{ed.thirdPlace}</span>
                              </div>
                            ) : (
                              <span className="text-[#cbd5e1] whitespace-nowrap">{ed.thirdPlace}</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <BadgeChipList badges={ed.badges ?? []} />
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMscYear(ed.year);
                                setViewMode('detail');
                              }}
                              className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1 text-[11.5px] font-semibold text-[#70b0ff] hover:border-[#70b0ff] hover:bg-[#24344d]"
                            >
                              Detail →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15.5px] font-bold text-white">{currentMsc.title}</h3>
                  <p className="mt-0.5 text-[11.5px] text-[#9ca3af]">
                    {currentMsc.host} · {currentMsc.dates} · {currentMsc.format}
                  </p>
                  <div className="mt-1.5">
                    <BadgeChipList badges={currentMsc.badges ?? []} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[12px]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#fbbf24]">1st</span>
                    <HistoricalTeamLogo teamName={currentMsc.champion} size={18} />
                    <span className="font-bold text-white">{currentMsc.champion}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#d1d5db]">2nd</span>
                    <HistoricalTeamLogo teamName={currentMsc.runnerUp} size={17} />
                    <span className="text-[#e5e7eb]">{currentMsc.runnerUp}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#cd7f32]">3rd</span>
                    <span className="text-[#d1d5db]">{currentMsc.thirdPlace}</span>
                  </div>
                </div>
              </div>

              {currentMsc.groupSummary && currentMsc.groupSummary.length > 0 && (
                <div className="mt-3 flex items-center gap-1 border-t border-[#2d3036] pt-2.5">
                  <button
                    type="button"
                    onClick={() => setMscDetailTab('playoffs')}
                    className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                      mscDetailTab === 'playoffs'
                        ? 'bg-[#252a33] text-white'
                        : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    Playoffs ({currentMsc.grandFinalScore})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMscDetailTab('groups')}
                    className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                      mscDetailTab === 'groups'
                        ? 'bg-[#252a33] text-white'
                        : 'text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    Ringkasan Grup
                  </button>
                </div>
              )}
            </div>

            {mscDetailTab === 'groups' && currentMsc.groupSummary ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {currentMsc.groupSummary.map((grp) => (
                  <div key={grp.group} className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
                    <div className="border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2 text-[13px] font-bold text-[#eceff4]">
                      {grp.group}
                    </div>
                    <table className="w-full border-collapse text-left text-[12.5px]">
                      <tbody>
                        {grp.teams.map((row) => (
                          <tr
                            key={row.team}
                            className={`border-b last:border-b-0 ${
                              row.qualified
                                ? 'border-[#253e20] bg-[#172e13]'
                                : 'border-[#462020] bg-[#331515]'
                            }`}
                          >
                            <td className="w-9 px-2 py-1.5 text-center font-bold text-white tabular-nums">
                              #{row.rank}
                            </td>
                            <td className="px-2 py-1.5">
                              <div className="flex items-center gap-2">
                                <HistoricalTeamLogo teamName={row.team} size={18} />
                                <span className="font-medium text-white">{row.team}</span>
                              </div>
                            </td>
                            <td className="px-3 py-1.5 text-right font-semibold text-white tabular-nums">
                              {row.record}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            ) : (
              <SeriesCardsGrid series={currentMsc.playoffSeries} />
            )}
          </div>
        ))}

      {/* Scope: M-Series */}
      {historyScope === 'mseries' &&
        (allMSeriesDesc.length === 0 || !currentMSeries ? (
          <EmptyHistoryState scopeLabel="M-Series World Championship" />
        ) : viewMode === 'champions' ? (
          <div className="space-y-4">
            <ChampionsSummaryStrip
              totalCount={allMSeriesDesc.length}
              unitLabel="Edisi World Championship"
              latestTitle={`${allMSeriesDesc[0].code} World`}
              latestChampion={allMSeriesDesc[0].champion}
              latestScore={allMSeriesDesc[0].grandFinalScore}
              topWinner={mseriesTop.team}
              topCount={mseriesTop.count}
            />

            <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
              <div className="flex items-center justify-between border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2">
                <span className="text-[13.5px] font-bold text-[#eceff4]">
                  Daftar Pemenang M-Series World Championship
                </span>
                <span className="text-[11px] text-[#9ca3af]">Klik edisi untuk lihat stage &amp; knockout</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px]" data-testid="winners-table-mseries">
                  <thead>
                    <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                      <th className="px-3 py-2">Edisi &amp; Format</th>
                      <th className="px-3 py-2">Juara 1 (World Champion)</th>
                      <th className="px-3 py-2 text-center">Skor GF</th>
                      <th className="px-3 py-2">Runner-Up (2nd)</th>
                      <th className="px-3 py-2">Juara 3 (3rd)</th>
                      <th className="px-3 py-2">Badge Prestasi</th>
                      <th className="px-3 py-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allMSeriesDesc.map((ed) => {
                      const fmtShort = ed.formatCode
                        ? getIntlFormatMeta(ed.formatCode).shortLabel
                        : ed.format;
                      return (
                        <tr
                          key={ed.edition}
                          className="border-b border-[#2b2e34] transition-colors last:border-b-0 hover:bg-[#21242a]"
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-bold text-white whitespace-nowrap">
                                {ed.code} World
                              </span>
                              <span className="text-[10.5px] text-[#9ca3af] whitespace-nowrap">
                                {ed.year} · {fmtShort}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Medal className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                              <HistoricalTeamLogo teamName={ed.champion} size={20} />
                              <span className="font-bold text-white">{ed.champion}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-flex rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-2 py-0.5 text-[11.5px] font-bold text-[#fbbf24] tabular-nums">
                              {ed.grandFinalScore}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 text-[#e5e7eb] whitespace-nowrap">
                              <HistoricalTeamLogo teamName={ed.runnerUp} size={18} />
                              <span>{ed.runnerUp}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 text-[#cbd5e1] whitespace-nowrap">
                              <HistoricalTeamLogo teamName={ed.thirdPlace} size={18} />
                              <span>{ed.thirdPlace}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <BadgeChipList badges={ed.badges ?? []} />
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMSeriesEd(ed.edition);
                                setViewMode('detail');
                              }}
                              className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1 text-[11.5px] font-semibold text-[#70b0ff] hover:border-[#70b0ff] hover:bg-[#24344d]"
                            >
                              Detail →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15.5px] font-bold text-white">
                    {currentMSeries.code} World Championship ({currentMSeries.year})
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[#9ca3af]">
                    {currentMSeries.host} · {currentMSeries.dates} · {currentMSeries.format}
                  </p>
                  <div className="mt-1.5">
                    <BadgeChipList badges={currentMSeries.badges ?? []} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[12px]">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#fbbf24]">1st</span>
                    <HistoricalTeamLogo teamName={currentMSeries.champion} size={18} />
                    <span className="font-bold text-white">{currentMSeries.champion}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#d1d5db]">2nd</span>
                    <HistoricalTeamLogo teamName={currentMSeries.runnerUp} size={17} />
                    <span className="text-[#e5e7eb]">{currentMSeries.runnerUp}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-[#cd7f32]">3rd</span>
                    <HistoricalTeamLogo teamName={currentMSeries.thirdPlace} size={17} />
                    <span className="text-[#d1d5db]">{currentMSeries.thirdPlace}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1 border-t border-[#2d3036] pt-2.5">
                <button
                  type="button"
                  onClick={() => setMseriesDetailTab('playoffs')}
                  className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                    mseriesDetailTab === 'playoffs'
                      ? 'bg-[#252a33] text-white'
                      : 'text-[#9ca3af] hover:text-white'
                  }`}
                >
                  Playoffs ({currentMSeries.grandFinalScore})
                </button>
                <button
                  type="button"
                  onClick={() => setMseriesDetailTab('standings')}
                  className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                    mseriesDetailTab === 'standings'
                      ? 'bg-[#252a33] text-white'
                      : 'text-[#9ca3af] hover:text-white'
                  }`}
                >
                  Klasemen Stage 1
                </button>
              </div>
            </div>

            {mseriesDetailTab === 'standings' ? (
              <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <tbody>
                    {currentMSeries.stageStandings.map((row) => {
                      const isQual = row.status === 'Knockout';
                      return (
                        <tr
                          key={`${row.rank}-${row.team}`}
                          className={`border-b last:border-b-0 ${
                            isQual ? 'border-[#253e20] bg-[#172e13]' : 'border-[#462020] bg-[#331515]'
                          }`}
                        >
                          <td className="w-14 px-2 py-1.5 text-center font-bold text-white tabular-nums">
                            {row.rank}
                          </td>
                          <td className="px-2 py-1.5">
                            <div className="flex items-center gap-2">
                              <HistoricalTeamLogo teamName={row.team} size={18} />
                              <span className="text-[#e5e7eb]">{row.team}</span>
                            </div>
                          </td>
                          <td className="px-3 py-1.5 text-right font-semibold text-white tabular-nums">
                            {row.record}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <SeriesCardsGrid series={currentMSeries.playoffSeries} />
            )}
          </div>
        ))}

      {/* Scope: Regional Pro Leagues & A/B-Tier Cups (Country Pages + Bracket Modal) */}
      {historyScope === 'regional' &&
        (archivedRegionalTournaments.length === 0 ? (
          <EmptyHistoryState scopeLabel="Liga Regional & Turnamen Tier A/B" />
        ) : (
          <div className="space-y-3">
            {/* Country Page Navigator Header */}
            <div className="space-y-2.5 rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[13.5px] font-bold text-[#eceff4]">
                    Arsip Juara Regional &amp; Cup — Halaman Negara
                  </h3>
                  <p className="text-[11.5px] text-[#9ca3af]">
                    Halaman: <strong className="text-white">{getCountryPageLabel(activeCountryPage)}</strong> · Menampilkan{' '}
                    <strong className="text-[#e5e7eb]">{regionalDesc.length}</strong> dari {archivedRegionalTournaments.length} turnamen.
                  </p>
                </div>

                {/* Prev / Next Country Page Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Halaman negara sebelumnya"
                    data-testid="history-country-prev"
                    disabled={activeCountryPageIdx <= 0}
                    onClick={() =>
                      setRegionalCountryPage(regionalCountryKeysList[Math.max(0, activeCountryPageIdx - 1)])
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#3a3d42] bg-[#22252b] text-[#d1d5db] hover:bg-[#2c3038] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="min-w-[68px] text-center font-mono text-[11px] text-[#cbd5e1] tabular-nums">
                    Hal {activeCountryPageIdx + 1} / {regionalCountryKeysList.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Halaman negara berikutnya"
                    data-testid="history-country-next"
                    disabled={activeCountryPageIdx >= regionalCountryKeysList.length - 1}
                    onClick={() =>
                      setRegionalCountryPage(
                        regionalCountryKeysList[
                          Math.min(regionalCountryKeysList.length - 1, activeCountryPageIdx + 1)
                        ]
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-[3px] border border-[#3a3d42] bg-[#22252b] text-[#d1d5db] hover:bg-[#2c3038] disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Country Page Tabs */}
              <div
                className="flex flex-wrap items-center gap-1 border-t border-[#2d3036] pt-2.5"
                data-testid="history-regional-country-pages"
              >
                <button
                  type="button"
                  data-testid="history-country-page-ALL"
                  onClick={() => setRegionalCountryPage('ALL')}
                  className={`rounded-[3px] border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    activeCountryPage === 'ALL'
                      ? 'border-[#3b82f6] bg-[#1b2d45] text-white'
                      : 'border-[#32363d] bg-[#141518] text-[#9ca3af] hover:text-white'
                  }`}
                >
                  Semua ({archivedRegionalTournaments.length})
                </button>
                {regionalCountryPages.map(([countryKey, count]) => (
                  <button
                    key={countryKey}
                    type="button"
                    data-testid={`history-country-page-${countryKey}`}
                    onClick={() => setRegionalCountryPage(countryKey)}
                    className={`rounded-[3px] border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      activeCountryPage === countryKey
                        ? 'border-[#3b82f6] bg-[#1b2d45] text-white'
                        : 'border-[#32363d] bg-[#141518] text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    {countryKey === 'CROSS' ? 'CROSS' : countryKey}{' '}
                    <span className="font-mono text-[10px] opacity-75">({count})</span>
                  </button>
                ))}
              </div>

              {/* Secondary Filters */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[#2d3036] pt-2.5">
                <div className="flex items-center gap-1 rounded-[3px] border border-[#32363d] bg-[#141518] p-0.5">
                  {(['ALL', 'A', 'B'] as const).map((tierOpt) => (
                    <button
                      key={tierOpt}
                      type="button"
                      data-testid={`history-regional-tier-${tierOpt}`}
                      onClick={() => setRegionalTierFilter(tierOpt)}
                      className={`rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        regionalTierFilter === tierOpt
                          ? 'bg-[#252a33] text-white'
                          : 'text-[#9ca3af] hover:text-white'
                      }`}
                    >
                      {tierOpt === 'ALL' ? 'Semua Tier' : `${tierOpt}-Tier`}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Filter musim turnamen regional"
                  data-testid="history-regional-season-filter"
                  value={regionalSeasonFilter}
                  onChange={(e) => setRegionalSeasonFilter(e.target.value)}
                  className="rounded-[3px] border border-[#32363d] bg-[#141518] px-2.5 py-1.5 text-[11.5px] text-[#e5e7eb] focus:border-[#70b0ff] focus:outline-none"
                >
                  <option value="ALL">Semua Musim / Periode</option>
                  {regionalSeasonOptions.map((lbl) => (
                    <option key={lbl} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={regionalQuery}
                  onChange={(e) => setRegionalQuery(e.target.value)}
                  data-testid="history-regional-search"
                  placeholder="Cari turnamen / juara..."
                  className="min-w-[170px] flex-1 rounded-[3px] border border-[#32363d] bg-[#141518] px-2.5 py-1.5 text-[11.5px] text-white placeholder-[#6b7280] focus:border-[#70b0ff] focus:outline-none"
                />
              </div>
            </div>

            {regionalDesc.length === 0 ? (
              <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-8 text-center text-[12.5px] text-[#9ca3af]">
                Tidak ada turnamen yang cocok dengan filter negara/musim yang dipilih.
              </div>
            ) : (
              <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
                <div className="flex items-center justify-between border-b border-[#34373d] bg-[#23262c] px-3.5 py-2">
                  <span className="text-[12.5px] font-bold text-[#eceff4]">
                    {getCountryPageLabel(activeCountryPage)}
                  </span>
                  <span className="font-mono text-[11px] text-[#9ca3af]">
                    {regionalDesc.length} turnamen
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table
                    className="w-full border-collapse text-left text-[12.5px]"
                    data-testid="winners-table-regional"
                  >
                    <thead>
                      <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                        <th className="px-3 py-2">Turnamen</th>
                        <th className="px-3 py-2 text-center">Tier / Asal</th>
                        <th className="px-3 py-2">Periode</th>
                        <th className="px-3 py-2">Juara 1 (Champion)</th>
                        <th className="px-3 py-2 text-center">Skor Final</th>
                        <th className="px-3 py-2">Runner-Up (2nd)</th>
                        <th className="px-3 py-2">Badge</th>
                        <th className="px-3 py-2 text-right">Bracket</th>
                      </tr>
                    </thead>
                    <tbody>
                      {regionalDesc.map((item) => {
                        const countryKey = getArchiveCountryKey(item);
                        return (
                          <tr
                            key={item.id}
                            className="border-b border-[#2b2e34] transition-colors last:border-b-0 hover:bg-[#21242a]"
                          >
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <div className="font-bold text-white">{item.name}</div>
                              {item.bracketFormat && (
                                <div className="mt-0.5 text-[10.5px] font-normal text-[#9ca3af]">
                                  {getRegionalBracketFormatLabel(item.bracketFormat)}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex rounded-[2px] border px-1.5 py-0.5 font-mono text-[10.5px] font-bold ${
                                  item.tier === 'A'
                                    ? 'border-[#2c4a6e] bg-[#162233] text-[#70b0ff]'
                                    : 'border-[#2d4035] bg-[#15221b] text-[#4ade80]'
                                }`}
                              >
                                {item.tier}-Tier
                              </span>
                              <span className="ml-1 font-mono text-[10px] text-[#9ca3af]">
                                {countryKey}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-[11.5px] text-[#9ca3af] whitespace-nowrap">
                              {item.splitLabel}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <Medal className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                                <IntlTeamBadge
                                  team={{
                                    id: item.championLogoId,
                                    name: item.championName,
                                    shortName: item.championShortName,
                                    region: item.championRegion,
                                    color: item.championColor,
                                  }}
                                  size={18}
                                />
                                <span className="font-bold text-white">{item.championName}</span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-center whitespace-nowrap">
                              <span className="inline-flex rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-2 py-0.5 text-[11.5px] font-bold text-[#fbbf24] tabular-nums">
                                {item.finalScore}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2 text-[#e5e7eb] whitespace-nowrap">
                                <IntlTeamBadge
                                  team={{
                                    id: item.runnerUpLogoId,
                                    name: item.runnerUpName,
                                    shortName: item.runnerUpShortName,
                                    region: item.runnerUpRegion,
                                    color: item.runnerUpColor,
                                  }}
                                  size={18}
                                />
                                <span>{item.runnerUpName}</span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <BadgeChipList badges={item.badges ?? []} />
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {onEditExternalTournament && !isExcludedFromExtraCalendar(item.name, item.id) && (
                                  <button
                                    type="button"
                                    data-testid={`history-regional-edit-btn-${item.id}`}
                                    aria-label={`Edit ${item.name}`}
                                    onClick={() => onEditExternalTournament(item)}
                                    className="inline-flex items-center gap-1 rounded-[3px] border border-[#0369a1]/80 bg-[#0f1f2b] px-2 py-1 text-[11px] font-semibold text-[#7dd3fc] hover:border-[#38bdf8] hover:text-white"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    <span>Edit</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  data-testid={`history-regional-bracket-btn-${item.id}`}
                                  onClick={() => setBracketModalEntry(item)}
                                  className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1 text-[11px] font-semibold text-[#70b0ff] hover:border-[#70b0ff] hover:bg-[#1e2e44]"
                                >
                                  Lihat Bracket
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Regional / Cup Bracket Modal */}
            {bracketModalEntry && (() => {
              const matches = buildRegionalArchiveBracket(bracketModalEntry);
              const isMultiRoundCup = Boolean(bracketModalEntry.bracketFormat) || matches.length > 3;
              const inferredCupFormat: ExtendedBracketFormat =
                bracketModalEntry.bracketFormat ??
                (matches.length >= 10
                  ? 'se10_playin'
                  : matches.length === 9
                    ? 'se9_playin'
                    : matches.length === 8
                      ? 'se8_full'
                      : matches.length === 7
                        ? 'se7_bye'
                        : matches.length === 6
                          ? 'hybrid6_bye'
                          : 'se5_playin');
              const isWideFormat =
                inferredCupFormat === 'double_elim_6' ||
                inferredCupFormat === 'gauntlet_top6' ||
                inferredCupFormat === 'se9_playin' ||
                inferredCupFormat === 'se10_playin';
              const cupEntries: Record<string, ClubCupBracketEntry> = {};
              if (isMultiRoundCup) {
                for (const m of matches) {
                  const rawId =
                    m.stage === 'GF'
                      ? 'grand_final'
                      : m.stage === 'SF1'
                        ? 'sf1'
                        : m.stage === 'SF2'
                          ? 'sf2'
                          : m.stage.toLowerCase();
                  const maxScore = Math.max(m.score1, m.score2);
                  const bestOf: 3 | 5 | 7 =
                    rawId === 'grand_final'
                      ? maxScore >= 4
                        ? 7
                        : maxScore === 3
                          ? 5
                          : 3
                      : 3;
                  cupEntries[rawId] = {
                    id: rawId,
                    roundLabel: m.label,
                    bestOf,
                    topName: m.team1Name,
                    topLogoId: m.team1LogoId,
                    topColor: m.team1Color,
                    topRegion: m.team1Region,
                    topShortName: m.team1ShortName,
                    bottomName: m.team2Name,
                    bottomLogoId: m.team2LogoId,
                    bottomColor: m.team2Color,
                    bottomRegion: m.team2Region,
                    bottomShortName: m.team2ShortName,
                    topPlaceholder: 'TBD',
                    bottomPlaceholder: 'TBD',
                    topScore: m.score1,
                    bottomScore: m.score2,
                    topWon: m.winner === 1,
                    bottomWon: m.winner === 2,
                  };
                }
              }
              const sf1 = matches.find((m) => m.stage === 'SF1') ?? matches[0];
              const sf2 = matches.find((m) => m.stage === 'SF2') ?? matches[1];
              const gf = matches.find((m) => m.stage === 'GF') ?? matches[2];
              const renderMiniCard = (m: typeof sf1) => (
                <div className="w-[228px] rounded-[3px] border border-[#3f434a] bg-[#1e2025]">
                  <div className="border-b border-[#33373d] bg-[#25282e] px-2.5 py-1 text-[10.5px] font-semibold text-[#cbd5e1]">
                    {m.label}
                  </div>
                  <div className="flex h-[30px] items-center justify-between border-b border-[#33373d]">
                    <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                      <IntlTeamBadge
                        team={{
                          id: m.team1LogoId,
                          name: m.team1Name,
                          shortName: m.team1ShortName,
                          region: m.team1Region,
                          color: m.team1Color,
                        }}
                        size={17}
                      />
                      <span
                        className={`truncate text-[12px] ${
                          m.winner === 1 ? 'font-bold text-white' : 'text-[#9ca3af]'
                        }`}
                      >
                        {m.team1Name}
                      </span>
                    </div>
                    <div
                      className={`flex h-full w-[30px] items-center justify-center border-l border-[#33373d] font-mono text-[12px] tabular-nums ${
                        m.winner === 1 ? 'bg-[#172e13] font-bold text-[#86efac]' : 'text-[#9ca3af]'
                      }`}
                    >
                      {m.score1}
                    </div>
                  </div>
                  <div className="flex h-[30px] items-center justify-between">
                    <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                      <IntlTeamBadge
                        team={{
                          id: m.team2LogoId,
                          name: m.team2Name,
                          shortName: m.team2ShortName,
                          region: m.team2Region,
                          color: m.team2Color,
                        }}
                        size={17}
                      />
                      <span
                        className={`truncate text-[12px] ${
                          m.winner === 2 ? 'font-bold text-white' : 'text-[#9ca3af]'
                        }`}
                      >
                        {m.team2Name}
                      </span>
                    </div>
                    <div
                      className={`flex h-full w-[30px] items-center justify-center border-l border-[#33373d] font-mono text-[12px] tabular-nums ${
                        m.winner === 2 ? 'bg-[#172e13] font-bold text-[#86efac]' : 'text-[#9ca3af]'
                      }`}
                    >
                      {m.score2}
                    </div>
                  </div>
                </div>
              );

              return (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="regional-bracket-modal-title"
                  data-testid="history-regional-bracket-modal"
                >
                  <div
                    className={`w-full rounded-[5px] border border-[#3f434a] bg-[#1a1c20] shadow-2xl ${
                      isWideFormat
                        ? 'max-w-[1390px]'
                        : isMultiRoundCup
                          ? 'max-w-[920px]'
                          : 'max-w-[640px]'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#2d3036] bg-[#141518] px-4 py-3">
                      <div>
                        <h4
                          id="regional-bracket-modal-title"
                          className="text-[14px] font-bold text-white"
                        >
                          {bracketModalEntry.name} — Bracket Knockout
                        </h4>
                        <div className="mt-0.5 text-[11px] text-[#9ca3af]">
                          {bracketModalEntry.tier}-Tier · {getCountryPageLabel(getArchiveCountryKey(bracketModalEntry))} · {bracketModalEntry.splitLabel}
                          {bracketModalEntry.bracketFormat
                            ? ` · ${getRegionalBracketFormatLabel(bracketModalEntry.bracketFormat)}`
                            : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {onEditExternalTournament &&
                          !isExcludedFromExtraCalendar(bracketModalEntry.name, bracketModalEntry.id) && (
                            <button
                              type="button"
                              data-testid="history-regional-modal-edit-btn"
                              onClick={() => {
                                const entry = bracketModalEntry;
                                setBracketModalEntry(null);
                                onEditExternalTournament(entry);
                              }}
                              className="inline-flex items-center gap-1 rounded-[3px] border border-[#0369a1] bg-[#0f1f2b] px-2.5 py-1 text-[11px] font-semibold text-[#7dd3fc] hover:border-[#38bdf8] hover:text-white"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit / Isi Hasil</span>
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setBracketModalEntry(null)}
                          aria-label="Tutup bracket"
                          data-testid="history-regional-bracket-close"
                          className="rounded p-1 text-[#9ca3af] hover:bg-[#2a2d34] hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4 p-4">
                      {/* Champion strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-[#6b4f18] bg-[#211b0e] px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Trophy className="h-4 w-4 text-[#fbbf24]" />
                          <span className="text-[11px] font-semibold uppercase text-[#fbbf24]">
                            Juara
                          </span>
                          <IntlTeamBadge
                            team={{
                              id: bracketModalEntry.championLogoId,
                              name: bracketModalEntry.championName,
                              shortName: bracketModalEntry.championShortName,
                              region: bracketModalEntry.championRegion,
                              color: bracketModalEntry.championColor,
                            }}
                            size={18}
                          />
                          <span className="text-[13px] font-bold text-white">
                            {bracketModalEntry.championName}
                          </span>
                        </div>
                        <span className="font-mono text-[12px] font-bold text-[#fbbf24] tabular-nums">
                          GF {bracketModalEntry.finalScore}
                        </span>
                      </div>

                      {/* Knockout Bracket Flow */}
                      {isMultiRoundCup ? (
                        <ClubCupBracket
                          format={inferredCupFormat}
                          entries={cupEntries}
                          readOnly
                          useIntlBadge
                          testIdPrefix="history-cup"
                        />
                      ) : (
                        <div className="overflow-x-auto rounded-[4px] border border-[#2d3036] bg-[#141518] p-4">
                          <div className="relative mx-auto flex h-[176px] w-[520px] items-center justify-between">
                            <svg
                              className="pointer-events-none absolute inset-0 h-full w-full"
                              viewBox="0 0 520 176"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path d="M 228 42 H 260 V 74 H 292" stroke="#8a909a" strokeWidth="1.5" />
                              <path d="M 228 134 H 260 V 104 H 292" stroke="#8a909a" strokeWidth="1.5" />
                            </svg>
                            <div className="flex h-full flex-col justify-between py-2">
                              {sf1 && renderMiniCard(sf1)}
                              {sf2 && renderMiniCard(sf2)}
                            </div>
                            <div className="flex flex-col items-center">
                              {gf && renderMiniCard(gf)}
                            </div>
                          </div>
                        </div>
                      )}

                      {bracketModalEntry.badges && bracketModalEntry.badges.length > 0 && (
                        <div className="flex items-center justify-between border-t border-[#2d3036] pt-3">
                          <span className="text-[11.5px] font-semibold text-[#cbd5e1]">
                            Badge Edisi:
                          </span>
                          <BadgeChipList badges={bracketModalEntry.badges} showTeamName />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        ))}

      {/* Scope: Nations Cup (Antar Negara) */}
      {historyScope === 'nations' &&
        (archivedNationsCups.length === 0 ? (
          <EmptyHistoryState scopeLabel="Turnamen Antar Negara (ASEAN Cup)" />
        ) : (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
              <div className="flex items-center justify-between border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2">
                <span className="text-[13.5px] font-bold text-[#eceff4]">
                  Arsip Pemenang Turnamen Antar Negara ({archivedNationsCups.length} Edisi)
                </span>
                <span className="text-[11px] text-[#9ca3af]">
                  Fokus Saat Ini: ASEAN Cup (9 Negara Asia Tenggara)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table
                  className="w-full border-collapse text-left text-[12.5px]"
                  data-testid="winners-table-nations"
                >
                  <thead>
                    <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                      <th className="px-3 py-2">Turnamen &amp; Edisi</th>
                      <th className="px-3 py-2">Juara 1 (Negara)</th>
                      <th className="px-3 py-2 text-center">Skor GF</th>
                      <th className="px-3 py-2">Runner-Up</th>
                      <th className="px-3 py-2">Juara 3</th>
                      <th className="px-3 py-2">Badge Prestasi</th>
                      <th className="px-3 py-2 text-right">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...archivedNationsCups].reverse().map((ed) => {
                      const champInfo = NATIONS_COUNTRY_INFO[ed.championCountryCode];
                      const ruInfo = NATIONS_COUNTRY_INFO[ed.runnerUpCountryCode];
                      const isExpanded = selectedNationsId === ed.id;
                      return (
                        <tr
                          key={ed.id}
                          className="border-b border-[#2b2e34] transition-colors last:border-b-0 hover:bg-[#21242a]"
                        >
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-white whitespace-nowrap">
                              {ed.tournamentName}
                            </div>
                            <div className="text-[10.5px] text-[#9ca3af]">{ed.editionLabel}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Medal className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
                              <IntlTeamBadge
                                team={{
                                  id: `nat_${ed.championCountryCode.toLowerCase()}`,
                                  name: ed.championName,
                                  shortName: ed.championCountryCode,
                                  region: ed.championCountryCode,
                                  color: champInfo?.color ?? '#fbbf24',
                                }}
                                size={18}
                              />
                              <span className="font-bold text-white">{ed.championName}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            <span className="inline-flex rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-2 py-0.5 text-[11.5px] font-bold text-[#fbbf24] tabular-nums">
                              {ed.grandFinalScore}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2 text-[#e5e7eb] whitespace-nowrap">
                              <IntlTeamBadge
                                team={{
                                  id: `nat_${ed.runnerUpCountryCode.toLowerCase()}`,
                                  name: ed.runnerUpName,
                                  shortName: ed.runnerUpCountryCode,
                                  region: ed.runnerUpCountryCode,
                                  color: ruInfo?.color ?? '#94a3b8',
                                }}
                                size={18}
                              />
                              <span>{ed.runnerUpName}</span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-[#cbd5e1] whitespace-nowrap">
                            {ed.thirdPlaceName}
                          </td>
                          <td className="px-3 py-2.5">
                            <BadgeChipList badges={ed.badges} />
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedNationsId(isExpanded ? null : ed.id)
                              }
                              className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1 text-[11.5px] font-semibold text-[#70b0ff] hover:border-[#70b0ff]"
                            >
                              {isExpanded ? 'Tutup' : 'Detail →'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedNationsId && (() => {
              const ed = archivedNationsCups.find((x) => x.id === selectedNationsId);
              if (!ed) return null;
              return (
                <div className="space-y-3 rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2d3036] pb-2">
                    <div>
                      <h4 className="text-[14px] font-bold text-white">
                        {ed.tournamentName} · {ed.editionLabel}
                      </h4>
                      <div className="mt-1">
                        <BadgeChipList badges={ed.badges} showTeamName />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNationsId(null)}
                      className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1 text-[11.5px] text-[#d1d5db] hover:text-white"
                    >
                      Tutup Detail
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {ed.groupSummary.map((grp) => (
                      <div
                        key={grp.group}
                        className="overflow-hidden rounded-[3px] border border-[#2d3036] bg-[#141518]"
                      >
                        <div className="border-b border-[#2d3036] bg-[#202329] px-3 py-1.5 text-[12px] font-bold text-white">
                          {grp.group}
                        </div>
                        <table className="w-full text-left text-[11.5px]">
                          <tbody>
                            {grp.teams.map((t) => (
                              <tr
                                key={t.countryCode}
                                className={`border-b last:border-b-0 ${
                                  t.qualified
                                    ? 'border-[#253e20] bg-[#172e13]'
                                    : 'border-[#462020] bg-[#331515]'
                                }`}
                              >
                                <td className="px-2.5 py-1 font-semibold text-white">
                                  {t.team} ({t.countryCode})
                                </td>
                                <td className="px-2.5 py-1 text-right font-mono text-[#e5e7eb] tabular-nums">
                                  {t.record}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        ))}

      {/* Scope: Jumlah Kemenangan & Badge Prestasi Tim */}
      {historyScope === 'team_records' && (
        <div className="space-y-3" data-testid="history-team-records">
          <div className="flex flex-col gap-2 rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-[14px] font-bold text-white">
                Rekap Jumlah Kemenangan &amp; Badge Prestasi Tim
              </h3>
              <p className="text-[11.5px] text-[#9ca3af]">
                Akumulasi jumlah kemenangan resmi sepanjang turnamen serta koleksi badge prestisius lokal &amp; internasional.
              </p>
            </div>
            <div className="relative w-full sm:w-[240px]">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6b7280]" />
              <input
                type="text"
                value={recordQuery}
                onChange={(e) => setRecordQuery(e.target.value)}
                placeholder="Cari tim atau region..."
                aria-label="Cari rekor kemenangan tim"
                className="w-full rounded-[3px] border border-[#3a3d42] bg-[#141518] py-1.5 pr-3 pl-8 text-[12px] text-[#e1e4e8] placeholder-[#6b7280] focus:border-[#70b0ff] focus:outline-none"
              />
            </div>
          </div>

          {clubWinRecords.length === 0 ? (
            <EmptyHistoryState scopeLabel="Rekor Kemenangan Tim" />
          ) : (
            <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
              <div className="overflow-x-auto">
                <table
                  className="w-full border-collapse text-left text-[12.5px]"
                  data-testid="history-records-table"
                >
                  <thead>
                    <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11px] font-bold uppercase text-[#d8dce3]">
                      <th className="w-[48px] px-3 py-2 text-center">#</th>
                      <th className="min-w-[180px] px-3 py-2">Tim</th>
                      <th className="w-[70px] px-2 py-2">Region</th>
                      <th className="w-[82px] px-2.5 py-2 text-center text-[#4ade80]">Menang</th>
                      <th className="w-[90px] px-2.5 py-2 text-center">W-D-L</th>
                      <th className="w-[64px] px-2 py-2 text-right">WR%</th>
                      <th className="w-[64px] px-2 py-2 text-center">Trofi</th>
                      <th className="min-w-[200px] px-3 py-2">Koleksi Badge</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clubWinRecords
                      .filter((r) => {
                        const q = recordQuery.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          r.name.toLowerCase().includes(q) ||
                          r.shortName.toLowerCase().includes(q) ||
                          r.region.toLowerCase().includes(q)
                        );
                      })
                      .map((r, idx) => (
                        <tr
                          key={r.id}
                          className="border-b border-[#2b2e34] transition-colors last:border-b-0 hover:bg-[#21242a]"
                        >
                          <td className="px-3 py-2 text-center font-mono font-bold text-[#9ca3af] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <IntlTeamBadge
                                team={{
                                  id: r.logoTeamId,
                                  name: r.name,
                                  shortName: r.shortName,
                                  region: r.region,
                                  color: r.color,
                                }}
                                size={18}
                              />
                              <span className="font-semibold text-white">{r.name}</span>
                              <span className="font-mono text-[10.5px] text-[#6b7280]">
                                {r.shortName}
                              </span>
                            </div>
                          </td>
                          <td className="px-2 py-2 font-mono text-[11px] text-[#cbd5e1]">
                            {r.region}
                          </td>
                          <td className="px-2.5 py-2 text-center font-mono font-bold text-[#4ade80] tabular-nums">
                            {r.wins}
                          </td>
                          <td className="px-2.5 py-2 text-center font-mono text-[#d1d5db] tabular-nums">
                            {r.wins}-{r.draws}-{r.losses}
                          </td>
                          <td className="px-2 py-2 text-right font-mono text-[#9ca3af] tabular-nums">
                            {r.winRate}%
                          </td>
                          <td className="px-2 py-2 text-center font-mono font-semibold text-[#fbbf24] tabular-nums">
                            {r.totalTitles > 0 ? r.totalTitles : '—'}
                          </td>
                          <td className="px-3 py-2">
                            <BadgeChipList badges={r.badges} />
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
