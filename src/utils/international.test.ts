import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedMatchups, EMPTY_PLAYOFF_SCORES, SEED_PLAYOFF_SCORES } from '../data/initialData';
import {
  createEmptyGslScores,
  createEmptyMscKnockoutScores,
  createEmptyMSeriesKnockoutScores,
  MSC_DEFENDING_SLOTS_2025,
  MSC_GROUP_A_BASE,
  MSC_GROUP_B_BASE,
  MSERIES_DEFENDING_SLOTS_M7,
  MSERIES_TEAMS_BASE,
} from '../data/internationalData';
import { computeStandings, resolvePlayoffsBracket } from './standings';
import {
  applyMplRepresentatives,
  applyRegionalRepresentatives,
  buildLockedIntlPool,
  buildMscBaseGroupsFromPool,
  buildMSeriesBaseFromPool,
  buildVariedInternationalPool,
  computeRegionalCoefficients,
  pickMscFormat,
  pickMSeriesFormat,
  resolveGslGroup,
  resolveMplIdSlots,
  resolveMscKnockout,
  resolveMSeriesKnockout,
  resolveRoundRobin4x4Stage,
  resolveSwissStage,
  resolveUnifiedIntlTournament,
} from './international';
import { autoCompleteIntlTournament, buildArchivedMscEdition, buildArchivedMSeriesEdition } from './regionalSync';

test('resolveMplIdSlots returns null before Grand Final finishes and maps Champion/Runner-Up once decided', () => {
  const standings = computeStandings(createSeedMatchups());
  const emptyBracket = resolvePlayoffsBracket(standings, EMPTY_PLAYOFF_SCORES);
  const pendingSlots = resolveMplIdSlots(standings, emptyBracket);
  assert.equal(pendingSlots.id1, null);
  assert.equal(pendingSlots.id2, null);

  const decidedBracket = resolvePlayoffsBracket(standings, SEED_PLAYOFF_SCORES);
  const slots = resolveMplIdSlots(standings, decidedBracket);
  assert.equal(slots.id1?.mplTeamId, 'btr'); // Grand Final winner
  assert.equal(slots.id2?.mplTeamId, 'navi'); // Grand Final runner-up

  const appliedA = applyMplRepresentatives(MSC_GROUP_A_BASE, slots);
  assert.equal(appliedA[0].name, 'Bigetron by Vitality');
  assert.equal(appliedA[0].mplTeamId, 'btr');
});

test('applyRegionalRepresentatives keeps clean placeholders when defendingSlots is null in Season 0', () => {
  const cleanPreview = applyRegionalRepresentatives(MSC_GROUP_A_BASE, null, null);
  assert.equal(cleanPreview[0].name, 'Wakil MPL ID #1');
  assert.equal(cleanPreview[1].name, 'Wakil MPL PH #2');
  assert.equal(cleanPreview[2].name, 'Wakil MPL MY #1');

  const mscPreview = applyRegionalRepresentatives(
    MSC_GROUP_A_BASE,
    null,
    MSC_DEFENDING_SLOTS_2025
  );
  assert.equal(mscPreview[0].name, 'RRQ Hoshi');
  assert.equal(mscPreview[1].name, 'ONIC Philippines');
  assert.equal(mscPreview[2].name, 'Selangor Red Giants');

  const m7Preview = applyRegionalRepresentatives(
    MSERIES_TEAMS_BASE,
    null,
    MSERIES_DEFENDING_SLOTS_M7
  );
  assert.equal(m7Preview[0].name, 'Alter Ego');
  assert.equal(m7Preview[1].name, 'Aurora Gaming PH');
  assert.equal(m7Preview[2].name, 'Selangor Red Giants');
});

test('buildLockedIntlPool masks random non-core orgs and quotas while tournament is locked_waiting', () => {
  const mscS0 = buildVariedInternationalPool({
    tournament: 'msc',
    cycleYear: 0,
    editionKey: 'msc-S0',
  });
  const locked = buildLockedIntlPool(mscS0.coefficients);

  assert.equal(locked.groupATeams.length, 8);
  assert.equal(locked.groupBTeams.length, 8);
  assert.equal(locked.teams16.length, 16);

  // Zero real non-core orgs (Team Spirit, Falcons, Yangon, etc.) may appear when locked
  for (const t of [...locked.groupATeams, ...locked.groupBTeams, ...locked.teams16]) {
    assert.ok(
      t.id.startsWith('id_') || t.id.startsWith('ph_') || t.id.startsWith('my_') || t.id.startsWith('tbd_'),
      `Expected locked neutral slot, got ${t.id} (${t.name})`
    );
  }

  for (const c of locked.coefficients) {
    if (c.region === 'PH' || c.region === 'ID' || c.region === 'MY') {
      assert.equal(c.isPending, undefined);
      assert.equal(c.quotas, 2);
    } else {
      assert.equal(c.isPending, true);
      assert.equal(c.quotas, 0);
    }
  }
});

test('buildVariedInternationalPool & computeRegionalCoefficients produce 16 total slots and vary across editions', () => {
  const msc2026 = buildVariedInternationalPool({
    tournament: 'msc',
    cycleYear: 2026,
    editionKey: 'msc-2026',
  });
  const msc2027 = buildVariedInternationalPool({
    tournament: 'msc',
    cycleYear: 2027,
    editionKey: 'msc-2027',
  });
  const m8 = buildVariedInternationalPool({
    tournament: 'mseries',
    cycleYear: 2026,
    editionKey: 'mseries-M8-2026',
  });

  assert.equal(msc2026.nonCoreTeams.length, 10);
  assert.equal(m8.nonCoreTeams.length, 10);

  const totalMscQuotas = msc2026.coefficients.reduce((s, c) => s + c.quotas, 0);
  const totalM8Quotas = m8.coefficients.reduce((s, c) => s + c.quotas, 0);
  assert.equal(totalMscQuotas, 16);
  assert.equal(totalM8Quotas, 16);

  const names2026 = msc2026.nonCoreTeams.map((t) => t.id).join(',');
  const names2027 = msc2027.nonCoreTeams.map((t) => t.id).join(',');
  const namesM8 = m8.nonCoreTeams.map((t) => t.id).join(',');
  assert.notEqual(names2026, names2027);
  assert.notEqual(names2026, namesM8);

  const { groupABase, groupBBase } = buildMscBaseGroupsFromPool(msc2026.nonCoreTeams);
  assert.equal(groupABase.length, 8);
  assert.equal(groupBBase.length, 8);
  assert.equal(buildMSeriesBaseFromPool(m8.nonCoreTeams).length, 16);

  const boosted = computeRegionalCoefficients({
    tournament: 'msc',
    archivedMsc: [
      {
        year: 2026,
        title: 'MSC 2026',
        host: 'Riyadh',
        dates: '2026',
        format: 'GSL',
        champion: 'Team Spirit',
        runnerUp: 'Team Falcons',
        thirdPlace: 'Yangon Galacticos',
        grandFinalScore: '4 - 2',
        playoffSeries: [],
      },
    ],
  });
  const eecaBase = msc2026.coefficients.find((c) => c.region === 'EECA')!.points;
  const eecaBoosted = boosted.find((c) => c.region === 'EECA')!.points;
  assert.equal(eecaBoosted - eecaBase, 120);
});

test('MSC GSL group advances 2-0 UB winners and 2-1 Lower Decider winners to Knockout', () => {
  const scores = createEmptyGslScores();
  scores.qf1 = { topScore: 2, bottomScore: 0 };
  scores.qf2 = { topScore: 2, bottomScore: 1 };
  scores.qf3 = { topScore: 2, bottomScore: 0 };
  scores.qf4 = { topScore: 2, bottomScore: 0 };
  scores.ub1 = { topScore: 2, bottomScore: 0 };
  scores.ub2 = { topScore: 2, bottomScore: 1 };
  scores.lb1 = { topScore: 2, bottomScore: 0 };
  scores.lb2 = { topScore: 2, bottomScore: 1 };
  scores.dec1 = { topScore: 2, bottomScore: 0 };
  scores.dec2 = { topScore: 2, bottomScore: 1 };

  const groupA = resolveGslGroup('Group A', MSC_GROUP_A_BASE, scores);
  assert.deepEqual(
    groupA.qualifiers.map((q) => q?.id),
    [MSC_GROUP_A_BASE[0].id, MSC_GROUP_A_BASE[1].id, MSC_GROUP_A_BASE[2].id, MSC_GROUP_A_BASE[3].id]
  );
  assert.equal(groupA.standings.filter((s) => s.status === 'qualified').length, 4);
  assert.equal(groupA.standings.filter((s) => s.status === 'eliminated').length, 4);

  const groupB = resolveGslGroup('Group B', MSC_GROUP_B_BASE, scores);
  const koScores = createEmptyMscKnockoutScores();
  koScores.qf1 = { topScore: 3, bottomScore: 1 };
  koScores.qf2 = { topScore: 3, bottomScore: 2 };
  koScores.sf1 = { topScore: 3, bottomScore: 0 };
  koScores.qf3 = { topScore: 3, bottomScore: 1 };
  koScores.qf4 = { topScore: 3, bottomScore: 1 };
  koScores.sf2 = { topScore: 3, bottomScore: 2 };
  koScores.grand_final = { topScore: 4, bottomScore: 3 };

  const ko = resolveMscKnockout(groupA, groupB, koScores);
  assert.equal(ko.grand_final.winner?.id, MSC_GROUP_A_BASE[0].id);
});

test('M-Series 5-round Swiss Stage auto-pairs subsequent rounds and feeds Top 8 Double-Elim Knockout', () => {
  const swissScores: Record<string, { topScore: number | null; bottomScore: number | null }> = {};
  for (let i = 1; i <= 8; i++) {
    swissScores[`r1_m${i}`] = { topScore: 1, bottomScore: 0 };
  }
  const afterR1 = resolveSwissStage(MSERIES_TEAMS_BASE, swissScores);
  assert.equal(afterR1.rounds[2][0].topTeam !== null, true);
  assert.equal(afterR1.rounds[2][0].bottomTeam !== null, true);

  for (const node of afterR1.rounds[2]) {
    swissScores[node.id] = { topScore: 1, bottomScore: 0 };
  }
  const afterR2 = resolveSwissStage(MSERIES_TEAMS_BASE, swissScores);
  for (const node of afterR2.rounds[3]) {
    swissScores[node.id] = { topScore: node.bestOf === 3 ? 2 : 1, bottomScore: 0 };
  }
  const afterR3 = resolveSwissStage(MSERIES_TEAMS_BASE, swissScores);
  assert.equal(afterR3.standings.filter((s) => s.status === 'qualified').length, 2);
  assert.equal(afterR3.standings.filter((s) => s.status === 'eliminated').length, 2);

  for (const node of afterR3.rounds[4]) {
    swissScores[node.id] = { topScore: 2, bottomScore: 0 };
  }
  const afterR4 = resolveSwissStage(MSERIES_TEAMS_BASE, swissScores);
  for (const node of afterR4.rounds[5]) {
    swissScores[node.id] = { topScore: 2, bottomScore: 1 };
  }
  const finalSwiss = resolveSwissStage(MSERIES_TEAMS_BASE, swissScores);
  assert.equal(finalSwiss.standings.filter((s) => s.status === 'qualified').length, 8);
  assert.equal(finalSwiss.standings.filter((s) => s.status === 'eliminated').length, 8);
  assert.equal(finalSwiss.top8Seeds.filter(Boolean).length, 8);

  const m8KoScores = createEmptyMSeriesKnockoutScores();
  m8KoScores.ub_qf1 = { topScore: 3, bottomScore: 0 };
  m8KoScores.ub_qf2 = { topScore: 3, bottomScore: 1 };
  m8KoScores.ub_sf1 = { topScore: 3, bottomScore: 2 };
  m8KoScores.ub_qf3 = { topScore: 3, bottomScore: 1 };
  m8KoScores.ub_qf4 = { topScore: 3, bottomScore: 1 };
  m8KoScores.ub_sf2 = { topScore: 3, bottomScore: 0 };
  m8KoScores.ub_final = { topScore: 3, bottomScore: 1 };
  m8KoScores.lb_r1_1 = { topScore: 3, bottomScore: 0 };
  m8KoScores.lb_r1_2 = { topScore: 3, bottomScore: 0 };
  m8KoScores.lb_qf1 = { topScore: 3, bottomScore: 1 };
  m8KoScores.lb_qf2 = { topScore: 3, bottomScore: 2 };
  m8KoScores.lb_semi = { topScore: 3, bottomScore: 1 };
  m8KoScores.lb_final = { topScore: 3, bottomScore: 2 };
  m8KoScores.grand_final = { topScore: 4, bottomScore: 2 };

  const ko = resolveMSeriesKnockout(finalSwiss.top8Seeds, m8KoScores);
  assert.equal(ko.grand_final.winner?.id, finalSwiss.top8Seeds[0]?.id);
});

test('international format rotation + 4x4 Round Robin Bo3/Bo2 (1-1 draws) + autoCompleteIntlTournament work cleanly', () => {
  assert.equal(pickMscFormat(0), 'rr3x4_bo2_ko6_double');
  assert.equal(pickMscFormat(1), 'gsl_single_elim');
  assert.equal(pickMscFormat(2), 'rr4x5_bo2_ko12_single');
  assert.equal(pickMscFormat(3), 'rr4x5_bo2_ko8_double');
  assert.equal(pickMscFormat(4), 'rr4x6_bo2_ko12_single');
  assert.equal(pickMscFormat(5), 'rr4x6_bo2_ko16_single');

  assert.equal(pickMSeriesFormat(0), 'rr4x6_bo2_ko16_single');
  assert.equal(pickMSeriesFormat(1), 'swiss20_ko12_single');
  assert.equal(pickMSeriesFormat(2), 'swiss20_ko16_single');
  assert.equal(pickMSeriesFormat(3), 'rr4x4_bo2_double_elim');
  assert.equal(pickMSeriesFormat(4), 'rr4x6_bo2_ko12_single');
  assert.equal(pickMSeriesFormat(5), 'gsl_double_elim');

  const rrPreview = resolveRoundRobin4x4Stage(MSERIES_TEAMS_BASE, {});
  assert.equal(rrPreview.groups.A.matches.length, 6);
  assert.equal(rrPreview.groups.B.matches.length, 6);
  assert.equal(rrPreview.groups.C.matches.length, 6);
  assert.equal(rrPreview.groups.D.matches.length, 6);
  assert.equal(rrPreview.top8Seeds.filter(Boolean).length, 0);

  // Explicit Bo2 1-1 draw resolution (3-1-0 points) in Group A (pairs: 0v1, 0v2, 0v3, 1v2, 1v3, 2v3)
  const bo2Scores: Record<string, { topScore: number | null; bottomScore: number | null }> = {
    rr_A_1: { topScore: 2, bottomScore: 0 }, // t0 beats t1 -> t0 3p, t1 0p
    rr_A_2: { topScore: 1, bottomScore: 1 }, // t0 draws t2 -> t0 4p, t2 1p
    rr_A_3: { topScore: 1, bottomScore: 1 }, // t0 draws t3 -> t0 5p, t3 1p
    rr_A_4: { topScore: 1, bottomScore: 1 }, // t1 draws t2 -> t1 1p, t2 2p
    rr_A_5: { topScore: 2, bottomScore: 0 }, // t1 beats t3 -> t1 4p, t3 1p
    rr_A_6: { topScore: 1, bottomScore: 1 }, // t2 draws t3 -> t2 3p (0-3-0), t3 2p (0-2-1)
  };
  const bo2Resolved = resolveRoundRobin4x4Stage(MSERIES_TEAMS_BASE, bo2Scores, 2);
  const groupASt = bo2Resolved.groups.A.standings;
  assert.equal(bo2Resolved.groups.A.matches[1].isDraw, true);
  assert.equal(bo2Resolved.groups.A.matches[1].isCompleted, true);
  assert.equal(bo2Resolved.groups.A.matches[1].winner, null);
  assert.equal(groupASt[0].points, 5);
  assert.equal(groupASt[0].matchDraws, 2);
  assert.equal(groupASt[1].points, 4);
  assert.equal(groupASt[2].points, 3);
  assert.equal(groupASt[0].status, 'qualified');
  assert.equal(groupASt[1].status, 'qualified');
  assert.equal(groupASt[2].status, 'eliminated');

  for (const fmt of [
    'rr4x4_double_elim',
    'rr4x4_bo2_single_elim',
    'rr4x4_bo2_double_elim',
    'swiss_single_elim',
    'gsl_double_elim',
  ] as const) {
    const done = autoCompleteIntlTournament({
      format: fmt,
      teams16: MSERIES_TEAMS_BASE,
      groupATeams: MSC_GROUP_A_BASE,
      groupBTeams: MSC_GROUP_B_BASE,
      groupAScores: createEmptyGslScores(),
      groupBScores: createEmptyGslScores(),
      rrScores: {},
      swissScores: {},
      singleKoScores: createEmptyMscKnockoutScores(),
      doubleKoScores: createEmptyMSeriesKnockoutScores(),
      seedKey: `fmt-${fmt}`,
    });

    const archivedMsc = buildArchivedMscEdition({
      year: 1,
      format: fmt,
      teams16: MSERIES_TEAMS_BASE,
      groupATeams: MSC_GROUP_A_BASE,
      groupBTeams: MSC_GROUP_B_BASE,
      groupAScores: done.groupAScores,
      groupBScores: done.groupBScores,
      rrScores: done.rrScores,
      swissScores: done.swissScores,
      knockoutScores: done.singleKoScores,
      doubleKnockoutScores: done.doubleKoScores,
    });
    assert.notEqual(archivedMsc.champion, 'TBD');
    assert.ok(archivedMsc.playoffSeries.length >= 8);

    const archivedM = buildArchivedMSeriesEdition({
      edition: 0,
      year: 0,
      format: fmt,
      teams: MSERIES_TEAMS_BASE,
      groupATeams: MSC_GROUP_A_BASE,
      groupBTeams: MSC_GROUP_B_BASE,
      groupAScores: done.groupAScores,
      groupBScores: done.groupBScores,
      rrScores: done.rrScores,
      swissScores: done.swissScores,
      knockoutScores: done.doubleKoScores,
      singleKnockoutScores: done.singleKoScores,
    });
    assert.notEqual(archivedM.champion, 'TBD');
    assert.equal(archivedM.stageStandings.length, 16);
  }
});

test('diverse participant counts (12, 20, 24) & KO brackets (4, 6, 12) + unpredictable Phase 1 and Knockout pot draws', async () => {
  const { buildDrawnTournamentPool, resolveUnifiedIntlTournament } = await import('./international');

  // 1) Verify pool & locked counts for 12, 16, 20, and 24 teams
  for (const count of [12, 16, 20, 24] as const) {
    const pool = buildVariedInternationalPool({
      tournament: 'mseries',
      cycleYear: 2,
      editionKey: `size-${count}`,
      targetTeamCount: count,
    });
    const totalQuotas = pool.coefficients.reduce((s, c) => s + c.quotas, 0);
    assert.equal(totalQuotas, count);
    assert.equal(pool.coreQuotaPerRegion, count === 24 ? 3 : 2);

    const locked = buildLockedIntlPool(pool.coefficients, count);
    assert.equal(locked.teams.length, count);

    const gCount: 2 | 3 | 4 = count === 12 ? 3 : 4;
    const drawn = buildDrawnTournamentPool({
      nonCoreTeams: pool.nonCoreTeams,
      editionKey: `draw-${count}`,
      targetTeamCount: count,
      groupCount: gCount,
    });
    assert.equal(drawn.teams.length, count);
    assert.equal(drawn.groups.length, gCount);
    assert.equal(drawn.groups.reduce((s, g) => s + g.length, 0), count);
  }

  // 2) Verify unpredictable Phase 1 & Knockout draws vary across editions
  const pool20 = buildVariedInternationalPool({
    tournament: 'mseries',
    cycleYear: 0,
    editionKey: 'unpred-20',
    targetTeamCount: 20,
  });
  const sigs = new Set<string>();
  const koPairSigs = new Set<string>();
  for (let ed = 0; ed < 6; ed++) {
    const edKey = `mseries-M${ed}-S${ed}`;
    const drawn = buildDrawnTournamentPool({
      nonCoreTeams: pool20.nonCoreTeams,
      editionKey: edKey,
      targetTeamCount: 20,
      groupCount: 4,
    });
    sigs.add(drawn.groups.map((g) => g.map((t) => t.id).join('-')).join('|'));

    const done = autoCompleteIntlTournament({
      format: 'swiss20_ko12_single',
      teams: drawn.teams,
      drawnGroups: drawn.groups,
      groupATeams: drawn.groups[0] ?? [],
      groupBTeams: drawn.groups[1] ?? [],
      groupAScores: createEmptyGslScores(),
      groupBScores: createEmptyGslScores(),
      rrScores: {},
      swissScores: {},
      singleKoScores: {},
      doubleKoScores: {},
      seedKey: edKey,
      editionKey: edKey,
      enableKoDraw: true,
    });
    const res = resolveUnifiedIntlTournament({
      format: 'swiss20_ko12_single',
      editionKey: edKey,
      drawnGroups: drawn.groups,
      teams: drawn.teams,
      groupATeams: drawn.groups[0] ?? [],
      groupBTeams: drawn.groups[1] ?? [],
      groupAScores: done.groupAScores,
      groupBScores: done.groupBScores,
      rrScores: done.rrScores,
      swissScores: done.swissScores,
      singleKoScores: done.singleKoScores,
      doubleKoScores: done.doubleKoScores,
      enableKoDraw: true,
    });
    assert.equal(res.swiss.activeRounds.length, 4);
    assert.equal(res.swiss.standings.filter((s) => s.status === 'qualified').length, 12);
    assert.ok(res.ko12.r12_1.winner && res.ko12.grand_final.winner);
    koPairSigs.add(
      `${res.ko12.qf1.topTeam?.id}:${res.ko12.r12_1.topTeam?.id}:${res.ko12.r12_1.bottomTeam?.id}`
    );
  }
  assert.ok(sigs.size >= 4, `Expected varied Phase 1 pot draws across editions (got ${sigs.size})`);
  assert.ok(koPairSigs.size >= 4, `Expected varied KO pot draws across editions (got ${koPairSigs.size})`);

  // 3) Verify 12-team (2x6 -> 4 KO, 3x4 -> 6 DE) & 24-team (4x6 -> 12 KO) auto-complete + archive cleanly
  for (const fmt of ['rr2x6_ko4_single', 'rr3x4_bo2_ko6_double', 'rr4x6_bo2_ko12_single'] as const) {
    const meta = (await import('./international')).getIntlFormatMeta(fmt);
    const pool = buildVariedInternationalPool({
      tournament: 'msc',
      cycleYear: 1,
      editionKey: `var-${fmt}`,
      targetTeamCount: meta.teamCount,
    });
    const drawn = buildDrawnTournamentPool({
      nonCoreTeams: pool.nonCoreTeams,
      editionKey: `var-${fmt}`,
      targetTeamCount: meta.teamCount,
      groupCount: meta.rrGroupCount ?? 4,
    });
    const done = autoCompleteIntlTournament({
      format: fmt,
      teams: drawn.teams,
      drawnGroups: drawn.groups,
      groupATeams: drawn.groups[0] ?? [],
      groupBTeams: drawn.groups[1] ?? [],
      groupAScores: createEmptyGslScores(),
      groupBScores: createEmptyGslScores(),
      rrScores: {},
      swissScores: {},
      singleKoScores: {},
      doubleKoScores: {},
      seedKey: `var-${fmt}`,
      editionKey: `var-${fmt}`,
      enableKoDraw: true,
    });
    const archived = buildArchivedMscEdition({
      year: 1,
      format: fmt,
      teams: drawn.teams,
      drawnGroups: drawn.groups,
      editionKey: `var-${fmt}`,
      enableKoDraw: true,
      groupATeams: drawn.groups[0] ?? [],
      groupBTeams: drawn.groups[1] ?? [],
      groupAScores: done.groupAScores,
      groupBScores: done.groupBScores,
      rrScores: done.rrScores,
      swissScores: done.swissScores,
      knockoutScores: done.singleKoScores,
      doubleKnockoutScores: done.doubleKoScores,
    });
    assert.notEqual(archived.champion, 'TBD');
    assert.equal(archived.groupSummary?.length, meta.rrGroupCount);
  }
});

test('International tournaments use Bo3 KO + Bo5 Grand Final in Editions 0-5 and Bo5 KO + Bo7 Grand Final in Edition 6+', () => {
  for (const ed of [0, 2, 5]) {
    const resSingle = resolveUnifiedIntlTournament({
      format: 'gsl_single_elim',
      editionKey: `msc-S${ed}`,
      editionNumber: ed,
      teams: [...MSC_GROUP_A_BASE, ...MSC_GROUP_B_BASE],
      groupATeams: MSC_GROUP_A_BASE,
      groupBTeams: MSC_GROUP_B_BASE,
      groupAScores: createEmptyGslScores(),
      groupBScores: createEmptyGslScores(),
      rrScores: {},
      swissScores: {},
      singleKoScores: createEmptyMscKnockoutScores(),
      doubleKoScores: createEmptyMSeriesKnockoutScores(),
    });
    assert.equal(resSingle.singleKo.qf1.bestOf, 3);
    assert.equal(resSingle.singleKo.sf1.bestOf, 3);
    assert.equal(resSingle.singleKo.third_place.bestOf, 3);
    assert.equal(resSingle.singleKo.grand_final.bestOf, 5);

    const resDouble = resolveUnifiedIntlTournament({
      format: 'swiss_double_elim',
      editionKey: `mseries-M${ed}`,
      editionNumber: ed,
      teams: MSERIES_TEAMS_BASE,
      groupATeams: MSC_GROUP_A_BASE,
      groupBTeams: MSC_GROUP_B_BASE,
      groupAScores: createEmptyGslScores(),
      groupBScores: createEmptyGslScores(),
      rrScores: {},
      swissScores: {},
      singleKoScores: createEmptyMscKnockoutScores(),
      doubleKoScores: createEmptyMSeriesKnockoutScores(),
    });
    assert.equal(resDouble.doubleKo.ub_qf1.bestOf, 3);
    assert.equal(resDouble.doubleKo.ub_final.bestOf, 3);
    assert.equal(resDouble.doubleKo.lb_final.bestOf, 3);
    assert.equal(resDouble.doubleKo.grand_final.bestOf, 5);
  }

  const resS6 = resolveUnifiedIntlTournament({
    format: 'swiss_double_elim',
    editionKey: 'mseries-M6',
    editionNumber: 6,
    teams: MSERIES_TEAMS_BASE,
    groupATeams: MSC_GROUP_A_BASE,
    groupBTeams: MSC_GROUP_B_BASE,
    groupAScores: createEmptyGslScores(),
    groupBScores: createEmptyGslScores(),
    rrScores: {},
    swissScores: {},
    singleKoScores: createEmptyMscKnockoutScores(),
    doubleKoScores: createEmptyMSeriesKnockoutScores(),
  });
  assert.equal(resS6.doubleKo.ub_qf1.bestOf, 5);
  assert.equal(resS6.doubleKo.lb_final.bestOf, 5);
  assert.equal(resS6.doubleKo.grand_final.bestOf, 7);
});

test('16-team Single Elim brackets (rr4x6_bo2_ko16_single and swiss20_ko16_single) resolve all 16 KO matches and champion', () => {
  for (const fmt of ['rr4x6_bo2_ko16_single', 'swiss20_ko16_single'] as const) {
    const teamCount = fmt === 'rr4x6_bo2_ko16_single' ? 24 : 20;
    const pool = Array.from({ length: teamCount }, (_, i) => ({
      id: `t${i + 1}`,
      name: `Club ${i + 1}`,
      shortName: `C${i + 1}`,
      region: i < 4 ? ('ID' as const) : ('PH' as const),
      slotLabel: `S${i + 1}`,
      power: 90 - i,
      color: '#3b82f6',
    }));
    const filled = autoCompleteIntlTournament({
      format: fmt,
      editionKey: `test-${fmt}`,
      seedKey: `seed-${fmt}`,
      editionNumber: 4,
      teams: pool,
      groupATeams: pool.slice(0, 8),
      groupBTeams: pool.slice(8, 16),
      groupAScores: createEmptyGslScores(),
      groupBScores: createEmptyGslScores(),
      rrScores: {},
      swissScores: {},
      singleKoScores: createEmptyMscKnockoutScores(),
      doubleKoScores: createEmptyMSeriesKnockoutScores(),
    });
    const resolved = resolveUnifiedIntlTournament({
      format: fmt,
      editionKey: `test-${fmt}`,
      editionNumber: 4,
      teams: pool,
      groupATeams: pool.slice(0, 8),
      groupBTeams: pool.slice(8, 16),
      groupAScores: filled.groupAScores,
      groupBScores: filled.groupBScores,
      rrScores: filled.rrScores,
      swissScores: filled.swissScores,
      singleKoScores: filled.singleKoScores,
      doubleKoScores: filled.doubleKoScores,
    });
    assert.ok(resolved.ko16, `${fmt} must populate resolved.ko16`);
    const koIds = [
      'r16_1', 'r16_2', 'r16_3', 'r16_4', 'r16_5', 'r16_6', 'r16_7', 'r16_8',
      'qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final',
    ] as const;
    for (const id of koIds) {
      assert.ok(resolved.ko16![id].winner, `${fmt} match ${id} must have a winner`);
    }
    assert.ok(resolved.ko16!.grand_final.winner, `${fmt} must resolve a champion`);
  }
});
