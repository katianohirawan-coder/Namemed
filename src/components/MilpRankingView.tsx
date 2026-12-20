import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Clock,
  Globe2,
  Search,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TournamentBadgeAward } from '../types/mpl';
import {
  BADGE_META,
  BADGE_TIER_LEGEND,
  computeDynamicRankingBadges,
  getBadgeMeta,
  normalizeBadgeCode,
  sortBadgesByPrestige,
} from '../utils/badges';
import {
  BASE_MILP_RATING,
  CHALLENGER_SEASON_BUDGET,
  COUNTRY_DISPLAY_LABELS,
  DOMESTIC_LOSS_PROTECTION,
  FIFA_ELO_DIVISOR,
  INTL_GROUP_LOSS_PROTECTION,
  MILP_PODIUM_BONUS,
  MILP_WEIGHTS,
  MPL_LOSS_PENALTY_MULTIPLIER,
  MPL_SEASON_BUDGET,
  PLAYOFF_LOSS_PROTECTION,
  type MilpClubRankingRow,
  type MilpCountryCode,
  type MilpCountryRankingRow,
  type MilpSnapshot,
  type MilpTitleAward,
} from '../utils/milpRanking';
import { IntlTeamBadge } from './TeamLogo';

interface MilpRankingViewProps {
  snapshot: MilpSnapshot;
  cycleYear: number;
  mplIdSeason: number;
  clubBadges?: TournamentBadgeAward[];
  nationsCupCountryWins?: Record<string, number>;
}

type MilpSubTab = 'clubs' | 'regions' | 'guide';

function RankTrend({ delta }: { delta: number }) {
  if (delta > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums text-[#4ade80]">
        <ArrowUp className="h-3 w-3" />
        {delta}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums text-[#f87171]">
        <ArrowDown className="h-3 w-3" />
        {Math.abs(delta)}
      </span>
    );
  }
  return <span className="text-[11px] tabular-nums text-[#6b7280]">—</span>;
}

function PointsDelta({ delta }: { delta: number }) {
  if (delta > 0) {
    return (
      <span className="font-mono text-[11.5px] font-semibold tabular-nums text-[#4ade80]">
        +{delta.toFixed(1)}
      </span>
    );
  }
  if (delta < 0) {
    return (
      <span className="font-mono text-[11.5px] font-semibold tabular-nums text-[#f87171]">
        {delta.toFixed(1)}
      </span>
    );
  }
  return (
    <span className="font-mono text-[11.5px] tabular-nums text-[#6b7280]">0.0</span>
  );
}

function TierTag({
  tier,
  count,
}: {
  tier: 'S' | 'A' | 'B';
  count: number;
}) {
  const style =
    tier === 'S'
      ? 'border-[#6b4f18] bg-[#2a2211] text-[#fbbf24]'
      : tier === 'A'
        ? 'border-[#2c4a6e] bg-[#162233] text-[#70b0ff]'
        : 'border-[#2d4035] bg-[#15221b] text-[#4ade80]';
  return (
    <span
      className={`inline-flex items-center rounded-[2px] border px-1.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${style}`}
    >
      {tier}:{count}
    </span>
  );
}

function ClubTitlesText({ club }: { club: MilpClubRankingRow }) {
  if (club.totalTitles === 0) {
    return <span className="text-[11.5px] text-[#6b7280]">—</span>;
  }
  return (
    <div className="flex flex-wrap items-center gap-1">
      {club.sTierTitles > 0 && <TierTag tier="S" count={club.sTierTitles} />}
      {club.aTierTitles > 0 && <TierTag tier="A" count={club.aTierTitles} />}
      {club.bTierTitles > 0 && <TierTag tier="B" count={club.bTierTitles} />}
    </div>
  );
}

function getEffectiveClubTitles(club: MilpClubRankingRow): MilpTitleAward[] {
  if (club.titles.length > 0) {
    const tierOrder: Record<'S' | 'A' | 'B', number> = { S: 0, A: 1, B: 2 };
    return [...club.titles].sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);
  }
  const fallback: MilpTitleAward[] = [];
  for (let i = 0; i < club.mseriesTitles; i++) {
    fallback.push({
      id: `leg-m-${i}`,
      name: 'M-Series World Championship',
      tier: 'S',
      category: 'world',
      seasonLabel: 'Arsip',
    });
  }
  for (let i = 0; i < club.mscTitles; i++) {
    fallback.push({
      id: `leg-msc-${i}`,
      name: 'MSC (Esports World Cup)',
      tier: 'S',
      category: 'intl_major',
      seasonLabel: 'Arsip',
    });
  }
  for (let i = 0; i < club.mplTitles; i++) {
    fallback.push({
      id: `leg-mpl-${i}`,
      name: `MPL ${club.region}`,
      tier: 'A',
      category: 'mpl',
      seasonLabel: 'Arsip',
    });
  }
  return fallback;
}

export function MilpRankingView({
  snapshot,
  cycleYear,
  mplIdSeason,
  clubBadges = [],
  nationsCupCountryWins = {},
}: MilpRankingViewProps) {
  const [subTab, setSubTab] = useState<MilpSubTab>('clubs');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<'ALL' | MilpCountryCode>('ALL');
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);
  const [showAllPending, setShowAllPending] = useState(false);

  const selectedClub = useMemo(
    () =>
      selectedClubId
        ? snapshot.clubs.find((c) => c.id === selectedClubId) ?? null
        : null,
    [snapshot.clubs, selectedClubId]
  );

  const topClub = snapshot.clubs[0];
  const topCountry = snapshot.countries[0];
  const activeClubsCount = useMemo(
    () => snapshot.clubs.filter((c) => c.matchesPlayed > 0).length,
    [snapshot.clubs]
  );

  const pendingById = useMemo(
    () => new Map(snapshot.pendingClubs.map((p) => [p.id, p])),
    [snapshot.pendingClubs]
  );

  const dynamicRankingBadges = useMemo(
    () => computeDynamicRankingBadges(snapshot.clubs),
    [snapshot.clubs]
  );

  const badgesByClubKey = useMemo(() => {
    const map = new Map<string, TournamentBadgeAward[]>();
    const allBadges = [...dynamicRankingBadges, ...clubBadges];
    for (const b of allBadges) {
      const normalized: TournamentBadgeAward = {
        ...b,
        code: normalizeBadgeCode(b.code),
      };
      const idKey = (normalized.teamId ?? '').trim().toLowerCase();
      if (idKey) {
        const list = map.get(idKey) ?? [];
        list.push(normalized);
        map.set(idKey, list);
      }
      const nameKey = `name:${normalized.teamName.trim().toLowerCase()}`;
      const nList = map.get(nameKey) ?? [];
      nList.push(normalized);
      map.set(nameKey, nList);
    }
    return map;
  }, [clubBadges, dynamicRankingBadges]);

  const getBadgesForClub = (club: MilpClubRankingRow): TournamentBadgeAward[] => {
    const byId = badgesByClubKey.get(club.id.toLowerCase()) ?? [];
    const byName = badgesByClubKey.get(`name:${club.name.toLowerCase()}`) ?? [];
    if (byId.length === 0) return sortBadgesByPrestige(byName);
    if (byName.length === 0) return sortBadgesByPrestige(byId);
    const seen = new Set<string>();
    const combined: TournamentBadgeAward[] = [];
    for (const b of [...byId, ...byName]) {
      const sig = `${b.code}|${b.tournamentName}|${b.seasonLabel}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        combined.push(b);
      }
    }
    return sortBadgesByPrestige(combined);
  };

  const visiblePendingClubs = useMemo(
    () => (showAllPending ? snapshot.pendingClubs : snapshot.pendingClubs.slice(0, 8)),
    [snapshot.pendingClubs, showAllPending]
  );

  const effectiveCountryFilter =
    countryFilter === 'ALL' || snapshot.countries.some((c) => c.country === countryFilter)
      ? countryFilter
      : 'ALL';

  const filteredClubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return snapshot.clubs.filter((club) => {
      if (effectiveCountryFilter !== 'ALL' && club.country !== effectiveCountryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        club.name.toLowerCase().includes(q) ||
        club.shortName.toLowerCase().includes(q) ||
        club.country.toLowerCase().includes(q) ||
        COUNTRY_DISPLAY_LABELS[club.country].toLowerCase().includes(q) ||
        club.region.toLowerCase().includes(q)
      );
    });
  }, [snapshot.clubs, searchQuery, effectiveCountryFilter]);

  const isSeasonZeroClean = snapshot.clubs.length === 0;

  return (
    <div className="space-y-4">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col gap-3 rounded-[4px] border border-[#2d3036] bg-[#1a1c20] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[16px] font-bold tracking-tight text-white">
              MILP World Ranking
            </h2>
            <span className="rounded-[2px] border border-[#3a3d42] bg-[#141518] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-[#70b0ff]">
              MLBB International League Points
            </span>
          </div>
          <p className="mt-1 text-[12px] text-[#9ca3af]">
            Tahun Musim {cycleYear} (MPL ID S{mplIdSeason}) · {snapshot.deltaContextLabel}
          </p>
        </div>

        {/* Segmented Control */}
        <div className="flex flex-wrap items-center gap-1 rounded-[3px] border border-[#32363d] bg-[#141518] p-0.5">
          <button
            type="button"
            data-testid="milp-subtab-clubs"
            onClick={() => setSubTab('clubs')}
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
              subTab === 'clubs'
                ? 'bg-[#252a33] text-white'
                : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-[#fbbf24]" />
            <span>Ranking Klub ({snapshot.clubs.length})</span>
          </button>
          <button
            type="button"
            data-testid="milp-subtab-regions"
            onClick={() => setSubTab('regions')}
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
              subTab === 'regions'
                ? 'bg-[#252a33] text-white'
                : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 text-[#38bdf8]" />
            <span>Ranking Negara ({snapshot.countries.length})</span>
          </button>
          <button
            type="button"
            data-testid="milp-subtab-guide"
            onClick={() => setSubTab('guide')}
            className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
              subTab === 'guide'
                ? 'bg-[#252a33] text-white'
                : 'text-[#9ca3af] hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#4ade80]" />
            <span>Cara Kerja MILP</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Summary Strip (Clean 1px Divider Grid) */}
      <div className="grid grid-cols-1 divide-y divide-[#2d3036] rounded-[4px] border border-[#2d3036] bg-[#1a1c20] md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
            #1 Klub Dunia Saat Ini
          </div>
          {isSeasonZeroClean ? (
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[14px] font-bold text-[#e5e7eb]">
                Belum Ada Klub Aktif
              </span>
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#70b0ff]">
                Debut {BASE_MILP_RATING.toFixed(1)}
              </span>
            </div>
          ) : topClub ? (
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <IntlTeamBadge
                  team={{
                    id: topClub.logoTeamId,
                    name: topClub.name,
                    shortName: topClub.shortName,
                    region: topClub.region,
                    color: topClub.color,
                  }}
                  size={20}
                />
                <span className="truncate text-[14px] font-bold text-white">
                  {topClub.name}
                </span>
                <span className="font-mono text-[11px] text-[#9ca3af]">
                  {topClub.country}
                </span>
              </div>
              <span
                data-testid="milp-top-club-score"
                className="shrink-0 font-mono text-[14px] font-bold tabular-nums text-[#fbbf24]"
              >
                {topClub.rating.toFixed(1)}
              </span>
            </div>
          ) : null}
        </div>

        <div className="p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
            #1 Negara Dunia (Intl)
          </div>
          {snapshot.countries.length === 0 ? (
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[14px] font-bold text-[#e5e7eb]">
                Belum Ada Negara Aktif
              </span>
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#9ca3af]">
                0 Negara Aktif
              </span>
            </div>
          ) : topCountry ? (
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block truncate text-[14px] font-bold text-white">
                  {topCountry.label}
                </span>
              </div>
              <span
                data-testid="milp-top-region-score"
                className="shrink-0 font-mono text-[14px] font-bold tabular-nums text-[#38bdf8]"
              >
                {topCountry.rating.toFixed(1)}
              </span>
            </div>
          ) : null}
        </div>

        <div className="p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#9ca3af]">
            Cakupan &amp; Status Aktif
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-[14px] font-bold tabular-nums text-white">
              {activeClubsCount} Klub · {snapshot.countries.length} Negara
            </span>
            {snapshot.isPendingBufferActive ? (
              <span
                data-testid="milp-pending-summary"
                className="font-mono text-[12px] font-semibold tabular-nums text-[#fbbf24]"
              >
                {snapshot.pendingClubs.length} Klub Menampung Poin
              </span>
            ) : (
              <span className="font-mono text-[12px] tabular-nums text-[#9ca3af]">
                {snapshot.committedPhasesCount} Fase Diarsipkan
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Buffered Ongoing Tournament Points Panel */}
      {(subTab === 'clubs' || subTab === 'regions') && snapshot.pendingClubs.length > 0 && (
        <div
          data-testid="milp-pending-panel"
          className="rounded-[4px] border border-[#524321] bg-[#1a1c20]"
        >
          <div className="flex flex-col gap-2 border-b border-[#2d3036] bg-[#16181c] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#fbbf24]" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[13px] font-bold text-white">
                    Tabungan Poin Turnamen Berjalan
                  </h3>
                  <span className="rounded-[2px] border border-[#6b4f18] bg-[#2a2211] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[#fbbf24]">
                    {snapshot.pendingClubs.length} Klub · {snapshot.liveEventsCount} Match
                  </span>
                </div>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#9ca3af]">
                  Poin (+/-) dari turnamen yang sedang berjalan ditampung sementara di sini agar tidak naik-turun di tengah turnamen, dan baru masuk ke papan resmi MILP Ranking setelah turnamen berakhir.
                </p>
              </div>
            </div>
            {snapshot.pendingClubs.length > 8 && (
              <button
                type="button"
                data-testid="milp-pending-toggle"
                onClick={() => setShowAllPending((prev) => !prev)}
                className="shrink-0 rounded-[3px] border border-[#3a3d42] bg-[#141518] px-2.5 py-1 text-[11.5px] font-medium text-[#e1e4e8] hover:border-[#70b0ff] hover:text-white"
              >
                {showAllPending
                  ? 'Ringkas (Top 8)'
                  : `Tampilkan Semua (${snapshot.pendingClubs.length})`}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table
              data-testid="milp-pending-table"
              className="w-full border-collapse text-left text-[12px]"
            >
              <thead>
                <tr className="border-b border-[#2d3036] bg-[#141518] text-[10.5px] font-semibold uppercase tracking-wide text-[#9ca3af]">
                  <th className="min-w-[180px] px-3 py-2">Klub</th>
                  <th className="w-[82px] px-2 py-2">Negara</th>
                  <th className="w-[86px] px-3 py-2 text-right">MILP Awal</th>
                  <th className="w-[74px] px-2.5 py-2 text-center">Menang</th>
                  <th className="w-[96px] px-3 py-2 text-center">W-D-L Tur</th>
                  <th className="w-[110px] px-3 py-2 text-right">Ditampung</th>
                  <th className="w-[88px] px-3 py-2 text-right">Proyeksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25282e]">
                {visiblePendingClubs.map((entry) => (
                  <tr
                    key={entry.id}
                    data-testid={`milp-pending-row-${entry.id}`}
                    className="hover:bg-[#22252b]"
                  >
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <IntlTeamBadge
                          team={{
                            id: entry.logoTeamId,
                            name: entry.name,
                            shortName: entry.shortName,
                            region: entry.region,
                            color: entry.color,
                          }}
                          size={18}
                        />
                        <span className="truncate font-semibold text-white">
                          {entry.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10.5px] text-[#6b7280]">
                          {entry.shortName}
                        </span>
                      </div>
                    </td>
                    <td className="px-2 py-2 font-mono text-[11px] text-[#cbd5e1]">
                      {entry.country}
                    </td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums text-[#9ca3af]">
                      {entry.baseRating.toFixed(1)}
                    </td>
                    <td className="px-2.5 py-2 text-center font-mono font-bold tabular-nums text-[#4ade80]">
                      {entry.wins}
                    </td>
                    <td className="px-3 py-2 text-center font-mono tabular-nums text-[#cbd5e1]">
                      {entry.wins}-{entry.draws}-{entry.losses}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <PointsDelta delta={entry.bufferedDelta} />
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold tabular-nums text-[#fbbf24]">
                      {entry.projectedRating.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-Tab 1: World Club Ranking Table */}
      {subTab === 'clubs' && (
        <div className="rounded-[4px] border border-[#2d3036] bg-[#1a1c20]">
          {/* Filter Controls */}
          <div className="flex flex-col gap-2 border-b border-[#2d3036] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-[280px]">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6b7280]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari klub atau nama negara..."
                aria-label="Cari klub di ranking MILP"
                data-testid="milp-search-input"
                className="w-full max-w-full rounded-[3px] border border-[#3a3d42] bg-[#141518] py-1.5 pr-3 pl-8 text-[12px] text-[#e1e4e8] placeholder-[#6b7280] focus:border-[#70b0ff] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="milp-region-filter"
                className="text-[11.5px] font-medium text-[#9ca3af]"
              >
                Filter Negara:
              </label>
              <select
                id="milp-region-filter"
                data-testid="milp-region-filter"
                value={effectiveCountryFilter}
                onChange={(e) =>
                  setCountryFilter(e.target.value as 'ALL' | MilpCountryCode)
                }
                className="w-full max-w-full rounded-[3px] border border-[#3a3d42] bg-[#141518] px-2.5 py-1.5 text-[12px] text-[#e1e4e8] focus:border-[#70b0ff] focus:outline-none sm:w-auto"
              >
                <option value="ALL">
                  Semua Negara Aktif ({snapshot.countries.length})
                </option>
                {snapshot.countries.map((item) => (
                  <option key={item.country} value={item.country}>
                    {item.country} — {COUNTRY_DISPLAY_LABELS[item.country]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {snapshot.clubs.length === 0 ? (
            <div
              data-testid="milp-clubs-empty"
              className="px-4 py-12 text-center"
            >
              <Trophy className="mx-auto mb-2.5 h-6 w-6 text-[#6b7280]" />
              <div className="text-[13.5px] font-semibold text-white">
                {snapshot.pendingClubs.length > 0
                  ? 'Poin Turnamen Perdana Sedang Ditampung'
                  : 'Belum Ada Tim di MILP Ranking'}
              </div>
              <p className="mx-auto mt-1 max-w-[490px] text-[12px] leading-relaxed text-[#9ca3af]">
                {snapshot.pendingClubs.length > 0
                  ? `Poin (+/-) dari ${snapshot.liveEventsCount} pertandingan yang sudah dimainkan sedang ditampung di panel Tabungan Poin Turnamen di atas. Papan resmi MILP Ranking otomatis terisi begitu turnamen selesai.`
                  : `Klub yang belum menyelesaikan turnamen tidak dimasukkan ke daftar peringkat. Selesaikan turnamen pertama agar poin yang ditampung resmi masuk ke MILP Ranking (mulai dari ${BASE_MILP_RATING.toFixed(1)} poin).`}
              </p>
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full border-collapse text-left text-[12.5px]"
              data-testid="milp-clubs-table"
            >
              <thead>
                <tr className="border-b border-[#2d3036] bg-[#141518] text-[11px] font-semibold uppercase tracking-wide text-[#9ca3af]">
                  <th className="w-[82px] px-3 py-2 text-center">Tren</th>
                  <th className="min-w-[190px] px-3 py-2">Club</th>
                  <th className="w-[100px] px-3 py-2 text-right">Point</th>
                  <th className="w-[100px] px-3 py-2 text-center">Win rate</th>
                  <th className="min-w-[138px] px-3 py-2 text-center">Badge</th>
                  <th className="min-w-[220px] px-3 py-2">All Badge</th>
                  <th className="w-[120px] px-3 py-2 text-right">Peak performance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25282e]">
                {filteredClubs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[12.5px] text-[#9ca3af]"
                    >
                      Tidak ada klub yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredClubs.map((club) => {
                    const isTop3 = club.matchesPlayed > 0 && club.rank <= 3;
                    const earnedBadges = getBadgesForClub(club);
                    const topBadge = earnedBadges[0] ?? null;
                    const topBadgeMeta = topBadge ? getBadgeMeta(topBadge.code) : null;
                    const visibleAllBadges = earnedBadges.slice(0, 3);
                    const overflowCount = Math.max(0, earnedBadges.length - 3);
                    return (
                      <tr
                        key={club.id}
                        data-testid={`milp-club-row-${club.id}`}
                        className="transition-colors hover:bg-[#22252b]"
                      >
                        <td className="px-3 py-2">
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className={`min-w-[22px] text-center font-mono text-[12px] font-bold tabular-nums ${
                                isTop3 ? 'text-[#fbbf24]' : 'text-[#9ca3af]'
                              }`}
                            >
                              #{club.rank}
                            </span>
                            <RankTrend delta={club.rankDelta} />
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => setSelectedClubId(club.id)}
                            aria-label={`Lihat detail trofi ${club.name}`}
                            className="flex items-center gap-2.5 text-left hover:text-[#70b0ff] focus:outline-none"
                          >
                            <IntlTeamBadge
                              team={{
                                id: club.logoTeamId,
                                name: club.name,
                                shortName: club.shortName,
                                region: club.region,
                                color: club.color,
                              }}
                              size={22}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate font-semibold text-white hover:underline">
                                  {club.name}
                                </span>
                                <span className="shrink-0 font-mono text-[10px] text-[#6b7280]">
                                  {club.shortName}
                                </span>
                              </div>
                              <div
                                className="font-mono text-[10.5px] text-[#9ca3af]"
                                title={`${COUNTRY_DISPLAY_LABELS[club.country]} (${club.region})`}
                              >
                                {club.country} · {COUNTRY_DISPLAY_LABELS[club.country]}
                                {club.country !== club.region ? ` (${club.region})` : ''}
                              </div>
                            </div>
                          </button>
                        </td>
                        <td
                          data-testid={`milp-rating-${club.id}`}
                          className="px-3 py-2 text-right font-mono tabular-nums"
                        >
                          <div className="font-bold text-white">{club.rating.toFixed(1)}</div>
                          <div className="mt-0.5 flex justify-end">
                            <PointsDelta delta={club.ratingDelta} />
                          </div>
                          {pendingById.has(club.id) && (
                            <div
                              data-testid={`milp-club-pending-${club.id}`}
                              className="text-[10px] font-medium text-[#fbbf24]"
                            >
                              Tabungan{' '}
                              {pendingById.get(club.id)!.bufferedDelta >= 0
                                ? `+${pendingById.get(club.id)!.bufferedDelta.toFixed(1)}`
                                : pendingById.get(club.id)!.bufferedDelta.toFixed(1)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center font-mono tabular-nums">
                          <div className="text-[12.5px] font-bold text-[#e5e7eb]">
                            {club.matchesPlayed > 0 ? `${club.winRate}%` : '—'}
                          </div>
                          <div
                            data-testid={`milp-wins-${club.id}`}
                            className="text-[10px] text-[#9ca3af] whitespace-nowrap"
                          >
                            <span className="font-semibold text-[#4ade80]">{club.wins}W</span>
                            -{club.draws}D-{club.losses}L
                          </div>
                        </td>
                        <td className="px-3 py-2 text-center">
                          {topBadge && topBadgeMeta ? (
                            <span
                              data-testid={`milp-top-badge-${club.id}`}
                              title={`Tertinggi: ${topBadgeMeta.label} [Tier ${topBadgeMeta.tier} · ${topBadgeMeta.tierLabel}] — ${topBadgeMeta.shortDesc}`}
                              className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[9.5px] font-bold whitespace-nowrap ${topBadgeMeta.containerClass}`}
                            >
                              <span className="opacity-80">{topBadgeMeta.tier}</span>
                              <span>{topBadgeMeta.label}</span>
                            </span>
                          ) : (
                            <span className="font-mono text-[10.5px] text-[#6b7280]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <button
                            type="button"
                            onClick={() => setSelectedClubId(club.id)}
                            aria-label={`Kabinet trofi ${club.name}`}
                            data-testid={`milp-titles-btn-${club.id}`}
                            className="flex flex-col items-start gap-1 rounded-[2px] text-left hover:opacity-85 focus:outline-none"
                          >
                            <ClubTitlesText club={club} />
                            {earnedBadges.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1">
                                {visibleAllBadges.map((b, bIdx) => {
                                  const meta = getBadgeMeta(b.code);
                                  return (
                                    <span
                                      key={`${b.code}-${b.seasonLabel}-${bIdx}`}
                                      title={`${meta.label} [Tier ${meta.tier} · ${meta.tierLabel}] (${b.seasonLabel}) — ${meta.shortDesc}`}
                                      className={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[9.5px] font-bold whitespace-nowrap ${meta.containerClass}`}
                                    >
                                      <span className="opacity-80">{meta.tier}</span>
                                      <span>{meta.label}</span>
                                    </span>
                                  );
                                })}
                                {overflowCount > 0 && (
                                  <span
                                    data-testid={`milp-badges-overflow-${club.id}`}
                                    className="inline-flex items-center rounded-[2px] border border-[#3f434a] bg-[#22252b] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#cbd5e1]"
                                    title={`Klik untuk melihat ${overflowCount} badge lainnya`}
                                  >
                                    +{overflowCount} etc...
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10.5px] text-[#6b7280]">—</span>
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-[12px] font-semibold tabular-nums text-[#cbd5e1]">
                          {club.peakRating.toFixed(1)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2d3036] bg-[#141518] px-3.5 py-2 text-[11px] text-[#9ca3af]">
            <span>Klik nama klub atau kolom All Badge untuk melihat rincian lengkap trofi &amp; prestasi lintas musim.</span>
            <span className="font-mono">
              <span className="text-[#fbbf24]">S</span> = M-Series &amp; MSC ·{' '}
              <span className="text-[#70b0ff]">A</span> = MPL Utama, Liga Pro Regional &amp; Cup A ·{' '}
              <span className="text-[#4ade80]">B</span> = Liga &amp; Cup Tier-B
            </span>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Global Country Ranking (International-Only) */}
      {subTab === 'regions' && (
        <div className="rounded-[4px] border border-[#2d3036] bg-[#1a1c20]">
          <div className="border-b border-[#2d3036] px-4 py-3 text-[12px] text-[#9ca3af]">
            Ranking Negara dihitung <strong className="text-[#e5e7eb]">murni dari performa internasional</strong> — baik dari klub negara tersebut saat bermain di <strong className="text-[#38bdf8]">MSC / EWC</strong> &amp; <strong className="text-[#f472b6]">M-Series World</strong> maupun tim nasional di <strong className="text-[#fbbf24]">ASEAN Cup</strong> (tidak ditentukan oleh rata-rata poin klub liga domestik).
          </div>

          {snapshot.countries.length === 0 ? (
            <div
              data-testid="milp-regions-empty"
              className="px-4 py-12 text-center"
            >
              <Globe2 className="mx-auto mb-2.5 h-6 w-6 text-[#6b7280]" />
              <div className="text-[13.5px] font-semibold text-white">
                {snapshot.pendingClubs.length > 0
                  ? 'Poin Internasional Negara Sedang Ditampung'
                  : 'Belum Ada Negara yang Bertanding di Turnamen Internasional'}
              </div>
              <p className="mx-auto mt-1 max-w-[490px] text-[12px] leading-relaxed text-[#9ca3af]">
                {snapshot.pendingClubs.length > 0
                  ? 'Poin negara resmi diperbarui sekaligus setelah turnamen internasional yang berjalan selesai.'
                  : 'Negara otomatis muncul di papan ini setelah klubnya tampil di MSC/EWC atau M-Series, atau tim nasionalnya menyelesaikan ASEAN Cup.'}
              </p>
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table
              className="w-full border-collapse text-left text-[12.5px]"
              data-testid="milp-regions-table"
            >
              <thead>
                <tr className="border-b border-[#2d3036] bg-[#141518] text-[11px] font-semibold uppercase tracking-wide text-[#9ca3af]">
                  <th className="w-[54px] px-3 py-2 text-center">#</th>
                  <th className="w-[52px] px-2 py-2 text-center">Tren</th>
                  <th className="min-w-[190px] px-3 py-2">Negara</th>
                  <th className="min-w-[200px] px-3 py-2">Klub Kontributor Intl</th>
                  <th className="w-[100px] px-3 py-2 text-right whitespace-nowrap">MILP Negara</th>
                  <th className="w-[80px] px-3 py-2 text-right whitespace-nowrap">Δ Fase</th>
                  <th className="w-[88px] px-2.5 py-2 text-center whitespace-nowrap">W-D-L Intl</th>
                  <th className="w-[74px] px-2.5 py-2 text-center text-[#4ade80] whitespace-nowrap">Menang</th>
                  <th className="w-[60px] px-2 py-2 text-center text-[#38bdf8] whitespace-nowrap">MSC</th>
                  <th className="w-[80px] px-2 py-2 text-center text-[#f472b6] whitespace-nowrap">M-Series</th>
                  <th className="w-[66px] px-2 py-2 text-center text-[#fbbf24] whitespace-nowrap">ASEAN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25282e]">
                {snapshot.countries.map((item: MilpCountryRankingRow) => {
                  const totalCountryWins =
                    item.totalWins || (nationsCupCountryWins[item.country] ?? 0);
                  return (
                    <tr
                      key={item.country}
                      data-testid={`milp-country-row-${item.country}`}
                      className="transition-colors hover:bg-[#22252b]"
                    >
                      <td className="px-3 py-2.5 text-center font-mono font-bold tabular-nums text-[#e5e7eb]">
                        {item.rank}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <RankTrend delta={item.rankDelta} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-white">{item.label}</div>
                        <div className="font-mono text-[10.5px] text-[#6b7280]">
                          {item.country} · {item.clubCount} klub intl
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        {item.topClubs.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            {item.topClubs.map((c) => (
                              <div key={c.id} className="flex items-center gap-1.5">
                                <IntlTeamBadge
                                  team={{
                                    id: c.logoTeamId,
                                    name: c.name,
                                    shortName: c.shortName,
                                    region: c.region,
                                    color: c.color,
                                  }}
                                  size={16}
                                />
                                <span className="text-[11.5px] font-medium text-[#e1e4e8]">
                                  {c.shortName}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#6b7280]">Tim Nasional ASEAN</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums text-[#38bdf8]">
                        {item.rating.toFixed(1)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <PointsDelta delta={item.ratingDelta} />
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-[11.5px] tabular-nums text-[#cbd5e1]">
                        {item.intlWins}-{item.intlDraws}-{item.intlLosses}
                      </td>
                      <td className="px-2.5 py-2.5 text-center font-mono text-[12px] font-bold tabular-nums text-[#4ade80]">
                        {totalCountryWins}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] font-semibold tabular-nums text-[#38bdf8]">
                        {item.mscTitles > 0 ? item.mscTitles : '—'}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] font-semibold tabular-nums text-[#f472b6]">
                        {item.mseriesTitles > 0 ? item.mseriesTitles : '—'}
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono text-[12px] font-semibold tabular-nums text-[#fbbf24]">
                        {item.nationsTitles > 0 ? item.nationsTitles : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: How MILP Works Guide */}
      {subTab === 'guide' && (
        <div
          data-testid="milp-guide-panel"
          className="space-y-4 rounded-[4px] border border-[#2d3036] bg-[#1a1c20] p-4 sm:p-5"
        >
          <div className="border-b border-[#2d3036] pb-3">
            <h3 className="text-[15px] font-bold text-white">
              Bagaimana Cara Kerja Sistem Perankingan MILP?
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#9ca3af]">
              <strong className="text-[#e5e7eb]">MILP (MLBB International League Points)</strong> mengadaptasi metode{' '}
              <strong className="text-[#e5e7eb]">FIFA SUM / Elo</strong> ke ekosistem kompetitif MLBB. Peringkat tidak hanya menghitung jumlah kemenangan, tetapi juga memperhitungkan kualitas lawan, level turnamen, margin skor, dan proteksi babak gugur.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <div>
                <h4 className="text-[13px] font-bold text-[#70b0ff]">
                  1. Debut &amp; Penampungan Poin Hingga Akhir Turnamen
                </h4>
                <p className="mt-1 text-[12px] leading-relaxed text-[#cbd5e1]">
                  Tim yang belum pernah bertanding tidak dimasukkan ke papan peringkat MILP. Selama turnamen berlangsung, seluruh hasil menang/seri/kalah (<span className="font-mono">+ / -</span>) <strong className="text-white">ditampung terlebih dahulu</strong> di panel Tabungan Poin Turnamen dan dihitung terhadap rating awal sebelum turnamen. Begitu turnamen selesai, total poin bersih plus bonus trofi langsung masuk ke papan resmi (mulai dari <span className="font-mono font-semibold text-white">1000.0 MILP</span> untuk tim debutan).
                </p>
              </div>

              <div>
                <h4 className="text-[13px] font-bold text-[#70b0ff]">
                  2. Rumus FIFA World Ranking (Skala {FIFA_ELO_DIVISOR})
                </h4>
                <p className="mt-1 text-[12px] leading-relaxed text-[#cbd5e1]">
                  MILP memakai skala ekspektasi <span className="font-mono text-white">{FIFA_ELO_DIVISOR}</span> ala FIFA SUM agar naik-turun poin per laga tetap halus meskipun jumlah tim per liga lebih sedikit.
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12px] text-[#cbd5e1]">
                  <li>
                    <strong className="text-white">Upset berhadiah besar:</strong> Tim peringkat bawah yang mengalahkan tim papan atas tetap mendapat lonjakan poin lebih besar.
                  </li>
                  <li>
                    <strong className="text-white">Hasil seri Bo2 (1-1):</strong> Dihitung bernilai setengah kemenangan (<span className="font-mono">0.5</span>).
                  </li>
                  <li>
                    <strong className="text-white">Bonus Dominasi (+10%):</strong> Kemenangan telak (<span className="font-mono">2-0</span>, <span className="font-mono">3-0</span>, <span className="font-mono">4-0</span>, <span className="font-mono">4-1</span>) mendapat pengali <span className="font-mono">1.10×</span>.
                  </li>
                </ul>
              </div>

              <div className="rounded-[3px] border border-[#2d3036] bg-[#141518] p-3">
                <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#4ade80]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>3. Keseimbangan Liga, 35 Negara &amp; Peserta Turnamen Dunia</span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-[#cbd5e1]">
                  Sistem mencakup <strong className="text-white">35 negara &amp; 130+ klub global</strong> dengan pengurang poin yang ringan serta isolasi ketat bagi tim non-peserta:
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12px] text-[#cbd5e1]">
                  <li>
                    <strong className="text-white">Hanya Peserta Turnamen yang Dihitung:</strong> Pada turnamen dunia (MSC / M-Series), klub yang tidak lolos dan tidak ikut serta tidak dihitung, tidak ditambah, dan tidak dikurangi poinnya sedikit pun.
                  </li>
                  <li>
                    <strong className="text-white">Anti-Farming Lower Bracket (Juara Selalu Unggul):</strong> Match Play-In (<span className="font-mono">{MILP_WEIGHTS.MPL_PLAYIN}</span>) &amp; Lower Bracket (<span className="font-mono">{MILP_WEIGHTS.MPL_LOWER_BRACKET}</span> MPL / <span className="font-mono">40%</span> Internasional) berbobot lebih ringan dibanding Upper Bracket agar Runner-Up dari jalur Lower Bracket yang bermain lebih banyak laga tidak bisa menyalip Sang Juara.
                  </li>
                  <li>
                    <strong className="text-white">MPL ({MPL_SEASON_BUDGET}) vs Challenger ({CHALLENGER_SEASON_BUDGET}) Fase 1:</strong> Penambahan poin Fase 1 dibuat sangat ringan agar klasemen awal tidak langsung jomplang, lalu poin penuh baru mengalir deras di babak Playoff &amp; Knockout (<span className="font-mono">8–36</span>/laga + juara <span className="font-mono">+{MILP_PODIUM_BONUS.MSERIES_CHAMPION}</span>).
                  </li>
                  <li>
                    <strong className="text-white">MILP Negara Murni Internasional:</strong> Poin negara hanya bertambah saat klub dari negara tersebut bertanding di <span className="text-[#38bdf8]">MSC / EWC</span> &amp; <span className="text-[#f472b6]">M-Series World</span>, atau tim nasionalnya tampil di <span className="text-[#fbbf24]">ASEAN Cup</span> (tidak ditentukan dari rata-rata poin klub liga domestik).
                  </li>
                </ul>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h4 className="text-[13px] font-bold text-[#70b0ff]">
                  4. Bobot Fase 1 (Ringan) vs Playoff / Knockout &amp; Perisai Kekalahan
                </h4>
                <div className="mt-2 overflow-hidden rounded-[3px] border border-[#2d3036]">
                  <table className="w-full border-collapse text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[#2d3036] bg-[#141518] text-[11px] font-semibold text-[#9ca3af]">
                        <th className="px-3 py-1.5">Tingkat Pertandingan</th>
                        <th className="px-3 py-1.5 text-right">Bobot (I)</th>
                        <th className="px-3 py-1.5 text-right">Proteksi / Risiko Kalah</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#25282e] bg-[#17191d] tabular-nums">
                      <tr>
                        <td className="px-3 py-1.5 text-[#9ca3af]">Fase 1 · Liga MPL Utama (Regular Season)</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-white">0.5 – 0.8</td>
                        <td className="px-3 py-1.5 text-right text-[#fbbf24]">{Math.round(DOMESTIC_LOSS_PROTECTION * 100)}% Shield ({MPL_LOSS_PENALTY_MULTIPLIER}×)</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#9ca3af]">Fase 1 · 15 Liga Challenger Global</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-white">0.4 – 1.2</td>
                        <td className="px-3 py-1.5 text-right text-[#4ade80]">{Math.round(DOMESTIC_LOSS_PROTECTION * 100)}% Shield</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#4ade80]">Turnamen / Liga B-Tier &amp; Open Cup</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#4ade80]">{MILP_WEIGHTS.CUP_B}</td>
                        <td className="px-3 py-1.5 text-right text-[#4ade80]">{Math.round(PLAYOFF_LOSS_PROTECTION * 100)}% Shield</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#70b0ff]">Final Liga Pro Regional &amp; A-Tier Cup</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#70b0ff]">
                          {MILP_WEIGHTS.CUP_A} – {MILP_WEIGHTS.REGIONAL_PRO_FINAL}
                        </td>
                        <td className="px-3 py-1.5 text-right text-[#70b0ff]">{Math.round(PLAYOFF_LOSS_PROTECTION * 100)}% Shield</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#9ca3af]">MPL Play-In &amp; Lower Bracket</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#cbd5e1]">
                          {MILP_WEIGHTS.MPL_PLAYIN} / {MILP_WEIGHTS.MPL_LOWER_BRACKET}
                        </td>
                        <td className="px-3 py-1.5 text-right text-[#4ade80]">{Math.round(PLAYOFF_LOSS_PROTECTION * 100)}% Shield ({MPL_LOSS_PENALTY_MULTIPLIER}×)</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#e1e4e8]">MPL Upper Bracket &amp; Grand Final</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-white">
                          {MILP_WEIGHTS.MPL_PLAYOFF} / {MILP_WEIGHTS.MPL_GRAND_FINAL}
                        </td>
                        <td className="px-3 py-1.5 text-right text-[#4ade80]">{Math.round(PLAYOFF_LOSS_PROTECTION * 100)}% Shield ({MPL_LOSS_PENALTY_MULTIPLIER}×)</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#38bdf8]">MSC · Fase 1 Grup / Swiss Stage</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#38bdf8]">{MILP_WEIGHTS.MSC_GROUP}</td>
                        <td className="px-3 py-1.5 text-right text-[#38bdf8]">{Math.round(INTL_GROUP_LOSS_PROTECTION * 100)}% Shield</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#38bdf8]">MSC · Lower Bracket vs UB / Grand Final</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#38bdf8]">
                          8 · {MILP_WEIGHTS.MSC_KNOCKOUT} / {MILP_WEIGHTS.MSC_GRAND_FINAL}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-[#4ade80]">100% Shield</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#f472b6]">M-Series World · Fase 1 Grup / Swiss Stage</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#f472b6]">{MILP_WEIGHTS.MSERIES_GROUP}</td>
                        <td className="px-3 py-1.5 text-right text-[#f472b6]">{Math.round(INTL_GROUP_LOSS_PROTECTION * 100)}% Shield</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 text-[#f472b6]">M-Series World · LB vs UB / Grand Final</td>
                        <td className="px-3 py-1.5 text-right font-mono font-bold text-[#f472b6]">
                          10.4 · {MILP_WEIGHTS.MSERIES_KNOCKOUT} / {MILP_WEIGHTS.MSERIES_GRAND_FINAL}
                        </td>
                        <td className="px-3 py-1.5 text-right font-semibold text-[#4ade80]">100% Shield</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-[3px] border border-[#2d3036] bg-[#141518] p-3 text-[12px] text-[#cbd5e1]">
                <div className="font-bold text-[#fbbf24]">
                  5. Tingkatan Gelar Juara (S-Tier, A-Tier &amp; B-Tier)
                </div>
                <ul className="mt-1.5 space-y-1 tabular-nums">
                  <li>
                    <strong className="text-[#fbbf24]">S-Tier (Dunia):</strong> M-Series (+{MILP_PODIUM_BONUS.MSERIES_CHAMPION}/+{MILP_PODIUM_BONUS.MSERIES_RUNNER_UP}/+{MILP_PODIUM_BONUS.MSERIES_THIRD}) · MSC (+{MILP_PODIUM_BONUS.MSC_CHAMPION}/+{MILP_PODIUM_BONUS.MSC_RUNNER_UP}/+{MILP_PODIUM_BONUS.MSC_THIRD})
                  </li>
                  <li>
                    <strong className="text-[#70b0ff]">A-Tier (MPL &amp; Regional Pro):</strong> MPL ID/PH/MY (+{MILP_PODIUM_BONUS.MPL_CHAMPION}/+{MILP_PODIUM_BONUS.MPL_RUNNER_UP}/+{MILP_PODIUM_BONUS.MPL_THIRD}) · MCC, MTC, MPL MENA/KH/SG/LATAM (+{MILP_PODIUM_BONUS.REGIONAL_PRO_CHAMPION}) &amp; Cup A (+{MILP_PODIUM_BONUS.CUP_A_CHAMPION})
                  </li>
                  <li>
                    <strong className="text-[#4ade80]">B-Tier (Liga &amp; Cup Regional):</strong> Myanmar League, China Series, Vietnam Series, European Cup, South Asia Championship, Wildcard &amp; Regional Open Cup (+{MILP_PODIUM_BONUS.B_TIER_CHAMPION})
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="rounded-[3px] border border-[#2d3036] bg-[#141518] p-3.5 text-[12px] text-[#cbd5e1]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-white">
                6. Daftar 7 Tier Badge Prestasi (C → S+)
              </div>
              <div className="text-[11px] text-[#9ca3af]">
                Tingkatan: <span className="text-[#cbd5e1]">{BADGE_TIER_LEGEND.join(' → ')}</span>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
              {Object.values(BADGE_META)
                .sort((a, b) => a.rankOrder - b.rankOrder)
                .map((meta) => (
                  <div
                    key={meta.code}
                    className="flex items-start gap-2.5 rounded-[3px] border border-[#25282e] bg-[#1a1c20] p-2"
                  >
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold ${meta.containerClass}`}
                    >
                      <span className="opacity-80">{meta.tier}</span>
                      <span>{meta.label}</span>
                    </span>
                    <div className="text-[11.5px] leading-snug text-[#cbd5e1]">
                      <span className="font-semibold text-[#e2e8f0]">{meta.tierLabel}:</span>{' '}
                      {meta.shortDesc}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Club Trophy Cabinet & Badges Modal */}
      {selectedClub && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="club-trophy-modal-title"
          data-testid="milp-club-modal"
        >
          <div className="w-full max-w-lg rounded-[5px] border border-[#3f434a] bg-[#1a1c20] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2d3036] bg-[#141518] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <IntlTeamBadge
                  team={{
                    id: selectedClub.logoTeamId,
                    name: selectedClub.name,
                    shortName: selectedClub.shortName,
                    region: selectedClub.region,
                    color: selectedClub.color,
                  }}
                  size={24}
                />
                <div>
                  <h3 id="club-trophy-modal-title" className="text-[14px] font-bold text-white">
                    {selectedClub.name} ({COUNTRY_DISPLAY_LABELS[selectedClub.country]})
                  </h3>
                  <div className="font-mono text-[11px] text-[#9ca3af] tabular-nums">
                    Rank #{selectedClub.rank} · {selectedClub.rating.toFixed(1)} MILP · Peak {selectedClub.peakRating.toFixed(1)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClubId(null)}
                aria-label="Tutup detail trofi"
                data-testid="milp-club-modal-close"
                className="rounded p-1 text-[#9ca3af] hover:bg-[#2a2d34] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-4">
              {/* Statistik Kemenangan Klub */}
              <div
                data-testid="milp-club-modal-wins"
                className="grid grid-cols-4 divide-x divide-[#2d3036] rounded-[3px] border border-[#2d3036] bg-[#141518] text-center"
              >
                <div className="px-2 py-2">
                  <div className="text-[10px] uppercase text-[#9ca3af]">Menang</div>
                  <div className="font-mono text-[14px] font-bold text-[#4ade80] tabular-nums">
                    {selectedClub.wins}
                  </div>
                </div>
                <div className="px-2 py-2">
                  <div className="text-[10px] uppercase text-[#9ca3af]">Seri</div>
                  <div className="font-mono text-[14px] font-bold text-[#fde047] tabular-nums">
                    {selectedClub.draws}
                  </div>
                </div>
                <div className="px-2 py-2">
                  <div className="text-[10px] uppercase text-[#9ca3af]">Kalah</div>
                  <div className="font-mono text-[14px] font-bold text-[#f87171] tabular-nums">
                    {selectedClub.losses}
                  </div>
                </div>
                <div className="px-2 py-2">
                  <div className="text-[10px] uppercase text-[#9ca3af]">Win Rate</div>
                  <div className="font-mono text-[14px] font-bold text-white tabular-nums">
                    {selectedClub.matchesPlayed > 0 ? `${selectedClub.winRate}%` : '—'}
                  </div>
                </div>
              </div>

              {/* Badge Prestasi Turnamen */}
              {(() => {
                const clubEarnedBadges = getBadgesForClub(selectedClub);
                return (
                  <div data-testid="milp-club-modal-badges">
                    <div className="mb-1.5 text-[11.5px] font-semibold text-[#cbd5e1]">
                      Badge Prestasi ({clubEarnedBadges.length})
                    </div>
                    {clubEarnedBadges.length === 0 ? (
                      <div className="rounded-[3px] border border-[#2d3036] bg-[#141518] px-3 py-2.5 text-[11.5px] text-[#9ca3af]">
                        Belum memiliki badge prestasi (Champion, Back to Champions, Honor, Glory Legend, Invisible, Seraphiem, World Greatest, dll).
                      </div>
                    ) : (
                      <ul className="divide-y divide-[#25282e] rounded-[3px] border border-[#2d3036] bg-[#141518]">
                        {clubEarnedBadges.map((b, idx) => {
                          const meta = getBadgeMeta(b.code);
                          return (
                            <li
                              key={`${b.code}-${b.tournamentName}-${b.seasonLabel}-${idx}`}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-[11.5px]"
                            >
                              <span
                                title={meta.shortDesc}
                                className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold ${meta.containerClass}`}
                              >
                                <span className="opacity-80">{meta.tier}</span>
                                <span>{meta.label}</span>
                              </span>
                              <span className="truncate text-right text-[#cbd5e1]">
                                {b.tournamentName} · {b.seasonLabel}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })()}

              {/* Daftar Trofi Juara */}
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span className="font-semibold text-[#cbd5e1]">
                    Total Trofi: <span className="font-mono text-white">{selectedClub.totalTitles}</span>
                  </span>
                  <TierTag tier="S" count={selectedClub.sTierTitles} />
                  <TierTag tier="A" count={selectedClub.aTierTitles} />
                  <TierTag tier="B" count={selectedClub.bTierTitles} />
                </div>

                {getEffectiveClubTitles(selectedClub).length === 0 ? (
                  <div className="rounded-[3px] border border-[#2d3036] bg-[#141518] px-4 py-6 text-center text-[12px] text-[#9ca3af]">
                    Klub ini belum menjuarai turnamen S-Tier, A-Tier, maupun B-Tier.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#25282e] rounded-[3px] border border-[#2d3036] bg-[#141518]">
                    {getEffectiveClubTitles(selectedClub).map((t) => (
                      <li
                        key={t.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`inline-flex shrink-0 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                              t.tier === 'S'
                                ? 'border-[#6b4f18] bg-[#2a2211] text-[#fbbf24]'
                                : t.tier === 'A'
                                  ? 'border-[#2c4a6e] bg-[#162233] text-[#70b0ff]'
                                  : 'border-[#2d4035] bg-[#15221b] text-[#4ade80]'
                            }`}
                          >
                            {t.tier}-Tier
                          </span>
                          <span className="truncate font-semibold text-white">{t.name}</span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-[#9ca3af]">
                          {t.seasonLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
