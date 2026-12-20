import type { PlayoffFormat, RegionalSeriesMode, StandingRow, TeamId } from '../types/mpl';
import { getPlayoffFormatMeta } from '../utils/standings';
import {
  getEffectiveTeamPower,
  TEAM_TRAJECTORY_META,
  type TeamTrendSnapshot,
} from '../utils/teamTrends';
import { TeamLogo } from './TeamLogo';

interface RegularSeasonTableProps {
  standings: StandingRow[];
  selectedTeamId: TeamId | null;
  playoffFormat?: PlayoffFormat;
  seriesMode?: RegionalSeriesMode;
  teamPowers?: Record<TeamId, number>;
  teamTrajectories?: Record<TeamId, TeamTrendSnapshot>;
  onSelectTeam: (teamId: TeamId) => void;
}

export function RegularSeasonTable({
  standings,
  selectedTeamId,
  playoffFormat = 'playin',
  seriesMode = 'bo3',
  teamPowers,
  teamTrajectories,
  onSelectTeam,
}: RegularSeasonTableProps) {
  const formatMeta = getPlayoffFormatMeta(playoffFormat, standings.length);
  const showDraws = seriesMode === 'bo2' || standings.some((r) => r.matchDraws > 0);

  return (
    <div
      className="w-full overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]"
      data-testid="regular-season-table"
    >
      {/* Liquipedia Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2">
        <h2 className="text-[15px] font-bold leading-tight text-[#eceff4]">Regular Season</h2>
        <span
          data-testid="regular-season-format-badge"
          className="rounded-[2px] border border-[#3f444d] bg-[#1e2127] px-2 py-0.5 text-[10.5px] font-semibold text-[#93c5fd]"
        >
          {formatMeta.shortLabel}
          {showDraws ? ' · Bo2 Seri' : ''}
        </span>
      </div>

      {/* Table Header */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#34373d] bg-[#1e2024] text-[12px] font-bold text-[#d8dce3]">
              <th className="w-[38px] py-2 text-center">#</th>
              <th className="w-[34px] py-2 text-center" aria-label="Rank change" />
              <th className="py-2 pl-1.5 pr-3 text-left">Participant</th>
              <th className="min-w-[58px] px-2 py-2 text-center">Match</th>
              <th className="min-w-[60px] px-2 py-2 text-center">Game</th>
              <th className="min-w-[40px] px-1.5 py-2 text-center">Pts</th>
              <th className="min-w-[44px] pl-1.5 pr-3 py-2 text-center">GD</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row) => {
              const isSelected = selectedTeamId === row.team.id;
              const rowBg =
                row.qualificationZone === 'playoffs'
                  ? isSelected
                    ? 'bg-[#21421b]'
                    : 'bg-[#172e13] hover:bg-[#1e3b19]'
                  : row.qualificationZone === 'playin'
                    ? isSelected
                      ? 'bg-[#3d3011]'
                      : 'bg-[#2a210c] hover:bg-[#352a10]'
                    : isSelected
                      ? 'bg-[#461b1b]'
                      : 'bg-[#331515] hover:bg-[#3e1a1a]';

              const rowBorder =
                row.qualificationZone === 'playoffs'
                  ? 'border-b border-[#253e20]'
                  : row.qualificationZone === 'playin'
                    ? 'border-b border-[#3e3217]'
                    : 'border-b border-[#462020]';

              const rankBadgeBg =
                row.qualificationZone === 'playoffs'
                  ? 'bg-[#188818]'
                  : row.qualificationZone === 'playin'
                    ? 'bg-[#b45309]'
                    : 'bg-[#991818]';

              return (
                <tr
                  key={row.team.id}
                  data-testid={`standing-row-${row.team.id}`}
                  data-zone={row.qualificationZone}
                  className={`${rowBg} ${rowBorder} transition-colors duration-150 last:border-b-0`}
                >
                  {/* Rank # */}
                  <td className="px-1.5 py-1.5 text-center">
                    <span
                      className={`inline-flex h-[22px] w-[24px] items-center justify-center rounded-[2px] text-[12px] font-bold text-white tabular-nums ${rankBadgeBg}`}
                    >
                      {row.rank}
                    </span>
                  </td>

                  {/* Rank Change */}
                  <td className="py-1.5 text-center text-[11px] font-semibold tabular-nums">
                    {row.rankDelta > 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-[#4ade80]">
                        <span aria-hidden="true" className="text-[9px] leading-none">
                          ▲
                        </span>
                        {row.rankDelta}
                      </span>
                    ) : row.rankDelta < 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-[#f87171]">
                        <span aria-hidden="true" className="text-[9px] leading-none">
                          ▼
                        </span>
                        {Math.abs(row.rankDelta)}
                      </span>
                    ) : (
                      <span className="text-[#9ca3af]">—</span>
                    )}
                  </td>

                  {/* Participant */}
                  <td className="py-1.5 pl-1.5 pr-2">
                    <button
                      type="button"
                      onClick={() => onSelectTeam(row.team.id)}
                      className="group flex max-w-[190px] items-center gap-2 rounded-sm text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#70b0ff]"
                    >
                      <TeamLogo teamId={row.team.id} size={20} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-normal leading-tight text-[#70b0ff] group-hover:underline">
                          {row.team.name}
                        </div>
                        {teamTrajectories?.[row.team.id] && (() => {
                          const trend = teamTrajectories[row.team.id];
                          const meta = TEAM_TRAJECTORY_META[trend.trajectory];
                          const pwr = getEffectiveTeamPower(row.team, teamPowers);
                          const dStr = trend.delta > 0 ? `+${trend.delta}` : `${trend.delta}`;
                          return (
                            <div
                              title={`PWR ${pwr} (${dStr}) · ${trend.reason ?? meta.description}`}
                              className="flex items-center gap-1.5 truncate font-mono text-[9.5px] leading-tight opacity-90"
                            >
                              <span className="text-[#9ca3af]">PWR {pwr}</span>
                              <span className="font-semibold" style={{ color: meta.accentColor }}>
                                {meta.shortTag}
                              </span>
                            </div>
                          );
                        })()}
                      </div>
                    </button>
                  </td>

                  {/* Match W-L or W-D-L */}
                  <td className="px-2 py-1.5 text-center text-[13px] text-[#e5e7eb] tabular-nums whitespace-nowrap">
                    {showDraws
                      ? `${row.matchWins} - ${row.matchDraws} - ${row.matchLosses}`
                      : `${row.matchWins} - ${row.matchLosses}`}
                  </td>

                  {/* Game W-L */}
                  <td className="px-2 py-1.5 text-center text-[13px] text-[#e5e7eb] tabular-nums whitespace-nowrap">
                    {row.gameWins} - {row.gameLosses}
                  </td>

                  {/* Pts */}
                  <td className="px-1.5 py-1.5 text-center text-[13px] font-bold text-white tabular-nums">
                    {row.points}
                  </td>

                  {/* GD */}
                  <td className="pl-1.5 pr-3 py-1.5 text-center text-[13px] text-[#e5e7eb] tabular-nums">
                    {row.gameDiff > 0 ? `+${row.gameDiff}` : row.gameDiff}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Qualification Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#2d3036] bg-[#181a1e] px-3 py-2 text-[11px] text-[#9ca3af]">
        {playoffFormat === 'playin' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#188818]" aria-hidden="true" />
              #1–5: Lolos Playoffs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#b45309]" aria-hidden="true" />
              #6–8: Play-In Perebutan #6
            </span>
            {standings.length > 8 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#991818]" aria-hidden="true" />
                {standings.length === 9 ? '#9' : `#9–${standings.length}`}: Tereliminasi
              </span>
            )}
          </>
        ) : formatMeta.cutoff === 8 ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#188818]" aria-hidden="true" />
              #1–8: Lolos Playoffs ({formatMeta.shortLabel})
            </span>
            {standings.length > 8 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#991818]" aria-hidden="true" />
                {standings.length === 9 ? '#9' : `#9–${standings.length}`}: Tereliminasi
              </span>
            )}
          </>
        ) : formatMeta.cutoff === 4 ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#188818]" aria-hidden="true" />
              #1–4: Lolos Playoffs ({formatMeta.shortLabel})
            </span>
            {standings.length > 4 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#991818]" aria-hidden="true" />
                #5–{standings.length}: Tereliminasi
              </span>
            )}
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#188818]" aria-hidden="true" />
              #1–6: Lolos Playoffs ({formatMeta.shortLabel})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#991818]" aria-hidden="true" />
              #7–{standings.length}: Tereliminasi
            </span>
          </>
        )}
        {showDraws && (
          <span className="ml-auto text-[10.5px] text-[#fbbf24]">
            Bo2 Seri: Menang 3p · Seri 1p · Kalah 0p
          </span>
        )}
      </div>
    </div>
  );
}
