import type { ClubCupFormat, ClubCupMatchNode } from '../utils/clubCups';
import type { RegionalBracketFormat } from '../utils/milpRanking';
import { IntlTeamBadge, TeamLogo } from './TeamLogo';

export type ExtendedBracketFormat = ClubCupFormat | RegionalBracketFormat;

const CARD_W = 216;
const CARD_H = 58; // 28px top + 1px divider + 29px bottom
const LINE_COLOR = '#8a909a';

export interface ClubCupBracketEntry {
  id: string;
  roundLabel: string;
  bestOf: 3 | 5 | 7;
  topName: string | null;
  topLogoId: string | null;
  topColor?: string;
  topRegion?: string;
  topShortName?: string;
  bottomName: string | null;
  bottomLogoId: string | null;
  bottomColor?: string;
  bottomRegion?: string;
  bottomShortName?: string;
  topPlaceholder: string;
  bottomPlaceholder: string;
  topScore: number | null;
  bottomScore: number | null;
  topWon: boolean;
  bottomWon: boolean;
}

export function clubCupNodeToEntry(node: ClubCupMatchNode): ClubCupBracketEntry {
  return {
    id: node.id,
    roundLabel: node.roundLabel,
    bestOf: node.bestOf,
    topName: node.topTeam?.name ?? null,
    topLogoId: node.topTeam?.id ?? null,
    topColor: node.topTeam?.color,
    topShortName: node.topTeam?.shortName,
    bottomName: node.bottomTeam?.name ?? null,
    bottomLogoId: node.bottomTeam?.id ?? null,
    bottomColor: node.bottomTeam?.color,
    bottomShortName: node.bottomTeam?.shortName,
    topPlaceholder: node.topPlaceholder,
    bottomPlaceholder: node.bottomPlaceholder,
    topScore: node.topScore,
    bottomScore: node.bottomScore,
    topWon: Boolean(node.winner && node.topTeam && node.winner.id === node.topTeam.id),
    bottomWon: Boolean(node.winner && node.bottomTeam && node.winner.id === node.bottomTeam.id),
  };
}

interface PlacedNode {
  id: string;
  x: number;
  y: number;
}

interface PlacedHeader {
  label: string;
  x: number;
  y: number;
}

interface BracketLayout {
  width: number;
  height: number;
  headers: PlacedHeader[];
  nodes: PlacedNode[];
  paths: string[];
  dashedPaths?: string[];
  /** Optional subtle dashed connectors (e.g. bye ticks) */
  byeTicks: { x1: number; y1: number; x2: number; y2: number }[];
}

function connectPair(
  src1: { x: number; y: number },
  src2: { x: number; y: number },
  dst: { x: number; y: number }
): string[] {
  const midX = src1.x + CARD_W + 24;
  return [
    `M ${src1.x + CARD_W} ${src1.y + CARD_H / 2} H ${midX} V ${dst.y + 14} H ${dst.x}`,
    `M ${src2.x + CARD_W} ${src2.y + CARD_H / 2} H ${midX} V ${dst.y + 43} H ${dst.x}`,
  ];
}

function connectSingleToSlot(
  src: { x: number; y: number },
  dst: { x: number; y: number },
  slot: 'top' | 'bottom'
): string {
  const midX = src.x + CARD_W + 24;
  const dstY = slot === 'top' ? dst.y + 14 : dst.y + 43;
  return `M ${src.x + CARD_W} ${src.y + CARD_H / 2} H ${midX} V ${dstY} H ${dst.x}`;
}

export function getClubCupBracketLayout(
  format: ExtendedBracketFormat,
  gfBestOf: 3 | 5 | 7 = 5
): BracketLayout {
  const c1 = 12;
  const c2 = 276;
  const c3 = 540;
  const c4 = 804;
  const c5 = 1068;
  const gfLabel = `Grand Final (Bo${gfBestOf})`;

  if (format === 'se5_playin') {
    const pi = { id: 'pi_1', x: c1, y: 62 };
    const sf1 = { id: 'sf1', x: c2, y: 48 };
    const sf2 = { id: 'sf2', x: c2, y: 144 };
    const gf = { id: 'grand_final', x: c3, y: 96 };
    const third = { id: 'third_place', x: c3, y: 208 };

    return {
      width: 774,
      height: 286,
      headers: [
        { label: 'Play-In (Bo3)', x: c1, y: 0 },
        { label: 'Semifinals (Bo3)', x: c2, y: 0 },
        { label: gfLabel, x: c3, y: 62 },
        { label: 'Perebutan Juara 3 (Bo3)', x: c3, y: 174 },
      ],
      nodes: [pi, sf1, sf2, gf, third],
      paths: [
        connectSingleToSlot(pi, sf1, 'bottom'),
        ...connectPair(sf1, sf2, gf),
      ],
      byeTicks: [
        { x1: sf1.x - 14, y1: sf1.y + 14, x2: sf1.x, y2: sf1.y + 14 },
        { x1: sf2.x - 14, y1: sf2.y + 14, x2: sf2.x, y2: sf2.y + 14 },
        { x1: sf2.x - 14, y1: sf2.y + 43, x2: sf2.x, y2: sf2.y + 43 },
      ],
    };
  }

  if (format === 'hybrid6_bye') {
    const qf1 = { id: 'qf1', x: c1, y: 62 };
    const qf2 = { id: 'qf2', x: c1, y: 158 };
    const sf1 = { id: 'sf1', x: c2, y: 48 };
    const sf2 = { id: 'sf2', x: c2, y: 144 };
    const gf = { id: 'grand_final', x: c3, y: 96 };
    const third = { id: 'third_place', x: c3, y: 208 };

    return {
      width: 774,
      height: 286,
      headers: [
        { label: 'Quarterfinals (Bo3)', x: c1, y: 0 },
        { label: 'Semifinals (Bo3)', x: c2, y: 0 },
        { label: gfLabel, x: c3, y: 62 },
        { label: 'Perebutan Juara 3 (Bo3)', x: c3, y: 174 },
      ],
      nodes: [qf1, qf2, sf1, sf2, gf, third],
      paths: [
        connectSingleToSlot(qf1, sf1, 'bottom'),
        connectSingleToSlot(qf2, sf2, 'bottom'),
        ...connectPair(sf1, sf2, gf),
      ],
      byeTicks: [
        { x1: sf1.x - 14, y1: sf1.y + 14, x2: sf1.x, y2: sf1.y + 14 },
        { x1: sf2.x - 14, y1: sf2.y + 14, x2: sf2.x, y2: sf2.y + 14 },
      ],
    };
  }

  if (format === 'se7_bye') {
    const qf1 = { id: 'qf1', x: c1, y: 62 };
    const qf2 = { id: 'qf2', x: c1, y: 152 };
    const qf3 = { id: 'qf3', x: c1, y: 224 };
    const sf1 = { id: 'sf1', x: c2, y: 48 };
    const sf2 = { id: 'sf2', x: c2, y: 188 };
    const gf = { id: 'grand_final', x: c3, y: 118 };
    const third = { id: 'third_place', x: c3, y: 236 };

    return {
      width: 774,
      height: 314,
      headers: [
        { label: 'Quarterfinals (Bo3)', x: c1, y: 0 },
        { label: 'Semifinals (Bo3)', x: c2, y: 0 },
        { label: gfLabel, x: c3, y: 84 },
        { label: 'Perebutan Juara 3 (Bo3)', x: c3, y: 202 },
      ],
      nodes: [qf1, qf2, qf3, sf1, sf2, gf, third],
      paths: [
        connectSingleToSlot(qf1, sf1, 'bottom'),
        ...connectPair(qf2, qf3, sf2),
        ...connectPair(sf1, sf2, gf),
      ],
      byeTicks: [
        { x1: sf1.x - 14, y1: sf1.y + 14, x2: sf1.x, y2: sf1.y + 14 },
      ],
    };
  }

  if (format === 'se9_playin') {
    const pi = { id: 'pi_1', x: c1, y: 56 };
    const qf1 = { id: 'qf1', x: c2, y: 42 };
    const qf2 = { id: 'qf2', x: c2, y: 114 };
    const qf3 = { id: 'qf3', x: c2, y: 198 };
    const qf4 = { id: 'qf4', x: c2, y: 270 };
    const sf1 = { id: 'sf1', x: c3, y: 78 };
    const sf2 = { id: 'sf2', x: c3, y: 234 };
    const gf = { id: 'grand_final', x: c4, y: 156 };
    const third = { id: 'third_place', x: c4, y: 270 };

    return {
      width: 1038,
      height: 348,
      headers: [
        { label: 'Play-In (Bo3)', x: c1, y: 0 },
        { label: 'Quarterfinals (Bo3)', x: c2, y: 0 },
        { label: 'Semifinals (Bo3)', x: c3, y: 0 },
        { label: gfLabel, x: c4, y: 122 },
        { label: 'Perebutan Juara 3 (Bo3)', x: c4, y: 234 },
      ],
      nodes: [pi, qf1, qf2, qf3, qf4, sf1, sf2, gf, third],
      paths: [
        connectSingleToSlot(pi, qf1, 'bottom'),
        ...connectPair(qf1, qf2, sf1),
        ...connectPair(qf3, qf4, sf2),
        ...connectPair(sf1, sf2, gf),
      ],
      byeTicks: [
        { x1: qf1.x - 14, y1: qf1.y + 14, x2: qf1.x, y2: qf1.y + 14 },
      ],
    };
  }

  if (format === 'se10_playin') {
    const pi1 = { id: 'pi_1', x: c1, y: 56 };
    const pi2 = { id: 'pi_2', x: c1, y: 212 };
    const qf1 = { id: 'qf1', x: c2, y: 42 };
    const qf2 = { id: 'qf2', x: c2, y: 114 };
    const qf3 = { id: 'qf3', x: c2, y: 198 };
    const qf4 = { id: 'qf4', x: c2, y: 270 };
    const sf1 = { id: 'sf1', x: c3, y: 78 };
    const sf2 = { id: 'sf2', x: c3, y: 234 };
    const gf = { id: 'grand_final', x: c4, y: 156 };
    const third = { id: 'third_place', x: c4, y: 270 };

    return {
      width: 1038,
      height: 348,
      headers: [
        { label: 'Play-In (Bo3)', x: c1, y: 0 },
        { label: 'Quarterfinals (Bo3)', x: c2, y: 0 },
        { label: 'Semifinals (Bo3)', x: c3, y: 0 },
        { label: gfLabel, x: c4, y: 122 },
        { label: 'Perebutan Juara 3 (Bo3)', x: c4, y: 234 },
      ],
      nodes: [pi1, pi2, qf1, qf2, qf3, qf4, sf1, sf2, gf, third],
      paths: [
        connectSingleToSlot(pi1, qf1, 'bottom'),
        connectSingleToSlot(pi2, qf3, 'bottom'),
        ...connectPair(qf1, qf2, sf1),
        ...connectPair(qf3, qf4, sf2),
        ...connectPair(sf1, sf2, gf),
      ],
      byeTicks: [
        { x1: qf1.x - 14, y1: qf1.y + 14, x2: qf1.x, y2: qf1.y + 14 },
        { x1: qf3.x - 14, y1: qf3.y + 14, x2: qf3.x, y2: qf3.y + 14 },
      ],
    };
  }

  if (format === 'gauntlet_top6') {
    const r1 = { id: 'g_r1', x: c1, y: 162 };
    const r2 = { id: 'g_r2', x: c2, y: 132 };
    const qf = { id: 'g_qf', x: c3, y: 102 };
    const sf = { id: 'g_sf', x: c4, y: 72 };
    const gf = { id: 'grand_final', x: c5, y: 42 };

    return {
      width: 1300,
      height: 248,
      headers: [
        { label: 'Gauntlet R1 (#5 vs #6)', x: c1, y: 0 },
        { label: 'Gauntlet R2 (vs #4)', x: c2, y: 0 },
        { label: 'Gauntlet QF (vs #3)', x: c3, y: 0 },
        { label: 'Gauntlet SF (vs #2)', x: c4, y: 0 },
        { label: `Final · ${gfLabel}`, x: c5, y: 0 },
      ],
      nodes: [r1, r2, qf, sf, gf],
      paths: [
        connectSingleToSlot(r1, r2, 'bottom'),
        connectSingleToSlot(r2, qf, 'bottom'),
        connectSingleToSlot(qf, sf, 'bottom'),
        connectSingleToSlot(sf, gf, 'bottom'),
      ],
      byeTicks: [
        { x1: r2.x - 14, y1: r2.y + 14, x2: r2.x, y2: r2.y + 14 },
        { x1: qf.x - 14, y1: qf.y + 14, x2: qf.x, y2: qf.y + 14 },
        { x1: sf.x - 14, y1: sf.y + 14, x2: sf.x, y2: sf.y + 14 },
        { x1: gf.x - 14, y1: gf.y + 14, x2: gf.x, y2: gf.y + 14 },
      ],
    };
  }

  if (format === 'double_elim_6') {
    const ubQf1 = { id: 'ub_qf1', x: c1, y: 56 };
    const ubQf2 = { id: 'ub_qf2', x: c1, y: 144 };
    const ubSf1 = { id: 'ub_sf1', x: c2, y: 42 };
    const ubSf2 = { id: 'ub_sf2', x: c2, y: 130 };
    const ubFin = { id: 'ub_final', x: c3, y: 86 };
    const lbR1_1 = { id: 'lb_r1_1', x: c2, y: 278 };
    const lbR1_2 = { id: 'lb_r1_2', x: c2, y: 354 };
    const lbSemi = { id: 'lb_semi', x: c3, y: 316 };
    const lbFin = { id: 'lb_final', x: c4, y: 282 };
    const gf = { id: 'grand_final', x: c5, y: 178 };

    const ubToGfX = c5 - 24;
    const lbToGfX = c5 - 24;
    const ubDropX = c3 + CARD_W + 18;

    return {
      width: 1300,
      height: 432,
      headers: [
        { label: 'UB Quarterfinals', x: c1, y: 0 },
        { label: 'UB Semifinals', x: c2, y: 0 },
        { label: 'UB Final', x: c3, y: 0 },
        { label: 'LB Final', x: c4, y: 244 },
        { label: gfLabel, x: c5, y: 138 },
        { label: 'Lower Bracket R1', x: c2, y: 240 },
        { label: 'LB Semifinal', x: c3, y: 278 },
      ],
      nodes: [ubQf1, ubQf2, ubSf1, ubSf2, ubFin, lbR1_1, lbR1_2, lbSemi, lbFin, gf],
      paths: [
        connectSingleToSlot(ubQf1, ubSf1, 'bottom'),
        connectSingleToSlot(ubQf2, ubSf2, 'bottom'),
        ...connectPair(ubSf1, ubSf2, ubFin),
        ...connectPair(lbR1_1, lbR1_2, lbSemi),
        connectSingleToSlot(lbSemi, lbFin, 'bottom'),
        `M ${ubFin.x + CARD_W} ${ubFin.y + CARD_H / 2} H ${ubToGfX} V ${gf.y + 14} H ${gf.x}`,
        `M ${lbFin.x + CARD_W} ${lbFin.y + CARD_H / 2} H ${lbToGfX} V ${gf.y + 43} H ${gf.x}`,
      ],
      dashedPaths: [
        `M ${ubFin.x + CARD_W} ${ubFin.y + 46} H ${ubDropX} V ${lbFin.y + 14} H ${lbFin.x}`,
      ],
      byeTicks: [
        { x1: ubSf1.x - 14, y1: ubSf1.y + 14, x2: ubSf1.x, y2: ubSf1.y + 14 },
        { x1: ubSf2.x - 14, y1: ubSf2.y + 14, x2: ubSf2.x, y2: ubSf2.y + 14 },
      ],
    };
  }

  // se8_full
  const qf1 = { id: 'qf1', x: c1, y: 42 };
  const qf2 = { id: 'qf2', x: c1, y: 114 };
  const qf3 = { id: 'qf3', x: c1, y: 198 };
  const qf4 = { id: 'qf4', x: c1, y: 270 };
  const sf1 = { id: 'sf1', x: c2, y: 78 };
  const sf2 = { id: 'sf2', x: c2, y: 234 };
  const gf = { id: 'grand_final', x: c3, y: 156 };
  const third = { id: 'third_place', x: c3, y: 270 };

  return {
    width: 774,
    height: 348,
    headers: [
      { label: 'Quarterfinals (Bo3)', x: c1, y: 0 },
      { label: 'Semifinals (Bo3)', x: c2, y: 0 },
      { label: gfLabel, x: c3, y: 122 },
      { label: 'Perebutan Juara 3 (Bo3)', x: c3, y: 234 },
    ],
    nodes: [qf1, qf2, qf3, qf4, sf1, sf2, gf, third],
    paths: [
      ...connectPair(qf1, qf2, sf1),
      ...connectPair(qf3, qf4, sf2),
      ...connectPair(sf1, sf2, gf),
    ],
    byeTicks: [],
  };
}

function BracketLogo({
  logoId,
  name,
  shortName,
  region,
  color,
  useIntlBadge,
}: {
  logoId: string;
  name: string;
  shortName?: string;
  region?: string;
  color?: string;
  useIntlBadge: boolean;
}) {
  if (useIntlBadge) {
    return (
      <IntlTeamBadge
        team={{
          id: logoId,
          name,
          shortName: shortName ?? name.slice(0, 3).toUpperCase(),
          region: region ?? 'ID',
          color: color ?? '#3b82f6',
        }}
        size={17}
      />
    );
  }
  return <TeamLogo teamId={logoId} size={18} />;
}

interface ClubCupBracketProps {
  format: ExtendedBracketFormat;
  entries: Record<string, ClubCupBracketEntry>;
  readOnly?: boolean;
  useIntlBadge?: boolean;
  testIdPrefix?: string;
  onEditMatch?: (matchId: string) => void;
}

export function ClubCupBracket({
  format,
  entries,
  readOnly = false,
  useIntlBadge = false,
  testIdPrefix = 'clubcup',
  onEditMatch,
}: ClubCupBracketProps) {
  const layout = getClubCupBracketLayout(format, entries['grand_final']?.bestOf ?? 5);

  return (
    <div
      className="w-full overflow-x-auto rounded-[4px] border border-[#3a3d42] bg-[#16181c] p-4"
      data-testid={`${testIdPrefix}-bracket`}
      data-bracket-format={format}
    >
      <div
        className="relative mx-auto"
        style={{ width: `${layout.width}px`, height: `${layout.height}px` }}
      >
        {/* SVG Orthogonal Connector Lines */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          fill="none"
          aria-hidden="true"
        >
          {layout.byeTicks.map((t, idx) => (
            <line
              key={`bye-${idx}`}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="#5b6270"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
          ))}
          {layout.paths.map((d, idx) => (
            <path key={`p-${idx}`} d={d} stroke={LINE_COLOR} strokeWidth="1.5" />
          ))}
          {(layout.dashedPaths ?? []).map((d, idx) => (
            <path
              key={`dp-${idx}`}
              d={d}
              stroke="#6b7280"
              strokeWidth="1.35"
              strokeDasharray="4 3"
            />
          ))}
        </svg>

        {/* Round Headers */}
        {layout.headers.map((h) => (
          <div
            key={`${h.label}-${h.x}-${h.y}`}
            style={{ left: `${h.x}px`, top: `${h.y}px`, width: `${CARD_W}px` }}
            className="absolute flex h-[28px] items-center justify-center rounded-[3px] border border-[#3d4148] bg-[#25282e] px-2 text-[12px] font-normal text-[#e5e7eb]"
          >
            {h.label}
          </div>
        ))}

        {/* Match Cards */}
        {layout.nodes.map((pos) => {
          const entry = entries[pos.id];
          if (!entry) return null;
          return (
            <div
              key={pos.id}
              style={{ left: `${pos.x}px`, top: `${pos.y}px`, width: `${CARD_W}px`, height: `${CARD_H}px` }}
              className="absolute select-none"
            >
              <button
                type="button"
                disabled={readOnly || !onEditMatch}
                onClick={() => {
                  if (!readOnly && onEditMatch) onEditMatch(entry.id);
                }}
                data-testid={`${testIdPrefix}-match-${entry.id}`}
                aria-label={`Edit ${entry.roundLabel}: ${entry.topName ?? entry.topPlaceholder} vs ${entry.bottomName ?? entry.bottomPlaceholder}`}
                className={`group relative flex h-full w-full flex-col overflow-visible rounded-[2px] border border-[#3f434a] bg-[#1e2025] text-left transition-colors ${
                  readOnly || !onEditMatch
                    ? 'cursor-default opacity-95'
                    : 'hover:border-[#70b0ff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#70b0ff]'
                }`}
              >
                {/* Top Team Row */}
                <div
                  className={`flex h-[28px] w-full items-center justify-between ${
                    entry.topWon ? 'bg-[#172e13]/70' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                    {entry.topName && entry.topLogoId ? (
                      <>
                        <BracketLogo
                          logoId={entry.topLogoId}
                          name={entry.topName}
                          shortName={entry.topShortName}
                          region={entry.topRegion}
                          color={entry.topColor}
                          useIntlBadge={useIntlBadge}
                        />
                        <span
                          className={`truncate text-[12.5px] ${
                            entry.topWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
                          }`}
                        >
                          {entry.topName}
                        </span>
                      </>
                    ) : (
                      <span className="truncate text-[11.5px] italic text-[#8a9099]">
                        {entry.topPlaceholder}
                      </span>
                    )}
                  </div>
                  <div
                    className={`flex h-full w-[28px] shrink-0 items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
                      entry.topWon ? 'font-bold text-[#86efac]' : 'font-normal text-[#d4d8de]'
                    }`}
                  >
                    {entry.topScore !== null ? entry.topScore : '-'}
                  </div>
                </div>

                {/* Bottom Team Row */}
                <div
                  className={`flex h-[29px] w-full items-center justify-between border-t border-[#33373d] ${
                    entry.bottomWon ? 'bg-[#172e13]/70' : ''
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                    {entry.bottomName && entry.bottomLogoId ? (
                      <>
                        <BracketLogo
                          logoId={entry.bottomLogoId}
                          name={entry.bottomName}
                          shortName={entry.bottomShortName}
                          region={entry.bottomRegion}
                          color={entry.bottomColor}
                          useIntlBadge={useIntlBadge}
                        />
                        <span
                          className={`truncate text-[12.5px] ${
                            entry.bottomWon ? 'font-bold text-white' : 'font-normal text-[#d4d8de]'
                          }`}
                        >
                          {entry.bottomName}
                        </span>
                      </>
                    ) : (
                      <span className="truncate text-[11.5px] italic text-[#8a9099]">
                        {entry.bottomPlaceholder}
                      </span>
                    )}
                  </div>
                  <div
                    className={`flex h-full w-[28px] shrink-0 items-center justify-center border-l border-[#33373d] text-[12.5px] tabular-nums ${
                      entry.bottomWon ? 'font-bold text-[#86efac]' : 'font-normal text-[#d4d8de]'
                    }`}
                  >
                    {entry.bottomScore !== null ? entry.bottomScore : '-'}
                  </div>
                </div>

                {/* Liquipedia Circular Info/Edit Badge */}
                {!readOnly && onEditMatch && (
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
        })}
      </div>
    </div>
  );
}
