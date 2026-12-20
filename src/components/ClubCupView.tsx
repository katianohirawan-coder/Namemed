import { Dices, Play, RotateCcw, Shield, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { IntlResolvedMatch, IntlSeriesScore } from '../types/international';
import {
  CLUB_CUP_FORMAT_BY_SIZE,
  type ClubCupRegion,
  type ClubCupStateMap,
  resolveClubCup,
} from '../utils/clubCups';
import {
  getEffectiveTeamPower,
  TEAM_TRAJECTORY_META,
  type TeamTrendSnapshot,
} from '../utils/teamTrends';
import { ClubCupBracket, clubCupNodeToEntry } from './ClubCupBracket';
import { IntlMatchModal } from './IntlMatchModal';
import { TeamLogo } from './TeamLogo';

interface ClubCupViewProps {
  clubCups: ClubCupStateMap;
  teamPowers: Record<string, number>;
  teamTrajectories: Record<string, TeamTrendSnapshot>;
  onUpdateScore: (region: ClubCupRegion, matchId: string, score: IntlSeriesScore) => void;
  onAutoSimulate: (region: ClubCupRegion) => void;
  onResetScores: (region: ClubCupRegion) => void;
  onRerollCup: (region: ClubCupRegion, teamCount?: 5 | 6 | 7 | 8 | 9) => void;
  onArchiveCup: (region: ClubCupRegion) => void;
}

const REGION_TABS: { key: ClubCupRegion; label: string; badge: string; accent: string }[] = [
  { key: 'ID', label: 'Indonesia Cup', badge: 'ID', accent: 'text-[#f87171]' },
  { key: 'PH', label: 'Philippines Cup', badge: 'PH', accent: 'text-[#60a5fa]' },
  { key: 'MY', label: 'Malaysia Cup', badge: 'MY', accent: 'text-[#fbbf24]' },
];

export function ClubCupView({
  clubCups,
  teamPowers,
  teamTrajectories,
  onUpdateScore,
  onAutoSimulate,
  onResetScores,
  onRerollCup,
  onArchiveCup,
}: ClubCupViewProps) {
  const [activeRegion, setActiveRegion] = useState<ClubCupRegion>('ID');
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);

  const cupState = clubCups[activeRegion];
  const resolved = useMemo(() => resolveClubCup(cupState), [cupState]);

  const editingNode = editingMatchId ? resolved.matches[editingMatchId] ?? null : null;
  const editingAsIntl: IntlResolvedMatch | null = editingNode
    ? {
        id: editingNode.id,
        stageLabel: `${cupState.title} · ${editingNode.roundLabel}`,
        bestOf: editingNode.bestOf,
        topTeam: editingNode.topTeam
          ? {
              id: editingNode.topTeam.id,
              name: editingNode.topTeam.name,
              shortName: editingNode.topTeam.shortName,
              region: activeRegion,
              color: editingNode.topTeam.color,
              mplTeamId: editingNode.topTeam.id,
            }
          : null,
        bottomTeam: editingNode.bottomTeam
          ? {
              id: editingNode.bottomTeam.id,
              name: editingNode.bottomTeam.name,
              shortName: editingNode.bottomTeam.shortName,
              region: activeRegion,
              color: editingNode.bottomTeam.color,
              mplTeamId: editingNode.bottomTeam.id,
            }
          : null,
        topPlaceholder: editingNode.topPlaceholder,
        bottomPlaceholder: editingNode.bottomPlaceholder,
        topScore: editingNode.topScore,
        bottomScore: editingNode.bottomScore,
        winner: null,
        loser: null,
      }
    : null;

  const bracketEntries = useMemo(() => {
    const out: Record<string, ReturnType<typeof clubCupNodeToEntry>> = {};
    for (const id of resolved.matchOrder) {
      const m = resolved.matches[id];
      if (m) out[id] = clubCupNodeToEntry(m);
    }
    return out;
  }, [resolved]);

  return (
    <div className="space-y-4" data-testid="club-cup-view">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 rounded-[4px] border border-[#2d3036] bg-[#1a1c20] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Trophy className="h-4 w-4 text-[#fbbf24]" />
              <h2 className="text-[16px] font-bold tracking-tight text-white">
                {cupState.title}
              </h2>
              <span className="rounded-[2px] border border-[#4a3e1f] bg-[#241f12] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#fde047]">
                {cupState.tier}-Tier · {cupState.teams.length} Tim · {resolved.meta.shortLabel}
              </span>
              {cupState.archived && (
                <span className="rounded-[2px] border border-[#254d23] bg-[#152814] px-2 py-0.5 text-[10.5px] font-semibold text-[#86efac]">
                  Diarsipkan
                </span>
              )}
            </div>
            <p className="mt-1 text-[12px] text-[#9ca3af]">
              {resolved.meta.description}. Klik pertandingan mana saja untuk mengisi skor manual — tidak lagi otomatis dilewati saat MPL selesai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih jumlah peserta Club Cup"
              value={cupState.teams.length}
              onChange={(e) => {
                const nextCount = Number(e.target.value) as 5 | 6 | 7 | 8 | 9;
                onRerollCup(activeRegion, nextCount);
              }}
              className="rounded-[3px] border border-[#3a3d42] bg-[#141518] px-2.5 py-1.5 text-[12px] font-medium text-[#e5e7eb] outline-none hover:border-[#70b0ff]"
            >
              {[5, 6, 7, 8, 9].map((n) => (
                <option key={n} value={n}>
                  {n} Tim · {CLUB_CUP_FORMAT_BY_SIZE[n].shortLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-testid="clubcup-reroll-btn"
              onClick={() => onRerollCup(activeRegion)}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#3a3d42] bg-[#24272d] px-3 py-1.5 text-[12px] font-medium text-[#d1d5db] transition-colors hover:border-[#70b0ff] hover:text-white"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Acak Peserta &amp; Format</span>
            </button>
            <button
              type="button"
              data-testid="clubcup-sim-btn"
              onClick={() => onAutoSimulate(activeRegion)}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#2c4a6e] bg-[#19283d] px-3 py-1.5 text-[12px] font-semibold text-[#93c5fd] transition-colors hover:border-[#70b0ff] hover:bg-[#213552]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Auto-Simulasi</span>
            </button>
            <button
              type="button"
              data-testid="clubcup-reset-btn"
              onClick={() => onResetScores(activeRegion)}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#3a3d42] bg-[#24272d] px-3 py-1.5 text-[12px] font-medium text-[#d1d5db] transition-colors hover:bg-[#2e323a]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Skor</span>
            </button>
            <button
              type="button"
              data-testid="clubcup-archive-btn"
              disabled={!resolved.isComplete || cupState.archived}
              onClick={() => onArchiveCup(activeRegion)}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#1d781d] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#238d23] disabled:cursor-not-allowed disabled:bg-[#252a30] disabled:text-[#6b7280]"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>{cupState.archived ? 'Tersimpan di History' : 'Arsipkan ke History'}</span>
            </button>
          </div>
        </div>

        {/* Region Selector */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#262930] pt-3">
          {REGION_TABS.map((rt) => {
            const st = clubCups[rt.key];
            const res = resolveClubCup(st);
            const active = activeRegion === rt.key;
            return (
              <button
                key={rt.key}
                type="button"
                data-testid={`clubcup-region-${rt.key}`}
                onClick={() => setActiveRegion(rt.key)}
                className={`inline-flex items-center gap-2 rounded-[3px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'border-[#70b0ff] bg-[#1f2c40] text-white'
                    : 'border-[#2f333a] bg-[#141518] text-[#9ca3af] hover:text-white'
                }`}
              >
                <span className={`font-mono text-[11px] font-bold ${rt.accent}`}>{rt.badge}</span>
                <span>{rt.label}</span>
                <span className="font-mono text-[10.5px] opacity-80">
                  ({res.doneCount}/{res.totalCount})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Champion Banner */}
      {resolved.isComplete && resolved.champion && (
        <div
          data-testid="clubcup-champion-banner"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[#6b4f18] bg-[#211b0e] px-4 py-3"
        >
          <div className="flex items-center gap-3">
            <Trophy className="h-6 w-6 text-[#fbbf24]" />
            <TeamLogo teamId={resolved.champion.id} size={28} />
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#fbbf24]">
                Juara {cupState.title}
              </div>
              <div className="text-[15px] font-bold text-white">{resolved.champion.name}</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[12px]">
            {resolved.runnerUp && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#d1d5db]">2nd</span>
                <TeamLogo teamId={resolved.runnerUp.id} size={18} />
                <span className="text-white">{resolved.runnerUp.name}</span>
              </div>
            )}
            {resolved.thirdPlace && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#cd7f32]">3rd</span>
                <TeamLogo teamId={resolved.thirdPlace.id} size={18} />
                <span className="text-[#d1d5db]">{resolved.thirdPlace.name}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Participant Seeds Strip */}
      <div className="rounded-[4px] border border-[#2d3036] bg-[#1a1c20] p-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#9ca3af]">
          Peserta {cupState.title} ({cupState.teams.length} Tim)
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {cupState.teams.map((team, idx) => {
            const pwr = getEffectiveTeamPower(team, teamPowers);
            const trend = teamTrajectories[team.id];
            const meta = trend ? TEAM_TRAJECTORY_META[trend.trajectory] : null;
            return (
              <div
                key={team.id}
                className="flex items-center gap-2 rounded-[3px] border border-[#2d3036] bg-[#141518] px-2.5 py-2"
              >
                <span className="w-4 font-mono text-[10.5px] font-bold text-[#6b7280]">
                  #{idx + 1}
                </span>
                <TeamLogo teamId={team.id} size={20} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-semibold text-white">
                    {team.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="font-mono text-[#9ca3af]">PWR {pwr}</span>
                    {activeRegion !== 'ID' && meta && (
                      <span
                        title={trend.reason ?? meta.description}
                        className="truncate font-medium"
                        style={{ color: meta.accentColor }}
                      >
                        {meta.shortTag}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Connected Liquipedia-style SVG Bracket Tree */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-white">
            Bracket {cupState.title} — {resolved.meta.label}
          </h3>
          <span className="text-[11.5px] text-[#9ca3af]">
            Progres: {resolved.doneCount}/{resolved.totalCount} laga · Klik laga (ikon ⓘ) untuk edit skor · Tren hanya memengaruhi peluang, bukan pasti menang/kalah
          </span>
        </div>

        <ClubCupBracket
          format={cupState.format}
          entries={bracketEntries}
          testIdPrefix="clubcup"
          onEditMatch={(matchId) => setEditingMatchId(matchId)}
        />
      </div>

      {editingAsIntl && editingNode && (
        <IntlMatchModal
          match={editingAsIntl}
          titlePrefix={cupState.title}
          onSave={(score) => onUpdateScore(activeRegion, editingNode.id, score)}
          onClose={() => setEditingMatchId(null)}
        />
      )}
    </div>
  );
}
