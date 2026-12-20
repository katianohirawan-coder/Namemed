import assert from 'node:assert/strict';
import test from 'node:test';
import { createSeedMatchups, EMPTY_PLAYOFF_SCORES, makePairKey, TEAMS } from '../data/initialData';
import {
  createEmptyGslScores,
  createEmptyMscKnockoutScores,
  createEmptyMSeriesKnockoutScores,
  GLOBAL_REGION_POOLS,
} from '../data/internationalData';
import { MPL_MY_TEAMS, MPL_PH_TEAMS } from '../data/regionalData';
import { resolveUnifiedIntlTournament } from './international';
import {
  applyMilpEvents,
  BASE_MILP_RATING,
  buildMilpCatalog,
  commitMilpPhase,
  commitNationsCupCountryMilp,
  computeDomesticRegularWeight,
  computeMilpSnapshot,
  COUNTRY_DISPLAY_LABELS,
  COUNTRY_INTL_BONUS,
  createEmptyMilpCommittedState,
  DOMESTIC_LOSS_PROTECTION,
  extractChallengerSplitsMilpEvents,
  extractIntlPhaseMilpEvents,
  extractMplPhaseMilpEvents,
  getCanonicalMilpTeamId,
  INTL_GROUP_LOSS_PROTECTION,
  MILP_WEIGHTS,
  MPL_LOSS_PENALTY_MULTIPLIER,
  PLAYOFF_LOSS_PROTECTION,
  resolveTeamCountry,
} from './milpRanking';
import { autoCompleteMplSeason, hashSeed, mulberry32, syncRegionalLeague } from './regionalSync';
import { createRandomizedEmptyMatchups } from './schedule';
import { computeStandings, resolvePlayoffsBracket } from './standings';

test('Season 0 MILP ranking buffers ongoing tournament points and adds clubs & countries only after tournament completion', () => {
  const emptyState = createEmptyMilpCommittedState();
  const snap = computeMilpSnapshot({
    committed: emptyState,
    liveEvents: [],
    liveBonuses: [],
  });

  // Unplayed clubs & countries stay excluded from the visible MILP Ranking
  assert.equal(snap.clubs.length, 0, 'Unplayed teams must not appear in MILP Ranking');
  assert.equal(snap.countries.length, 0, 'Inactive countries must not appear in MILP Ranking');
  assert.equal(snap.pendingClubs.length, 0);

  // Mid-tournament (isTournamentCompleted: false): points are buffered in pendingClubs, official ranking stays untouched
  const midTournamentSnap = computeMilpSnapshot({
    committed: emptyState,
    isTournamentCompleted: false,
    liveEvents: [
      {
        teamAId: 'fnt',
        teamBId: 'dewa',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MPL_REGULAR,
        lossProtection: DOMESTIC_LOSS_PROTECTION,
        label: 'MPL ID S0 W1',
      },
    ],
    liveBonuses: [],
  });

  assert.equal(midTournamentSnap.clubs.length, 0, 'Mid-tournament points must NOT alter official MILP table before tournament ends');
  assert.equal(midTournamentSnap.countries.length, 0);
  assert.equal(midTournamentSnap.isPendingBufferActive, true);
  assert.equal(midTournamentSnap.pendingClubs.length, 2, 'Ongoing matches are buffered in pendingClubs');
  assert.equal(midTournamentSnap.pendingClubs.find((c) => c.id === 'fnt')!.bufferedDelta, 0.4);
  assert.equal(midTournamentSnap.pendingClubs.find((c) => c.id === 'dewa')!.bufferedDelta, -0.2);

  // Once the tournament finishes (isTournamentCompleted: true), buffered points apply onto the official MILP Ranking
  const debutSnap = computeMilpSnapshot({
    committed: emptyState,
    isTournamentCompleted: true,
    liveEvents: [
      {
        teamAId: 'fnt',
        teamBId: 'dewa',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MPL_REGULAR,
        lossProtection: DOMESTIC_LOSS_PROTECTION,
        label: 'MPL ID S0 W1',
      },
    ],
    liveBonuses: [],
  });

  assert.equal(debutSnap.isPendingBufferActive, false);
  assert.equal(debutSnap.pendingClubs.length, 0);
  assert.equal(debutSnap.clubs.length, 2, 'Only the 2 teams that appeared in the completed tournament should be listed');
  assert.deepEqual(
    debutSnap.clubs.map((c) => c.id),
    ['fnt', 'dewa']
  );
  // Tiny Phase 1 weight (0.8 * 1.1 * 0.5 = +0.4) and 60% domestic shield (-0.4 * 0.4 = -0.2)
  assert.equal(debutSnap.clubs[0].ratingDelta, 0.4);
  assert.equal(debutSnap.clubs[1].ratingDelta, -0.2);
  // Country MILP is strictly international-only: domestic MPL matches never add countries
  assert.equal(debutSnap.countries.length, 0);

  // Expanded global catalog covers 35 countries & 130+ clubs
  assert.equal(Object.keys(COUNTRY_DISPLAY_LABELS).length, 35);
  assert.ok(Object.keys(emptyState.teams).length >= 130);

  // Country mapping separates supra-regions into 35 distinct real nations
  assert.equal(resolveTeamCountry('ts', 'EECA'), 'RU');
  assert.equal(resolveTeamCountry('mb', 'EECA'), 'KZ');
  assert.equal(resolveTeamCountry('turan', 'EECA'), 'UZ');
  assert.equal(resolveTeamCountry('dh_ua', 'EECA'), 'UA');
  assert.equal(resolveTeamCountry('flcn', 'MENA'), 'SA');
  assert.equal(resolveTeamCountry('gk', 'MENA'), 'AE');
  assert.equal(resolveTeamCountry('ul', 'MENA'), 'EG');
  assert.equal(resolveTeamCountry('atlas', 'MENA'), 'MA');
  assert.equal(resolveTeamCountry('occ', 'MENA'), 'JO');
  assert.equal(resolveTeamCountry('rrqa', 'LATAM'), 'BR');
  assert.equal(resolveTeamCountry('tz', 'LATAM'), 'PE');
  assert.equal(resolveTeamCountry('bs', 'LATAM'), 'AR');
  assert.equal(resolveTeamCountry('skc', 'LATAM'), 'MX');
  assert.equal(resolveTeamCountry('klg', 'LATAM'), 'CL');
  assert.equal(resolveTeamCountry('a77', 'NA'), 'US');
  assert.equal(resolveTeamCountry('maple', 'NA'), 'CA');
  assert.equal(resolveTeamCountry('sgp', 'VN'), 'VN');
  assert.equal(resolveTeamCountry('nm_la', 'VN'), 'LA');
  assert.equal(resolveTeamCountry('mouz', 'EU'), 'DE');
  assert.equal(resolveTeamCountry('kc_fr', 'EU'), 'FR');
  assert.equal(resolveTeamCountry('fnc_eu', 'EU'), 'GB');
  assert.equal(resolveTeamCountry('drs_np', 'SA_ASIA'), 'NP');
  assert.equal(resolveTeamCountry('exc_bd', 'SA_ASIA'), 'BD');
  assert.equal(resolveTeamCountry('prt_pk', 'SA_ASIA'), 'PK');

  // Internal catalog still resolves fl_my vs fl_sg without ID collision
  assert.equal(getCanonicalMilpTeamId({ id: 'fl_my', region: 'MY' }), 'fl_my');
  assert.equal(getCanonicalMilpTeamId({ id: 'fl_my', region: 'SG' }), 'fl_sg');
  assert.ok(emptyState.teams.fl_my);
  assert.ok(emptyState.teams.fl_sg);
  assert.equal(emptyState.teams.fl_my.region, 'MY');
  assert.equal(emptyState.teams.fl_sg.region, 'SG');
  assert.equal(emptyState.teams.fl_my.rating, BASE_MILP_RATING);
});

test('FIFA-SUM Elo math rewards upsets more than expected wins and gives +10% dominance for sweeps', () => {
  const catalog = buildMilpCatalog();
  const base = createEmptyMilpCommittedState().teams;
  base.fnt.rating = 1200;
  base.dewa.rating = 900;

  const favWins = applyMilpEvents(
    base,
    [
      {
        teamAId: 'fnt',
        teamBId: 'dewa',
        resultA: 1,
        scoreA: 2,
        scoreB: 1,
        importance: MILP_WEIGHTS.MSC_GROUP,
        lossProtection: 0,
        label: 'Test',
      },
    ],
    [],
    catalog
  );
  const favGain = favWins.fnt.rating - 1200;

  const upsetWins = applyMilpEvents(
    base,
    [
      {
        teamAId: 'dewa',
        teamBId: 'fnt',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MSC_GROUP,
        lossProtection: 0,
        label: 'Test Upset',
      },
    ],
    [],
    catalog
  );
  const upsetGain = upsetWins.dewa.rating - 900;

  assert.ok(upsetGain > favGain * 3, 'Underdog upset must yield significantly more points');
  assert.ok(upsetGain > MILP_WEIGHTS.MSC_GROUP * 0.8);
});

test('Post-tournament FIFA window batching evaluates matches against base ratings and buffers +/- until tournament ends', () => {
  const baseState = createEmptyMilpCommittedState();
  baseState.teams.onic.rating = 1050;
  baseState.teams.onic.wins = 5;
  baseState.teams.dewa.rating = 1000;
  baseState.teams.dewa.wins = 2;
  baseState.teams.ae.rating = 1000;
  baseState.teams.ae.wins = 2;

  const events = [
    {
      teamAId: 'dewa',
      teamBId: 'ae',
      resultA: 1 as const,
      scoreA: 2,
      scoreB: 0,
      importance: MILP_WEIGHTS.MPL_REGULAR,
      lossProtection: DOMESTIC_LOSS_PROTECTION,
      lossMultiplierA: MPL_LOSS_PENALTY_MULTIPLIER,
      lossMultiplierB: MPL_LOSS_PENALTY_MULTIPLIER,
      label: 'Match 1 (Win)',
    },
    {
      teamAId: 'dewa',
      teamBId: 'ae',
      resultA: 0 as const,
      scoreA: 0,
      scoreB: 2,
      importance: MILP_WEIGHTS.MPL_REGULAR,
      lossProtection: DOMESTIC_LOSS_PROTECTION,
      lossMultiplierA: MPL_LOSS_PENALTY_MULTIPLIER,
      lossMultiplierB: MPL_LOSS_PENALTY_MULTIPLIER,
      label: 'Match 2 (Loss)',
    },
  ];

  // Mid-tournament: official ratings stay frozen at committed values; net delta (+0.4 - 0.2 = +0.2) sits in pendingClubs
  // Non-participant `onic` must stay completely excluded from pendingClubs and unaffected.
  const midSnap = computeMilpSnapshot({
    committed: baseState,
    liveEvents: events,
    liveBonuses: [],
    isTournamentCompleted: false,
  });
  assert.equal(midSnap.clubs.find((c) => c.id === 'dewa')!.rating, 1000);
  assert.equal(midSnap.clubs.find((c) => c.id === 'ae')!.rating, 1000);
  assert.equal(midSnap.clubs.find((c) => c.id === 'onic')!.rating, 1050);
  assert.equal(midSnap.isPendingBufferActive, true);
  assert.equal(midSnap.pendingClubs.find((p) => p.id === 'onic'), undefined);
  assert.equal(midSnap.pendingClubs.find((p) => p.id === 'dewa')!.bufferedDelta, 0.2);
  assert.equal(midSnap.pendingClubs.find((p) => p.id === 'dewa')!.projectedRating, 1000.2);
  assert.equal(midSnap.pendingClubs.find((p) => p.id === 'ae')!.bufferedDelta, 0.2);

  // Post-tournament: net delta posts cleanly onto official MILP Ranking and matches commitMilpPhase
  const doneSnap = computeMilpSnapshot({
    committed: baseState,
    liveEvents: events,
    liveBonuses: [],
    isTournamentCompleted: true,
  });
  assert.equal(doneSnap.isPendingBufferActive, false);
  assert.equal(doneSnap.clubs.find((c) => c.id === 'dewa')!.rating, 1000.2);
  assert.equal(doneSnap.clubs.find((c) => c.id === 'ae')!.rating, 1000.2);
  assert.equal(doneSnap.clubs.find((c) => c.id === 'onic')!.rating, 1050);
});

test('Softened loss shields cushion international KO (100%), MPL playoff (75%), and MPL regular (60%) losses', () => {
  const catalog = buildMilpCatalog();
  const base = createEmptyMilpCommittedState().teams;
  base.onic.rating = 1150;
  base.rora_ph.rating = 1150;

  // International KO loss -> 0 point loss (100% Knockout Shield)
  const intlKo = applyMilpEvents(
    base,
    [
      {
        teamAId: 'rora_ph',
        teamBId: 'onic',
        resultA: 1,
        scoreA: 4,
        scoreB: 1,
        importance: MILP_WEIGHTS.MSERIES_GRAND_FINAL,
        lossProtection: 1,
        label: 'M-Series GF',
      },
    ],
    [],
    catalog
  );
  assert.ok(intlKo.rora_ph.rating > 1150, 'Winner gains full GF points');
  assert.equal(intlKo.onic.rating, 1150, 'International KO loser never loses MILP points');

  // Domestic MPL Playoff: 75% cushion + 1.06x MPL risk -> very light loss compared to winner gain
  const mplPo = applyMilpEvents(
    base,
    [
      {
        teamAId: 'onic',
        teamBId: 'ae',
        resultA: 1,
        scoreA: 3,
        scoreB: 1,
        importance: MILP_WEIGHTS.MPL_PLAYOFF,
        lossProtection: PLAYOFF_LOSS_PROTECTION,
        lossMultiplierA: MPL_LOSS_PENALTY_MULTIPLIER,
        lossMultiplierB: MPL_LOSS_PENALTY_MULTIPLIER,
        label: 'MPL Playoff Risk/Shield',
      },
    ],
    [],
    catalog
  );
  const winnerGain = Math.round((mplPo.onic.rating - 1150) * 10) / 10;
  const loserDrop = Math.round((1000 - mplPo.ae.rating) * 10) / 10;
  assert.ok(winnerGain > 0 && loserDrop > 0 && loserDrop < winnerGain * 0.4, 'MPL playoff applies 75% cushion');

  // Domestic MPL Regular match: equal teams -> winner +2.0, loser drops gently (-0.8 with 60% shield & 1.06x risk)
  const mplReg = applyMilpEvents(
    base,
    [
      {
        teamAId: 'fnt',
        teamBId: 'ae',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MPL_REGULAR,
        lossProtection: DOMESTIC_LOSS_PROTECTION,
        lossMultiplierA: MPL_LOSS_PENALTY_MULTIPLIER,
        lossMultiplierB: MPL_LOSS_PENALTY_MULTIPLIER,
        label: 'MPL Regular Risk',
      },
    ],
    [],
    catalog
  );
  const regGain = Math.round((mplReg.fnt.rating - 1000) * 10) / 10;
  const regLoss = Math.round((1000 - mplReg.ae.rating) * 10) / 10;
  assert.equal(regGain, 0.4);
  assert.equal(regLoss, 0.2);
  assert.ok(winnerGain > regGain * 5, 'Playoff match must yield substantially more MILP points than tiny Phase 1 match');
});

test('FIFA-scale calibration: calm swings, country-based ranking (no EECA/MENA/LATAM/NA), and balanced split averages', () => {
  // 1. Normalized seasonal weight checks (MPL Tier-1 = 7 tiny budget, Challenger = 5 tiny budget)
  assert.equal(computeDomesticRegularWeight(10, true), 0.8); // 7 / 9 = 0.8
  assert.equal(computeDomesticRegularWeight(8, true), 0.5); // 7 / 14 = 0.5
  assert.equal(computeDomesticRegularWeight(10, false), 0.6); // 5 / 9 = 0.6

  // 2. Full Split 1 simulation across ID, PH, MY, and all 12 Challenger regions
  const emptyCommitted = createEmptyMilpCommittedState();
  const emptyId = createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:id')), TEAMS.map((t) => t.id));
  const emptyPh = createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:ph')), MPL_PH_TEAMS.map((t) => t.id));
  const emptyMy = createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:my')), MPL_MY_TEAMS.map((t) => t.id));

  const doneId = autoCompleteMplSeason({
    teams: TEAMS,
    matchups: emptyId,
    playoffScores: EMPTY_PLAYOFF_SCORES,
    cycleSeed: 'M0-S0:id',
    playoffFormat: 'playin',
    seriesMode: 'bo3',
  });
  const donePh = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: emptyPh,
    cycleSeed: 'M0-S0:ph',
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: doneId.playoffScores,
    playoffFormat: 'top6',
    idPlayoffFormat: 'playin',
    seriesMode: 'bo3',
  });
  const doneMy = syncRegionalLeague({
    teams: MPL_MY_TEAMS,
    scheduleBase: emptyMy,
    cycleSeed: 'M0-S0:my',
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: doneId.playoffScores,
    playoffFormat: 'double_elim_6',
    idPlayoffFormat: 'playin',
    seriesMode: 'bo3',
  });

  const idStandings = computeStandings(doneId.matchups, undefined, TEAMS, 'playin', 'bo3');
  const phStandings = computeStandings(donePh.matchups, undefined, MPL_PH_TEAMS, 'top6', 'bo3');
  const myStandings = computeStandings(doneMy.matchups, undefined, MPL_MY_TEAMS, 'double_elim_6', 'bo3');

  const extracted = extractMplPhaseMilpEvents({
    idSeason: 0,
    phSeason: 0,
    mySeason: 0,
    idTeams: TEAMS,
    phTeams: MPL_PH_TEAMS,
    myTeams: MPL_MY_TEAMS,
    cycleSeed: 'M0-S0',
    progressRatio: 1,
    idMatchups: doneId.matchups,
    phMatchups: donePh.matchups,
    myMatchups: doneMy.matchups,
    idSeriesMode: 'bo3',
    phSeriesMode: 'bo3',
    mySeriesMode: 'bo3',
    idBracket: resolvePlayoffsBracket(idStandings, doneId.playoffScores, 'playin'),
    phBracket: resolvePlayoffsBracket(phStandings, donePh.playoffScores, 'top6'),
    myBracket: resolvePlayoffsBracket(myStandings, doneMy.playoffScores, 'double_elim_6'),
    idPlayoffFormat: 'playin',
    phPlayoffFormat: 'top6',
    myPlayoffFormat: 'double_elim_6',
  });

  const snap = computeMilpSnapshot({
    committed: emptyCommitted,
    liveEvents: extracted.events,
    liveBonuses: extracted.bonuses,
    isTournamentCompleted: true,
  });

  // Check MPL league averages stay tightly anchored near 1000.0 (no runaway inflation)
  const avgOf = (codes: string[]) => {
    const list = snap.clubs.filter((c) => codes.includes(c.region));
    return list.reduce((s, c) => s + c.rating, 0) / list.length;
  };
  const idAvg = avgOf(['ID']);
  const phAvg = avgOf(['PH']);
  const myAvg = avgOf(['MY']);

  assert.ok(idAvg >= 998 && idAvg <= 1016, `ID avg must stay balanced near 1000.0, got ${idAvg}`);
  assert.ok(phAvg >= 998 && phAvg <= 1016, `PH avg must stay balanced near 1000.0, got ${phAvg}`);
  assert.ok(myAvg >= 998 && myAvg <= 1016, `MY avg must stay balanced near 1000.0, got ${myAvg}`);

  // Regional splits + A/B-tier cups remain balanced near 1000.0 (zero harsh crashes)
  for (const reg of ['EECA', 'TR', 'MENA', 'MM', 'KH', 'SG', 'LATAM', 'CN', 'VN', 'EU', 'SA_ASIA']) {
    const rAvg = avgOf([reg]);
    assert.ok(rAvg >= 998 && rAvg <= 1016, `${reg} Challenger avg must stay balanced near 1000.0, got ${rAvg}`);
  }
  const wildcardAvg = avgOf(['NA', 'MGL', 'TH', 'JP']);
  assert.ok(wildcardAvg >= 998 && wildcardAvg <= 1016, `Wildcard circuit avg must stay balanced near 1000.0, got ${wildcardAvg}`);

  // Check all 15 non-MPL regions actively played matches (not stuck at 0-0-0!)
  for (const regCode of ['EECA', 'TR', 'MENA', 'MM', 'KH', 'SG', 'LATAM', 'CN', 'VN', 'EU', 'SA_ASIA', 'NA', 'MGL', 'TH', 'JP']) {
    const playedInReg = snap.clubs
      .filter((c) => c.region === regCode)
      .some((c) => c.matchesPlayed > 0);
    assert.ok(playedInReg, `Challenger region ${regCode} must have active matches in split`);
  }

  // Multi-tier regional titles & A/B-Tier Cups: 12 regional finals + 2 A-tier Cups + 4 B-tier Cups = 18 archives (Piala Nusantara ID removed — ID uses Club Cup phase)
  assert.equal(extracted.regionalArchives.length, 18, 'Completed split should archive all 12 Challenger finals + 6 A/B-Tier Cups (without Piala Nusantara ID)');
  assert.ok(
    extracted.regionalArchives.every((a) => !/piala nusantara/i.test(a.name)),
    'Piala Nusantara ID must not be generated now that Indonesia uses interactive Club Cup'
  );
  const formatsSeen = new Set<string>();
  for (const arch of extracted.regionalArchives) {
    assert.ok(
      typeof arch.teamCount === 'number' && arch.teamCount >= 5 && arch.teamCount <= 10,
      `Expected ${arch.name} teamCount in [5, 10], got ${arch.teamCount}`
    );
    assert.ok(arch.bracketFormat, `Expected ${arch.name} to record bracketFormat`);
    assert.ok(arch.bracket && arch.bracket.length >= 5, `Expected ${arch.name} to store full bracket (>=5 matches), got ${arch.bracket?.length}`);
    const gf = arch.bracket.find((m) => m.stage === 'grand_final');
    assert.ok(gf, `Expected ${arch.name} bracket to include grand_final`);
    const gfChamp = gf.winner === 1 ? gf.team1Name : gf.team2Name;
    const gfRunner = gf.winner === 1 ? gf.team2Name : gf.team1Name;
    assert.equal(gfChamp, arch.championName, `${arch.name} GF winner must match championName`);
    assert.equal(gfRunner, arch.runnerUpName, `${arch.name} GF loser must match runnerUpName`);
    formatsSeen.add(arch.bracketFormat);
  }
  assert.ok(formatsSeen.size >= 3, `Expected varied bracket formats (>=3), got: ${Array.from(formatsSeen).join(', ')}`);
  const aTierArchiveNames = extracted.regionalArchives.filter((a) => a.tier === 'A').map((a) => a.name);
  const bTierArchiveNames = extracted.regionalArchives.filter((a) => a.tier === 'B').map((a) => a.name);
  for (const expectedA of [
    'MCC EECA',
    'MTC Türkiye',
    'MPL MENA',
    'MPL Cambodia',
    'MPL Singapore',
    'MPL LATAM',
    'SPS Asia Challenge',
    'Continental Masters',
  ]) {
    assert.ok(aTierArchiveNames.some((n) => n.startsWith(expectedA)), `Missing A-Tier tournament archive: ${expectedA}`);
  }
  for (const expectedB of [
    'Myanmar League',
    'China MLBB Series',
    'Vietnam MLBB Series',
    'European MLBB Cup',
    'South Asia Championship',
    'Wildcard Championship',
    'PH Challenger Cup',
    'MY Open Cup',
    'EMEA Challenger Cup',
    'Asia-LATAM Open Cup',
  ]) {
    assert.ok(bTierArchiveNames.some((n) => n.startsWith(expectedB)), `Missing B-Tier tournament archive: ${expectedB}`);
  }

  // Verify clubs & countries carry non-zero A-Tier and B-Tier title counts + calm rating spread
  const maxClubRating = Math.max(...snap.clubs.map((c) => c.rating));
  const minClubRating = Math.min(...snap.clubs.map((c) => c.rating));
  assert.ok(maxClubRating <= 1045, `Calibrated FIFA SUM ratings must stay calm within split (got max ${maxClubRating})`);
  assert.ok(minClubRating >= 980, `Calibrated FIFA SUM ratings with 60% shield must stay above 980 (got min ${minClubRating})`);

  const totalClubATitles = snap.clubs.reduce((sum, c) => sum + c.aTierTitles, 0);
  const totalClubBTitles = snap.clubs.reduce((sum, c) => sum + c.bTierTitles, 0);
  assert.equal(totalClubATitles, 11, '3 MPL + 6 Pro Regional + 2 A-Tier Cups = 11 A-Tier trophies per split');
  assert.equal(totalClubBTitles, 10, '6 B-Tier Regional + 4 B-Tier Cups = 10 B-Tier trophies per split');

  // Country MILP is strictly international-only: domestic-only split yields 0 countries
  assert.equal(snap.countries.length, 0, 'Domestic-only split must not populate international Country MILP');

  // ASEAN Cup / Nations Cup populates Country MILP with match wins + podium bonuses
  const committedAfterSplit = commitMilpPhase({
    committed: emptyCommitted,
    events: extracted.events,
    bonuses: extracted.bonuses,
    phaseLabel: 'MPL S0',
  });
  const afterAsean = commitNationsCupCountryMilp({
    committed: committedAfterSplit,
    editionLabel: 'ASEAN Cup S0',
    championCountryCode: 'ID',
    runnerUpCountryCode: 'PH',
    thirdPlaceCountryCode: 'MY',
    countryMatchWins: { ID: 5, PH: 4, MY: 3 },
  });
  const aseanSnap = computeMilpSnapshot({
    committed: afterAsean,
    liveEvents: [],
    liveBonuses: [],
  });
  assert.equal(aseanSnap.countries.length, 3, 'Only nations with international matches/results enter Country MILP');
  assert.equal(aseanSnap.countries[0].country, 'ID');
  assert.equal(
    aseanSnap.countries[0].rating,
    Math.round((5 * COUNTRY_INTL_BONUS.NATIONS_MATCH_WIN + COUNTRY_INTL_BONUS.NATIONS_CHAMPION) * 10) / 10
  );
  assert.equal(aseanSnap.countries[0].nationsTitles, 1);
  assert.equal(aseanSnap.countries[0].nationsWins, 5);
  assert.equal(aseanSnap.countries[1].country, 'PH');
  assert.equal(aseanSnap.countries[2].country, 'MY');
  for (const supra of ['EECA', 'MENA', 'LATAM', 'NA', 'EU', 'SA_ASIA']) {
    assert.ok(!aseanSnap.countries.some((c) => c.country === supra), `Supra-region ${supra} must not appear in Country Ranking`);
  }

  // Verify trophy awards carry tier & season labels on winning clubs
  const champClubWithTitles = snap.clubs.find((c) => c.titles.length > 0)!;
  assert.ok(champClubWithTitles, 'At least one club should hold detailed title awards');
  assert.ok(['S', 'A', 'B'].includes(champClubWithTitles.titles[0].tier));
  assert.ok(champClubWithTitles.titles[0].name.length > 0);

  // At progressRatio = 0, challenger generator produces 0 matches and 0 regional archives
  assert.equal(extractChallengerSplitsMilpEvents({ cycleSeed: 'M0-S0', progressRatio: 0 }).length, 0);
  const zeroProgressMpl = extractMplPhaseMilpEvents({
    idSeason: 0,
    phSeason: 0,
    mySeason: 0,
    idTeams: TEAMS,
    phTeams: MPL_PH_TEAMS,
    myTeams: MPL_MY_TEAMS,
    cycleSeed: 'M0-S0',
    progressRatio: 0,
    idMatchups: createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:id')), TEAMS.map((t) => t.id)),
    phMatchups: createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:ph')), MPL_PH_TEAMS.map((t) => t.id)),
    myMatchups: createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:my')), MPL_MY_TEAMS.map((t) => t.id)),
    idSeriesMode: 'bo3',
    phSeriesMode: 'bo3',
    mySeriesMode: 'bo3',
    idBracket: resolvePlayoffsBracket(computeStandings(createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:id')), TEAMS.map((t) => t.id)), undefined, TEAMS, 'playin', 'bo3'), EMPTY_PLAYOFF_SCORES, 'playin'),
    phBracket: resolvePlayoffsBracket(computeStandings(createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:ph')), MPL_PH_TEAMS.map((t) => t.id)), undefined, MPL_PH_TEAMS, 'top6', 'bo3'), EMPTY_PLAYOFF_SCORES, 'top6'),
    myBracket: resolvePlayoffsBracket(computeStandings(createRandomizedEmptyMatchups(mulberry32(hashSeed('0-S0:my')), MPL_MY_TEAMS.map((t) => t.id)), undefined, MPL_MY_TEAMS, 'double_elim_6', 'bo3'), EMPTY_PLAYOFF_SCORES, 'double_elim_6'),
    idPlayoffFormat: 'playin',
    phPlayoffFormat: 'top6',
    myPlayoffFormat: 'double_elim_6',
  });
  assert.equal(zeroProgressMpl.regionalArchives.length, 0, 'Incomplete split must not emit regional archives');
});

test('Bo2 Draw (1-1) adjusts points properly, applies softened 60% MPL loss shield, and commits with zero jump', () => {
  const emptyCommitted = createEmptyMilpCommittedState();
  const matchups = createRandomizedEmptyMatchups(mulberry32(hashSeed('test-id-s0')), TEAMS.map((t) => t.id));
  const phMatchups = createRandomizedEmptyMatchups(mulberry32(hashSeed('test-ph-s0')), MPL_PH_TEAMS.map((t) => t.id));
  const myMatchups = createRandomizedEmptyMatchups(mulberry32(hashSeed('test-my-s0')), MPL_MY_TEAMS.map((t) => t.id));

  const pairFntRrq = makePairKey('fnt', 'rrq');
  matchups[pairFntRrq] = {
    ...matchups[pairFntRrq],
    leg1: { team1Games: 1, team2Games: 1 },
  };
  const pairTlidOnic = makePairKey('tlid', 'onic');
  const tlidIsFirst = matchups[pairTlidOnic].team1Id === 'tlid';
  matchups[pairTlidOnic] = {
    ...matchups[pairTlidOnic],
    leg1: tlidIsFirst ? { team1Games: 2, team2Games: 0 } : { team1Games: 0, team2Games: 2 },
  };

  const idStandings = computeStandings(matchups, undefined, TEAMS, 'playin', 'bo2');
  const phStandings = computeStandings(phMatchups, undefined, MPL_PH_TEAMS, 'top6', 'bo3');
  const myStandings = computeStandings(myMatchups, undefined, MPL_MY_TEAMS, 'top6', 'bo3');

  const extracted = extractMplPhaseMilpEvents({
    idSeason: 0,
    phSeason: 0,
    mySeason: 0,
    idTeams: TEAMS,
    phTeams: MPL_PH_TEAMS,
    myTeams: MPL_MY_TEAMS,
    idMatchups: matchups,
    phMatchups,
    myMatchups,
    idSeriesMode: 'bo2',
    phSeriesMode: 'bo3',
    mySeriesMode: 'bo3',
    idBracket: resolvePlayoffsBracket(idStandings, EMPTY_PLAYOFF_SCORES, 'playin'),
    phBracket: resolvePlayoffsBracket(phStandings, EMPTY_PLAYOFF_SCORES, 'top6'),
    myBracket: resolvePlayoffsBracket(myStandings, EMPTY_PLAYOFF_SCORES, 'top6'),
    idPlayoffFormat: 'playin',
    phPlayoffFormat: 'top6',
    myPlayoffFormat: 'top6',
  });

  const bufferedSnap = computeMilpSnapshot({
    committed: emptyCommitted,
    liveEvents: extracted.events,
    liveBonuses: extracted.bonuses,
    isTournamentCompleted: false,
  });
  assert.equal(bufferedSnap.clubs.length, 0);
  assert.equal(bufferedSnap.pendingClubs.find((c) => c.id === 'tlid')!.bufferedDelta, 0.4);
  assert.equal(bufferedSnap.pendingClubs.find((c) => c.id === 'onic')!.bufferedDelta, -0.2);

  const liveSnap = computeMilpSnapshot({
    committed: emptyCommitted,
    liveEvents: extracted.events,
    liveBonuses: extracted.bonuses,
    isTournamentCompleted: true,
  });

  const tlidLive = liveSnap.clubs.find((c) => c.id === 'tlid')!;
  const onicLive = liveSnap.clubs.find((c) => c.id === 'onic')!;
  const fntLive = liveSnap.clubs.find((c) => c.id === 'fnt')!;
  assert.equal(fntLive.draws, 1);
  assert.equal(fntLive.rating, 1000, 'Equal rated 1-1 draw leaves both at 1000.0');
  // 10 teams MPL Tier-1 -> tiny regular weight = 0.8; 2-0 sweep -> 0.8 * 1.1 * 0.5 = +0.4
  assert.equal(tlidLive.rating, 1000.4);
  // MPL loser gets 60% shield with mild 1.06x risk -> -0.4 * 0.4 * 1.06 = -0.2
  assert.equal(onicLive.rating, 999.8);

  const committedAfter = commitMilpPhase({
    committed: emptyCommitted,
    events: extracted.events,
    bonuses: extracted.bonuses,
    phaseLabel: 'Split 1 S0',
  });

  const postCommitSnap = computeMilpSnapshot({
    committed: committedAfter,
    liveEvents: [],
    liveBonuses: [],
  });

  const tlidAfter = postCommitSnap.clubs.find((c) => c.id === 'tlid')!;
  const onicAfter = postCommitSnap.clubs.find((c) => c.id === 'onic')!;
  assert.equal(tlidAfter.rating, tlidLive.rating);
  assert.equal(tlidAfter.ratingDelta, 0.4);
  assert.equal(onicAfter.ratingDelta, -0.2);
  assert.equal(tlidAfter.rank, 1);
});

test('extractIntlPhaseMilpEvents applies 85% Group Shield & mild 1.06x MPL risk when losing to Challenger clubs', () => {
  const mplTeam = { ...TEAMS[0], region: 'ID', mplTeamId: TEAMS[0].id };
  const challengerPool = [
    GLOBAL_REGION_POOLS.EECA[0],
    GLOBAL_REGION_POOLS.EECA[1],
    GLOBAL_REGION_POOLS.MENA[0],
    GLOBAL_REGION_POOLS.MENA[1],
    GLOBAL_REGION_POOLS.TR[0],
    GLOBAL_REGION_POOLS.MM[0],
    GLOBAL_REGION_POOLS.CN[0],
  ];
  const groupATeams = [mplTeam, ...challengerPool];
  const groupBTeams = MPL_PH_TEAMS.slice(0, 8).map((t) => ({ ...t, region: 'PH', mplTeamId: t.id }));
  const teams = [...groupATeams, ...groupBTeams];
  const gslA = createEmptyGslScores();
  const gslB = createEmptyGslScores();
  const singleKo = createEmptyMscKnockoutScores();
  const doubleKo = createEmptyMSeriesKnockoutScores();

  const dryRun = resolveUnifiedIntlTournament({
    format: 'gsl_single_elim',
    editionKey: 'msc-test',
    teams,
    groupATeams,
    groupBTeams,
    groupAScores: gslA,
    groupBScores: gslB,
    rrScores: {},
    swissScores: {},
    singleKoScores: singleKo,
    doubleKoScores: doubleKo,
  });

  const qfKey = (['qf1', 'qf2', 'qf3', 'qf4'] as const).find(
    (k) =>
      dryRun.groupA.matches[k]?.topTeam?.id === mplTeam.id ||
      dryRun.groupA.matches[k]?.bottomTeam?.id === mplTeam.id
  )!;
  const qfMatch = dryRun.groupA.matches[qfKey]!;
  const mplIsTop = qfMatch.topTeam!.id === mplTeam.id;
  const challengerId = mplIsTop ? qfMatch.bottomTeam!.id : qfMatch.topTeam!.id;
  gslA[qfKey] = mplIsTop ? { topScore: 0, bottomScore: 2 } : { topScore: 2, bottomScore: 0 };

  const resWithGsl = resolveUnifiedIntlTournament({
    format: 'gsl_single_elim',
    editionKey: 'msc-test',
    teams,
    groupATeams,
    groupBTeams,
    groupAScores: gslA,
    groupBScores: gslB,
    rrScores: {},
    swissScores: {},
    singleKoScores: singleKo,
    doubleKoScores: doubleKo,
  });
  const intlExtracted = extractIntlPhaseMilpEvents({
    tournament: 'msc',
    editionLabel: 'MSC S0',
    resolution: resWithGsl,
  });
  assert.equal(intlExtracted.events.length, 1);
  assert.equal(intlExtracted.events[0].importance, MILP_WEIGHTS.MSC_GROUP);
  assert.equal(intlExtracted.events[0].lossProtection, INTL_GROUP_LOSS_PROTECTION);
  if (mplIsTop) {
    assert.equal(intlExtracted.events[0].lossMultiplierA, MPL_LOSS_PENALTY_MULTIPLIER);
    assert.equal(intlExtracted.events[0].lossMultiplierB, 1);
  } else {
    assert.equal(intlExtracted.events[0].lossMultiplierA, 1);
    assert.equal(intlExtracted.events[0].lossMultiplierB, MPL_LOSS_PENALTY_MULTIPLIER);
  }

  const afterIntl = applyMilpEvents(
    createEmptyMilpCommittedState().teams,
    intlExtracted.events,
    [],
    buildMilpCatalog()
  );
  const challengerGain = Math.round((afterIntl[challengerId].rating - 1000) * 10) / 10;
  const mplDrop = Math.round((1000 - afterIntl[mplTeam.id].rating) * 10) / 10;
  assert.equal(challengerGain, 1.4, 'Challenger upset win gets tiny Phase 1 MSC Group weight (2.5 * 1.1 * 0.5 = 1.4)');
  assert.equal(mplDrop, 0.2, 'MPL club losing in MSC Group is cushioned to just -0.2 by 85% shield');
  assert.ok(MILP_WEIGHTS.MSC_KNOCKOUT > MILP_WEIGHTS.MSC_GROUP * 5, 'MSC Playoff KO weight must remain dramatically higher than Phase 1');
});

test('Non-participants in M-Series / world tournaments never gain, lose, or decay MILP points', () => {
  const state = createEmptyMilpCommittedState();
  state.teams.onic.rating = 1120;
  state.teams.onic.peakRating = 1120;
  state.teams.onic.wins = 10;
  state.teams.onic.mseriesTitles = 1;
  state.teams.dewa.rating = 1042;
  state.teams.dewa.peakRating = 1042;
  state.teams.dewa.wins = 6;
  state.teams.dewa.losses = 3;

  // Scenario 1: M-Series live snapshot where only `onic` & `rora_ph` play — `dewa` (did not qualify) stays 100% untouched
  const mseriesSnap = computeMilpSnapshot({
    committed: state,
    liveEvents: [
      {
        teamAId: 'onic',
        teamBId: 'rora_ph',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MSERIES_GROUP,
        lossProtection: INTL_GROUP_LOSS_PROTECTION,
        label: 'M0 Swiss',
      },
    ],
    liveBonuses: [],
    isTournamentCompleted: true,
  });
  const dewaInWorldSnap = mseriesSnap.clubs.find((c) => c.id === 'dewa')!;
  assert.equal(dewaInWorldSnap.rating, 1042, 'Non-participant rating must remain untouched after world tournament');
  assert.equal(dewaInWorldSnap.ratingDelta, 0, 'Non-participant delta must be strictly 0');
  assert.equal(dewaInWorldSnap.wins, 6);
  assert.equal(dewaInWorldSnap.losses, 3);

  // Scenario 2: Even if commitMilpPhase has applySeasonDecay=true, non-participants are never decayed
  const afterYearEnd = commitMilpPhase({
    committed: state,
    events: [
      {
        teamAId: 'onic',
        teamBId: 'rora_ph',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MSERIES_GROUP,
        lossProtection: INTL_GROUP_LOSS_PROTECTION,
        label: 'M0 Swiss',
      },
    ],
    bonuses: [],
    phaseLabel: 'M0 World',
    applySeasonDecay: true,
  });

  assert.equal(afterYearEnd.teams.dewa.rating, 1042, 'Non-participant `dewa` must NOT receive year-end decay');
  assert.equal(afterYearEnd.teams.onic.peakRating >= 1120, true, 'Peak Rating remains permanent');
  assert.equal(afterYearEnd.teams.onic.mseriesTitles, 1, 'S-Tier title remains permanent');

  // Scenario 3: Standard M-Series commit (applySeasonDecay omitted, as in App.tsx) leaves non-participant 100% frozen
  const afterNormalMSeries = commitMilpPhase({
    committed: state,
    events: [
      {
        teamAId: 'onic',
        teamBId: 'rora_ph',
        resultA: 1,
        scoreA: 2,
        scoreB: 0,
        importance: MILP_WEIGHTS.MSERIES_GROUP,
        lossProtection: INTL_GROUP_LOSS_PROTECTION,
        label: 'M0 Swiss',
      },
    ],
    bonuses: [],
    phaseLabel: 'M0 World',
  });
  assert.equal(afterNormalMSeries.teams.dewa.rating, 1042);
  assert.equal(afterNormalMSeries.teams.dewa.wins, 6);
  assert.equal(afterNormalMSeries.teams.dewa.losses, 3);
});

test('Champion strictly outscores Lower Bracket / Play-In / Gauntlet Runner-Up by a wide margin across MPL and MSC/M-Series', () => {
  // 1) MPL Double Elim / Play-In: #1 Seed wins cleanly via UB (R2 + UBF + GF = 3 matches)
  // while #8 Seed grinds Play-In M1 + Play-In Final + R1 + drops R2 + sweeps LB Semi + LB Final + loses GF (7 matches!)
  const base = createEmptyMilpCommittedState();
  const matchups = createSeedMatchups();
  const phMatchups = createRandomizedEmptyMatchups(mulberry32(hashSeed('champ-vs-ru-ph')), MPL_PH_TEAMS.map((t) => t.id));
  const myMatchups = createRandomizedEmptyMatchups(mulberry32(hashSeed('champ-vs-ru-my')), MPL_MY_TEAMS.map((t) => t.id));
  const idStandings = computeStandings(matchups, undefined, TEAMS, 'playin', 'bo3');
  const phStandings = computeStandings(phMatchups, undefined, MPL_PH_TEAMS, 'top6', 'bo3');
  const myStandings = computeStandings(myMatchups, undefined, MPL_MY_TEAMS, 'double_elim_6', 'bo3');

  const playInScores = {
    ...EMPTY_PLAYOFF_SCORES,
    pi_m1: { topScore: 0, bottomScore: 2 }, // #8 sweeps #7
    pi_final: { topScore: 0, bottomScore: 2 }, // #8 sweeps #6
    r1_m1: { topScore: 0, bottomScore: 2 }, // #8 sweeps #3
    r1_m2: { topScore: 2, bottomScore: 1 }, // #4 beats #5
    r2_m1: { topScore: 2, bottomScore: 1 }, // #2 beats #8 -> #8 drops to LB
    r2_m2: { topScore: 2, bottomScore: 1 }, // #1 beats #4
    ub_final: { topScore: 1, bottomScore: 2 }, // #1 beats #2
    lb_semi: { topScore: 2, bottomScore: 0 }, // #8 sweeps #4
    lb_final: { topScore: 0, bottomScore: 2 }, // #8 sweeps #2
    grand_final: { topScore: 3, bottomScore: 2 }, // #1 barely beats #8 in 5 games
  };

  const idBracket = resolvePlayoffsBracket(idStandings, playInScores, 'playin', 1);
  const mplExtracted = extractMplPhaseMilpEvents({
    idSeason: 1,
    phSeason: 1,
    mySeason: 1,
    idTeams: TEAMS,
    phTeams: MPL_PH_TEAMS,
    myTeams: MPL_MY_TEAMS,
    idMatchups: matchups,
    phMatchups,
    myMatchups,
    idSeriesMode: 'bo3',
    phSeriesMode: 'bo3',
    mySeriesMode: 'bo3',
    idBracket,
    phBracket: resolvePlayoffsBracket(phStandings, EMPTY_PLAYOFF_SCORES, 'top6', 1),
    myBracket: resolvePlayoffsBracket(myStandings, EMPTY_PLAYOFF_SCORES, 'double_elim_6', 1),
    idPlayoffFormat: 'playin',
    phPlayoffFormat: 'top6',
    myPlayoffFormat: 'double_elim_6',
  });

  const mplSnap = computeMilpSnapshot({
    committed: base,
    liveEvents: mplExtracted.events,
    liveBonuses: mplExtracted.bonuses,
    isTournamentCompleted: true,
  });
  const seed1Champ = mplSnap.clubs.find((c) => c.id === idBracket.grand_final.winner!.id)!;
  const seed8RunnerUp = mplSnap.clubs.find((c) => c.id === idBracket.grand_final.loser!.id)!;
  assert.ok(
    seed1Champ.rating - seed8RunnerUp.rating >= 8,
    `MPL UB Champion (${seed1Champ.rating}) must lead 7-match Play-In/LB Runner-Up (${seed8RunnerUp.rating}) by >= 8 pts`
  );

  // 2) MSC Double Elim (double_8): UB Champion vs LB Runner-Up who farms LB R1 + LB QF + LB Semi + LB Final
  const rrScores: Record<string, { topScore: number | null; bottomScore: number | null }> = {};
  for (const grpKey of ['A', 'B', 'C', 'D'] as const) {
    for (let i = 1; i <= 6; i++) {
      rrScores[`rr_${grpKey}_${i}`] = { topScore: 2, bottomScore: 0 };
    }
  }
  const koDoubleScores = createEmptyMSeriesKnockoutScores();
  koDoubleScores.ub_qf1 = { topScore: 2, bottomScore: 1 };
  koDoubleScores.ub_qf2 = { topScore: 2, bottomScore: 1 };
  koDoubleScores.ub_qf3 = { topScore: 2, bottomScore: 0 };
  koDoubleScores.ub_qf4 = { topScore: 2, bottomScore: 0 };
  koDoubleScores.ub_sf1 = { topScore: 2, bottomScore: 1 }; // Winner top
  koDoubleScores.ub_sf2 = { topScore: 2, bottomScore: 1 }; // Loser drops to LB
  koDoubleScores.ub_final = { topScore: 2, bottomScore: 1 };
  koDoubleScores.lb_r1_1 = { topScore: 2, bottomScore: 0 };
  koDoubleScores.lb_r1_2 = { topScore: 2, bottomScore: 0 };
  koDoubleScores.lb_qf1 = { topScore: 2, bottomScore: 0 }; // ub_sf2.loser sweeps LB QF1
  koDoubleScores.lb_qf2 = { topScore: 2, bottomScore: 0 };
  koDoubleScores.lb_semi = { topScore: 2, bottomScore: 0 }; // ub_sf2.loser sweeps LB Semi
  koDoubleScores.lb_final = { topScore: 0, bottomScore: 2 }; // ub_sf2.loser sweeps LB Final
  koDoubleScores.grand_final = { topScore: 3, bottomScore: 2 }; // UB Winner wins GF 3-2

  const realIntlTeams = [
    ...TEAMS.slice(0, 4).map((t) => ({ id: t.id, name: t.name, shortName: t.shortName, region: 'ID', color: t.color, mplTeamId: t.id })),
    ...MPL_PH_TEAMS.slice(0, 4).map((t) => ({ id: t.id, name: t.name, shortName: t.shortName, region: 'PH', color: t.color, mplTeamId: t.id })),
    ...MPL_MY_TEAMS.slice(0, 4).map((t) => ({ id: t.id, name: t.name, shortName: t.shortName, region: 'MY', color: t.color, mplTeamId: t.id })),
    GLOBAL_REGION_POOLS.EECA[0],
    GLOBAL_REGION_POOLS.MENA[0],
    GLOBAL_REGION_POOLS.TR[0],
    GLOBAL_REGION_POOLS.CN[0],
  ];

  const mscDoubleRes = resolveUnifiedIntlTournament({
    format: 'rr4x4_bo2_double_elim',
    editionKey: 'msc-S1-lb-check',
    editionNumber: 1,
    teams: realIntlTeams,
    groupATeams: realIntlTeams.slice(0, 8),
    groupBTeams: realIntlTeams.slice(8, 16),
    groupAScores: createEmptyGslScores(),
    groupBScores: createEmptyGslScores(),
    rrScores,
    swissScores: {},
    singleKoScores: createEmptyMscKnockoutScores(),
    doubleKoScores: koDoubleScores,
  });

  const mscExtracted = extractIntlPhaseMilpEvents({
    tournament: 'msc',
    editionLabel: 'MSC S1',
    resolution: mscDoubleRes,
  });
  const mscSnap = computeMilpSnapshot({
    committed: base,
    liveEvents: mscExtracted.events,
    liveBonuses: mscExtracted.bonuses,
    isTournamentCompleted: true,
  });
  const mscChamp = mscSnap.clubs.find((c) => c.id === getCanonicalMilpTeamId(mscDoubleRes.grandFinal.winner!))!;
  const mscRunnerUp = mscSnap.clubs.find((c) => c.id === getCanonicalMilpTeamId(mscDoubleRes.grandFinal.loser!))!;
  assert.ok(
    mscChamp.rating - mscRunnerUp.rating >= 25,
    `MSC Champion (${mscChamp.rating}) must lead LB Runner-Up (${mscRunnerUp.rating}) by >= 25 pts`
  );
});

