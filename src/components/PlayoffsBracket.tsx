import type { PlayoffFormat, PlayoffMatchId, ResolvedPlayoffMatch } from '../types/mpl';
import { TeamLogo } from './TeamLogo';

interface PlayoffsBracketProps {
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  playoffFormat?: PlayoffFormat;
  readOnly?: boolean;
  onEditPlayoffMatch: (matchId: PlayoffMatchId) => void;
}

const CARD_W = 216;
const CARD_H = 58; // 28px top + 1px divider + 29px bottom

interface MatchCardProps {
  match: ResolvedPlayoffMatch;
  x: number;
  y: number;
  readOnly?: boolean;
  onEdit: (id: PlayoffMatchId) => void;
}

function BracketMatchCard({ match, x, y, readOnly = false, onEdit }: MatchCardProps) {
  const topWon = match.winner !== null && match.topTeam?.id === match.winner.id;
  const bottomWon = match.winner !== null && match.bottomTeam?.id === match.winner.id;

  return (
    <div
      style={{ left: `${x}px`, top: `${y}px`, width: `${CARD_W}px`, height: `${CARD_H}px` }}
      className="absolute select-none"
    >
      <button
        type="button"
        disabled={readOnly}
        onClick={() => {
          if (!readOnly) onEdit(match.id);
        }}
        data-testid={`playoff-match-${match.id}`}
        aria-label={`Edit ${match.roundLabel}: ${match.topTeam?.name ?? match.topSeedLabel} vs ${match.bottomTeam?.name ?? match.bottomSeedLabel}`}
        className={`group relative flex h-full w-full flex-col overflow-visible rounded-[2px] border border-[#3f434a] bg-[#1e2025] text-left transition-colors ${
          readOnly
            ? 'cursor-default opacity-95'
            : 'hover:border-[#70b0ff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]'
        }`}
      >
        {/* Top Team Row */}
        <div className="flex h-[28px] w-full items-center justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
            {match.topTeam ? (
              <>
                <TeamLogo teamId={match.topTeam.id} size={18} />
                <span
                  className={`truncate text-[12.5px] ${
                    topWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
                  }`}
                >
                  {match.topTeam.name}
                </span>
              </>
            ) : (
              <span className="truncate text-[11.5px] italic text-[#8a9099]">
                {match.topSeedLabel}
              </span>
            )}
          </div>
          <div
            className={`flex h-full w-[28px] shrink-0 items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
              topWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
            }`}
          >
            {match.topScore !== null ? match.topScore : '-'}
          </div>
        </div>

        {/* Bottom Team Row */}
        <div className="flex h-[29px] w-full items-center justify-between border-t border-[#33373d]">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
            {match.bottomTeam ? (
              <>
                <TeamLogo teamId={match.bottomTeam.id} size={18} />
                <span
                  className={`truncate text-[12.5px] ${
                    bottomWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
                  }`}
                >
                  {match.bottomTeam.name}
                </span>
              </>
            ) : (
              <span className="truncate text-[11.5px] italic text-[#8a9099]">
                {match.bottomSeedLabel}
              </span>
            )}
          </div>
          <div
            className={`flex h-full w-[28px] shrink-0 items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
              bottomWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
            }`}
          >
            {match.bottomScore !== null ? match.bottomScore : '-'}
          </div>
        </div>

        {/* Liquipedia Circular Info/Edit Badge */}
        {!readOnly && (
          <span
            aria-hidden="true"
            className="absolute -right-[8px] top-1/2 z-10 flex h-[15px] w-[15px] -translate-y-1/2 items-center justify-center rounded-full bg-[#c9ced6] text-[10px] font-bold leading-none text-[#16181c] shadow-sm transition-colors group-hover:bg-[#70b0ff]"
          >
            i
          </span>
        )}
      </button>
    </div>
  );
}

function RoundHeader({
  label,
  x,
  y,
  w = CARD_W,
}: {
  label: string;
  x: number;
  y: number;
  w?: number;
}) {
  return (
    <div
      style={{ left: `${x}px`, top: `${y}px`, width: `${w}px` }}
      className="absolute flex h-[28px] items-center justify-center rounded-[3px] border border-[#3d4148] bg-[#25282e] px-2 text-[12.5px] font-normal text-[#e5e7eb]"
    >
      {label}
    </div>
  );
}

export function PlayoffsBracket({
  bracket,
  playoffFormat = 'playin',
  readOnly = false,
  onEditPlayoffMatch,
}: PlayoffsBracketProps) {
  const lineColor = '#8a909a';

  if (playoffFormat === 'double_elim_4') {
    const c1 = 12;
    const c2 = 276;
    const c3 = 540;
    const sf1Y = 40;
    const sf2Y = 114;
    const ubFinalY = 77;
    const lbSemiY = 252;
    const lbFinalY = 237;
    const gfY = 157;

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="double_elim_4"
      >
        <div className="relative mx-auto h-[330px] w-[774px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 774 330"
            fill="none"
            aria-hidden="true"
          >
            {/* Drop-down ticks for LB */}
            <line x1={c1 - 10} y1={lbSemiY + 14} x2={c1} y2={lbSemiY + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c1 - 10} y1={lbSemiY + 43} x2={c1} y2={lbSemiY + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c2 - 14} y1={lbFinalY + 14} x2={c2} y2={lbFinalY + 14} stroke={lineColor} strokeWidth="1.5" />

            {/* UB SF -> UB Final */}
            <path d={`M ${c1 + CARD_W} ${sf1Y + CARD_H / 2} H ${c1 + CARD_W + 24} V ${ubFinalY + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${sf2Y + CARD_H / 2} H ${c1 + CARD_W + 24} V ${ubFinalY + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />

            {/* LB Semi -> LB Final */}
            <line x1={c1 + CARD_W} y1={lbSemiY + CARD_H / 2} x2={c2} y2={lbFinalY + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* UB Final & LB Final -> Grand Final */}
            <path d={`M ${c2 + CARD_W} ${ubFinalY + CARD_H / 2} H ${c2 + CARD_W + 24} V ${gfY + 14} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c2 + CARD_W} ${lbFinalY + CARD_H / 2} H ${c2 + CARD_W + 24} V ${gfY + 43} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label="UB Semifinals" x={c1} y={0} />
          <RoundHeader label="Upper Bracket Final" x={c2} y={0} />
          <RoundHeader label="Grand Final" x={c3} y={118} />
          <RoundHeader label="Lower Bracket Semi" x={c1} y={212} />
          <RoundHeader label="Lower Bracket Final" x={c2} y={197} />

          <BracketMatchCard match={bracket.r2_m1} x={c1} y={sf1Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={c1} y={sf2Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.ub_final} x={c2} y={ubFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_semi} x={c1} y={lbSemiY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_final} x={c2} y={lbFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={c3} y={gfY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  if (playoffFormat === 'page_playoff_4') {
    const c1 = 12;
    const c2 = 276;
    const c3 = 540;
    const qualY = 46;
    const elimY = 166;
    const lfY = 151;
    const gfY = 94;

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="page_playoff_4"
      >
        <div className="relative mx-auto h-[244px] w-[774px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 774 244"
            fill="none"
            aria-hidden="true"
          >
            {/* Drop-down tick for Loser Qualifier */}
            <line x1={c2 - 14} y1={lfY + 14} x2={c2} y2={lfY + 14} stroke={lineColor} strokeWidth="1.5" />

            {/* Qualifier Winner -> Grand Final top */}
            <path d={`M ${c1 + CARD_W} ${qualY + CARD_H / 2} H ${c2 + CARD_W + 24} V ${gfY + 14} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />

            {/* Eliminator Winner -> Lower Final bottom */}
            <line x1={c1 + CARD_W} y1={elimY + CARD_H / 2} x2={c2} y2={lfY + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* Lower Final Winner -> Grand Final bottom */}
            <path d={`M ${c2 + CARD_W} ${lfY + CARD_H / 2} H ${c2 + CARD_W + 24} V ${gfY + 43} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label="Qualifier (#1 vs #2)" x={c1} y={0} />
          <RoundHeader label="Eliminator (#3 vs #4)" x={c1} y={128} />
          <RoundHeader label="Lower Final" x={c2} y={112} />
          <RoundHeader label="Grand Final" x={c3} y={54} />

          <BracketMatchCard match={bracket.r2_m1} x={c1} y={qualY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={c1} y={elimY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_final} x={c2} y={lfY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={c3} y={gfY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  if (playoffFormat === 'hybrid_8') {
    const c1 = 12;
    const c2 = 276;
    const c3 = 540;
    const c4 = 804;
    const qfYs = [40, 108, 188, 256];
    const sfYs = [74, 222];
    const ubFinalY = 148;
    const lbSemiY = 360;
    const lbFinalY = 345;
    const gfY = 246;

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="hybrid_8"
      >
        <div className="relative mx-auto h-[438px] w-[1032px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1032 438"
            fill="none"
            aria-hidden="true"
          >
            {/* Drop-down ticks for LB */}
            <line x1={c2 - 14} y1={lbSemiY + 14} x2={c2} y2={lbSemiY + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c2 - 14} y1={lbSemiY + 43} x2={c2} y2={lbSemiY + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c3 - 14} y1={lbFinalY + 14} x2={c3} y2={lbFinalY + 14} stroke={lineColor} strokeWidth="1.5" />

            {/* R1 SE QF -> UB SF */}
            <path d={`M ${c1 + CARD_W} ${qfYs[0] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[0] + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[1] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[0] + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[2] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[1] + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[3] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[1] + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />

            {/* UB SF -> UB Final */}
            <path d={`M ${c2 + CARD_W} ${sfYs[0] + CARD_H / 2} H ${c2 + CARD_W + 24} V ${ubFinalY + 14} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c2 + CARD_W} ${sfYs[1] + CARD_H / 2} H ${c2 + CARD_W + 24} V ${ubFinalY + 43} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />

            {/* LB Semi -> LB Final */}
            <line x1={c2 + CARD_W} y1={lbSemiY + CARD_H / 2} x2={c3} y2={lbFinalY + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* UB Final & LB Final -> Grand Final */}
            <path d={`M ${c3 + CARD_W} ${ubFinalY + CARD_H / 2} H ${c3 + CARD_W + 24} V ${gfY + 14} H ${c4}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c3 + CARD_W} ${lbFinalY + CARD_H / 2} H ${c3 + CARD_W + 24} V ${gfY + 43} H ${c4}`} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label="R1 QF (Single Elim)" x={c1} y={0} />
          <RoundHeader label="UB Semifinals" x={c2} y={0} />
          <RoundHeader label="Upper Bracket Final" x={c3} y={0} />
          <RoundHeader label="Grand Final" x={c4} y={206} />
          <RoundHeader label="Lower Bracket Semi" x={c2} y={320} />
          <RoundHeader label="Lower Bracket Final" x={c3} y={306} />

          <BracketMatchCard match={bracket.qf_1} x={c1} y={qfYs[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_2} x={c1} y={qfYs[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_3} x={c1} y={qfYs[2]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_4} x={c1} y={qfYs[3]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

          <BracketMatchCard match={bracket.r2_m1} x={c2} y={sfYs[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={c2} y={sfYs[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.ub_final} x={c3} y={ubFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_semi} x={c2} y={lbSemiY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_final} x={c3} y={lbFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={c4} y={gfY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  if (playoffFormat === 'double_elim_8') {
    const c1 = 12;
    const c2 = 252;
    const c3 = 492;
    const c4 = 732;
    const c5 = 972;

    const qfYs = [40, 108, 184, 252];
    const sfYs = [74, 218];
    const ubFinalY = 146;

    const lbR1Ys = [362, 430];
    const lbR2Ys = [347, 415];
    const lbSemiY = 381;
    const lbFinalY = 366;
    const gfY = 256;

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="double_elim_8"
      >
        <div className="relative mx-auto h-[502px] w-[1200px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1200 502"
            fill="none"
            aria-hidden="true"
          >
            {/* Drop-down ticks for LB */}
            <line x1={c1 - 10} y1={lbR1Ys[0] + 14} x2={c1} y2={lbR1Ys[0] + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c1 - 10} y1={lbR1Ys[0] + 43} x2={c1} y2={lbR1Ys[0] + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c1 - 10} y1={lbR1Ys[1] + 14} x2={c1} y2={lbR1Ys[1] + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c1 - 10} y1={lbR1Ys[1] + 43} x2={c1} y2={lbR1Ys[1] + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c2 - 12} y1={lbR2Ys[0] + 14} x2={c2} y2={lbR2Ys[0] + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c2 - 12} y1={lbR2Ys[1] + 14} x2={c2} y2={lbR2Ys[1] + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c4 - 12} y1={lbFinalY + 14} x2={c4} y2={lbFinalY + 14} stroke={lineColor} strokeWidth="1.5" />

            {/* UB QF -> UB SF */}
            <path d={`M ${c1 + CARD_W} ${qfYs[0] + CARD_H / 2} H ${c1 + CARD_W + 12} V ${sfYs[0] + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[1] + CARD_H / 2} H ${c1 + CARD_W + 12} V ${sfYs[0] + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[2] + CARD_H / 2} H ${c1 + CARD_W + 12} V ${sfYs[1] + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[3] + CARD_H / 2} H ${c1 + CARD_W + 12} V ${sfYs[1] + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />

            {/* UB SF -> UB Final */}
            <path d={`M ${c2 + CARD_W} ${sfYs[0] + CARD_H / 2} H ${c2 + CARD_W + 12} V ${ubFinalY + 14} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c2 + CARD_W} ${sfYs[1] + CARD_H / 2} H ${c2 + CARD_W + 12} V ${ubFinalY + 43} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />

            {/* LB R1 -> LB R2 */}
            <line x1={c1 + CARD_W} y1={lbR1Ys[0] + CARD_H / 2} x2={c2} y2={lbR2Ys[0] + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c1 + CARD_W} y1={lbR1Ys[1] + CARD_H / 2} x2={c2} y2={lbR2Ys[1] + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* LB R2 -> LB Semi */}
            <path d={`M ${c2 + CARD_W} ${lbR2Ys[0] + CARD_H / 2} H ${c2 + CARD_W + 12} V ${lbSemiY + 14} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c2 + CARD_W} ${lbR2Ys[1] + CARD_H / 2} H ${c2 + CARD_W + 12} V ${lbSemiY + 43} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />

            {/* LB Semi -> LB Final */}
            <line x1={c3 + CARD_W} y1={lbSemiY + CARD_H / 2} x2={c4} y2={lbFinalY + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* UB Final & LB Final -> Grand Final */}
            <path d={`M ${c3 + CARD_W} ${ubFinalY + CARD_H / 2} H ${c4 + CARD_W + 12} V ${gfY + 14} H ${c5}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c4 + CARD_W} ${lbFinalY + CARD_H / 2} H ${c4 + CARD_W + 12} V ${gfY + 43} H ${c5}`} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label="UB Quarterfinals" x={c1} y={0} />
          <RoundHeader label="UB Semifinals" x={c2} y={0} />
          <RoundHeader label="Upper Bracket Final" x={c3} y={0} />
          <RoundHeader label="Grand Final" x={c5} y={216} />

          <RoundHeader label="LB Round 1" x={c1} y={322} />
          <RoundHeader label="LB Round 2" x={c2} y={308} />
          <RoundHeader label="LB Semifinal" x={c3} y={342} />
          <RoundHeader label="LB Final" x={c4} y={326} />

          <BracketMatchCard match={bracket.qf_1} x={c1} y={qfYs[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_2} x={c1} y={qfYs[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_3} x={c1} y={qfYs[2]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_4} x={c1} y={qfYs[3]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

          <BracketMatchCard match={bracket.r2_m1} x={c2} y={sfYs[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={c2} y={sfYs[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.ub_final} x={c3} y={ubFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

          <BracketMatchCard match={bracket.lb_r1_1} x={c1} y={lbR1Ys[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_r1_2} x={c1} y={lbR1Ys[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_r2_1} x={c2} y={lbR2Ys[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_r2_2} x={c2} y={lbR2Ys[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_semi} x={c3} y={lbSemiY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_final} x={c4} y={lbFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={c5} y={gfY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  if (playoffFormat === 'gauntlet_top8') {
    const cols = [12, 256, 500, 744, 988, 1232, 1476];
    const ys = [138, 124, 110, 96, 82, 68, 54];
    const matches: ResolvedPlayoffMatch[] = [
      bracket.qf_4,
      bracket.qf_3,
      bracket.qf_2,
      bracket.r1_m1,
      bracket.r1_m2,
      bracket.r2_m2,
      bracket.grand_final,
    ];
    const headers = [
      'Step 1 (#7 vs #8)',
      'Step 2 (#6 vs W1)',
      'Step 3 (#5 vs W2)',
      'Step 4 (#4 vs W3)',
      'Quarterfinal (#3)',
      'Semifinal (#2)',
      'Grand Final (#1)',
    ];

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="gauntlet_top8"
      >
        <div className="relative mx-auto h-[212px] w-[1704px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1704 212"
            fill="none"
            aria-hidden="true"
          >
            {cols.slice(1).map((cx, i) => (
              <g key={cx}>
                <line x1={cx - 12} y1={ys[i + 1] + 14} x2={cx} y2={ys[i + 1] + 14} stroke={lineColor} strokeWidth="1.5" />
                <line
                  x1={cols[i] + CARD_W}
                  y1={ys[i] + CARD_H / 2}
                  x2={cx}
                  y2={ys[i + 1] + 43}
                  stroke={lineColor}
                  strokeWidth="1.5"
                />
              </g>
            ))}
          </svg>

          {headers.map((label, i) => (
            <RoundHeader key={label} label={label} x={cols[i]} y={0} />
          ))}

          {matches.map((match, i) => (
            <BracketMatchCard
              key={match.id}
              match={match}
              x={cols[i]}
              y={ys[i]}
              readOnly={readOnly}
              onEdit={onEditPlayoffMatch}
            />
          ))}
        </div>
      </div>
    );
  }

  if (playoffFormat === 'gauntlet_top6') {
    const c1 = 12;
    const c2 = 264;
    const c3 = 516;
    const c4 = 768;
    const c5 = 1020;

    const y5 = 42; // GF (#1 vs W4)
    const y4 = 56; // Semifinal (#2 vs W3)
    const y3 = 70; // Quarterfinal (#3 vs W2)
    const y2 = 84; // Step 2 (#4 vs W1)
    const y1 = 98; // Step 1 (#5 vs #6)

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="gauntlet_top6"
      >
        <div className="relative mx-auto h-[176px] w-[1248px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1248 176"
            fill="none"
            aria-hidden="true"
          >
            {/* Bye ticks for #4, #3, #2, #1 */}
            <line x1={c2 - 14} y1={y2 + 14} x2={c2} y2={y2 + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c3 - 14} y1={y3 + 14} x2={c3} y2={y3 + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c4 - 14} y1={y4 + 14} x2={c4} y2={y4 + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c5 - 14} y1={y5 + 14} x2={c5} y2={y5 + 14} stroke={lineColor} strokeWidth="1.5" />

            {/* Straight climbing connectors */}
            <line x1={c1 + CARD_W} y1={y1 + CARD_H / 2} x2={c2} y2={y2 + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c2 + CARD_W} y1={y2 + CARD_H / 2} x2={c3} y2={y3 + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c3 + CARD_W} y1={y3 + CARD_H / 2} x2={c4} y2={y4 + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={c4 + CARD_W} y1={y4 + CARD_H / 2} x2={c5} y2={y5 + 43} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label="Step 1 (#5 vs #6)" x={c1} y={0} />
          <RoundHeader label="Step 2 (#4 vs W1)" x={c2} y={0} />
          <RoundHeader label="Quarterfinal (#3)" x={c3} y={0} />
          <RoundHeader label="Semifinal (#2)" x={c4} y={0} />
          <RoundHeader label="Grand Final (#1)" x={c5} y={0} />

          <BracketMatchCard match={bracket.r1_m1} x={c1} y={y1} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r1_m2} x={c2} y={y2} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m1} x={c3} y={y3} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={c4} y={y4} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={c5} y={y5} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  if (playoffFormat === 'single_elim_8') {
    const c1 = 12;
    const c2 = 276;
    const c3 = 540;
    const qfYs = [42, 114, 198, 270];
    const sfYs = [78, 234];
    const gfY = 156;
    const thirdY = 270;

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="single_elim_8"
      >
        <div className="relative mx-auto h-[350px] w-[774px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 774 350"
            fill="none"
            aria-hidden="true"
          >
            <path d={`M ${c1 + CARD_W} ${qfYs[0] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[0] + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[1] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[0] + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[2] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[1] + 14} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c1 + CARD_W} ${qfYs[3] + CARD_H / 2} H ${c1 + CARD_W + 24} V ${sfYs[1] + 43} H ${c2}`} stroke={lineColor} strokeWidth="1.5" />

            <path d={`M ${c2 + CARD_W} ${sfYs[0] + CARD_H / 2} H ${c2 + CARD_W + 24} V ${gfY + 14} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${c2 + CARD_W} ${sfYs[1] + CARD_H / 2} H ${c2 + CARD_W + 24} V ${gfY + 43} H ${c3}`} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label={`Quarterfinals (Bo${bracket.qf_1.bestOf})`} x={c1} y={0} />
          <RoundHeader label={`Semifinals (Bo${bracket.r2_m1.bestOf})`} x={c2} y={0} />
          <RoundHeader label={`Grand Final (Bo${bracket.grand_final.bestOf})`} x={c3} y={0} />
          <RoundHeader label={`Perebutan Juara 3 (Bo${bracket.third_place.bestOf})`} x={c3} y={232} />

          <BracketMatchCard match={bracket.qf_1} x={c1} y={qfYs[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_2} x={c1} y={qfYs[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_3} x={c1} y={qfYs[2]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.qf_4} x={c1} y={qfYs[3]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

          <BracketMatchCard match={bracket.r2_m1} x={c2} y={sfYs[0]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={c2} y={sfYs[1]} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

          <BracketMatchCard match={bracket.grand_final} x={c3} y={gfY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.third_place} x={c3} y={thirdY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  if (playoffFormat === 'double_elim_6') {
    const col1X = 12;
    const col2X = 276;
    const col3X = 540;
    const col4X = 804;

    const r2m1Y = 40;
    const r1m1Y = 54;
    const r2m2Y = 136;
    const r1m2Y = 150;
    const ubFinalY = 88;

    const lbR1_1Y = 266;
    const lbR1_2Y = 342;
    const lbSemiY = 304;
    const lbFinalY = 289;
    const grandFinalY = 188;

    return (
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format="double_elim_6"
      >
        <div className="relative mx-auto h-[420px] w-[1032px]">
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1032 420"
            fill="none"
            aria-hidden="true"
          >
            {/* Bye / Drop-down ticks */}
            <line x1={col2X - 14} y1={r2m1Y + 14} x2={col2X} y2={r2m1Y + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col2X - 14} y1={r2m2Y + 14} x2={col2X} y2={r2m2Y + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col1X - 10} y1={lbR1_1Y + 14} x2={col1X} y2={lbR1_1Y + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col1X - 10} y1={lbR1_1Y + 43} x2={col1X} y2={lbR1_1Y + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col1X - 10} y1={lbR1_2Y + 14} x2={col1X} y2={lbR1_2Y + 14} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col1X - 10} y1={lbR1_2Y + 43} x2={col1X} y2={lbR1_2Y + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col3X - 14} y1={lbFinalY + 14} x2={col3X} y2={lbFinalY + 14} stroke={lineColor} strokeWidth="1.5" />

            {/* R1 -> R2 bottom */}
            <line x1={col1X + CARD_W} y1={r1m1Y + CARD_H / 2} x2={col2X} y2={r2m1Y + 43} stroke={lineColor} strokeWidth="1.5" />
            <line x1={col1X + CARD_W} y1={r1m2Y + CARD_H / 2} x2={col2X} y2={r2m2Y + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* R2 -> UB Final */}
            <path d={`M ${col2X + CARD_W} ${r2m1Y + CARD_H / 2} H ${col2X + CARD_W + 24} V ${ubFinalY + 14} H ${col3X}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${col2X + CARD_W} ${r2m2Y + CARD_H / 2} H ${col2X + CARD_W + 24} V ${ubFinalY + 43} H ${col3X}`} stroke={lineColor} strokeWidth="1.5" />

            {/* LB R1 -> LB Semi */}
            <path d={`M ${col1X + CARD_W} ${lbR1_1Y + CARD_H / 2} H ${col1X + CARD_W + 24} V ${lbSemiY + 14} H ${col2X}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${col1X + CARD_W} ${lbR1_2Y + CARD_H / 2} H ${col1X + CARD_W + 24} V ${lbSemiY + 43} H ${col2X}`} stroke={lineColor} strokeWidth="1.5" />

            {/* LB Semi -> LB Final bottom */}
            <line x1={col2X + CARD_W} y1={lbSemiY + CARD_H / 2} x2={col3X} y2={lbFinalY + 43} stroke={lineColor} strokeWidth="1.5" />

            {/* UB Final & LB Final -> Grand Final */}
            <path d={`M ${col3X + CARD_W} ${ubFinalY + CARD_H / 2} H ${col3X + CARD_W + 24} V ${grandFinalY + 14} H ${col4X}`} stroke={lineColor} strokeWidth="1.5" />
            <path d={`M ${col3X + CARD_W} ${lbFinalY + CARD_H / 2} H ${col3X + CARD_W + 24} V ${grandFinalY + 43} H ${col4X}`} stroke={lineColor} strokeWidth="1.5" />
          </svg>

          <RoundHeader label="UB Quarterfinals" x={col1X} y={0} />
          <RoundHeader label="UB Semifinals" x={col2X} y={0} />
          <RoundHeader label="Upper Bracket Final" x={col3X} y={0} />
          <RoundHeader label="Grand Final" x={col4X} y={148} />

          <RoundHeader label="Lower Bracket Round 1" x={col1X} y={226} />
          <RoundHeader label="Lower Bracket Semi" x={col2X} y={226} />
          <RoundHeader label="Lower Bracket Final" x={col3X} y={226} />

          <BracketMatchCard match={bracket.r1_m1} x={col1X} y={r1m1Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r1_m2} x={col1X} y={r1m2Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m1} x={col2X} y={r2m1Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={col2X} y={r2m2Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.ub_final} x={col3X} y={ubFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

          <BracketMatchCard match={bracket.lb_r1_1} x={col1X} y={lbR1_1Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_r1_2} x={col1X} y={lbR1_2Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_semi} x={col2X} y={lbSemiY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_final} x={col3X} y={lbFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={col4X} y={grandFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    );
  }

  // Classic Hybrid Elimination ('playin' or 'top6')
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

  return (
    <div className="space-y-4">
      {/* Play-In Gauntlet: Peringkat 6, 7, 8 Perebutan Tiket #6 Playoffs */}
      {playoffFormat === 'playin' && (
        <div
          className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
          data-testid="playin-bracket"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#2a2d33] pb-2">
            <div className="text-[13px] font-bold text-[#fbbf24]">
              Play-In Perebutan Tiket #6 Playoffs (Peringkat 6, 7, 8)
            </div>
            <span className="text-[11.5px] text-[#9ca3af]">
              #7 vs #8 bertanding lebih dulu · Pemenang menantang #6 untuk memperebutkan slot #6 di Round 1 Playoffs
            </span>
          </div>

          <div className="relative mx-auto h-[106px] w-[1032px]">
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 1032 106"
              fill="none"
              aria-hidden="true"
            >
              <line x1={col2X - 14} y1={40 + 14} x2={col2X} y2={40 + 14} stroke={lineColor} strokeWidth="1.5" />
              <line x1={col1X + CARD_W} y1={40 + CARD_H / 2} x2={col2X} y2={40 + 43} stroke={lineColor} strokeWidth="1.5" />
              <line
                x1={col2X + CARD_W}
                y1={40 + CARD_H / 2}
                x2={col3X}
                y2={40 + CARD_H / 2}
                stroke="#b45309"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            </svg>

            <RoundHeader label="Play-In Match 1 (#7 vs #8)" x={col1X} y={0} />
            <RoundHeader label="Play-In Final (#6 vs Pemenang)" x={col2X} y={0} />
            <RoundHeader label="Tiket #6 Playoffs" x={col3X} y={0} />

            <BracketMatchCard match={bracket.pi_m1} x={col1X} y={40} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
            <BracketMatchCard match={bracket.pi_final} x={col2X} y={40} readOnly={readOnly} onEdit={onEditPlayoffMatch} />

            <div
              style={{ left: `${col3X}px`, top: `40px`, width: `${CARD_W}px`, height: `${CARD_H}px` }}
              className="absolute flex items-center justify-between rounded-[2px] border border-[#854d0e] bg-[#221c10] px-3"
            >
              {bracket.pi_final.winner ? (
                <div className="flex min-w-0 items-center gap-2">
                  <TeamLogo teamId={bracket.pi_final.winner.id} size={20} />
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-bold text-white">
                      {bracket.pi_final.winner.name}
                    </div>
                    <div className="text-[10.5px] text-[#fbbf24]">Masuk Round 1 (#6 Seed)</div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-[12px] font-medium italic text-[#fbbf24]">
                    Menunggu Play-In Final
                  </div>
                  <div className="text-[10.5px] text-[#9ca3af]">Lawan #3 di Round 1</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main 6-Team Hybrid Elimination Bracket */}
      <div
        className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
        data-testid="playoffs-bracket"
        data-bracket-format={playoffFormat}
      >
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

          <RoundHeader label="Round 1" x={col1X} y={0} />
          <RoundHeader label="Round 2" x={col2X} y={0} />
          <RoundHeader label="Upper Bracket Final" x={col3X} y={0} />
          <RoundHeader label="Grand Final" x={col4X} y={0} />
          <RoundHeader label="Lower Bracket Semifinals" x={col2X} y={228} />
          <RoundHeader label="Lower Bracket Final" x={col3X} y={228} />

          <BracketMatchCard match={bracket.r1_m1} x={col1X} y={r1m1Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r1_m2} x={col1X} y={r1m2Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m1} x={col2X} y={r2m1Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.r2_m2} x={col2X} y={r2m2Y} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.ub_final} x={col3X} y={ubFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_semi} x={col2X} y={lbSemiY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.lb_final} x={col3X} y={lbFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
          <BracketMatchCard match={bracket.grand_final} x={col4X} y={grandFinalY} readOnly={readOnly} onEdit={onEditPlayoffMatch} />
        </div>
      </div>
    </div>
  );
}
