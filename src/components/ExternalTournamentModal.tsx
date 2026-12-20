import { History, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { IntlResolvedMatch, IntlSeriesScore } from '../types/international';
import {
  applyExternalBracketToArchive,
  buildExternalBracketState,
  type ExternalBracketState,
  resolveExternalBracket,
  simulateExternalBracketScores,
} from '../utils/externalTournament';
import type { ArchivedRegionalTournament, MilpCatalogEntry } from '../utils/milpRanking';
import { ClubCupBracket, type ClubCupBracketEntry } from './ClubCupBracket';
import { IntlMatchModal } from './IntlMatchModal';
import { IntlTeamBadge } from './TeamLogo';

interface ExternalTournamentModalProps {
  existing?: ArchivedRegionalTournament | null;
  scheduledName?: string;
  year: number;
  oddIdSeason: number;
  evenIdSeason: number;
  initialHalf?: 's1' | 's2';
  catalog: Record<string, MilpCatalogEntry>;
  defaultIdTeamIds?: string[];
  defaultPhTeamIds?: string[];
  defaultMyTeamIds?: string[];
  onSave: (record: ArchivedRegionalTournament) => void;
  onJumpToHistory?: (tournamentName: string) => void;
  onClose: () => void;
}

export function ExternalTournamentModal({
  existing = null,
  scheduledName,
  year,
  oddIdSeason,
  evenIdSeason,
  initialHalf,
  catalog,
  defaultIdTeamIds,
  defaultPhTeamIds,
  defaultMyTeamIds,
  onSave,
  onJumpToHistory,
  onClose,
}: ExternalTournamentModalProps) {
  const [state, setState] = useState<ExternalBracketState>(() =>
    buildExternalBracketState({
      existing,
      scheduledName,
      year,
      oddIdSeason,
      evenIdSeason,
      half: initialHalf,
      catalog,
      defaultIdTeamIds,
      defaultPhTeamIds,
      defaultMyTeamIds,
    })
  );
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [simTick, setSimTick] = useState(0);

  const resolved = useMemo(() => resolveExternalBracket(state), [state]);

  const bracketEntries = useMemo(() => {
    const out: Record<string, ClubCupBracketEntry> = {};
    for (const id of resolved.matchOrder) {
      const m = resolved.matches[id];
      if (!m) continue;
      out[id] = {
        id: m.id,
        roundLabel: m.roundLabel,
        bestOf: m.bestOf,
        topName: m.topTeam?.name ?? null,
        topLogoId: m.topTeam?.logoTeamId ?? null,
        topColor: m.topTeam?.color,
        topRegion: m.topTeam?.region,
        topShortName: m.topTeam?.shortName,
        bottomName: m.bottomTeam?.name ?? null,
        bottomLogoId: m.bottomTeam?.logoTeamId ?? null,
        bottomColor: m.bottomTeam?.color,
        bottomRegion: m.bottomTeam?.region,
        bottomShortName: m.bottomTeam?.shortName,
        topPlaceholder: m.topPlaceholder,
        bottomPlaceholder: m.bottomPlaceholder,
        topScore: m.topScore,
        bottomScore: m.bottomScore,
        topWon: Boolean(m.winner && m.topTeam && m.winner.id === m.topTeam.id),
        bottomWon: Boolean(m.winner && m.bottomTeam && m.winner.id === m.bottomTeam.id),
      };
    }
    return out;
  }, [resolved]);

  const editingNode = editingMatchId ? resolved.matches[editingMatchId] ?? null : null;
  const editingAsIntl: IntlResolvedMatch | null = editingNode
    ? {
        id: editingNode.id,
        stageLabel: `${state.name} · ${editingNode.roundLabel}`,
        bestOf: editingNode.bestOf,
        topTeam: editingNode.topTeam
          ? {
              id: editingNode.topTeam.logoTeamId,
              name: editingNode.topTeam.name,
              shortName: editingNode.topTeam.shortName,
              region: editingNode.topTeam.region,
              color: editingNode.topTeam.color,
            }
          : null,
        bottomTeam: editingNode.bottomTeam
          ? {
              id: editingNode.bottomTeam.logoTeamId,
              name: editingNode.bottomTeam.name,
              shortName: editingNode.bottomTeam.shortName,
              region: editingNode.bottomTeam.region,
              color: editingNode.bottomTeam.color,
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

  const handleUpdateScore = (matchId: string, score: IntlSeriesScore) => {
    setState((prev) => ({
      ...prev,
      scores: {
        ...prev.scores,
        [matchId]: score,
      },
    }));
  };

  const handleSimulate = () => {
    const salt = `${Date.now()}-${simTick}`;
    setSimTick((n) => n + 1);
    setState((prev) => ({
      ...prev,
      scores: simulateExternalBracketScores(prev, salt, true),
    }));
  };

  const handleResetScores = () => {
    setState((prev) => ({
      ...prev,
      scores: {},
    }));
  };

  const handleSave = () => {
    const archived = applyExternalBracketToArchive(state);
    if (!archived) return;
    onSave(archived);
    onClose();
  };

  const isWideFormat =
    state.format === 'double_elim_6' ||
    state.format === 'gauntlet_top6' ||
    state.format === 'se9_playin' ||
    state.format === 'se10_playin';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ext-tournament-modal-title"
        data-testid="external-tournament-modal"
      >
        <div
          className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[5px] border border-[#3f434a] bg-[#1a1c20] shadow-2xl ${
            isWideFormat ? 'max-w-[1360px]' : 'max-w-[980px]'
          }`}
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2d3036] bg-[#141518] px-4 py-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Trophy className="h-4 w-4 text-[#38bdf8]" />
                <h3
                  id="ext-tournament-modal-title"
                  className="text-[14.5px] font-bold text-white"
                >
                  {state.name}
                </h3>
                <span className="rounded-[2px] border border-[#0369a1]/70 bg-[#0f1f2b] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#7dd3fc]">
                  {state.tier}-Tier · {state.splitLabel}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] text-[#9ca3af]">
                Klik pertandingan pada bracket untuk mengisi skor, atau klik Simulasi. ({resolved.doneCount}/{resolved.totalCount} laga)
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="ext-sim-btn"
                onClick={handleSimulate}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#2c4a6e] bg-[#19283d] px-3 py-1.5 text-[12px] font-semibold text-[#93c5fd] transition-colors hover:border-[#70b0ff] hover:bg-[#213552]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Simulasi</span>
              </button>
              <button
                type="button"
                data-testid="ext-reset-btn"
                onClick={handleResetScores}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#3a3d42] bg-[#24272d] px-2.5 py-1.5 text-[12px] font-medium text-[#d1d5db] hover:bg-[#2e323a]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Skor</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup bracket"
                data-testid="ext-modal-close"
                className="rounded p-1 text-[#9ca3af] hover:bg-[#2a2d34] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {resolved.champion && (
              <div
                data-testid="ext-champion-banner"
                className="flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-[#6b4f18] bg-[#211b0e] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-5 w-5 text-[#fbbf24]" />
                  <IntlTeamBadge
                    team={{
                      id: resolved.champion.logoTeamId,
                      name: resolved.champion.name,
                      shortName: resolved.champion.shortName,
                      region: resolved.champion.region,
                      color: resolved.champion.color,
                    }}
                    size={22}
                  />
                  <div>
                    <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[#fbbf24]">
                      Juara {state.name}
                    </div>
                    <div className="text-[14px] font-bold text-white">
                      {resolved.champion.name}
                    </div>
                  </div>
                </div>
                {resolved.runnerUp && (
                  <div className="flex items-center gap-2 text-[12px] text-[#e5e7eb]">
                    <span className="font-semibold text-[#9ca3af]">Runner-Up:</span>
                    <IntlTeamBadge
                      team={{
                        id: resolved.runnerUp.logoTeamId,
                        name: resolved.runnerUp.name,
                        shortName: resolved.runnerUp.shortName,
                        region: resolved.runnerUp.region,
                        color: resolved.runnerUp.color,
                      }}
                      size={18}
                    />
                    <span>{resolved.runnerUp.name}</span>
                  </div>
                )}
              </div>
            )}

            <ClubCupBracket
              format={state.format}
              entries={bracketEntries}
              useIntlBadge
              testIdPrefix="ext-cup"
              onEditMatch={(matchId) => setEditingMatchId(matchId)}
            />
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2d3036] bg-[#141518] px-4 py-3">
            <div>
              {existing && onJumpToHistory && (
                <button
                  type="button"
                  data-testid="ext-jump-history-btn"
                  onClick={() => {
                    onJumpToHistory(existing.name);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#cbd5e1] hover:border-[#70b0ff] hover:text-white"
                >
                  <History className="h-3.5 w-3.5" />
                  <span>Lihat di History</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-3 py-1.5 text-[12px] font-medium text-[#d1d5db] hover:text-white"
              >
                Tutup
              </button>
              <button
                type="button"
                data-testid="ext-save-btn"
                disabled={!resolved.isComplete}
                onClick={handleSave}
                className="rounded-[3px] border border-[#22c55e]/60 bg-[#185817] px-4 py-1.5 text-[12px] font-bold text-white hover:bg-[#1f701e] disabled:cursor-not-allowed disabled:border-[#343840] disabled:bg-[#1f2228] disabled:text-[#6b7280]"
              >
                Simpan Hasil
              </button>
            </div>
          </div>
        </div>
      </div>

      {editingAsIntl && editingNode && (
        <IntlMatchModal
          match={editingAsIntl}
          titlePrefix={state.name}
          onSave={(score) => handleUpdateScore(editingNode.id, score)}
          onClose={() => setEditingMatchId(null)}
        />
      )}
    </>
  );
}
