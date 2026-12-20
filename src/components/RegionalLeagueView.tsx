import { Activity, Award } from 'lucide-react';
import { useState } from 'react';
import type {
  PairMatchup,
  PlayoffFormat,
  PlayoffMatchId,
  RegionalSeriesMode,
  ResolvedPlayoffMatch,
  StandingRow,
  Team,
  TeamId,
} from '../types/mpl';
import { getExpectedWeekCount, getMeetingsPerPair } from '../utils/schedule';
import { ALL_MPL_PLAYOFF_FORMATS, getPlayoffFormatMeta } from '../utils/standings';
import type { TeamTrendSnapshot } from '../utils/teamTrends';
import { CrossTable } from './CrossTable';
import { MatchScheduleGrid } from './MatchScheduleGrid';
import { PlayoffsBracket } from './PlayoffsBracket';
import { RegularSeasonTable } from './RegularSeasonTable';

interface RegionalLeagueViewProps {
  leagueTitle: string;
  regionCode: 'PH' | 'MY';
  seasonNumber: number;
  teams: Team[];
  matchups: Record<string, PairMatchup>;
  standings: StandingRow[];
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  playoffFormat: PlayoffFormat;
  seriesMode: RegionalSeriesMode;
  canChangeSeriesMode: boolean;
  onChangeSeriesMode: (mode: RegionalSeriesMode) => void;
  canChangePlayoffFormat?: boolean;
  onChangePlayoffFormat?: (format: PlayoffFormat) => void;
  regionalPlayed: number;
  regionalTotal: number;
  idPlayed: number;
  idTotal: number;
  targetIntlEvent: string;
  expansionNotice?: string;
  teamPowers?: Record<TeamId, number>;
  teamTrajectories?: Record<TeamId, TeamTrendSnapshot>;
}

export function RegionalLeagueView({
  leagueTitle,
  regionCode,
  seasonNumber,
  teams,
  matchups,
  standings,
  bracket,
  playoffFormat,
  seriesMode,
  canChangeSeriesMode,
  onChangeSeriesMode,
  canChangePlayoffFormat = false,
  onChangePlayoffFormat,
  regionalPlayed,
  regionalTotal,
  idPlayed,
  idTotal,
  targetIntlEvent,
  expansionNotice,
  teamPowers,
  teamTrajectories,
}: RegionalLeagueViewProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<TeamId | null>(null);
  const [subTab, setSubTab] = useState<'standings' | 'schedule' | 'playoffs'>('standings');
  const formatMeta = getPlayoffFormatMeta(playoffFormat, teams.length);
  const meetings = getMeetingsPerPair(teams.length);
  const weeksCount = getExpectedWeekCount(teams.length);

  const gf = bracket.grand_final;
  const anyPlayed = standings.some((r) => r.matchesPlayed > 0);
  const finalTop1 = gf.winner;
  const finalTop2 = gf.loser;
  const tentative1 = standings[0]?.team;
  const tentative2 = standings[1]?.team;

  return (
    <div className="space-y-4" data-testid={`regional-view-${regionCode.toLowerCase()}`}>
      {/* Compact Header & Stage Tabs */}
      <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-bold text-white">
                {leagueTitle} Season {seasonNumber}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-[2px] border border-[#2c4a35] bg-[#16291a] px-2 py-0.5 text-[11px] font-medium text-[#86efac]">
                <Activity className="h-3 w-3" />
                Live Sync ({idPlayed}/{idTotal} → {regionalPlayed}/{regionalTotal} Match)
              </span>
              {canChangeSeriesMode ? (
                <select
                  aria-label={`Format Seri ${leagueTitle}`}
                  data-testid={`regional-${regionCode.toLowerCase()}-series-select`}
                  value={seriesMode}
                  onChange={(e) => onChangeSeriesMode(e.target.value as RegionalSeriesMode)}
                  className="rounded-[2px] border border-[#3a3d42] bg-[#22252b] px-2 py-0.5 text-[11px] font-medium text-[#fde68a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]"
                >
                  <option value="bo3">Format Reg: Bo3</option>
                  <option value="bo2">Format Reg: Bo2 (Bisa Seri)</option>
                </select>
              ) : (
                <span
                  data-testid={`regional-${regionCode.toLowerCase()}-series-badge`}
                  className={`inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px] font-medium ${
                    seriesMode === 'bo2'
                      ? 'border-[#854d0e] bg-[#2a220e] text-[#fde68a]'
                      : 'border-[#3a3d42] bg-[#22252b] text-[#cbd5e1]'
                  }`}
                >
                  {seriesMode === 'bo2' ? 'Bo2 · Bisa Seri' : 'Bo3'}
                </span>
              )}
              {canChangePlayoffFormat && onChangePlayoffFormat ? (
                <select
                  aria-label={`Format Bracket ${leagueTitle}`}
                  data-testid={`regional-${regionCode.toLowerCase()}-format-select`}
                  value={playoffFormat}
                  onChange={(e) => onChangePlayoffFormat(e.target.value as PlayoffFormat)}
                  className="rounded-[2px] border border-[#3a3d42] bg-[#22252b] px-2 py-0.5 text-[11px] font-medium text-[#93c5fd] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]"
                >
                  {ALL_MPL_PLAYOFF_FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      Bracket: {getPlayoffFormatMeta(fmt, teams.length).shortLabel}
                    </option>
                  ))}
                </select>
              ) : (
                <span
                  data-testid={`regional-${regionCode.toLowerCase()}-format-badge`}
                  className="inline-flex items-center rounded-[2px] border border-[#3f444d] bg-[#1e2127] px-2 py-0.5 text-[11px] font-medium text-[#93c5fd]"
                >
                  {formatMeta.shortLabel}
                </span>
              )}
              {expansionNotice && (
                <span
                  data-testid={`expansion-badge-${regionCode.toLowerCase()}`}
                  className="inline-flex items-center rounded-[2px] border border-[#1d4ed8] bg-[#172554] px-2 py-0.5 text-[11px] font-semibold text-[#93c5fd]"
                >
                  + Tim Baru: {expansionNotice}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[#9ca3af]">
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" />
                Kuota {targetIntlEvent}:{' '}
                <strong className="font-semibold text-[#e5e7eb]">
                  {finalTop1 && finalTop2
                    ? `#1 ${finalTop1.shortName} & #2 ${finalTop2.shortName} (Final)`
                    : anyPlayed && tentative1 && tentative2
                      ? `Sementara ${tentative1.shortName}, ${tentative2.shortName} (Menunggu Final)`
                      : 'Menunggu hasil pertandingan'}
                </strong>
              </span>
              <span className="text-[#4b5563]">·</span>
              <span>
                {teams.length} Tim ({meetings === 1 ? 'Single RR 1×' : 'Double RR 2×'} ·{' '}
                {seriesMode === 'bo2' ? 'Bo2 Seri 1-1' : 'Bo3'} · Week 1–{weeksCount})
              </span>
            </div>
          </div>

          <div className="flex items-center rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
            <button
              type="button"
              data-testid={`regional-${regionCode.toLowerCase()}-tab-standings`}
              onClick={() => setSubTab('standings')}
              className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                subTab === 'standings' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              Klasemen &amp; Matrix
            </button>
            <button
              type="button"
              data-testid={`regional-${regionCode.toLowerCase()}-tab-schedule`}
              onClick={() => setSubTab('schedule')}
              className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                subTab === 'schedule' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              Jadwal Match
            </button>
            <button
              type="button"
              data-testid={`regional-${regionCode.toLowerCase()}-tab-playoffs`}
              onClick={() => setSubTab('playoffs')}
              className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                subTab === 'playoffs' ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              Playoffs
            </button>
          </div>
        </div>
      </div>

      {subTab === 'standings' ? (
        <section aria-label={`${leagueTitle} Standings and Cross Table`}>
          <div className="flex flex-col items-start gap-4 xl:flex-row">
            <div className="w-full xl:w-[440px] xl:shrink-0">
              <RegularSeasonTable
                standings={standings}
                selectedTeamId={selectedTeamId}
                playoffFormat={playoffFormat}
                seriesMode={seriesMode}
                teamPowers={teamPowers}
                teamTrajectories={teamTrajectories}
                onSelectTeam={(id) => setSelectedTeamId((prev) => (prev === id ? null : id))}
              />
            </div>

            <div className="w-full min-w-0 flex-1">
              <CrossTable
                teams={teams}
                matchups={matchups}
                selectedTeamId={selectedTeamId}
                readOnly
                onEditMatchup={() => {}}
              />
            </div>
          </div>
        </section>
      ) : subTab === 'schedule' ? (
        <section aria-label={`${leagueTitle} Match Schedule`}>
          <MatchScheduleGrid
            teams={teams}
            matchups={matchups}
            selectedTeamId={selectedTeamId}
            seriesMode={seriesMode}
            readOnly
          />
        </section>
      ) : (
        <section aria-label={`${leagueTitle} Playoffs`} className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-bold text-[#eceff4]">
              {formatMeta.label} — {leagueTitle} Season {seasonNumber}
            </h3>
            <span className="text-[11.5px] text-[#8b949e]">
              {formatMeta.description} · Juara &amp; Runner-Up lolos ke {targetIntlEvent}
            </span>
          </div>
          <PlayoffsBracket
            bracket={bracket}
            playoffFormat={playoffFormat}
            readOnly
            onEditPlayoffMatch={() => {}}
          />
        </section>
      )}
    </div>
  );
}
