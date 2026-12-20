import { useState } from 'react';
import type {
  GslMatchId,
  IntlResolvedMatch,
  IntlSeriesScore,
  Ko12MatchId,
  Ko16MatchId,
  Ko4MatchId,
  Ko6MatchId,
  MscKnockoutMatchId,
  MSeriesKnockoutMatchId,
  ResolvedGslGroup,
  ResolvedRoundRobinStage,
  RoundRobinGroupKey,
  RoundRobinMatchNode,
  SwissMatchNode,
} from '../types/international';
import type { ResolvedSwissStage } from '../utils/international';
import { IntlTeamBadge } from './TeamLogo';

const CARD_W = 208;
const CARD_H = 56;
const DOUBLE_CARD_W = 186;

export function IntlBracketCard({
  match,
  x,
  y,
  width = CARD_W,
  testId,
  readOnly,
  onClick,
}: {
  match: IntlResolvedMatch;
  x: number;
  y: number;
  width?: number;
  testId: string;
  readOnly: boolean;
  onClick: () => void;
}) {
  const topWon = match.winner !== null && match.topTeam?.id === match.winner.id;
  const botWon = match.winner !== null && match.bottomTeam?.id === match.winner.id;
  const compact = width < 200;

  return (
    <div
      style={{ left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${CARD_H}px` }}
      className="absolute select-none"
    >
      <button
        type="button"
        disabled={readOnly}
        onClick={onClick}
        data-testid={testId}
        className={`group relative flex h-full w-full flex-col overflow-visible rounded-[2px] border border-[#3f434a] bg-[#1e2025] text-left transition-colors ${
          readOnly
            ? 'cursor-default opacity-95'
            : 'hover:border-[#70b0ff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]'
        }`}
      >
        <div className="flex h-[27px] w-full items-center justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 px-2">
            {match.topTeam ? (
              <>
                <IntlTeamBadge team={match.topTeam} size={compact ? 16 : 17} />
                <span
                  className={`truncate ${compact ? 'text-[11.5px]' : 'text-[12px]'} ${
                    topWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
                  }`}
                >
                  {match.topTeam.name}
                </span>
              </>
            ) : (
              <span className="truncate text-[10.5px] italic text-[#8a9099]">
                {match.topPlaceholder}
              </span>
            )}
          </div>
          <div
            className={`flex h-full ${compact ? 'w-[24px]' : 'w-[26px]'} shrink-0 items-center justify-center border-l border-[#33373d] text-[12px] tabular-nums ${
              topWon ? 'font-bold text-white' : 'text-[#d4d8de]'
            }`}
          >
            {match.topScore !== null ? match.topScore : '-'}
          </div>
        </div>

        <div className="flex h-[28px] w-full items-center justify-between border-t border-[#33373d]">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 px-2">
            {match.bottomTeam ? (
              <>
                <IntlTeamBadge team={match.bottomTeam} size={compact ? 16 : 17} />
                <span
                  className={`truncate ${compact ? 'text-[11.5px]' : 'text-[12px]'} ${
                    botWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
                  }`}
                >
                  {match.bottomTeam.name}
                </span>
              </>
            ) : (
              <span className="truncate text-[10.5px] italic text-[#8a9099]">
                {match.bottomPlaceholder}
              </span>
            )}
          </div>
          <div
            className={`flex h-full ${compact ? 'w-[24px]' : 'w-[26px]'} shrink-0 items-center justify-center border-l border-[#33373d] text-[12px] tabular-nums ${
              botWon ? 'font-bold text-white' : 'text-[#d4d8de]'
            }`}
          >
            {match.bottomScore !== null ? match.bottomScore : '-'}
          </div>
        </div>

        {!readOnly && (
          <span
            aria-hidden="true"
            className="absolute -right-[7px] top-1/2 z-10 flex h-[14px] w-[14px] -translate-y-1/2 items-center justify-center rounded-full bg-[#c9ced6] text-[9.5px] font-bold leading-none text-[#16181c] group-hover:bg-[#70b0ff]"
          >
            i
          </span>
        )}
      </button>
    </div>
  );
}

function HeaderBox({
  label,
  x,
  y,
  width = CARD_W,
  height = 26,
}: {
  label: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
}) {
  return (
    <div
      style={{ left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` }}
      className="absolute flex items-center justify-center rounded-[3px] border border-[#3d4148] bg-[#25282e] px-2 text-[11.5px] text-[#e5e7eb]"
    >
      {label}
    </div>
  );
}

export function GslStagePanel({
  prefix,
  groupA,
  groupB,
  readOnly,
  lockedHint,
  onEditMatch,
}: {
  prefix: string;
  groupA: ResolvedGslGroup;
  groupB: ResolvedGslGroup;
  readOnly: boolean;
  lockedHint?: string;
  onEditMatch: (group: 'A' | 'B', matchId: GslMatchId) => void;
}) {
  const [activeGroup, setActiveGroup] = useState<'A' | 'B'>('A');
  const currentGroup = activeGroup === 'A' ? groupA : groupB;
  const m = currentGroup.matches;

  const col1X = 10;
  const col2X = 258;
  const col3X = 506;
  const col4X = 754;
  const lineColor = '#8a909a';

  const qf1Y = 38;
  const qf2Y = 106;
  const qf3Y = 178;
  const qf4Y = 246;
  const ub1Y = 72;
  const ub2Y = 212;
  const lbHeaderY = 326;
  const lb1Y = 364;
  const lb2Y = 446;
  const dec1Y = 364;
  const dec2Y = 446;

  return (
    <section className="space-y-4" aria-label="GSL Group Stage">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
          {(['A', 'B'] as const).map((g) => (
            <button
              key={g}
              type="button"
              data-testid={`${prefix}-group-tab-${g}`}
              onClick={() => setActiveGroup(g)}
              className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                activeGroup === g ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
              }`}
            >
              Group {g}
            </button>
          ))}
        </div>
        <span className="text-[11.5px] text-[#8b949e]">
          {readOnly
            ? (lockedHint ?? 'Preview Peserta · Terkunci sampai Final Split')
            : 'Undian Grup Acak · Top 4 per grup lolos ke Knockout'}
        </span>
      </div>

      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-3">
        <div className="relative mx-auto h-[520px] w-[976px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 976 520"
            fill="none"
            aria-hidden="true"
          >
            <path d={`M ${col1X + CARD_W} ${qf1Y + CARD_H / 2} H ${col1X + CARD_W + 20} V ${ub1Y + 13} H ${col2X}`} stroke={lineColor} strokeWidth="1.4" />
            <path d={`M ${col1X + CARD_W} ${qf2Y + CARD_H / 2} H ${col1X + CARD_W + 20} V ${ub1Y + 41} H ${col2X}`} stroke={lineColor} strokeWidth="1.4" />
            <path d={`M ${col1X + CARD_W} ${qf3Y + CARD_H / 2} H ${col1X + CARD_W + 20} V ${ub2Y + 13} H ${col2X}`} stroke={lineColor} strokeWidth="1.4" />
            <path d={`M ${col1X + CARD_W} ${qf4Y + CARD_H / 2} H ${col1X + CARD_W + 20} V ${ub2Y + 41} H ${col2X}`} stroke={lineColor} strokeWidth="1.4" />

            <line x1={col2X + CARD_W} y1={ub1Y + CARD_H / 2} x2={col4X} y2={ub1Y + CARD_H / 2} stroke="#188818" strokeWidth="1.4" strokeDasharray="4 3" />
            <line x1={col2X + CARD_W} y1={ub2Y + CARD_H / 2} x2={col4X} y2={ub2Y + CARD_H / 2} stroke="#188818" strokeWidth="1.4" strokeDasharray="4 3" />

            <line x1={col2X + CARD_W} y1={lb1Y + 41} x2={col3X} y2={dec1Y + 41} stroke={lineColor} strokeWidth="1.4" />
            <line x1={col2X + CARD_W} y1={lb2Y + 41} x2={col3X} y2={dec2Y + 41} stroke={lineColor} strokeWidth="1.4" />
            <line x1={col3X - 14} y1={dec1Y + 13} x2={col3X} y2={dec1Y + 13} stroke={lineColor} strokeWidth="1.4" />
            <line x1={col3X - 14} y1={dec2Y + 13} x2={col3X} y2={dec2Y + 13} stroke={lineColor} strokeWidth="1.4" />
            <line x1={col3X + CARD_W} y1={dec1Y + CARD_H / 2} x2={col4X} y2={dec1Y + CARD_H / 2} stroke="#188818" strokeWidth="1.4" strokeDasharray="4 3" />
            <line x1={col3X + CARD_W} y1={dec2Y + CARD_H / 2} x2={col4X} y2={dec2Y + CARD_H / 2} stroke="#188818" strokeWidth="1.4" strokeDasharray="4 3" />
          </svg>

          <HeaderBox label="Upper Quarterfinals (Bo3)" x={col1X} y={0} />
          <HeaderBox label="Upper Semifinals (Bo3)" x={col2X} y={0} />
          <HeaderBox label="Lolos Knockout (2-0)" x={col4X} y={0} />

          <HeaderBox label="Lower Round 1 (Bo3)" x={col2X} y={lbHeaderY} />
          <HeaderBox label="Lower Decider (Bo3)" x={col3X} y={lbHeaderY} />
          <HeaderBox label="Lolos Knockout (2-1)" x={col4X} y={lbHeaderY} />

          <IntlBracketCard match={m.qf1} x={col1X} y={qf1Y} testId={`${prefix}-${activeGroup}-qf1`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'qf1')} />
          <IntlBracketCard match={m.qf2} x={col1X} y={qf2Y} testId={`${prefix}-${activeGroup}-qf2`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'qf2')} />
          <IntlBracketCard match={m.qf3} x={col1X} y={qf3Y} testId={`${prefix}-${activeGroup}-qf3`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'qf3')} />
          <IntlBracketCard match={m.qf4} x={col1X} y={qf4Y} testId={`${prefix}-${activeGroup}-qf4`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'qf4')} />

          <IntlBracketCard match={m.ub1} x={col2X} y={ub1Y} testId={`${prefix}-${activeGroup}-ub1`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'ub1')} />
          <IntlBracketCard match={m.ub2} x={col2X} y={ub2Y} testId={`${prefix}-${activeGroup}-ub2`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'ub2')} />

          <IntlBracketCard match={m.lb1} x={col2X} y={lb1Y} testId={`${prefix}-${activeGroup}-lb1`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'lb1')} />
          <IntlBracketCard match={m.lb2} x={col2X} y={lb2Y} testId={`${prefix}-${activeGroup}-lb2`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'lb2')} />

          <IntlBracketCard match={m.dec1} x={col3X} y={dec1Y} testId={`${prefix}-${activeGroup}-dec1`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'dec1')} />
          <IntlBracketCard match={m.dec2} x={col3X} y={dec2Y} testId={`${prefix}-${activeGroup}-dec2`} readOnly={readOnly} onClick={() => onEditMatch(activeGroup, 'dec2')} />

          {[
            { team: currentGroup.qualifiers[0], label: `Group ${activeGroup} #1`, y: ub1Y },
            { team: currentGroup.qualifiers[1], label: `Group ${activeGroup} #2`, y: ub2Y },
            { team: currentGroup.qualifiers[2], label: `Group ${activeGroup} #3`, y: dec1Y },
            { team: currentGroup.qualifiers[3], label: `Group ${activeGroup} #4`, y: dec2Y },
          ].map((slot) => (
            <div
              key={slot.label}
              style={{ left: `${col4X}px`, top: `${slot.y}px`, width: `${CARD_W}px`, height: `${CARD_H}px` }}
              className="absolute flex items-center gap-2 rounded-[2px] border border-[#285e24] bg-[#162914] px-2.5"
            >
              {slot.team ? (
                <>
                  <IntlTeamBadge team={slot.team} size={20} />
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-bold text-white">{slot.team.name}</div>
                    <div className="text-[10.5px] text-[#86efac]">{slot.label}</div>
                  </div>
                </>
              ) : (
                <div>
                  <div className="text-[11.5px] italic text-[#9ca3af]">Menunggu {slot.label}</div>
                  <div className="text-[10.5px] text-[#6b7280]">Top 4 Lolos</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]">
        <div className="border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2 text-[13.5px] font-bold text-[#eceff4]">
          Group {activeGroup} Standings
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                <th className="w-10 py-2 text-center">#</th>
                <th className="py-2 pl-2">Team</th>
                <th className="px-2 py-2 text-center">Region</th>
                <th className="px-2 py-2 text-center">Match</th>
                <th className="px-2 py-2 text-center">Game</th>
                <th className="px-2 py-2 text-center">GD</th>
                <th className="px-3 py-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {currentGroup.standings.map((row, idx) => {
                const rowBg =
                  row.status === 'qualified'
                    ? 'bg-[#172e13] border-b border-[#253e20]'
                    : row.status === 'eliminated'
                      ? 'bg-[#331515] border-b border-[#462020]'
                      : 'bg-[#1b1d22] border-b border-[#2c2f36]';
                const badgeBg =
                  row.status === 'qualified'
                    ? 'bg-[#188818]'
                    : row.status === 'eliminated'
                      ? 'bg-[#991818]'
                      : 'bg-[#3f434a]';

                return (
                  <tr key={row.team.id} className={`${rowBg} last:border-b-0`}>
                    <td className="px-1.5 py-1.5 text-center">
                      <span
                        className={`inline-flex h-[20px] w-[22px] items-center justify-center rounded-[2px] text-[11.5px] font-bold text-white tabular-nums ${badgeBg}`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="py-1.5 pl-2 pr-2">
                      <div className="flex items-center gap-2">
                        <IntlTeamBadge team={row.team} size={18} />
                        <span className="truncate text-[12.5px] text-[#70b0ff]">{row.team.name}</span>
                      </div>
                    </td>
                    <td className="px-2 py-1.5 text-center text-[11.5px] text-[#9ca3af]">{row.team.region}</td>
                    <td className="px-2 py-1.5 text-center text-[12.5px] font-semibold text-white tabular-nums whitespace-nowrap">
                      {row.matchWins}-{row.matchLosses}
                    </td>
                    <td className="px-2 py-1.5 text-center text-[12.5px] text-[#d1d5db] tabular-nums whitespace-nowrap">
                      {row.gameWins}-{row.gameLosses}
                    </td>
                    <td className="px-2 py-1.5 text-center text-[12.5px] text-[#d1d5db] tabular-nums">
                      {row.gameDiff > 0 ? `+${row.gameDiff}` : row.gameDiff}
                    </td>
                    <td className="px-3 py-1.5 text-center text-[11.5px] whitespace-nowrap">
                      {row.status === 'qualified' ? (
                        <span className="text-[#86efac]">Knockout</span>
                      ) : row.status === 'eliminated' ? (
                        <span className="text-[#fca5a5]">Eliminated</span>
                      ) : (
                        <span className="text-[#9ca3af]">Active</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function MultiGroupRoundRobinPanel({
  prefix,
  rr,
  readOnly,
  lockedHint,
  onQuickSet,
  onEditMatch,
}: {
  prefix: string;
  rr: ResolvedRoundRobinStage;
  readOnly: boolean;
  lockedHint?: string;
  onQuickSet: (matchId: string, score: IntlSeriesScore) => void;
  onEditMatch: (match: RoundRobinMatchNode) => void;
}) {
  const keys = rr.activeKeys;
  const [selectedGroup, setSelectedGroup] = useState<RoundRobinGroupKey>('A');
  const activeGroup = keys.includes(selectedGroup) ? selectedGroup : keys[0];
  const current = rr.groups[activeGroup];
  const groupTeamCount = current.standings.length;
  const isBo2 = current.matches[0]?.bestOf === 2;
  const presets: [number, number][] = isBo2
    ? [
        [2, 0],
        [1, 1],
        [0, 2],
      ]
    : [
        [2, 0],
        [2, 1],
        [1, 2],
        [0, 2],
      ];

  return (
    <section
      className="space-y-4"
      aria-label={`${keys.length}x${groupTeamCount} Round Robin Group Stage`}
      data-testid={`${prefix}-rr-panel`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
          {keys.map((g) => {
            const grpMatches = rr.groups[g].matches;
            const doneCount = grpMatches.filter((m) => m.isCompleted).length;
            return (
              <button
                key={g}
                type="button"
                data-testid={`${prefix}-rr-tab-${g}`}
                onClick={() => setSelectedGroup(g)}
                className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                  activeGroup === g ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
                }`}
              >
                Group {g} ({doneCount}/{grpMatches.length})
              </button>
            );
          })}
        </div>
        <span className="text-[11.5px] text-[#8b949e]">
          {readOnly
            ? (lockedHint ?? 'Slot Terkunci · Menunggu Final Split')
            : isBo2
              ? `${keys.length} Grup × ${groupTeamCount} Tim (Bo2 Seri) · Undian Acak · Top ${rr.qualifiersPerGroup} lolos`
              : `${keys.length} Grup × ${groupTeamCount} Tim (Bo3) · Undian Acak · Top ${rr.qualifiersPerGroup} lolos`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Standings */}
        <div className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] xl:col-span-5">
          <div className="flex items-center justify-between border-b border-[#3a3d42] bg-[#27292e] px-3.5 py-2">
            <span className="text-[13.5px] font-bold text-[#eceff4]">
              Group {activeGroup} Standings ({groupTeamCount} Tim)
            </span>
            {isBo2 && (
              <span className="text-[10.5px] font-medium text-[#fde68a]">Bo2 · 3p/1p/0p</span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                  <th className="w-9 py-2 text-center">#</th>
                  <th className="py-2 pl-2">Team</th>
                  <th className="px-2 py-2 text-center">{isBo2 ? 'W-D-L' : 'Match'}</th>
                  {isBo2 && <th className="px-2 py-2 text-center">Pts</th>}
                  <th className="px-2 py-2 text-center">Game</th>
                  <th className="px-2 py-2 text-center">GD</th>
                  <th className="px-2.5 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {current.standings.map((row, idx) => {
                  const rowBg =
                    row.status === 'qualified'
                      ? 'bg-[#172e13] border-b border-[#253e20]'
                      : row.status === 'eliminated'
                        ? 'bg-[#331515] border-b border-[#462020]'
                        : 'bg-[#1b1d22] border-b border-[#2c2f36]';
                  const badgeBg =
                    row.status === 'qualified'
                      ? 'bg-[#188818]'
                      : row.status === 'eliminated'
                        ? 'bg-[#991818]'
                        : 'bg-[#3f434a]';

                  return (
                    <tr key={row.team.id} className={`${rowBg} last:border-b-0`}>
                      <td className="px-1.5 py-2 text-center">
                        <span
                          className={`inline-flex h-[20px] w-[22px] items-center justify-center rounded-[2px] text-[11.5px] font-bold text-white tabular-nums ${badgeBg}`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-2 pl-2 pr-2">
                        <div className="flex min-w-0 max-w-[165px] items-center gap-2 sm:max-w-[210px] xl:max-w-[175px]">
                          <IntlTeamBadge team={row.team} size={18} />
                          <span className="min-w-0 truncate text-[12.5px] text-[#70b0ff]">{row.team.name}</span>
                          <span className="shrink-0 text-[10px] text-[#8a9099]">{row.team.region}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2 text-center text-[12.5px] font-semibold text-white tabular-nums whitespace-nowrap">
                        {isBo2
                          ? `${row.matchWins}-${row.matchDraws}-${row.matchLosses}`
                          : `${row.matchWins}-${row.matchLosses}`}
                      </td>
                      {isBo2 && (
                        <td className="px-2 py-2 text-center text-[12.5px] font-bold text-[#fbbf24] tabular-nums">
                          {row.points}
                        </td>
                      )}
                      <td className="px-2 py-2 text-center text-[12.5px] text-[#d1d5db] tabular-nums whitespace-nowrap">
                        {row.gameWins}-{row.gameLosses}
                      </td>
                      <td className="px-2 py-2 text-center text-[12.5px] text-[#d1d5db] tabular-nums">
                        {row.gameDiff > 0 ? `+${row.gameDiff}` : row.gameDiff}
                      </td>
                      <td className="px-2.5 py-2 text-center text-[11.5px] whitespace-nowrap">
                        {row.status === 'qualified' ? (
                          <span className="text-[#86efac]">Knockout</span>
                        ) : row.status === 'eliminated' ? (
                          <span className="text-[#fca5a5]">Eliminated</span>
                        ) : (
                          <span className="text-[#9ca3af]">Active</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Matches */}
        <div className="grid grid-cols-1 gap-2.5 rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] p-3 md:grid-cols-2 xl:col-span-7">
          {current.matches.map((match, idx) => {
            const topWon = match.winner !== null && match.topTeam?.id === match.winner.id;
            const botWon = match.winner !== null && match.bottomTeam?.id === match.winner.id;
            const isDraw = match.isDraw;
            return (
              <div
                key={match.id}
                className={`rounded-[3px] border ${
                  isDraw ? 'border-[#7c5d19] bg-[#2a2311]' : 'border-[#3a3d42] bg-[#1e2025]'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#303339] bg-[#24272d] px-2.5 py-1 text-[10.5px] text-[#9ca3af]">
                  <span>
                    Group {activeGroup} · M{idx + 1} ({match.bestOf === 2 ? 'Bo2 Seri' : 'Bo3'})
                    {isDraw && <span className="ml-1.5 font-semibold text-[#fde68a]">· Seri</span>}
                  </span>
                  {!readOnly && match.topTeam && match.bottomTeam && (
                    <div className="flex items-center gap-1">
                      {presets.map(([t, b]) => {
                        const active = match.topScore === t && match.bottomScore === b;
                        const presetDraw = t === b;
                        return (
                          <button
                            key={`${t}-${b}`}
                            type="button"
                            onClick={() => onQuickSet(match.id, { topScore: t, bottomScore: b })}
                            className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums transition-colors ${
                              active
                                ? presetDraw
                                  ? 'border-[#d97706] bg-[#4f4214] text-[#fde68a]'
                                  : 'border-[#70b0ff] bg-[#24344d] text-white'
                                : 'border-[#3a3d42] bg-[#1a1c20] text-[#c5cad3] hover:bg-[#2b2f37]'
                            }`}
                          >
                            {t}-{b}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => onEditMatch(match)}
                  data-testid={`${prefix}-rr-match-${match.id}`}
                  className={`w-full text-left transition-colors ${
                    readOnly
                      ? 'cursor-default opacity-95'
                      : isDraw
                        ? 'hover:bg-[#352c15]'
                        : 'hover:bg-[#24272e]'
                  }`}
                >
                  <div className="flex h-[28px] items-center justify-between border-b border-[#303339]">
                    <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                      {match.topTeam ? (
                        <>
                          <IntlTeamBadge team={match.topTeam} size={17} />
                          <span
                            className={`truncate text-[12px] ${
                              topWon
                                ? 'font-bold text-white'
                                : isDraw
                                  ? 'font-medium text-[#fde68a]'
                                  : 'text-[#d4d8de]'
                            }`}
                          >
                            {match.topTeam.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px] italic text-[#8a9099]">TBD</span>
                      )}
                    </div>
                    <div
                      className={`flex h-full w-[30px] items-center justify-center border-l border-[#303339] text-[12px] tabular-nums ${
                        topWon
                          ? 'font-bold text-white'
                          : isDraw
                            ? 'font-bold text-[#fde68a]'
                            : 'text-[#d4d8de]'
                      }`}
                    >
                      {match.topScore !== null ? match.topScore : '-'}
                    </div>
                  </div>
                  <div className="flex h-[28px] items-center justify-between">
                    <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                      {match.bottomTeam ? (
                        <>
                          <IntlTeamBadge team={match.bottomTeam} size={17} />
                          <span
                            className={`truncate text-[12px] ${
                              botWon
                                ? 'font-bold text-white'
                                : isDraw
                                  ? 'font-medium text-[#fde68a]'
                                  : 'text-[#d4d8de]'
                            }`}
                          >
                            {match.bottomTeam.name}
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px] italic text-[#8a9099]">TBD</span>
                      )}
                    </div>
                    <div
                      className={`flex h-full w-[30px] items-center justify-center border-l border-[#303339] text-[12px] tabular-nums ${
                        botWon
                          ? 'font-bold text-white'
                          : isDraw
                            ? 'font-bold text-[#fde68a]'
                            : 'text-[#d4d8de]'
                      }`}
                    >
                      {match.bottomScore !== null ? match.bottomScore : '-'}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export const RoundRobin4x4Panel = MultiGroupRoundRobinPanel;

export function SwissStagePanel({
  prefix,
  swiss,
  readOnly,
  lockedHint,
  onQuickSet,
  onEditMatch,
}: {
  prefix: string;
  swiss: ResolvedSwissStage;
  readOnly: boolean;
  lockedHint?: string;
  onQuickSet: (matchId: string, score: IntlSeriesScore) => void;
  onEditMatch: (node: SwissMatchNode) => void;
}) {
  const activeRounds = swiss.activeRounds;
  const [selectedRound, setSelectedRound] = useState<1 | 2 | 3 | 4 | 5>(1);
  const activeRound = activeRounds.includes(selectedRound) ? selectedRound : activeRounds[0];
  const roundNodes = swiss.rounds[activeRound];
  const is20TeamMode = swiss.standings.length >= 20;

  return (
    <section className="space-y-3" aria-label="Swiss Stage" data-testid={`${prefix}-swiss-panel`}>
      <div className="flex flex-col items-start gap-4 xl:flex-row">
        <div className="w-full overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] xl:w-[468px] xl:shrink-0">
          <div className="flex items-center justify-between border-b border-[#3a3d42] bg-[#27292e] px-3 py-2">
            <span className="text-[13.5px] font-bold text-[#eceff4]">
              Swiss Stage Standings ({swiss.standings.length} Tim)
            </span>
            <span className="text-[11px] text-[#9ca3af]">
              {is20TeamMode ? '4 Ronde · Top 12 Lolos' : '3W Lolos · 3L Gugur'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#34373d] bg-[#1e2024] text-[11.5px] font-bold text-[#d8dce3]">
                  <th className="w-8 py-2 text-center">#</th>
                  <th className="py-2 pl-2">Team</th>
                  <th className="px-1.5 py-2 text-center">W-L</th>
                  <th className="px-1.5 py-2 text-center">GD</th>
                  <th className="px-1.5 py-2 text-center" title="Buchholz Score">
                    BH
                  </th>
                  <th className="px-2 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {swiss.standings.map((row, idx) => {
                  const rowBg =
                    row.status === 'qualified'
                      ? 'bg-[#172e13] border-b border-[#253e20]'
                      : row.status === 'eliminated'
                        ? 'bg-[#331515] border-b border-[#462020]'
                        : 'bg-[#1b1d22] border-b border-[#2c2f36]';
                  const badgeBg =
                    row.status === 'qualified'
                      ? 'bg-[#188818]'
                      : row.status === 'eliminated'
                        ? 'bg-[#991818]'
                        : 'bg-[#3f434a]';

                  return (
                    <tr key={row.team.id} className={`${rowBg} last:border-b-0`}>
                      <td className="px-1 py-1.5 text-center">
                        <span
                          className={`inline-flex h-[20px] w-[22px] items-center justify-center rounded-[2px] text-[11.5px] font-bold text-white tabular-nums ${badgeBg}`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-1.5 pl-2 pr-1">
                        <div className="flex min-w-0 max-w-[165px] items-center gap-1.5 sm:max-w-[210px] xl:max-w-[195px]">
                          <IntlTeamBadge team={row.team} size={18} />
                          <span className="min-w-0 truncate text-[12.5px] text-[#70b0ff]">{row.team.name}</span>
                          <span className="shrink-0 text-[10px] text-[#8a9099]">{row.team.region}</span>
                        </div>
                      </td>
                      <td className="px-1.5 py-1.5 text-center text-[12px] font-semibold text-white tabular-nums whitespace-nowrap">
                        {row.wins}-{row.losses}
                      </td>
                      <td className="px-1.5 py-1.5 text-center text-[12px] text-[#d1d5db] tabular-nums">
                        {row.gameDiff > 0 ? `+${row.gameDiff}` : row.gameDiff}
                      </td>
                      <td className="px-1.5 py-1.5 text-center text-[12px] text-[#9ca3af] tabular-nums">
                        {row.buchholz > 0 ? `+${row.buchholz}` : row.buchholz}
                      </td>
                      <td className="px-2 py-1.5 text-center text-[11px] whitespace-nowrap">
                        {row.status === 'qualified' ? (
                          <span className="text-[#86efac]">
                            {is20TeamMode && idx < 4 ? 'Bye QF' : 'Knockout'}
                          </span>
                        ) : row.status === 'eliminated' ? (
                          <span className="text-[#fca5a5]">Eliminated</span>
                        ) : (
                          <span className="text-[#9ca3af]">Swiss</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-3 rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2e3138] pb-2.5">
            <div className="flex items-center gap-1 rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
              {activeRounds.map((r) => (
                <button
                  key={r}
                  type="button"
                  data-testid={`${prefix}-swiss-round-${r}`}
                  onClick={() => setSelectedRound(r)}
                  className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold transition-colors ${
                    activeRound === r ? 'bg-[#252a33] text-white' : 'text-[#9ca3af] hover:text-white'
                  }`}
                >
                  R{r}
                </button>
              ))}
            </div>
            <span className="text-[11.5px] text-[#9ca3af]">
              {readOnly
                ? (lockedHint ?? 'Preview Peserta · Terkunci sampai Final Split')
                : `Undian Acak · ${roundNodes.filter((n) => n.winner !== null).length}/${roundNodes.length} match selesai`}
            </span>
          </div>

          {roundNodes.length === 0 ? (
            <div className="rounded-[3px] border border-[#2e3138] bg-[#16181c] p-6 text-center text-[12.5px] text-[#9ca3af]">
              Semua tim pada pool ini sudah menyelesaikan Swiss Stage.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {roundNodes.map((node) => {
                const topWon = node.winner !== null && node.topTeam?.id === node.winner.id;
                const botWon = node.winner !== null && node.bottomTeam?.id === node.winner.id;
                const quickPresets: [number, number][] =
                  node.bestOf === 1
                    ? [
                        [1, 0],
                        [0, 1],
                      ]
                    : [
                        [2, 0],
                        [2, 1],
                        [1, 2],
                        [0, 2],
                      ];
                return (
                  <div key={node.id} className="rounded-[3px] border border-[#3a3d42] bg-[#1e2025]">
                    <div className="flex items-center justify-between border-b border-[#303339] bg-[#24272d] px-2.5 py-1 text-[10.5px] text-[#9ca3af]">
                      <span>{node.poolLabel}</span>
                      {!readOnly && node.topTeam && node.bottomTeam && (
                        <div className="flex items-center gap-1">
                          {quickPresets.map(([t, b]) => {
                            const active = node.topScore === t && node.bottomScore === b;
                            return (
                              <button
                                key={`${t}-${b}`}
                                type="button"
                                onClick={() => onQuickSet(node.id, { topScore: t, bottomScore: b })}
                                className={`rounded-[2px] border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums transition-colors ${
                                  active
                                    ? 'border-[#70b0ff] bg-[#24344d] text-white'
                                    : 'border-[#3a3d42] bg-[#1a1c20] text-[#c5cad3] hover:bg-[#2b2f37]'
                                }`}
                              >
                                {t}-{b}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => onEditMatch(node)}
                      data-testid={`${prefix}-swiss-match-${node.id}`}
                      className={`w-full text-left transition-colors ${
                        readOnly ? 'cursor-default opacity-95' : 'hover:bg-[#24272e]'
                      }`}
                    >
                      <div className="flex h-[28px] items-center justify-between border-b border-[#303339]">
                        <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                          {node.topTeam ? (
                            <>
                              <IntlTeamBadge team={node.topTeam} size={17} />
                              <span
                                className={`truncate text-[12px] ${
                                  topWon ? 'font-bold text-white' : 'text-[#d4d8de]'
                                }`}
                              >
                                {node.topTeam.name}
                              </span>
                            </>
                          ) : (
                            <span className="truncate text-[11px] italic text-[#8a9099]">
                              {node.topPlaceholder}
                            </span>
                          )}
                        </div>
                        <div
                          className={`flex h-full w-[30px] items-center justify-center border-l border-[#303339] text-[12px] tabular-nums ${
                            topWon ? 'font-bold text-white' : 'text-[#d4d8de]'
                          }`}
                        >
                          {node.topScore !== null ? node.topScore : '-'}
                        </div>
                      </div>
                      <div className="flex h-[28px] items-center justify-between">
                        <div className="flex min-w-0 flex-1 items-center gap-2 px-2.5">
                          {node.bottomTeam ? (
                            <>
                              <IntlTeamBadge team={node.bottomTeam} size={17} />
                              <span
                                className={`truncate text-[12px] ${
                                  botWon ? 'font-bold text-white' : 'text-[#d4d8de]'
                                }`}
                              >
                                {node.bottomTeam.name}
                              </span>
                            </>
                          ) : (
                            <span className="truncate text-[11px] italic text-[#8a9099]">
                              {node.bottomPlaceholder}
                            </span>
                          )}
                        </div>
                        <div
                          className={`flex h-full w-[30px] items-center justify-center border-l border-[#303339] text-[12px] tabular-nums ${
                            botWon ? 'font-bold text-white' : 'text-[#d4d8de]'
                          }`}
                        >
                          {node.bottomScore !== null ? node.bottomScore : '-'}
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function SingleElim4BracketPanel({
  prefix,
  knockout,
  readOnly,
  onEditMatch,
}: {
  prefix: string;
  knockout: Record<Ko4MatchId, IntlResolvedMatch>;
  readOnly: boolean;
  onEditMatch: (matchId: Ko4MatchId) => void;
}) {
  const col1 = 16;
  const col2 = 296;
  const sfYs = [44, 152];
  const gfY = 72;
  const thirdY = 176;

  return (
    <section className="space-y-2" aria-label="4-Team Single Elimination Knockout" data-testid={`${prefix}-ko4-panel`}>
      <div className="flex items-center justify-between text-[11.5px] text-[#8b949e]">
        <span>Bracket 4-Tim Single Elimination (Undian Acak)</span>
        <span>SF Bo{knockout.sf1.bestOf} · 3rd Bo{knockout.third_place.bestOf} · Grand Final Bo{knockout.grand_final.bestOf}</span>
      </div>
      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
        <div className="relative mx-auto h-[250px] w-[530px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 530 250"
            fill="none"
            aria-hidden="true"
          >
            <path d={`M ${col1 + CARD_W} ${sfYs[0] + CARD_H / 2} H ${col1 + CARD_W + 30} V ${gfY + 13} H ${col2}`} stroke="#8a909a" strokeWidth="1.5" />
            <path d={`M ${col1 + CARD_W} ${sfYs[1] + CARD_H / 2} H ${col1 + CARD_W + 30} V ${gfY + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.5" />
          </svg>

          <HeaderBox label={`Semifinals (Bo${knockout.sf1.bestOf})`} x={col1} y={0} />
          <HeaderBox label={`Grand Final (Bo${knockout.grand_final.bestOf})`} x={col2} y={36} />
          <HeaderBox label={`3rd Place Match (Bo${knockout.third_place.bestOf})`} x={col2} y={142} />

          <IntlBracketCard match={knockout.sf1} x={col1} y={sfYs[0]} testId={`${prefix}-ko4-sf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf1')} />
          <IntlBracketCard match={knockout.sf2} x={col1} y={sfYs[1]} testId={`${prefix}-ko4-sf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf2')} />
          <IntlBracketCard match={knockout.grand_final} x={col2} y={gfY} testId={`${prefix}-ko4-gf`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('grand_final')} />
          <IntlBracketCard match={knockout.third_place} x={col2} y={thirdY} testId={`${prefix}-ko4-3rd`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('third_place')} />
        </div>
      </div>
    </section>
  );
}

export function DoubleElim6BracketPanel({
  prefix,
  knockout,
  readOnly,
  onEditMatch,
}: {
  prefix: string;
  knockout: Record<Ko6MatchId, IntlResolvedMatch>;
  readOnly: boolean;
  onEditMatch: (matchId: Ko6MatchId) => void;
}) {
  const col1 = 10;
  const col2 = 248;
  const col3 = 486;
  const col4 = 724;
  const w = 196;

  const ubR1Y = [40, 146];
  const ubSfY = [40, 146];
  const ubFinalY = 93;
  const gfY = 178;
  const lbHdrY = 250;
  const lbR1Y = [288, 370];
  const lbSemiY = 329;
  const lbFinalY = 288;

  return (
    <section className="space-y-2" aria-label="6-Team Double Elimination Knockout" data-testid={`${prefix}-ko6-panel`}>
      <div className="flex items-center justify-between text-[11.5px] text-[#8b949e]">
        <span>Bracket 6-Tim Double Elimination (2 Juara Grup Bye UB SF · Undian Acak)</span>
        <span>Bo{knockout.ub_r1_1.bestOf} · Grand Final Bo{knockout.grand_final.bestOf}</span>
      </div>
      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
        <div className="relative mx-auto h-[440px] w-[940px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 940 440"
            fill="none"
            aria-hidden="true"
          >
            <path d={`M ${col1 + w} ${ubR1Y[0] + CARD_H / 2} H ${col1 + w + 20} V ${ubSfY[0] + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col1 + w} ${ubR1Y[1] + CARD_H / 2} H ${col1 + w + 20} V ${ubSfY[1] + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + w} ${ubSfY[0] + CARD_H / 2} H ${col2 + w + 20} V ${ubFinalY + 13} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + w} ${ubSfY[1] + CARD_H / 2} H ${col2 + w + 20} V ${ubFinalY + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />

            <path d={`M ${col1 + w} ${lbR1Y[0] + CARD_H / 2} H ${col1 + w + 20} V ${lbSemiY + 13} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col1 + w} ${lbR1Y[1] + CARD_H / 2} H ${col1 + w + 20} V ${lbSemiY + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + w} ${lbSemiY + CARD_H / 2} H ${col2 + w + 20} V ${lbFinalY + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <line x1={col3 - 14} y1={lbFinalY + 13} x2={col3} y2={lbFinalY + 13} stroke="#8a909a" strokeWidth="1.4" />

            <path d={`M ${col3 + w} ${ubFinalY + CARD_H / 2} H ${col3 + w + 20} V ${gfY + 13} H ${col4}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col3 + w} ${lbFinalY + CARD_H / 2} H ${col3 + w + 20} V ${gfY + 41} H ${col4}`} stroke="#8a909a" strokeWidth="1.4" />
          </svg>

          <HeaderBox label={`UB Round 1 (Bo${knockout.ub_r1_1.bestOf})`} x={col1} y={0} width={w} height={24} />
          <HeaderBox label="UB Semifinals (2 Bye)" x={col2} y={0} width={w} height={24} />
          <HeaderBox label="Upper Bracket Final" x={col3} y={0} width={w} height={24} />
          <HeaderBox label={`Grand Final (Bo${knockout.grand_final.bestOf})`} x={col4} y={142} width={w} height={24} />

          <HeaderBox label="Lower Bracket R1" x={col1} y={lbHdrY} width={w} height={24} />
          <HeaderBox label="Lower Semifinal" x={col2} y={lbHdrY} width={w} height={24} />
          <HeaderBox label="Lower Bracket Final" x={col3} y={lbHdrY} width={w} height={24} />

          <IntlBracketCard width={w} match={knockout.ub_r1_1} x={col1} y={ubR1Y[0]} testId={`${prefix}-ko6-ub_r1_1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_r1_1')} />
          <IntlBracketCard width={w} match={knockout.ub_r1_2} x={col1} y={ubR1Y[1]} testId={`${prefix}-ko6-ub_r1_2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_r1_2')} />

          <IntlBracketCard width={w} match={knockout.ub_sf1} x={col2} y={ubSfY[0]} testId={`${prefix}-ko6-ub_sf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_sf1')} />
          <IntlBracketCard width={w} match={knockout.ub_sf2} x={col2} y={ubSfY[1]} testId={`${prefix}-ko6-ub_sf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_sf2')} />
          <IntlBracketCard width={w} match={knockout.ub_final} x={col3} y={ubFinalY} testId={`${prefix}-ko6-ub_final`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_final')} />

          <IntlBracketCard width={w} match={knockout.lb_r1_1} x={col1} y={lbR1Y[0]} testId={`${prefix}-ko6-lb_r1_1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_r1_1')} />
          <IntlBracketCard width={w} match={knockout.lb_r1_2} x={col1} y={lbR1Y[1]} testId={`${prefix}-ko6-lb_r1_2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_r1_2')} />
          <IntlBracketCard width={w} match={knockout.lb_semi} x={col2} y={lbSemiY} testId={`${prefix}-ko6-lb_semi`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_semi')} />
          <IntlBracketCard width={w} match={knockout.lb_final} x={col3} y={lbFinalY} testId={`${prefix}-ko6-lb_final`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_final')} />

          <IntlBracketCard width={w} match={knockout.grand_final} x={col4} y={gfY} testId={`${prefix}-ko6-gf`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('grand_final')} />
        </div>
      </div>
    </section>
  );
}

export function SingleElim12BracketPanel({
  prefix,
  knockout,
  readOnly,
  onEditMatch,
}: {
  prefix: string;
  knockout: Record<Ko12MatchId, IntlResolvedMatch>;
  readOnly: boolean;
  onEditMatch: (matchId: Ko12MatchId) => void;
}) {
  const w = 192;
  const col1 = 10;
  const col2 = 248;
  const col3 = 486;
  const col4 = 724;

  const r12Ys = [40, 114, 198, 272];
  const qfYs = [40, 114, 198, 272];
  const sfYs = [77, 235];
  const gfY = 148;
  const thirdY = 266;

  return (
    <section className="space-y-2" aria-label="12-Team Single Elimination Knockout" data-testid={`${prefix}-ko12-panel`}>
      <div className="flex items-center justify-between text-[11.5px] text-[#8b949e]">
        <span>Bracket 12-Tim Single Elimination (4 Bye Quarterfinals + 8 Round of 12 · Undian Acak)</span>
        <span>Bo{knockout.r12_1.bestOf} · Grand Final Bo{knockout.grand_final.bestOf}</span>
      </div>
      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
        <div className="relative mx-auto h-[350px] w-[930px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 930 350"
            fill="none"
            aria-hidden="true"
          >
            {r12Ys.map((ry, i) => (
              <path
                key={i}
                d={`M ${col1 + w} ${ry + CARD_H / 2} H ${col1 + w + 22} V ${qfYs[i] + 41} H ${col2}`}
                stroke="#8a909a"
                strokeWidth="1.4"
              />
            ))}
            <path d={`M ${col2 + w} ${qfYs[0] + CARD_H / 2} H ${col2 + w + 22} V ${sfYs[0] + 13} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + w} ${qfYs[1] + CARD_H / 2} H ${col2 + w + 22} V ${sfYs[0] + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + w} ${qfYs[2] + CARD_H / 2} H ${col2 + w + 22} V ${sfYs[1] + 13} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + w} ${qfYs[3] + CARD_H / 2} H ${col2 + w + 22} V ${sfYs[1] + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />

            <path d={`M ${col3 + w} ${sfYs[0] + CARD_H / 2} H ${col3 + w + 22} V ${gfY + 13} H ${col4}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col3 + w} ${sfYs[1] + CARD_H / 2} H ${col3 + w + 22} V ${gfY + 41} H ${col4}`} stroke="#8a909a" strokeWidth="1.4" />
          </svg>

          <HeaderBox label={`Round of 12 (Bo${knockout.r12_1.bestOf})`} x={col1} y={0} width={w} height={24} />
          <HeaderBox label="Quarterfinals (4 Bye)" x={col2} y={0} width={w} height={24} />
          <HeaderBox label={`Semifinals (Bo${knockout.sf1.bestOf})`} x={col3} y={0} width={w} height={24} />
          <HeaderBox label={`Grand Final (Bo${knockout.grand_final.bestOf})`} x={col4} y={114} width={w} height={24} />
          <HeaderBox label={`3rd Place Match (Bo${knockout.third_place.bestOf})`} x={col4} y={232} width={w} height={24} />

          <IntlBracketCard width={w} match={knockout.r12_1} x={col1} y={r12Ys[0]} testId={`${prefix}-ko12-r12_1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('r12_1')} />
          <IntlBracketCard width={w} match={knockout.r12_2} x={col1} y={r12Ys[1]} testId={`${prefix}-ko12-r12_2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('r12_2')} />
          <IntlBracketCard width={w} match={knockout.r12_3} x={col1} y={r12Ys[2]} testId={`${prefix}-ko12-r12_3`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('r12_3')} />
          <IntlBracketCard width={w} match={knockout.r12_4} x={col1} y={r12Ys[3]} testId={`${prefix}-ko12-r12_4`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('r12_4')} />

          <IntlBracketCard width={w} match={knockout.qf1} x={col2} y={qfYs[0]} testId={`${prefix}-ko12-qf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf1')} />
          <IntlBracketCard width={w} match={knockout.qf2} x={col2} y={qfYs[1]} testId={`${prefix}-ko12-qf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf2')} />
          <IntlBracketCard width={w} match={knockout.qf3} x={col2} y={qfYs[2]} testId={`${prefix}-ko12-qf3`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf3')} />
          <IntlBracketCard width={w} match={knockout.qf4} x={col2} y={qfYs[3]} testId={`${prefix}-ko12-qf4`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf4')} />

          <IntlBracketCard width={w} match={knockout.sf1} x={col3} y={sfYs[0]} testId={`${prefix}-ko12-sf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf1')} />
          <IntlBracketCard width={w} match={knockout.sf2} x={col3} y={sfYs[1]} testId={`${prefix}-ko12-sf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf2')} />

          <IntlBracketCard width={w} match={knockout.grand_final} x={col4} y={gfY} testId={`${prefix}-ko12-gf`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('grand_final')} />
          <IntlBracketCard width={w} match={knockout.third_place} x={col4} y={thirdY} testId={`${prefix}-ko12-3rd`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('third_place')} />
        </div>
      </div>
    </section>
  );
}

export function SingleElim16BracketPanel({
  prefix,
  knockout,
  readOnly,
  onEditMatch,
}: {
  prefix: string;
  knockout: Record<Ko16MatchId, IntlResolvedMatch>;
  readOnly: boolean;
  onEditMatch: (matchId: Ko16MatchId) => void;
}) {
  const w = 186;
  const col1 = 10;
  const col2 = 236;
  const col3 = 462;
  const col4 = 688;

  const r16Ids: Ko16MatchId[] = ['r16_1', 'r16_2', 'r16_3', 'r16_4', 'r16_5', 'r16_6', 'r16_7', 'r16_8'];
  const r16Ys = [38, 108, 188, 258, 348, 418, 498, 568];
  const qfYs = [73, 223, 383, 533];
  const sfYs = [148, 458];
  const gfY = 303;
  const thirdY = 458;

  return (
    <section
      className="space-y-2"
      aria-label="16-Team Single Elimination Knockout"
      data-testid={`${prefix}-ko16-panel`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#8b949e]">
        <span>Bracket 16-Tim Single Elimination (Round of 16 → QF → SF → Grand Final · Undian Acak)</span>
        <span>Bo{knockout.r16_1.bestOf} · Grand Final Bo{knockout.grand_final.bestOf}</span>
      </div>
      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
        <div className="relative mx-auto h-[646px] w-[886px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 886 646"
            fill="none"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((q) => {
              const rA = r16Ys[q * 2] + CARD_H / 2;
              const rB = r16Ys[q * 2 + 1] + CARD_H / 2;
              const midX = col1 + w + 20;
              return (
                <g key={`r16-qf-${q}`}>
                  <path d={`M ${col1 + w} ${rA} H ${midX} V ${qfYs[q] + 13} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
                  <path d={`M ${col1 + w} ${rB} H ${midX} V ${qfYs[q] + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
                </g>
              );
            })}
            {[0, 1].map((s) => {
              const qA = qfYs[s * 2] + CARD_H / 2;
              const qB = qfYs[s * 2 + 1] + CARD_H / 2;
              const midX = col2 + w + 20;
              return (
                <g key={`qf-sf-${s}`}>
                  <path d={`M ${col2 + w} ${qA} H ${midX} V ${sfYs[s] + 13} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
                  <path d={`M ${col2 + w} ${qB} H ${midX} V ${sfYs[s] + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
                </g>
              );
            })}
            <path d={`M ${col3 + w} ${sfYs[0] + CARD_H / 2} H ${col3 + w + 20} V ${gfY + 13} H ${col4}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col3 + w} ${sfYs[1] + CARD_H / 2} H ${col3 + w + 20} V ${gfY + 41} H ${col4}`} stroke="#8a909a" strokeWidth="1.4" />
          </svg>

          <HeaderBox label={`Round of 16 (Bo${knockout.r16_1.bestOf})`} x={col1} y={0} width={w} height={24} />
          <HeaderBox label={`Quarterfinals (Bo${knockout.qf1.bestOf})`} x={col2} y={0} width={w} height={24} />
          <HeaderBox label={`Semifinals (Bo${knockout.sf1.bestOf})`} x={col3} y={0} width={w} height={24} />
          <HeaderBox label={`Grand Final (Bo${knockout.grand_final.bestOf})`} x={col4} y={268} width={w} height={24} />
          <HeaderBox label={`3rd Place (Bo${knockout.third_place.bestOf})`} x={col4} y={423} width={w} height={24} />

          {r16Ids.map((id, idx) => (
            <IntlBracketCard
              key={id}
              width={w}
              match={knockout[id]}
              x={col1}
              y={r16Ys[idx]}
              testId={`${prefix}-ko16-${id}`}
              readOnly={readOnly}
              onClick={() => !readOnly && onEditMatch(id)}
            />
          ))}

          <IntlBracketCard width={w} match={knockout.qf1} x={col2} y={qfYs[0]} testId={`${prefix}-ko16-qf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf1')} />
          <IntlBracketCard width={w} match={knockout.qf2} x={col2} y={qfYs[1]} testId={`${prefix}-ko16-qf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf2')} />
          <IntlBracketCard width={w} match={knockout.qf3} x={col2} y={qfYs[2]} testId={`${prefix}-ko16-qf3`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf3')} />
          <IntlBracketCard width={w} match={knockout.qf4} x={col2} y={qfYs[3]} testId={`${prefix}-ko16-qf4`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf4')} />

          <IntlBracketCard width={w} match={knockout.sf1} x={col3} y={sfYs[0]} testId={`${prefix}-ko16-sf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf1')} />
          <IntlBracketCard width={w} match={knockout.sf2} x={col3} y={sfYs[1]} testId={`${prefix}-ko16-sf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf2')} />

          <IntlBracketCard width={w} match={knockout.grand_final} x={col4} y={gfY} testId={`${prefix}-ko16-gf`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('grand_final')} />
          <IntlBracketCard width={w} match={knockout.third_place} x={col4} y={thirdY} testId={`${prefix}-ko16-3rd`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('third_place')} />
        </div>
      </div>
    </section>
  );
}

export function SingleElim8BracketPanel({
  prefix,
  knockout,
  readOnly,
  onEditMatch,
}: {
  prefix: string;
  knockout: Record<MscKnockoutMatchId, IntlResolvedMatch>;
  readOnly: boolean;
  onEditMatch: (matchId: MscKnockoutMatchId) => void;
}) {
  const koCol1 = 12;
  const koCol2 = 274;
  const koCol3 = 536;
  const qfYs = [42, 114, 198, 270];
  const sfYs = [78, 234];
  const gfY = 156;
  const thirdY = 270;

  return (
    <section className="space-y-2" aria-label="Single Elimination Knockout">
      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
        <div className="relative mx-auto h-[346px] w-[766px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 766 346"
            fill="none"
            aria-hidden="true"
          >
            <path d={`M ${koCol1 + CARD_W} ${qfYs[0] + CARD_H / 2} H ${koCol1 + CARD_W + 24} V ${sfYs[0] + 13} H ${koCol2}`} stroke="#8a909a" strokeWidth="1.5" />
            <path d={`M ${koCol1 + CARD_W} ${qfYs[1] + CARD_H / 2} H ${koCol1 + CARD_W + 24} V ${sfYs[0] + 41} H ${koCol2}`} stroke="#8a909a" strokeWidth="1.5" />
            <path d={`M ${koCol1 + CARD_W} ${qfYs[2] + CARD_H / 2} H ${koCol1 + CARD_W + 24} V ${sfYs[1] + 13} H ${koCol2}`} stroke="#8a909a" strokeWidth="1.5" />
            <path d={`M ${koCol1 + CARD_W} ${qfYs[3] + CARD_H / 2} H ${koCol1 + CARD_W + 24} V ${sfYs[1] + 41} H ${koCol2}`} stroke="#8a909a" strokeWidth="1.5" />
            <path d={`M ${koCol2 + CARD_W} ${sfYs[0] + CARD_H / 2} H ${koCol2 + CARD_W + 24} V ${gfY + 13} H ${koCol3}`} stroke="#8a909a" strokeWidth="1.5" />
            <path d={`M ${koCol2 + CARD_W} ${sfYs[1] + CARD_H / 2} H ${koCol2 + CARD_W + 24} V ${gfY + 41} H ${koCol3}`} stroke="#8a909a" strokeWidth="1.5" />
          </svg>

          <HeaderBox label={`Quarterfinals (Bo${knockout.qf1.bestOf})`} x={koCol1} y={0} />
          <HeaderBox label={`Semifinals (Bo${knockout.sf1.bestOf})`} x={koCol2} y={0} />
          <HeaderBox label={`Grand Final (Bo${knockout.grand_final.bestOf})`} x={koCol3} y={0} />
          <HeaderBox label={`3rd Place Match (Bo${knockout.third_place.bestOf})`} x={koCol3} y={234} />

          <IntlBracketCard match={knockout.qf1} x={koCol1} y={qfYs[0]} testId={`${prefix}-ko-qf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf1')} />
          <IntlBracketCard match={knockout.qf2} x={koCol1} y={qfYs[1]} testId={`${prefix}-ko-qf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf2')} />
          <IntlBracketCard match={knockout.qf3} x={koCol1} y={qfYs[2]} testId={`${prefix}-ko-qf3`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf3')} />
          <IntlBracketCard match={knockout.qf4} x={koCol1} y={qfYs[3]} testId={`${prefix}-ko-qf4`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('qf4')} />

          <IntlBracketCard match={knockout.sf1} x={koCol2} y={sfYs[0]} testId={`${prefix}-ko-sf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf1')} />
          <IntlBracketCard match={knockout.sf2} x={koCol2} y={sfYs[1]} testId={`${prefix}-ko-sf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('sf2')} />

          <IntlBracketCard match={knockout.grand_final} x={koCol3} y={gfY} testId={`${prefix}-ko-gf`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('grand_final')} />
          <IntlBracketCard match={knockout.third_place} x={koCol3} y={thirdY} testId={`${prefix}-ko-3rd`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('third_place')} />
        </div>
      </div>
    </section>
  );
}

export function DoubleElim8BracketPanel({
  prefix,
  knockout,
  readOnly,
  onEditMatch,
}: {
  prefix: string;
  knockout: Record<MSeriesKnockoutMatchId, IntlResolvedMatch>;
  readOnly: boolean;
  onEditMatch: (matchId: MSeriesKnockoutMatchId) => void;
}) {
  const col1 = 8;
  const col2 = 226;
  const col3 = 444;
  const col4 = 662;
  const col5 = 880;

  const ubQfY = [34, 102, 174, 242];
  const ubSfY = [68, 208];
  const ubFinalY = 138;
  const gfY = 250;
  const lbHdrY = 330;
  const lbR1Y = [366, 444];
  const lbQfY = [366, 444];
  const lbSemiY = 405;
  const lbFinalY = 366;

  return (
    <section className="space-y-2" aria-label="Double Elimination Knockout">
      <div className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4">
        <div className="relative mx-auto h-[520px] w-[1076px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1076 520"
            fill="none"
            aria-hidden="true"
          >
            <path d={`M ${col1 + DOUBLE_CARD_W} ${ubQfY[0] + CARD_H / 2} H ${col1 + DOUBLE_CARD_W + 17} V ${ubSfY[0] + 13} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col1 + DOUBLE_CARD_W} ${ubQfY[1] + CARD_H / 2} H ${col1 + DOUBLE_CARD_W + 17} V ${ubSfY[0] + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col1 + DOUBLE_CARD_W} ${ubQfY[2] + CARD_H / 2} H ${col1 + DOUBLE_CARD_W + 17} V ${ubSfY[1] + 13} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col1 + DOUBLE_CARD_W} ${ubQfY[3] + CARD_H / 2} H ${col1 + DOUBLE_CARD_W + 17} V ${ubSfY[1] + 41} H ${col2}`} stroke="#8a909a" strokeWidth="1.4" />

            <path d={`M ${col2 + DOUBLE_CARD_W} ${ubSfY[0] + CARD_H / 2} H ${col2 + DOUBLE_CARD_W + 17} V ${ubFinalY + 13} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + DOUBLE_CARD_W} ${ubSfY[1] + CARD_H / 2} H ${col2 + DOUBLE_CARD_W + 17} V ${ubFinalY + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />

            <line x1={col1 + DOUBLE_CARD_W} y1={lbR1Y[0] + 41} x2={col2} y2={lbQfY[0] + 41} stroke="#8a909a" strokeWidth="1.4" />
            <line x1={col1 + DOUBLE_CARD_W} y1={lbR1Y[1] + 41} x2={col2} y2={lbQfY[1] + 41} stroke="#8a909a" strokeWidth="1.4" />
            <line x1={col2 - 12} y1={lbQfY[0] + 13} x2={col2} y2={lbQfY[0] + 13} stroke="#8a909a" strokeWidth="1.4" />
            <line x1={col2 - 12} y1={lbQfY[1] + 13} x2={col2} y2={lbQfY[1] + 13} stroke="#8a909a" strokeWidth="1.4" />

            <path d={`M ${col2 + DOUBLE_CARD_W} ${lbQfY[0] + CARD_H / 2} H ${col2 + DOUBLE_CARD_W + 17} V ${lbSemiY + 13} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col2 + DOUBLE_CARD_W} ${lbQfY[1] + CARD_H / 2} H ${col2 + DOUBLE_CARD_W + 17} V ${lbSemiY + 41} H ${col3}`} stroke="#8a909a" strokeWidth="1.4" />

            <line x1={col3 + DOUBLE_CARD_W} y1={lbSemiY + CARD_H / 2} x2={col4} y2={lbFinalY + 41} stroke="#8a909a" strokeWidth="1.4" />
            <line x1={col4 - 12} y1={lbFinalY + 13} x2={col4} y2={lbFinalY + 13} stroke="#8a909a" strokeWidth="1.4" />

            <path d={`M ${col3 + DOUBLE_CARD_W} ${ubFinalY + CARD_H / 2} H ${col4 + DOUBLE_CARD_W + 17} V ${gfY + 13} H ${col5}`} stroke="#8a909a" strokeWidth="1.4" />
            <path d={`M ${col4 + DOUBLE_CARD_W} ${lbFinalY + CARD_H / 2} H ${col4 + DOUBLE_CARD_W + 17} V ${gfY + 41} H ${col5}`} stroke="#8a909a" strokeWidth="1.4" />
          </svg>

          <HeaderBox label="UB Quarterfinals" x={col1} y={0} width={DOUBLE_CARD_W} height={24} />
          <HeaderBox label="UB Semifinals" x={col2} y={0} width={DOUBLE_CARD_W} height={24} />
          <HeaderBox label="Upper Bracket Final" x={col3} y={0} width={DOUBLE_CARD_W} height={24} />
          <HeaderBox label={`Grand Final (Bo${knockout.grand_final.bestOf})`} x={col5} y={218} width={DOUBLE_CARD_W} height={24} />

          <HeaderBox label="Lower Bracket R1" x={col1} y={lbHdrY} width={DOUBLE_CARD_W} height={24} />
          <HeaderBox label="Lower Quarterfinals" x={col2} y={lbHdrY} width={DOUBLE_CARD_W} height={24} />
          <HeaderBox label="Lower Semifinal" x={col3} y={lbHdrY} width={DOUBLE_CARD_W} height={24} />
          <HeaderBox label="Lower Bracket Final" x={col4} y={lbHdrY} width={DOUBLE_CARD_W} height={24} />

          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_qf1} x={col1} y={ubQfY[0]} testId={`${prefix}-de-ub_qf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_qf1')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_qf2} x={col1} y={ubQfY[1]} testId={`${prefix}-de-ub_qf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_qf2')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_qf3} x={col1} y={ubQfY[2]} testId={`${prefix}-de-ub_qf3`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_qf3')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_qf4} x={col1} y={ubQfY[3]} testId={`${prefix}-de-ub_qf4`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_qf4')} />

          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_sf1} x={col2} y={ubSfY[0]} testId={`${prefix}-de-ub_sf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_sf1')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_sf2} x={col2} y={ubSfY[1]} testId={`${prefix}-de-ub_sf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_sf2')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.ub_final} x={col3} y={ubFinalY} testId={`${prefix}-de-ub_final`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('ub_final')} />

          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.lb_r1_1} x={col1} y={lbR1Y[0]} testId={`${prefix}-de-lb_r1_1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_r1_1')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.lb_r1_2} x={col1} y={lbR1Y[1]} testId={`${prefix}-de-lb_r1_2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_r1_2')} />

          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.lb_qf1} x={col2} y={lbQfY[0]} testId={`${prefix}-de-lb_qf1`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_qf1')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.lb_qf2} x={col2} y={lbQfY[1]} testId={`${prefix}-de-lb_qf2`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_qf2')} />

          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.lb_semi} x={col3} y={lbSemiY} testId={`${prefix}-de-lb_semi`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_semi')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.lb_final} x={col4} y={lbFinalY} testId={`${prefix}-de-lb_final`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('lb_final')} />
          <IntlBracketCard width={DOUBLE_CARD_W} match={knockout.grand_final} x={col5} y={gfY} testId={`${prefix}-de-grand_final`} readOnly={readOnly} onClick={() => !readOnly && onEditMatch('grand_final')} />
        </div>
      </div>
    </section>
  );
}
