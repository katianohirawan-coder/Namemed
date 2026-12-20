import { useMemo, useState } from 'react';
import { TEAM_MAP, TEAMS } from '../data/initialData';
import type { LegScore, PairMatchup, TeamId } from '../types/mpl';
import { TeamLogo } from './TeamLogo';

interface ScheduleEditorPanelProps {
  matchups: Record<string, PairMatchup>;
  selectedTeamId: TeamId | null;
  onSelectTeam: (teamId: TeamId | null) => void;
  onUpdateMatch: (
    pairKey: string,
    leg: 'leg1' | 'leg2',
    score: LegScore | null
  ) => void;
}

interface FlatMatchItem {
  pairKey: string;
  leg: 'leg1' | 'leg2';
  week: number;
  team1Id: TeamId;
  team2Id: TeamId;
  score: LegScore | null;
}

export function ScheduleEditorPanel({
  matchups,
  selectedTeamId,
  onSelectTeam,
  onUpdateMatch,
}: ScheduleEditorPanelProps) {
  const [activeLeg, setActiveLeg] = useState<'all' | 'leg1' | 'leg2'>('all');
  const [activeWeek, setActiveWeek] = useState<number | 'all'>('all');

  const items = useMemo(() => {
    const list: FlatMatchItem[] = [];
    for (const [pairKey, pair] of Object.entries(matchups)) {
      list.push({
        pairKey,
        leg: 'leg1',
        week: pair.leg1Week,
        team1Id: pair.team1Id,
        team2Id: pair.team2Id,
        score: pair.leg1,
      });
      list.push({
        pairKey,
        leg: 'leg2',
        week: pair.leg2Week,
        team1Id: pair.team1Id,
        team2Id: pair.team2Id,
        score: pair.leg2,
      });
    }

    return list
      .filter((item) => {
        if (activeLeg !== 'all' && item.leg !== activeLeg) return false;
        if (activeWeek !== 'all' && item.week !== activeWeek) return false;
        if (
          selectedTeamId &&
          item.team1Id !== selectedTeamId &&
          item.team2Id !== selectedTeamId
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.week !== b.week) return a.week - b.week;
        if (a.leg !== b.leg) return a.leg === 'leg1' ? -1 : 1;
        return a.pairKey.localeCompare(b.pairKey);
      });
  }, [matchups, activeLeg, activeWeek, selectedTeamId]);

  const scorePresets: { label: string; t1: number; t2: number }[] = [
    { label: '2-0', t1: 2, t2: 0 },
    { label: '2-1', t1: 2, t2: 1 },
    { label: '1-2', t1: 1, t2: 2 },
    { label: '0-2', t1: 0, t2: 2 },
  ];

  return (
    <div
      className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]"
      data-testid="schedule-editor-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3a3d42] bg-[#25282e] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[14px] font-bold text-[#eceff4]">
            Editor Hasil Pertandingan (Bo3)
          </h3>
          <span className="text-[12px] text-[#9ca3af]">
            · {items.length} pertandingan ditampilkan
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-[3px] border border-[#3a3d42] bg-[#1a1c20] p-0.5 text-[12px]">
            {(
              [
                ['all', 'Semua Leg'],
                ['leg1', 'Leg 1'],
                ['leg2', 'Leg 2'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setActiveLeg(val)}
                className={`rounded-[2px] px-2.5 py-1 transition-colors whitespace-nowrap ${
                  activeLeg === val
                    ? 'bg-[#323741] font-semibold text-white'
                    : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter Week"
            value={activeWeek}
            onChange={(e) =>
              setActiveWeek(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="rounded-[3px] border border-[#3a3d42] bg-[#1a1c20] px-2.5 py-1 text-[12px] text-[#e5e7eb] focus:border-[#70b0ff] focus:outline-none"
          >
            <option value="all">Semua Week</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => (
              <option key={w} value={w}>
                Week {w}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Tim"
            value={selectedTeamId ?? 'all'}
            onChange={(e) =>
              onSelectTeam(e.target.value === 'all' ? null : (e.target.value as TeamId))
            }
            className="rounded-[3px] border border-[#3a3d42] bg-[#1a1c20] px-2.5 py-1 text-[12px] text-[#e5e7eb] focus:border-[#70b0ff] focus:outline-none"
          >
            <option value="all">Semua Tim</option>
            {TEAMS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Matches Grid */}
      <div className="grid max-h-[380px] grid-cols-1 gap-px overflow-y-auto bg-[#2e3137] lg:grid-cols-2">
        {items.map((item) => {
          const t1 = TEAM_MAP[item.team1Id];
          const t2 = TEAM_MAP[item.team2Id];

          return (
            <div
              key={`${item.pairKey}-${item.leg}`}
              className="flex flex-wrap items-center justify-between gap-2 bg-[#1a1c20] px-3.5 py-2 hover:bg-[#202329]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-[54px] shrink-0 text-[11px] font-medium text-[#9ca3af] tabular-nums">
                  {item.leg === 'leg1' ? 'L1' : 'L2'} · W{item.week}
                </span>

                <div className="flex items-center gap-1.5 min-w-0">
                  <TeamLogo teamId={t1.id} size={18} />
                  <span
                    className={`truncate text-[12.5px] ${
                      item.score && item.score.team1Games > item.score.team2Games
                        ? 'font-bold text-white'
                        : 'text-[#d1d5db]'
                    }`}
                  >
                    {t1.shortName}
                  </span>
                </div>

                <span className="text-[11px] text-[#6b7280]">vs</span>

                <div className="flex items-center gap-1.5 min-w-0">
                  <TeamLogo teamId={t2.id} size={18} />
                  <span
                    className={`truncate text-[12.5px] ${
                      item.score && item.score.team2Games > item.score.team1Games
                        ? 'font-bold text-white'
                        : 'text-[#d1d5db]'
                    }`}
                  >
                    {t2.shortName}
                  </span>
                </div>
              </div>

              {/* Quick score toggle buttons */}
              <div className="flex items-center gap-1 shrink-0">
                {scorePresets.map((p) => {
                  const isActive =
                    item.score?.team1Games === p.t1 && item.score?.team2Games === p.t2;
                  const winSide = p.t1 > p.t2;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onUpdateMatch(item.pairKey, item.leg, {
                          team1Games: p.t1,
                          team2Games: p.t2,
                        })
                      }
                      className={`rounded-[2px] border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                        isActive
                          ? winSide
                            ? 'border-[#22c55e] bg-[#195b17] text-white'
                            : 'border-[#ef4444] bg-[#651717] text-white'
                          : 'border-[#35383f] bg-[#22252b] text-[#c5cad3] hover:bg-[#2c3038]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onUpdateMatch(item.pairKey, item.leg, null)}
                  title="Kosongkan skor"
                  className={`rounded-[2px] border px-2 py-0.5 text-[11px] transition-colors ${
                    item.score === null
                      ? 'border-[#70b0ff] bg-[#283344] text-white'
                      : 'border-[#35383f] bg-[#22252b] text-[#9ca3af] hover:bg-[#2c3038]'
                  }`}
                >
                  -
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
