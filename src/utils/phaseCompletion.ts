import type {
  IntlFormatType,
  IntlKoBracketType,
  IntlResolvedMatch,
  MscKnockoutMatchId,
  MSeriesKnockoutMatchId,
  ResolvedGslGroup,
  ResolvedRoundRobinStage,
} from '../types/international';
import type {
  CalendarPhase,
  PlayoffFormat,
  PlayoffMatchId,
  ResolvedPlayoffMatch,
} from '../types/mpl';
import { getKnockoutMatchOrder, type ResolvedSwissStage } from './international';
import { getPlayoffFormatMeta } from './standings';

export interface PhaseCompletionStatus {
  canAdvance: boolean;
  reason: string;
  progressText: string;
}

export interface ClubCupProgressItem {
  done: number;
  total: number;
  complete: boolean;
}

export interface AseanCupProgressItem {
  doneGroup: number;
  totalGroup: number;
  doneKo: number;
  totalKo: number;
  isComplete: boolean;
}

export function evaluateAseanCupCompletion(params: {
  progress: AseanCupProgressItem;
  nextTargetLabel: string;
}): PhaseCompletionStatus {
  const { progress, nextTargetLabel } = params;
  const progressText = `Grup ${progress.doneGroup}/${progress.totalGroup} · KO ${progress.doneKo}/${progress.totalKo}`;
  if (!progress.isComplete) {
    return {
      canAdvance: false,
      progressText,
      reason: `Selesaikan seluruh pertandingan ASEAN Cup (${progressText}) secara manual atau lewat Auto-Simulasi (Opsional) sebelum lanjut ke ${nextTargetLabel}.`,
    };
  }
  return {
    canAdvance: true,
    progressText: 'ASEAN Cup selesai',
    reason: '',
  };
}

export function evaluateClubCupCompletion(params: {
  cups: Record<'ID' | 'PH' | 'MY', ClubCupProgressItem>;
  nextTargetLabel: string;
}): PhaseCompletionStatus {
  const { cups, nextTargetLabel } = params;
  const allComplete = cups.ID.complete && cups.PH.complete && cups.MY.complete;
  const progressText = `Cup ID ${cups.ID.done}/${cups.ID.total} · PH ${cups.PH.done}/${cups.PH.total} · MY ${cups.MY.done}/${cups.MY.total}`;
  if (!allComplete) {
    return {
      canAdvance: false,
      progressText,
      reason: `Selesaikan seluruh pertandingan Club Cup (${progressText}) secara manual atau lewat Auto-Simulasi sebelum lanjut ke ${nextTargetLabel}.`,
    };
  }
  return {
    canAdvance: true,
    progressText: 'Semua Club Cup selesai',
    reason: '',
  };
}

export function evaluateMplSplitCompletion(params: {
  mplIdSeason: number;
  idPlayed: number;
  idTotal: number;
  idBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  playoffFormat: PlayoffFormat;
  teamCount: number;
  nextTargetLabel: string;
}): PhaseCompletionStatus {
  const { mplIdSeason, idPlayed, idTotal, idBracket, playoffFormat, teamCount, nextTargetLabel } = params;
  const regDone = idTotal > 0 && idPlayed >= idTotal;
  const matchOrder = getPlayoffFormatMeta(playoffFormat, teamCount).matchOrder;
  const poDoneCount = matchOrder.filter((id) => Boolean(idBracket[id]?.winner)).length;
  const poTotalCount = matchOrder.length;
  const poDone = poTotalCount > 0 && poDoneCount >= poTotalCount;

  if (!regDone) {
    return {
      canAdvance: false,
      progressText: `Reg ${idPlayed}/${idTotal} · Playoff ${poDoneCount}/${poTotalCount}`,
      reason: `Selesaikan seluruh Regular Season MPL ID S${mplIdSeason} (${idPlayed}/${idTotal}) dan Playoffs sebelum lanjut ke ${nextTargetLabel}.`,
    };
  }

  if (!poDone) {
    return {
      canAdvance: false,
      progressText: `Playoff ${poDoneCount}/${poTotalCount}`,
      reason: `Selesaikan semua match Playoffs MPL ID S${mplIdSeason} (${poDoneCount}/${poTotalCount}) hingga Grand Final sebelum lanjut ke ${nextTargetLabel}.`,
    };
  }

  return {
    canAdvance: true,
    progressText: 'Turnamen selesai',
    reason: '',
  };
}

export function evaluateIntlTournamentCompletion(params: {
  eventLabel: string;
  nextTargetLabel: string;
  groupType: 'gsl' | 'rr' | 'swiss';
  koType: 'single' | 'double';
  koBracketType?: IntlKoBracketType;
  groupA: ResolvedGslGroup;
  groupB: ResolvedGslGroup;
  rr: ResolvedRoundRobinStage;
  swiss: ResolvedSwissStage;
  singleKo?: Record<MscKnockoutMatchId, IntlResolvedMatch>;
  doubleKo?: Record<MSeriesKnockoutMatchId, IntlResolvedMatch>;
  activeKoMatches?: Record<string, IntlResolvedMatch>;
  format?: IntlFormatType;
}): PhaseCompletionStatus {
  const {
    eventLabel,
    nextTargetLabel,
    groupType,
    koType,
    koBracketType,
    groupA,
    groupB,
    rr,
    swiss,
    singleKo,
    doubleKo,
    activeKoMatches,
  } = params;

  let groupDone = 0;
  let groupTotal = 0;

  if (groupType === 'gsl') {
    const allGsl = [...Object.values(groupA.matches), ...Object.values(groupB.matches)];
    groupTotal = allGsl.length;
    groupDone = allGsl.filter((m) => Boolean(m.winner)).length;
  } else if (groupType === 'rr') {
    const allRr = rr.activeKeys.flatMap((k) => rr.groups[k]?.matches ?? []);
    groupTotal = allRr.length;
    groupDone = allRr.filter((m) => m.isCompleted).length;
  } else {
    const activeRounds = swiss.activeRounds ?? [1, 2, 3, 4, 5];
    const allSwiss = activeRounds.flatMap((r) => swiss.rounds[r] ?? []);
    groupTotal = allSwiss.length;
    groupDone = allSwiss.filter((m) => Boolean(m.winner)).length;
  }

  const resolvedKoType: IntlKoBracketType =
    koBracketType ?? (koType === 'double' ? 'double_8' : 'single_8');
  const koIds = getKnockoutMatchOrder(resolvedKoType);
  const koSource: Record<string, IntlResolvedMatch> =
    activeKoMatches ?? ((koType === 'double' ? doubleKo : singleKo) as Record<string, IntlResolvedMatch>) ?? {};
  const koMatches = koIds.map((id) => koSource[id]);
  const koDone = koMatches.filter((m) => Boolean(m?.winner)).length;
  const koTotal = koMatches.length;

  if (groupDone < groupTotal) {
    return {
      canAdvance: false,
      progressText: `Group ${groupDone}/${groupTotal} · KO ${koDone}/${koTotal}`,
      reason: `Selesaikan seluruh Group Stage ${eventLabel} (${groupDone}/${groupTotal}) dan Knockout sebelum lanjut ke ${nextTargetLabel}.`,
    };
  }

  if (koDone < koTotal) {
    return {
      canAdvance: false,
      progressText: `KO ${koDone}/${koTotal}`,
      reason: `Selesaikan semua match Knockout ${eventLabel} (${koDone}/${koTotal}) hingga Grand Final sebelum lanjut ke ${nextTargetLabel}.`,
    };
  }

  return {
    canAdvance: true,
    progressText: 'Turnamen selesai',
    reason: '',
  };
}

export function evaluateActivePhaseCompletion(params: {
  phase: CalendarPhase;
  cycleYear: number;
  mplIdSeason: number;
  evenIdSeason: number;
  mSeriesEdition: number;
  idPlayed: number;
  idTotal: number;
  idBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  idPlayoffFormat: PlayoffFormat;
  idTeamCount: number;
  clubCups?: Record<'ID' | 'PH' | 'MY', ClubCupProgressItem>;
  aseanProgress?: AseanCupProgressItem;
  mscMeta: { groupType: 'gsl' | 'rr' | 'swiss'; koType: 'single' | 'double'; koBracketType?: IntlKoBracketType };
  mscGroupA: ResolvedGslGroup;
  mscGroupB: ResolvedGslGroup;
  mscRr: ResolvedRoundRobinStage;
  mscSwiss: ResolvedSwissStage;
  mscSingleKo?: Record<MscKnockoutMatchId, IntlResolvedMatch>;
  mscDoubleKo?: Record<MSeriesKnockoutMatchId, IntlResolvedMatch>;
  mscActiveKo?: Record<string, IntlResolvedMatch>;
  mseriesMeta: { groupType: 'gsl' | 'rr' | 'swiss'; koType: 'single' | 'double'; koBracketType?: IntlKoBracketType };
  mseriesGroupA: ResolvedGslGroup;
  mseriesGroupB: ResolvedGslGroup;
  mseriesRr: ResolvedRoundRobinStage;
  mseriesSwiss: ResolvedSwissStage;
  mseriesSingleKo?: Record<MscKnockoutMatchId, IntlResolvedMatch>;
  mseriesDoubleKo?: Record<MSeriesKnockoutMatchId, IntlResolvedMatch>;
  mseriesActiveKo?: Record<string, IntlResolvedMatch>;
}): PhaseCompletionStatus {
  const { phase, cycleYear, mplIdSeason, evenIdSeason, mSeriesEdition } = params;

  if (phase === 'mpl_odd') {
    return evaluateMplSplitCompletion({
      mplIdSeason,
      idPlayed: params.idPlayed,
      idTotal: params.idTotal,
      idBracket: params.idBracket,
      playoffFormat: params.idPlayoffFormat,
      teamCount: params.idTeamCount,
      nextTargetLabel: 'Club Cup',
    });
  }

  if (phase === 'club_cup') {
    const cups = params.clubCups ?? {
      ID: { done: 0, total: 1, complete: false },
      PH: { done: 0, total: 1, complete: false },
      MY: { done: 0, total: 1, complete: false },
    };
    return evaluateClubCupCompletion({
      cups,
      nextTargetLabel: 'ASEAN Cup',
    });
  }

  if (phase === 'asean_cup') {
    const progress = params.aseanProgress ?? {
      doneGroup: 0,
      totalGroup: 1,
      doneKo: 0,
      totalKo: 1,
      isComplete: false,
    };
    return evaluateAseanCupCompletion({
      progress,
      nextTargetLabel: mplIdSeason >= 2 ? `MSC S${cycleYear}` : `Split 2 (ID S${evenIdSeason})`,
    });
  }

  if (phase === 'mpl_even') {
    return evaluateMplSplitCompletion({
      mplIdSeason,
      idPlayed: params.idPlayed,
      idTotal: params.idTotal,
      idBracket: params.idBracket,
      playoffFormat: params.idPlayoffFormat,
      teamCount: params.idTeamCount,
      nextTargetLabel: mplIdSeason >= 4 ? `M${mSeriesEdition} World` : `Tahun ${cycleYear + 1}`,
    });
  }

  if (phase === 'msc') {
    return evaluateIntlTournamentCompletion({
      eventLabel: `MSC S${cycleYear}`,
      nextTargetLabel: `MPL S${evenIdSeason}`,
      groupType: params.mscMeta.groupType,
      koType: params.mscMeta.koType,
      koBracketType: params.mscMeta.koBracketType,
      groupA: params.mscGroupA,
      groupB: params.mscGroupB,
      rr: params.mscRr,
      swiss: params.mscSwiss,
      singleKo: params.mscSingleKo,
      doubleKo: params.mscDoubleKo,
      activeKoMatches: params.mscActiveKo,
    });
  }

  return evaluateIntlTournamentCompletion({
    eventLabel: `M${mSeriesEdition} World`,
    nextTargetLabel: `Musim ${cycleYear + 1}`,
    groupType: params.mseriesMeta.groupType,
    koType: params.mseriesMeta.koType,
    koBracketType: params.mseriesMeta.koBracketType,
    groupA: params.mseriesGroupA,
    groupB: params.mseriesGroupB,
    rr: params.mseriesRr,
    swiss: params.mseriesSwiss,
    singleKo: params.mseriesSingleKo,
    doubleKo: params.mseriesDoubleKo,
    activeKoMatches: params.mseriesActiveKo,
  });
}
