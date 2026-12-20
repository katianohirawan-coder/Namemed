import { Eye, EyeOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  PairMatchup,
  RegionalSeriesMode,
  ScheduledMatchLeg,
  Team,
  TeamId,
} from '../types/mpl';
import { buildWeekDaySchedule } from '../utils/schedule';
import { TeamLogo } from './TeamLogo';

interface MatchScheduleGridProps {
  teams: Team[];
  matchups: Record<string, PairMatchup>;
  selectedTeamId: TeamId | null;
  seriesMode?: RegionalSeriesMode;
  readOnly?: boolean;
  onEditLeg?: (match: ScheduledMatchLeg) => void;
}

export function MatchScheduleGrid({
  teams,
  matchups,
  selectedTeamId,
  seriesMode = 'bo3',
  readOnly = false,
  onEditLeg,
}: MatchScheduleGridProps) {
  const weeks = useMemo(() => buildWeekDaySchedule(matchups), [matchups]);
  const teamMap = useMemo(() => {
    const map: Record<string, Team> = {};
    for (const t of teams) map[t.id] = t;
    return map;
  }, [teams]);

  const [hiddenWeeks, setHiddenWeeks] = useState<Record<number, boolean>>({});

  const allHidden = weeks.length > 0 && weeks.every((w) => hiddenWeeks[w.week]);

  const toggleWeek = (week: number) => {
    setHiddenWeeks((prev) => ({ ...prev, [week]: !prev[week] }));
  };

  const toggleAllWeeks = () => {
    const nextVal = !allHidden;
    const next: Record<number, boolean> = {};
    for (const w of weeks) next[w.week] = nextVal;
    setHiddenWeeks(next);
  };

  return (
    <div className="space-y-2.5" data-testid="match-schedule-grid">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-bold text-[#eceff4]">
            Jadwal &amp; Hasil Pertandingan (Week 1–{weeks.length})
          </h3>
          {readOnly && (
            <span className="rounded-[2px] border border-[#3a3d42] bg-[#1e2127] px-2 py-0.5 text-[10.5px] text-[#9ca3af]">
              Sinkronisasi Live
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!readOnly && (
            <span className="text-[11.5px] text-[#8b949e]">
              Klik ikon <span className="font-bold text-[#c9ced6]">ⓘ</span> untuk mengisi skor{' '}
              {seriesMode === 'bo2' ? 'Bo2 (Bisa Seri)' : 'Bo3'}
            </span>
          )}
          <button
            type="button"
            onClick={toggleAllWeeks}
            className="inline-flex items-center gap-1 rounded-[3px] border border-[#3a3d42] bg-[#202328] px-2.5 py-1 text-[11px] font-medium text-[#d1d5db] hover:bg-[#2a2e35] hover:text-white"
          >
            {allHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>{allHidden ? 'Tampilkan Semua' : 'Sembunyikan Semua'}</span>
          </button>
        </div>
      </div>

      {/* Liquipedia 3-Column Week Grid */}
      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
        {weeks.map((weekBlock) => {
          const isHidden = Boolean(hiddenWeeks[weekBlock.week]);

          return (
            <div
              key={weekBlock.week}
              data-testid={`week-card-${weekBlock.week}`}
              className="overflow-hidden rounded-[3px] border border-[#3a3d42] bg-[#1a1c20]"
            >
              {/* Week Header Bar */}
              <div className="relative flex h-[34px] items-center justify-center border-b border-[#3a3d42] bg-[#27292e] px-2">
                <span className="text-[13.5px] font-bold text-[#eceff4]">
                  Week {weekBlock.week}
                </span>
                <button
                  type="button"
                  onClick={() => toggleWeek(weekBlock.week)}
                  data-testid={`toggle-week-${weekBlock.week}`}
                  className="absolute right-2 inline-flex items-center gap-1 rounded-[3px] border border-[#4a4e56] bg-[#1d2025] px-2 py-0.5 text-[11px] font-medium text-[#e5e7eb] hover:bg-[#2a2e35]"
                >
                  {isHidden ? (
                    <>
                      <Eye className="h-3 w-3" />
                      <span>Show</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3 w-3" />
                      <span>Hide</span>
                    </>
                  )}
                </button>
              </div>

              {!isHidden && (
                <div>
                  {weekBlock.days.map((dayGroup) => (
                    <div key={`${weekBlock.week}-d${dayGroup.day}`}>
                      {/* Day Bar */}
                      <div className="flex h-[24px] items-center justify-center border-b border-[#2e3138] bg-[#202328] text-[12px] font-bold text-[#e1e4e8]">
                        Day {dayGroup.day}
                      </div>

                      {/* Match Rows */}
                      {dayGroup.matches.map((m) => {
                        const leftTeam = teamMap[m.leftTeamId];
                        const rightTeam = teamMap[m.rightTeamId];
                        if (!leftTeam || !rightTeam) return null;

                        const played = m.leftGames !== null && m.rightGames !== null;
                        const leftWon = played && m.leftGames! > m.rightGames!;
                        const rightWon = played && m.rightGames! > m.leftGames!;
                        const isDraw = played && m.leftGames === m.rightGames;

                        const matchesFilter =
                          selectedTeamId === null ||
                          selectedTeamId === m.leftTeamId ||
                          selectedTeamId === m.rightTeamId;

                        const rowInteractive = !readOnly && Boolean(onEditLeg);

                        const rowInner = (
                          <div
                            className={`flex h-[32px] w-full items-stretch border-b border-[#2e3138] transition-opacity last:border-b-0 ${
                              matchesFilter ? 'opacity-100' : 'opacity-40'
                            } ${
                              selectedTeamId !== null && matchesFilter
                                ? 'ring-1 ring-inset ring-[#70b0ff]/50'
                                : ''
                            }`}
                          >
                            {/* Left Team Half */}
                            <div
                              className={`flex min-w-0 flex-1 items-center justify-end gap-2 px-2.5 ${
                                leftWon
                                  ? 'bg-[#194a17]'
                                  : isDraw
                                    ? 'bg-[#362c0e]'
                                    : 'bg-[#1b1d21]'
                              }`}
                            >
                              <span
                                className={`truncate text-[12px] ${
                                  leftWon
                                    ? 'font-bold text-white'
                                    : isDraw
                                      ? 'font-medium text-[#fde68a]'
                                      : 'font-normal text-[#d4d8de]'
                                }`}
                              >
                                {leftTeam.shortName}
                              </span>
                              <TeamLogo teamId={leftTeam.id} size={18} />
                            </div>

                            {/* Center Score & Info Badge */}
                            <div className="flex w-[68px] shrink-0 items-center justify-between border-x border-[#2e3138] bg-[#17191d] px-2 text-[12px] tabular-nums">
                              <span
                                className={
                                  leftWon
                                    ? 'font-bold text-white'
                                    : isDraw
                                      ? 'font-bold text-[#fde68a]'
                                      : played
                                        ? 'text-[#c5cad3]'
                                        : 'text-[#6b7280]'
                                }
                              >
                                {played ? m.leftGames : '-'}
                              </span>
                              <span
                                aria-hidden="true"
                                className={`flex h-[14px] w-[14px] items-center justify-center rounded-full text-[9.5px] font-bold leading-none ${
                                  rowInteractive
                                    ? 'bg-[#c9ced6] text-[#16181c] group-hover:bg-[#70b0ff]'
                                    : 'bg-[#4b515b] text-[#d1d5db]'
                                }`}
                              >
                                i
                              </span>
                              <span
                                className={
                                  rightWon
                                    ? 'font-bold text-white'
                                    : isDraw
                                      ? 'font-bold text-[#fde68a]'
                                      : played
                                        ? 'text-[#c5cad3]'
                                        : 'text-[#6b7280]'
                                }
                              >
                                {played ? m.rightGames : '-'}
                              </span>
                            </div>

                            {/* Right Team Half */}
                            <div
                              className={`flex min-w-0 flex-1 items-center justify-start gap-2 px-2.5 ${
                                rightWon
                                  ? 'bg-[#194a17]'
                                  : isDraw
                                    ? 'bg-[#362c0e]'
                                    : 'bg-[#1b1d21]'
                              }`}
                            >
                              <TeamLogo teamId={rightTeam.id} size={18} />
                              <span
                                className={`truncate text-[12px] ${
                                  rightWon
                                    ? 'font-bold text-white'
                                    : isDraw
                                      ? 'font-medium text-[#fde68a]'
                                      : 'font-normal text-[#d4d8de]'
                                }`}
                              >
                                {rightTeam.shortName}
                              </span>
                            </div>
                          </div>
                        );

                        if (rowInteractive) {
                          return (
                            <button
                              key={`${m.pairKey}-${m.leg}`}
                              type="button"
                              data-testid={`sched-match-${m.pairKey}-${m.leg}`}
                              onClick={() => onEditLeg?.(m)}
                              aria-label={`Edit Week ${m.week} Day ${m.day}: ${leftTeam.name} vs ${rightTeam.name}`}
                              className="group block w-full text-left transition-colors hover:brightness-110 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#70b0ff]"
                            >
                              {rowInner}
                            </button>
                          );
                        }

                        return (
                          <div
                            key={`${m.pairKey}-${m.leg}`}
                            data-testid={`sched-match-${m.pairKey}-${m.leg}`}
                          >
                            {rowInner}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
