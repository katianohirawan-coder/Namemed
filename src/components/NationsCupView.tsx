import { Globe2, Medal, Play, RotateCcw, Shield, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  IntlResolvedMatch,
  IntlSeriesScore,
  Ko4MatchId,
  MscKnockoutMatchId,
} from '../types/international';
import { getBadgeMeta } from '../utils/badges';
import { getIntlPlayoffBestOfConfig } from '../utils/international';
import {
  type ArchivedNationsCupEdition,
  NATIONS_COUNTRY_INFO,
  type NationsCupScope,
  type NationsCupStateMap,
  type NationsGroupMatch,
  resolveNationsCup,
} from '../utils/nationsCup';
import { IntlMatchModal } from './IntlMatchModal';
import { SingleElim4BracketPanel, SingleElim8BracketPanel } from './IntlStageViews';
import { CountryFlagBadge, IntlTeamBadge } from './TeamLogo';

interface NationsCupViewProps {
  nationsCupState: NationsCupStateMap;
  archivedNationsCups: ArchivedNationsCupEdition[];
  isMandatoryPhase?: boolean;
  nextPhaseLabel?: string;
  onUpdateRrScore: (scope: NationsCupScope, matchId: string, score: IntlSeriesScore) => void;
  onUpdateKoScore: (scope: NationsCupScope, matchId: string, score: IntlSeriesScore) => void;
  onAutoSimulateScope: (scope: NationsCupScope) => void;
  onResetScope: (scope: NationsCupScope) => void;
  onArchiveAndAdvanceScope: (scope: NationsCupScope) => void;
}

export function NationsCupView({
  nationsCupState,
  archivedNationsCups,
  isMandatoryPhase = false,
  nextPhaseLabel,
  onUpdateRrScore,
  onUpdateKoScore,
  onAutoSimulateScope,
  onResetScope,
  onArchiveAndAdvanceScope,
}: NationsCupViewProps) {
  const activeScope: NationsCupScope = 'asean_cup';
  const [stageTab, setStageTab] = useState<'groups' | 'knockout'>('groups');
  const [editingRrMatch, setEditingRrMatch] = useState<NationsGroupMatch | null>(null);
  const [editingKoMatchId, setEditingKoMatchId] = useState<string | null>(null);

  const scopeState = nationsCupState[activeScope];
  const resolved = useMemo(() => resolveNationsCup(scopeState), [scopeState]);
  const koBestOf = useMemo(
    () => getIntlPlayoffBestOfConfig(scopeState.editionNumber),
    [scopeState.editionNumber]
  );

  const scopeArchivedCount = useMemo(
    () => archivedNationsCups.filter((a) => a.scope === activeScope).length,
    [archivedNationsCups, activeScope]
  );

  const editingRrAsIntl: IntlResolvedMatch | null = editingRrMatch
    ? {
        id: editingRrMatch.id,
        stageLabel: `${resolved.meta.shortName} ${editingRrMatch.group}`,
        bestOf: editingRrMatch.bestOf,
        topTeam: editingRrMatch.topTeam,
        bottomTeam: editingRrMatch.bottomTeam,
        topPlaceholder: 'TBD',
        bottomPlaceholder: 'TBD',
        topScore: editingRrMatch.topScore,
        bottomScore: editingRrMatch.bottomScore,
        winner: editingRrMatch.winner,
        loser: editingRrMatch.loser,
      }
    : null;

  const editingKoMatch = editingKoMatchId ? resolved.knockout[editingKoMatchId] ?? null : null;

  const totalRrMatches = resolved.groups.reduce((s, g) => s + g.matches.length, 0);
  const doneRrMatches = resolved.groups.reduce(
    (s, g) => s + g.matches.filter((m) => m.isCompleted).length,
    0
  );
  const doneKoMatches = resolved.koOrder.filter((id) => resolved.knockout[id]?.winner !== null).length;

  return (
    <div className="space-y-4" data-testid="nations-cup-view">
      {/* Top Scope Selector Bar */}
      <div className="flex flex-col gap-3 rounded-[4px] border border-[#2d3036] bg-[#1a1c20] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Globe2 className="h-4 w-4 text-[#38bdf8]" />
              <h2 className="text-[16px] font-bold tracking-tight text-white">
                Turnamen Negara — ASEAN Cup
              </h2>
              <span className="rounded-[2px] border border-[#2c4a6e] bg-[#162233] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#93c5fd]">
                {resolved.editionLabel} · KO Bo{koBestOf.matchBestOf} / GF Bo{koBestOf.grandFinalBestOf}
              </span>
            </div>
            <p className="mt-1 text-[12px] text-[#9ca3af]">
              Fokus saat ini pada <strong className="text-[#e5e7eb]">ASEAN Cup</strong> (9 negara Asia Tenggara). Klik pertandingan mana saja untuk mengisi skor sendiri secara manual (tidak ada simulasi otomatis paksa). Kemenangan &amp; podium otomatis menyumbang poin ke <strong className="text-[#e5e7eb]">MILP Negara</strong> dan tercatat di History.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="nations-sim-btn"
              onClick={() => onAutoSimulateScope(activeScope)}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#2c4a6e] bg-[#19283d] px-3 py-1.5 text-[12px] font-semibold text-[#93c5fd] transition-colors hover:border-[#70b0ff] hover:bg-[#213552]"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Auto-Simulasi (Opsional)</span>
            </button>
            <button
              type="button"
              data-testid="nations-reset-btn"
              onClick={() => onResetScope(activeScope)}
              className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#3a3d42] bg-[#24272d] px-3 py-1.5 text-[12px] font-medium text-[#d1d5db] transition-colors hover:bg-[#2e323a]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Edisi</span>
            </button>
            <button
              type="button"
              data-testid="nations-archive-btn"
              disabled={!resolved.isComplete}
              onClick={() => onArchiveAndAdvanceScope(activeScope)}
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#1d781d] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#238d23] disabled:cursor-not-allowed disabled:bg-[#252a30] disabled:text-[#6b7280]"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span>
                {isMandatoryPhase && nextPhaseLabel
                  ? `Arsipkan & Lanjut ke ${nextPhaseLabel}`
                  : `Arsipkan & Lanjut S${scopeState.editionNumber + 1}`}
              </span>
            </button>
          </div>
        </div>

        {/* Active scope badge: ASEAN Cup only */}
        <div
          data-testid="nations-scope-asean_cup"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#2d3036] bg-[#141518] px-3 py-2 text-[11.5px]"
        >
          <div className="flex flex-wrap items-center gap-2 text-white">
            <span className="font-semibold">ASEAN Cup</span>
            <span className="rounded-[2px] border border-[#3a3d42] bg-[#1a1c20] px-1.5 py-0.5 font-mono text-[10px] text-[#cbd5e1]">
              S{scopeState.editionNumber}
            </span>
            {isMandatoryPhase && (
              <span className="rounded-[2px] border border-[#70b0ff]/50 bg-[#1f2c40] px-1.5 py-0.5 text-[10px] font-semibold text-[#93c5fd]">
                Fase Aktif di Jadwal
              </span>
            )}
            <span className="flex flex-wrap items-center gap-1.5 text-[#9ca3af]">
              <span>·</span>
              {resolved.meta.countries.map((code) => (
                <span
                  key={code}
                  title={NATIONS_COUNTRY_INFO[code]?.name ?? code}
                  className="inline-flex items-center gap-1 text-[10.5px] text-[#cbd5e1]"
                >
                  <CountryFlagBadge code={code} size={13} />
                  <span className="font-mono">{code}</span>
                </span>
              ))}
            </span>
          </div>
          <span className="text-[11px] text-[#6b7280]">
            Asia / EMEA / Pan-America / World Cup menyusul
          </span>
        </div>
      </div>

      {/* Tournament Info & Stage Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#2d3036] bg-[#1a1c20] px-4 py-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[14.5px] font-bold text-white">{resolved.meta.name}</h3>
            <span className="font-mono text-[11px] text-[#8b949e]">
              · Grup {doneRrMatches}/{totalRrMatches} · KO {doneKoMatches}/{resolved.koOrder.length}
              {scopeArchivedCount > 0 ? ` · ${scopeArchivedCount} edisi diarsipkan` : ''}
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#9ca3af]">{resolved.meta.subtitle}</p>
        </div>

        <div className="flex items-center gap-1 rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
          <button
            type="button"
            data-testid="nations-stage-groups"
            onClick={() => setStageTab('groups')}
            className={`rounded-[3px] border px-3 py-1 text-[12px] font-semibold transition-colors ${
              stageTab === 'groups'
                ? 'border-[#454d5c] bg-[#2c3442] text-white'
                : 'border-transparent text-[#9ca3af] hover:text-white'
            }`}
          >
            Stage 1: Fase Grup ({doneRrMatches}/{totalRrMatches})
          </button>
          <button
            type="button"
            data-testid="nations-stage-knockout"
            onClick={() => setStageTab('knockout')}
            className={`rounded-[3px] border px-3 py-1 text-[12px] font-semibold transition-colors ${
              stageTab === 'knockout'
                ? 'border-[#454d5c] bg-[#2c3442] text-white'
                : 'border-transparent text-[#9ca3af] hover:text-white'
            }`}
          >
            Stage 2: Knockout ({doneKoMatches}/{resolved.koOrder.length})
          </button>
        </div>
      </div>

      {/* Champion & Badge Podium Banner */}
      {resolved.isComplete && resolved.champion && (
        <div
          data-testid="nations-champion-banner"
          className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-[#6b4f18] bg-[#211b0e] px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Medal className="h-6 w-6 shrink-0 text-[#fbbf24]" />
            <IntlTeamBadge team={resolved.champion} size={28} />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#fbbf24]">
                  Juara {resolved.meta.shortName} {resolved.editionLabel}
                </span>
                {resolved.badges.map((b) => {
                  const meta = getBadgeMeta(b.code);
                  return (
                    <span
                      key={b.code}
                      title={meta.shortDesc}
                      data-testid="nations-champion-badge"
                      className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 font-mono text-[10.5px] font-bold ${meta.containerClass}`}
                    >
                      <Shield className="h-3 w-3" />
                      {b.code}
                    </span>
                  );
                })}
              </div>
              <div className="text-[15px] font-bold text-white">{resolved.champion.name}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px]">
            {resolved.runnerUp && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#d1d5db]">2nd</span>
                <IntlTeamBadge team={resolved.runnerUp} size={18} />
                <span className="text-white">{resolved.runnerUp.countryName}</span>
              </div>
            )}
            {resolved.thirdPlace && (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#cd7f32]">3rd</span>
                <IntlTeamBadge team={resolved.thirdPlace} size={18} />
                <span className="text-[#d1d5db]">{resolved.thirdPlace.countryName}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stage 1: Group Standings + Match Cards */}
      {stageTab === 'groups' ? (
        <div
          className={`grid grid-cols-1 gap-4 ${
            resolved.groups.length >= 2 ? 'lg:grid-cols-2' : ''
          }`}
        >
          {resolved.groups.map((grp) => (
            <div
              key={grp.key}
              className="overflow-hidden rounded-[4px] border border-[#3a3d42] bg-[#1a1c20]"
            >
              <div className="flex items-center justify-between border-b border-[#34373d] bg-[#24272d] px-3.5 py-2">
                <span className="text-[13px] font-bold text-white">{grp.label}</span>
                <span className="text-[11px] text-[#9ca3af]">
                  Top 2 lolos ke Knockout (Bo{resolved.meta.groupBestOf})
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#2d3036] bg-[#141518] text-[10.5px] font-semibold uppercase text-[#9ca3af]">
                      <th className="w-[34px] px-2 py-1.5 text-center">#</th>
                      <th className="px-2 py-1.5">Negara</th>
                      <th className="px-2 py-1.5 text-center">W-L</th>
                      <th className="px-2 py-1.5 text-center">Game</th>
                      <th className="px-2 py-1.5 text-center">GD</th>
                      <th className="px-2.5 py-1.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grp.standings.map((row, idx) => {
                      const rowBg =
                        row.status === 'qualified'
                          ? 'border-[#253e20] bg-[#172e13]'
                          : row.status === 'eliminated'
                            ? 'border-[#462020] bg-[#331515]'
                            : 'border-[#25282e] bg-[#1a1c20]';
                      const info = NATIONS_COUNTRY_INFO[row.team.countryCode];
                      return (
                        <tr key={row.team.id} className={`border-b ${rowBg} last:border-b-0`}>
                          <td className="px-2 py-1.5 text-center font-mono font-bold text-white tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-2 py-1.5">
                            <div className="flex items-center gap-2">
                              <IntlTeamBadge team={row.team} size={18} />
                              <div className="min-w-0">
                                <div className="truncate font-semibold text-white">
                                  {row.team.countryName}
                                </div>
                                {info?.repClubs && info.repClubs.length > 0 && (
                                  <div className="truncate text-[10px] text-[#9ca3af]">
                                    {info.repClubs.slice(0, 2).join(' / ')}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-1.5 text-center font-mono text-white tabular-nums">
                            {row.matchWins}-{row.matchLosses}
                          </td>
                          <td className="px-2 py-1.5 text-center font-mono text-[#d1d5db] tabular-nums">
                            {row.gameWins}-{row.gameLosses}
                          </td>
                          <td className="px-2 py-1.5 text-center font-mono text-[#cbd5e1] tabular-nums">
                            {row.gameDiff > 0 ? `+${row.gameDiff}` : row.gameDiff}
                          </td>
                          <td className="px-2.5 py-1.5 text-right text-[11px]">
                            {row.status === 'qualified' ? (
                              <span className="font-semibold text-[#86efac]">Knockout</span>
                            ) : row.status === 'eliminated' ? (
                              <span className="text-[#fca5a5]">Gugur</span>
                            ) : (
                              <span className="text-[#9ca3af]">Aktif</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Group Match List */}
              <div className="border-t border-[#2d3036] bg-[#141518] p-2.5">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#9ca3af]">
                  Jadwal Pertandingan {grp.label}
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {grp.matches.map((m) => {
                    const topWon = m.winner !== null && m.topTeam?.id === m.winner.id;
                    const botWon = m.winner !== null && m.bottomTeam?.id === m.winner.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`nations-match-${m.id}`}
                        onClick={() => setEditingRrMatch(m)}
                        className="flex flex-col rounded-[3px] border border-[#34373d] bg-[#1c1f24] text-left transition-colors hover:border-[#70b0ff]"
                      >
                        <div className="flex h-[24px] w-full items-center justify-between border-b border-[#2b2e34] px-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {m.topTeam && <IntlTeamBadge team={m.topTeam} size={14} />}
                            <span
                              className={`truncate text-[11.5px] ${
                                topWon ? 'font-bold text-white' : 'text-[#d4d8de]'
                              }`}
                            >
                              {m.topTeam?.countryName ?? 'TBD'}
                            </span>
                          </div>
                          <span
                            className={`font-mono text-[11.5px] tabular-nums ${
                              topWon ? 'font-bold text-white' : 'text-[#9ca3af]'
                            }`}
                          >
                            {m.topScore ?? '-'}
                          </span>
                        </div>
                        <div className="flex h-[24px] w-full items-center justify-between px-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {m.bottomTeam && <IntlTeamBadge team={m.bottomTeam} size={14} />}
                            <span
                              className={`truncate text-[11.5px] ${
                                botWon ? 'font-bold text-white' : 'text-[#d4d8de]'
                              }`}
                            >
                              {m.bottomTeam?.countryName ?? 'TBD'}
                            </span>
                          </div>
                          <span
                            className={`font-mono text-[11.5px] tabular-nums ${
                              botWon ? 'font-bold text-white' : 'text-[#9ca3af]'
                            }`}
                          >
                            {m.bottomScore ?? '-'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : resolved.meta.koSize === 8 ? (
        <SingleElim8BracketPanel
          prefix={`nations-${activeScope}`}
          knockout={resolved.knockout as Record<MscKnockoutMatchId, IntlResolvedMatch>}
          readOnly={false}
          onEditMatch={(matchId) => setEditingKoMatchId(matchId)}
        />
      ) : (
        <SingleElim4BracketPanel
          prefix={`nations-${activeScope}`}
          knockout={resolved.knockout as Record<Ko4MatchId, IntlResolvedMatch>}
          readOnly={false}
          onEditMatch={(matchId) => setEditingKoMatchId(matchId)}
        />
      )}

      {/* Modals */}
      {editingRrAsIntl && editingRrMatch && (
        <IntlMatchModal
          match={editingRrAsIntl}
          titlePrefix={resolved.meta.shortName}
          onSave={(score) => onUpdateRrScore(activeScope, editingRrMatch.id, score)}
          onClose={() => setEditingRrMatch(null)}
        />
      )}
      {editingKoMatch && editingKoMatchId && (
        <IntlMatchModal
          match={editingKoMatch}
          titlePrefix={`${resolved.meta.shortName} KO`}
          onSave={(score) => onUpdateKoScore(activeScope, editingKoMatchId, score)}
          onClose={() => setEditingKoMatchId(null)}
        />
      )}
    </div>
  );
}
