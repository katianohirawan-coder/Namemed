import { ChevronDown, ChevronUp, Lock, Trophy } from 'lucide-react';
import { useState } from 'react';
import type {
  CountryIntlQuotaEntry,
  CountryQuotaOverride,
  GslMatchId,
  IntlFormatType,
  IntlResolvedMatch,
  IntlSeriesScore,
  IntlTeam,
  Ko12MatchId,
  Ko16MatchId,
  Ko4MatchId,
  Ko6MatchId,
  MscKnockoutMatchId,
  MSeriesKnockoutMatchId,
  RegionalCoefficientEntry,
  ResolvedGslGroup,
  ResolvedRoundRobinStage,
  RoundRobinMatchNode,
  SwissMatchNode,
} from '../types/international';
import {
  computeCountryIntlQuotas,
  getIntlFormatMeta,
  INTL_FORMAT_OPTIONS,
  type RegionalSlotQualifiers,
  type ResolvedSwissStage,
} from '../utils/international';
import { IntlMatchModal } from './IntlMatchModal';
import { IntlQuotaWildcardPanel } from './IntlQuotaWildcardPanel';
import {
  DoubleElim6BracketPanel,
  DoubleElim8BracketPanel,
  GslStagePanel,
  MultiGroupRoundRobinPanel,
  SingleElim12BracketPanel,
  SingleElim16BracketPanel,
  SingleElim4BracketPanel,
  SingleElim8BracketPanel,
  SwissStagePanel,
} from './IntlStageViews';
import type { IntlTournamentStatusMode } from './MscTournamentView';
import { IntlTeamBadge } from './TeamLogo';

interface MSeriesTournamentViewProps {
  edition: number;
  year: number;
  format: IntlFormatType;
  canChangeFormat?: boolean;
  onChangeFormat?: (format: IntlFormatType) => void;
  statusMode: IntlTournamentStatusMode;
  statusMessage: string;
  groupA: ResolvedGslGroup;
  groupB: ResolvedGslGroup;
  rr4x4: ResolvedRoundRobinStage;
  swiss: ResolvedSwissStage;
  ko4: Record<Ko4MatchId, IntlResolvedMatch>;
  ko6: Record<Ko6MatchId, IntlResolvedMatch>;
  singleKo: Record<MscKnockoutMatchId, IntlResolvedMatch>;
  doubleKo: Record<MSeriesKnockoutMatchId, IntlResolvedMatch>;
  ko12: Record<Ko12MatchId, IntlResolvedMatch>;
  ko16: Record<Ko16MatchId, IntlResolvedMatch>;
  regionalSlots: RegionalSlotQualifiers;
  coefficients: RegionalCoefficientEntry[];
  countryQuotas?: CountryIntlQuotaEntry[];
  hasQuotaOverrides?: boolean;
  onUpdateQuotaOverride?: (country: string, next: CountryQuotaOverride) => void;
  onResetQuotaOverrides?: () => void;
  participants?: IntlTeam[];
  onUpdateGslMatch: (group: 'A' | 'B', matchId: GslMatchId, score: IntlSeriesScore) => void;
  onUpdateRrMatch: (matchId: string, score: IntlSeriesScore) => void;
  onUpdateSwissMatch: (matchId: string, score: IntlSeriesScore) => void;
  onUpdateSingleKoMatch: (matchId: string, score: IntlSeriesScore) => void;
  onUpdateDoubleKoMatch: (matchId: string, score: IntlSeriesScore) => void;
}

export function MSeriesTournamentView({
  edition,
  year,
  format,
  canChangeFormat = false,
  onChangeFormat,
  statusMode,
  statusMessage,
  groupA,
  groupB,
  rr4x4,
  swiss,
  ko4,
  ko6,
  singleKo,
  doubleKo,
  ko12,
  ko16,
  regionalSlots,
  coefficients,
  countryQuotas,
  hasQuotaOverrides = false,
  onUpdateQuotaOverride,
  onResetQuotaOverrides,
  participants,
  onUpdateGslMatch,
  onUpdateRrMatch,
  onUpdateSwissMatch,
  onUpdateSingleKoMatch,
  onUpdateDoubleKoMatch,
}: MSeriesTournamentViewProps) {
  const [stageTab, setStageTab] = useState<'groups' | 'knockout'>('groups');
  const [showCoeff, setShowCoeff] = useState(false);
  const [editingGsl, setEditingGsl] = useState<{ group: 'A' | 'B'; matchId: GslMatchId } | null>(null);
  const [editingRr, setEditingRr] = useState<RoundRobinMatchNode | null>(null);
  const [editingSwiss, setEditingSwiss] = useState<SwissMatchNode | null>(null);
  const [editingSingleKoId, setEditingSingleKoId] = useState<string | null>(null);
  const [editingDoubleKoId, setEditingDoubleKoId] = useState<string | null>(null);

  const meta = getIntlFormatMeta(format);
  const readOnly = statusMode !== 'live';
  const code = `M${edition}`;

  const activeSingleMap: Record<string, IntlResolvedMatch> =
    meta.koBracketType === 'single_4'
      ? ko4
      : meta.koBracketType === 'single_12'
        ? ko12
        : meta.koBracketType === 'single_16'
          ? ko16
          : singleKo;
  const activeDoubleMap: Record<string, IntlResolvedMatch> =
    meta.koBracketType === 'double_6' ? ko6 : doubleKo;

  const gfMatch =
    meta.koType === 'double' ? activeDoubleMap.grand_final : activeSingleMap.grand_final;
  const champion = gfMatch?.winner ?? null;

  const activeGslMatch =
    editingGsl !== null
      ? (editingGsl.group === 'A' ? groupA : groupB).matches[editingGsl.matchId]
      : null;

  const activeSingleKoMatch = editingSingleKoId ? activeSingleMap[editingSingleKoId] ?? null : null;
  const activeDoubleKoMatch = editingDoubleKoId ? activeDoubleMap[editingDoubleKoId] ?? null : null;

  return (
    <div className="space-y-4" data-testid="mseries-view">
      {/* Compact Header */}
      <div className="rounded-[4px] border border-[#3a3d42] bg-[#1a1c20] px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 max-w-full">
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-bold text-white">
                {code} World Championship (Musim {year})
              </h2>
              {canChangeFormat && onChangeFormat ? (
                <select
                  aria-label={`Format Turnamen ${code}`}
                  data-testid="mseries-format-select"
                  value={format}
                  onChange={(e) => onChangeFormat(e.target.value as IntlFormatType)}
                  className="w-full max-w-full truncate rounded-[2px] border border-[#4c2f63] bg-[#24182e] px-2 py-0.5 text-[11px] font-medium text-[#e9d5ff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c084fc] sm:w-auto"
                >
                  {INTL_FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-[#1a1c20] text-[#e5e7eb]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span
                  data-testid="mseries-format-badge"
                  className="inline-flex items-center rounded-[2px] border border-[#4c2f63] bg-[#24182e] px-2 py-0.5 text-[11px] font-medium text-[#e9d5ff]"
                >
                  {meta.shortLabel}
                </span>
              )}
              <span
                data-testid="mseries-status-badge"
                className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[11px] font-medium ${
                  statusMode === 'live'
                    ? 'border-[#254d23] bg-[#152814] text-[#86efac]'
                    : 'border-[#3a3d42] bg-[#22252b] text-[#cbd5e1]'
                }`}
              >
                {readOnly && <Lock className="h-3 w-3" />}
                <span>{statusMessage}</span>
              </span>
            </div>
            <p className="mt-1 break-words text-[11.5px] text-[#9ca3af]">{regionalSlots.sourceLabel}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-[4px] border border-[#32363d] bg-[#141518] p-0.5">
              <button
                type="button"
                data-testid="mseries-stage-groups"
                onClick={() => setStageTab('groups')}
                className={`rounded-[3px] border px-3 py-1 text-[12px] font-semibold transition-colors ${
                  stageTab === 'groups'
                    ? 'border-[#454d5c] bg-[#2c3442] text-white'
                    : 'border-transparent text-[#9ca3af] hover:text-white'
                }`}
              >
                {meta.groupLabel}
              </button>
              <button
                type="button"
                data-testid="mseries-stage-knockout"
                onClick={() => setStageTab('knockout')}
                className={`rounded-[3px] border px-3 py-1 text-[12px] font-semibold transition-colors ${
                  stageTab === 'knockout'
                    ? 'border-[#454d5c] bg-[#2c3442] text-white'
                    : 'border-transparent text-[#9ca3af] hover:text-white'
                }`}
              >
                {meta.koLabel}
              </button>
            </div>

            <button
              type="button"
              data-testid="mseries-coeff-toggle"
              onClick={() => setShowCoeff((v) => !v)}
              className="inline-flex items-center gap-1 rounded-[3px] border border-[#3a3d42] bg-[#22252b] px-2.5 py-1.5 text-[11.5px] font-medium text-[#d1d5db] hover:bg-[#2c3038] hover:text-white"
            >
              <span>Kuota &amp; Koefisien</span>
              {showCoeff ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {showCoeff && (
          <IntlQuotaWildcardPanel
            prefix="mseries"
            tournamentLabel={`${code} (Musim ${year})`}
            teamCount={meta.teamCount}
            countryQuotas={
              countryQuotas ??
              computeCountryIntlQuotas({
                countries: coefficients.map((c) => ({
                  country: c.region,
                  label: c.label,
                  rank: c.rank,
                  rating: c.points,
                })),
                tournamentSize: meta.teamCount,
              })
            }
            hasOverrides={hasQuotaOverrides}
            onUpdateOverride={onUpdateQuotaOverride ?? (() => {})}
            onResetOverrides={onResetQuotaOverrides ?? (() => {})}
            participants={participants ?? []}
          />
        )}
      </div>

      {/* Champion Banner */}
      {champion && gfMatch && (
        <div className="flex items-center justify-between rounded-[4px] border border-[#854d0e] bg-[#221c10] px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-[#fbbf24]" />
            <IntlTeamBadge team={champion} size={26} />
            <div>
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#fbbf24]">
                {code} World Champion
              </div>
              <div className="text-[15px] font-bold text-white">{champion.name}</div>
            </div>
          </div>
          <div className="text-[13px] font-bold text-[#fbbf24] tabular-nums">
            Grand Final: {gfMatch.topScore} - {gfMatch.bottomScore}
          </div>
        </div>
      )}

      {/* Stage Content */}
      {stageTab === 'groups' ? (
        meta.groupType === 'gsl' ? (
          <GslStagePanel
            prefix="mseries"
            groupA={groupA}
            groupB={groupB}
            readOnly={readOnly}
            lockedHint="Slot Terkunci · Peserta resmi & undian pot internasional ditentukan setelah Final Split 2"
            onEditMatch={(group, matchId) => {
              if (!readOnly) setEditingGsl({ group, matchId });
            }}
          />
        ) : meta.groupType === 'rr' ? (
          <MultiGroupRoundRobinPanel
            prefix="mseries"
            rr={rr4x4}
            readOnly={readOnly}
            lockedHint="Slot Terkunci · Peserta resmi & undian pot internasional ditentukan setelah Final Split 2"
            onQuickSet={(matchId, score) => {
              if (!readOnly) onUpdateRrMatch(matchId, score);
            }}
            onEditMatch={(match) => {
              if (!readOnly) setEditingRr(match);
            }}
          />
        ) : (
          <SwissStagePanel
            prefix="mseries"
            swiss={swiss}
            readOnly={readOnly}
            lockedHint="Slot Terkunci · Peserta resmi & undian pot internasional ditentukan setelah Final Split 2"
            onQuickSet={(matchId, score) => {
              if (!readOnly) onUpdateSwissMatch(matchId, score);
            }}
            onEditMatch={(node) => {
              if (!readOnly) setEditingSwiss(node);
            }}
          />
        )
      ) : meta.koBracketType === 'single_4' ? (
        <SingleElim4BracketPanel
          prefix="mseries"
          knockout={ko4}
          readOnly={readOnly}
          onEditMatch={(id) => {
            if (!readOnly) setEditingSingleKoId(id);
          }}
        />
      ) : meta.koBracketType === 'double_6' ? (
        <DoubleElim6BracketPanel
          prefix="mseries"
          knockout={ko6}
          readOnly={readOnly}
          onEditMatch={(id) => {
            if (!readOnly) setEditingDoubleKoId(id);
          }}
        />
      ) : meta.koBracketType === 'single_12' ? (
        <SingleElim12BracketPanel
          prefix="mseries"
          knockout={ko12}
          readOnly={readOnly}
          onEditMatch={(id) => {
            if (!readOnly) setEditingSingleKoId(id);
          }}
        />
      ) : meta.koBracketType === 'single_16' ? (
        <SingleElim16BracketPanel
          prefix="mseries"
          knockout={ko16}
          readOnly={readOnly}
          onEditMatch={(id) => {
            if (!readOnly) setEditingSingleKoId(id);
          }}
        />
      ) : meta.koBracketType === 'double_8' ? (
        <DoubleElim8BracketPanel
          prefix="mseries"
          knockout={doubleKo}
          readOnly={readOnly}
          onEditMatch={(id) => {
            if (!readOnly) setEditingDoubleKoId(id);
          }}
        />
      ) : (
        <SingleElim8BracketPanel
          prefix="mseries"
          knockout={singleKo}
          readOnly={readOnly}
          onEditMatch={(id) => {
            if (!readOnly) setEditingSingleKoId(id);
          }}
        />
      )}

      {!readOnly && editingGsl && activeGslMatch && (
        <IntlMatchModal
          match={activeGslMatch}
          titlePrefix={`${code} Group ${editingGsl.group}`}
          onSave={(score) => onUpdateGslMatch(editingGsl.group, editingGsl.matchId, score)}
          onClose={() => setEditingGsl(null)}
        />
      )}

      {!readOnly && editingRr && (
        <IntlMatchModal
          match={{
            id: editingRr.id,
            stageLabel: `Group ${editingRr.group} (${editingRr.bestOf === 2 ? 'Bo2 · Bisa Seri' : 'Bo3'})`,
            bestOf: editingRr.bestOf,
            topTeam: editingRr.topTeam,
            bottomTeam: editingRr.bottomTeam,
            topPlaceholder: 'TBD',
            bottomPlaceholder: 'TBD',
            topScore: editingRr.topScore,
            bottomScore: editingRr.bottomScore,
            winner: editingRr.winner,
            loser: editingRr.loser,
          }}
          titlePrefix={`${code} Group Stage`}
          onSave={(score) => onUpdateRrMatch(editingRr.id, score)}
          onClose={() => setEditingRr(null)}
        />
      )}

      {!readOnly && editingSwiss && (
        <IntlMatchModal
          match={{
            id: editingSwiss.id,
            stageLabel: `Swiss R${editingSwiss.round} · ${editingSwiss.poolLabel}`,
            bestOf: editingSwiss.bestOf,
            topTeam: editingSwiss.topTeam,
            bottomTeam: editingSwiss.bottomTeam,
            topPlaceholder: editingSwiss.topPlaceholder,
            bottomPlaceholder: editingSwiss.bottomPlaceholder,
            topScore: editingSwiss.topScore,
            bottomScore: editingSwiss.bottomScore,
            winner: editingSwiss.winner,
            loser: editingSwiss.loser,
          }}
          titlePrefix={`${code} World`}
          onSave={(score) => onUpdateSwissMatch(editingSwiss.id, score)}
          onClose={() => setEditingSwiss(null)}
        />
      )}

      {!readOnly && editingSingleKoId && activeSingleKoMatch && (
        <IntlMatchModal
          match={activeSingleKoMatch}
          titlePrefix={`${code} Knockout`}
          onSave={(score) => onUpdateSingleKoMatch(editingSingleKoId, score)}
          onClose={() => setEditingSingleKoId(null)}
        />
      )}

      {!readOnly && editingDoubleKoId && activeDoubleKoMatch && (
        <IntlMatchModal
          match={activeDoubleKoMatch}
          titlePrefix={`${code} Knockout`}
          onSave={(score) => onUpdateDoubleKoMatch(editingDoubleKoId, score)}
          onClose={() => setEditingDoubleKoId(null)}
        />
      )}
    </div>
  );
}

