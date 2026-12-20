import { ArrowRight, Calendar, CheckCircle2, Globe2, Lock } from 'lucide-react';
import { useMemo } from 'react';
import type { CalendarPhase } from '../types/mpl';
import type { ArchivedRegionalTournament } from '../utils/milpRanking';
import {
  extractExtraIdClubTournamentsForCalendar,
  generateAnnualSeasonCalendar,
  type SeasonCalendarSlot,
} from '../utils/seasonCalendar';

interface CalendarRoadmapBarProps {
  year: number;
  phase: CalendarPhase;
  oddIdSeason: number;
  evenIdSeason: number;
  phOddSeason: number;
  phEvenSeason: number;
  myOddSeason: number;
  myEvenSeason: number;
  mSeriesEdition: number;
  archivedRegionalTournaments?: ArchivedRegionalTournament[];
  idTeamIds?: ReadonlySet<string>;
  canAdvance: boolean;
  blockReason?: string;
  progressText?: string;
  onAdvancePhase: () => void;
  onJumpToTab: (tab: 'mpl_id' | 'club_cup' | 'msc' | 'mseries' | 'nations' | 'history') => void;
  onOpenExternalTournament?: (tournamentName: string, half?: 's1' | 's2') => void;
}

export function CalendarRoadmapBar({
  year,
  phase,
  oddIdSeason,
  evenIdSeason,
  phOddSeason,
  phEvenSeason,
  myOddSeason,
  myEvenSeason,
  mSeriesEdition,
  archivedRegionalTournaments = [],
  idTeamIds,
  canAdvance,
  blockReason,
  progressText,
  onAdvancePhase,
  onJumpToTab,
  onOpenExternalTournament,
}: CalendarRoadmapBarProps) {
  const extraIdTournaments = useMemo(
    () =>
      extractExtraIdClubTournamentsForCalendar({
        cycleYear: year,
        oddIdSeason,
        evenIdSeason,
        tournaments: archivedRegionalTournaments,
        idTeamIds,
        includeUpcomingSps: true,
        phase,
      }),
    [year, oddIdSeason, evenIdSeason, archivedRegionalTournaments, idTeamIds, phase]
  );

  const calendar = useMemo(
    () =>
      generateAnnualSeasonCalendar({
        cycleYear: year,
        oddIdSeason,
        evenIdSeason,
        phOddSeason,
        phEvenSeason,
        myOddSeason,
        myEvenSeason,
        mSeriesEdition,
        extraIdTournaments,
      }),
    [
      year,
      oddIdSeason,
      evenIdSeason,
      phOddSeason,
      phEvenSeason,
      myOddSeason,
      myEvenSeason,
      mSeriesEdition,
      extraIdTournaments,
    ]
  );

  const mscActive = calendar.slots.find((s) => s.id === 'msc')?.active ?? true;
  const mseriesActive = calendar.slots.find((s) => s.id === 'mseries')?.active ?? true;

  const isSlotCurrent = (slot: SeasonCalendarSlot) => {
    const slotId = slot.id;
    if (slotId === 'regional_s1' && phase === 'mpl_odd') return true;
    if (slotId === 'club_cup' && phase === 'club_cup') return true;
    if (slotId === 'asean_games' && phase === 'asean_cup') return true;
    if (slotId === 'msc' && phase === 'msc') return true;
    if (slotId === 'regional_s2' && phase === 'mpl_even') return true;
    if (slotId === 'mseries' && phase === 'mseries') return true;
    return false;
  };

  const isSlotDone = (slot: SeasonCalendarSlot) => {
    if (slot.isExtra) return slot.extraStatus === 'completed';
    const slotId = slot.id;
    if (phase === 'club_cup') {
      return slotId === 'regional_s1';
    }
    if (phase === 'asean_cup') {
      return slotId === 'regional_s1' || slotId === 'club_cup';
    }
    if (phase === 'msc') {
      return slotId === 'regional_s1' || slotId === 'club_cup' || slotId === 'asean_games';
    }
    if (phase === 'mpl_even') {
      return (
        slotId === 'regional_s1' ||
        slotId === 'club_cup' ||
        slotId === 'asean_games' ||
        (slotId === 'msc' && mscActive)
      );
    }
    if (phase === 'mseries') {
      return (
        slotId === 'regional_s1' ||
        slotId === 'club_cup' ||
        slotId === 'asean_games' ||
        (slotId === 'msc' && mscActive) ||
        slotId === 'regional_s2'
      );
    }
    return false;
  };

  const nextLabel =
    phase === 'mpl_odd'
      ? 'Lanjut ke Club Cup'
      : phase === 'club_cup'
        ? 'Lanjut ke ASEAN Cup'
        : phase === 'asean_cup'
          ? mscActive
            ? `Lanjut ke MSC S${year}`
            : `Lanjut ke Split 2 (ID S${evenIdSeason})`
          : phase === 'msc'
            ? `Lanjut ke MPL S${evenIdSeason}`
            : phase === 'mpl_even'
              ? mseriesActive
                ? `Lanjut ke M${mSeriesEdition} World`
                : `Next Year (ID S${evenIdSeason + 1})`
              : `Next Season (ID S${oddIdSeason + 2})`;

  return (
    <div
      className="border-b border-[#2d3036] bg-[#16181d]"
      data-testid="calendar-roadmap-bar"
    >
      <div className="mx-auto flex max-w-[1260px] flex-col gap-2 px-4 py-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            <Calendar className="h-3.5 w-3.5 text-[#70b0ff]" />
            <span className="text-[11.5px] font-semibold text-[#d1d5db]">
              Tahun {year}
            </span>
            <span
              data-testid="calendar-duration-label"
              className="rounded-[2px] border border-[#32363d] bg-[#1a1c20] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#93c5fd]"
            >
              {calendar.durationLabel}
            </span>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {calendar.slots.map((slot, idx) => {
              const isCurrent = isSlotCurrent(slot);
              const isDone = isSlotDone(slot);
              const isLockedFuture = !slot.active;
              const isExtra = Boolean(slot.isExtra);
              const jumpTarget =
                slot.id === 'club_cup'
                  ? 'club_cup'
                  : slot.targetTab;
              const extraClubsLabel =
                isExtra && slot.extraClubLabels && slot.extraClubLabels.length > 0
                  ? slot.extraClubLabels.length > 2
                    ? `${slot.extraClubLabels.slice(0, 2).join(', ')} +${slot.extraClubLabels.length - 2}`
                    : slot.extraClubLabels.join(', ')
                  : null;
              return (
                <div key={slot.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (isExtra && onOpenExternalTournament && slot.extraTournamentName) {
                        const matchExtra = extraIdTournaments.find(
                          (e) => e.name.trim().toLowerCase() === slot.extraTournamentName?.trim().toLowerCase()
                        );
                        onOpenExternalTournament(slot.extraTournamentName, matchExtra?.half);
                      } else {
                        onJumpToTab(jumpTarget);
                      }
                    }}
                    data-testid={`roadmap-step-${slot.id}`}
                    data-extra-tournament={isExtra ? 'true' : undefined}
                    title={
                      isExtra
                        ? `${slot.title} (${slot.monthRangeLabel}) · ${slot.subtitle} · Klik untuk edit / isi hasil`
                        : `${slot.title} (${slot.monthRangeLabel}) · ${slot.subtitle}`
                    }
                    className={`flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-left transition-colors ${
                      isCurrent
                        ? 'border-[#70b0ff] bg-[#1f2c40] text-white'
                        : isDone
                          ? isExtra
                            ? 'border-[#0284c7]/70 bg-[#102636] text-[#bae6fd] hover:border-[#38bdf8]'
                            : 'border-[#254d23] bg-[#152814] text-[#86efac]'
                          : isExtra
                            ? 'border-[#0369a1]/60 bg-[#0f1f2b] text-[#7dd3fc] hover:border-[#38bdf8]'
                            : isLockedFuture
                              ? 'border-[#2d3036] bg-[#15171b] text-[#6b7280] hover:text-[#9ca3af]'
                              : 'border-[#2e3238] bg-[#1b1e23] text-[#cbd5e1] hover:text-white'
                    }`}
                  >
                    {isDone && <CheckCircle2 className={`h-3 w-3 shrink-0 ${isExtra ? 'text-[#38bdf8]' : 'text-[#4ade80]'}`} />}
                    {!isDone && isExtra && <Globe2 className="h-3 w-3 shrink-0 text-[#38bdf8]" />}
                    {isLockedFuture && <Lock className="h-2.5 w-2.5 shrink-0 text-[#6b7280]" />}
                    <div>
                      <div className="flex items-center gap-1 text-[10.5px] font-bold leading-tight whitespace-nowrap">
                        <span>{slot.shortTitle}</span>
                        <span className="font-mono text-[9.5px] font-medium opacity-75">
                          {slot.monthRangeLabel}
                        </span>
                      </div>
                      <div className="text-[9.5px] leading-tight opacity-75 whitespace-nowrap">
                        {slot.unlockLabel
                          ? slot.unlockLabel
                          : isExtra && extraClubsLabel
                            ? `${slot.tierLabel} · ${extraClubsLabel}`
                            : slot.tierLabel}
                      </div>
                    </div>
                  </button>
                  {idx < calendar.slots.length - 1 && (
                    <span className="hidden text-[10px] text-[#4b5563] sm:inline" aria-hidden="true">
                      →
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          <button
            type="button"
            disabled={!canAdvance}
            aria-disabled={!canAdvance}
            title={canAdvance ? nextLabel : blockReason}
            onClick={() => {
              if (canAdvance) onAdvancePhase();
            }}
            data-testid="next-season-btn"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] font-bold whitespace-nowrap transition-colors ${
              canAdvance
                ? 'border-[#22c55e]/60 bg-[#185817] text-white hover:bg-[#1f701e]'
                : 'cursor-not-allowed border-[#343840] bg-[#1f2228] text-[#8b949e]'
            }`}
          >
            {!canAdvance && <Lock className="h-3.5 w-3.5 shrink-0 text-[#9ca3af]" />}
            <span>{nextLabel}</span>
            {canAdvance && <ArrowRight className="h-3.5 w-3.5" />}
          </button>
          {!canAdvance && progressText && (
            <span
              data-testid="advance-lock-hint"
              className="text-[10.5px] text-[#9ca3af]"
            >
              Terkunci · {progressText}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
