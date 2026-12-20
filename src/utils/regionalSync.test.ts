import assert from 'node:assert/strict';
import test from 'node:test';
import { EMPTY_PLAYOFF_SCORES, SEED_PLAYOFF_SCORES, TEAMS } from '../data/initialData';
import { MSC_GROUP_A_BASE, MSC_GROUP_B_BASE } from '../data/internationalData';
import { MPL_MY_TEAMS, MPL_PH_TEAMS } from '../data/regionalData';
import {
  applyRegionalRepresentatives,
  resolveAllRegionalSlots,
} from './international';
import {
  autoCompleteMplSeason,
  autoCompleteMscTournament,
  buildArchivedMplSeason,
  buildArchivedMscEdition,
  countPlayedLegs,
  hashSeed,
  maybeExpandRegionalTeams,
  mulberry32,
  pickUndefeatedCandidate,
  pickUndefeatedCandidateId,
  syncRegionalLeague,
} from './regionalSync';
import {
  buildWeekDaySchedule,
  createRandomizedEmptyMatchups,
  ensureScheduleDays,
  getOrderedScheduledLegs,
  reshuffleMatchupsSchedule,
} from './schedule';
import { computeStandings, resolvePlayoffsBracket } from './standings';
import {
  applyDynamicPowersToTeams,
  createInitialCampaignTeamStates,
  evolveAllTeamPowers,
  pickRandomizedPlayoffFormat,
  pickRandomizedSeriesMode,
  rollRegionalMeetings,
} from './teamTrends';

test('buildWeekDaySchedule packs 10-team ID (Single RR) into 6 weeks (45 matches) and 8-team PH/MY (Double RR) into 7 weeks (56 matches) with zero same-day collisions', () => {
  assert.equal(MPL_PH_TEAMS.length, 8);
  assert.equal(MPL_MY_TEAMS.length, 8);

  const idIds = TEAMS.map((t) => t.id);
  const phIds = MPL_PH_TEAMS.map((t) => t.id);
  const myIds = MPL_MY_TEAMS.map((t) => t.id);

  for (let s = 1; s <= 100; s++) {
    const idMatchups = createRandomizedEmptyMatchups(mulberry32(s * 97), idIds);
    const idWeeks = buildWeekDaySchedule(idMatchups);
    assert.equal(idWeeks.length, 6);
    let idTotal = 0;
    for (let wi = 0; wi < idWeeks.length; wi++) {
      const w = idWeeks[wi];
      if (wi < 5) {
        assert.deepEqual(
          w.days.map((d) => [d.day, d.matches.length]),
          [
            [1, 2],
            [2, 3],
            [3, 3],
          ]
        );
      } else {
        assert.deepEqual(
          w.days.map((d) => [d.day, d.matches.length]),
          [
            [1, 2],
            [2, 3],
          ]
        );
      }
      for (const d of w.days) {
        const seenOnDay = new Set<string>();
        for (const m of d.matches) {
          assert.equal(seenOnDay.has(m.leftTeamId), false, `Seed ${s} Week ${w.week} Day ${d.day} duplicate ${m.leftTeamId}`);
          assert.equal(seenOnDay.has(m.rightTeamId), false, `Seed ${s} Week ${w.week} Day ${d.day} duplicate ${m.rightTeamId}`);
          seenOnDay.add(m.leftTeamId);
          seenOnDay.add(m.rightTeamId);
        }
        idTotal += d.matches.length;
      }
    }
    assert.equal(idTotal, 45);
    assert.equal(getOrderedScheduledLegs(idMatchups).length, 45);

    for (const regIds of [phIds, myIds]) {
      const regMatchups = createRandomizedEmptyMatchups(mulberry32(s * 131), regIds);
      const regWeeks = buildWeekDaySchedule(regMatchups);
      assert.equal(regWeeks.length, 7);
      let regTotal = 0;
      for (const w of regWeeks) {
        assert.deepEqual(
          w.days.map((d) => [d.day, d.matches.length]),
          [
            [1, 2],
            [2, 3],
            [3, 3],
          ]
        );
        for (const d of w.days) {
          const seenOnDay = new Set<string>();
          for (const m of d.matches) {
            assert.equal(seenOnDay.has(m.leftTeamId), false);
            assert.equal(seenOnDay.has(m.rightTeamId), false);
            seenOnDay.add(m.leftTeamId);
            seenOnDay.add(m.rightTeamId);
          }
          regTotal += d.matches.length;
        }
      }
      assert.equal(regTotal, 56);
    }
  }
});

test('odd and large expanded rosters (9 teams Double RR, 11 & 12 teams Single RR) pack cleanly with zero same-day collisions', () => {
  const teams9 = [...MPL_PH_TEAMS.map((t) => t.id), 'blck_ph'];
  const m9 = createRandomizedEmptyMatchups(mulberry32(404), teams9);
  const weeks9 = buildWeekDaySchedule(m9);
  assert.equal(weeks9.length, 9);
  assert.equal(getOrderedScheduledLegs(m9).length, 72);

  const teams11 = [...TEAMS.map((t) => t.id), 'rbl_id'];
  const m11 = createRandomizedEmptyMatchups(mulberry32(505), teams11);
  const weeks11 = buildWeekDaySchedule(m11);
  assert.equal(weeks11.length, 7);
  assert.equal(getOrderedScheduledLegs(m11).length, 55);

  const teams12 = [...teams11, 'aura_id'];
  const m12 = createRandomizedEmptyMatchups(mulberry32(606), teams12);
  const weeks12 = buildWeekDaySchedule(m12);
  assert.equal(weeks12.length, 9);
  assert.equal(getOrderedScheduledLegs(m12).length, 66);

  for (const wks of [weeks9, weeks11, weeks12]) {
    for (const w of wks) {
      for (const d of w.days) {
        const seen = new Set<string>();
        for (const m of d.matches) {
          assert.equal(seen.has(m.leftTeamId), false);
          assert.equal(seen.has(m.rightTeamId), false);
          seen.add(m.leftTeamId);
          seen.add(m.rightTeamId);
        }
      }
    }
  }
});

test('maybeExpandRegionalTeams rolls variable small-to-high chances, adds unique teams, and respects cap', () => {
  let teams = [...MPL_PH_TEAMS];
  let addedCount = 0;
  let minChance = 1;
  let maxChance = 0;

  for (let s = 1; s <= 40; s++) {
    const res = maybeExpandRegionalTeams({
      region: 'PH',
      currentTeams: teams,
      cycleSeed: `${s}-S${s}:PH`,
    });
    if (res.rolledChance > 0) {
      minChance = Math.min(minChance, res.rolledChance);
      maxChance = Math.max(maxChance, res.rolledChance);
    }
    if (res.addedTeam) {
      addedCount += 1;
      assert.equal(teams.some((t) => t.id === res.addedTeam!.id), false);
      teams = res.teams;
    }
  }

  assert.ok(minChance < 0.08, `Expected some rare low-chance seasons (got min=${minChance})`);
  assert.ok(maxChance > 0.3, `Expected some high-chance expansion seasons (got max=${maxChance})`);
  assert.ok(addedCount >= 1 && teams.length <= 14);
});

test('syncRegionalLeague enforces strict 0% -> 100% live pacing matching MPL ID (45 matches) across mixed playoff formats', () => {
  const phBase = createRandomizedEmptyMatchups(
    mulberry32(11),
    MPL_PH_TEAMS.map((t) => t.id)
  );
  const myBase = createRandomizedEmptyMatchups(
    mulberry32(22),
    MPL_MY_TEAMS.map((t) => t.id)
  );

  // At 0/45 ID matches -> 0 PH matches & 0 MY matches
  const phZero = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBase,
    cycleSeed: '0-S0:ph',
    idPlayedCount: 0,
    idTotalCount: 45,
    idPlayoffScores: EMPTY_PLAYOFF_SCORES,
    playoffFormat: 'double_elim_6',
    idPlayoffFormat: 'playin',
  });
  const myZero = syncRegionalLeague({
    teams: MPL_MY_TEAMS,
    scheduleBase: myBase,
    cycleSeed: '0-S0:my',
    idPlayedCount: 0,
    idTotalCount: 45,
    idPlayoffScores: EMPTY_PLAYOFF_SCORES,
    playoffFormat: 'gauntlet_top6',
    idPlayoffFormat: 'playin',
  });
  assert.equal(countPlayedLegs(phZero.matchups).played, 0);
  assert.equal(countPlayedLegs(myZero.matchups).played, 0);
  assert.equal(phZero.playoffScores.grand_final.topScore, null);

  // At 22/45 ID matches -> ~27/56 PH & MY (synchronized halfway)
  const phMid = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBase,
    cycleSeed: '0-S0:ph',
    idPlayedCount: 22,
    idTotalCount: 45,
    idPlayoffScores: EMPTY_PLAYOFF_SCORES,
    playoffFormat: 'double_elim_6',
    idPlayoffFormat: 'playin',
  });
  const myMid = syncRegionalLeague({
    teams: MPL_MY_TEAMS,
    scheduleBase: myBase,
    cycleSeed: '0-S0:my',
    idPlayedCount: 22,
    idTotalCount: 45,
    idPlayoffScores: EMPTY_PLAYOFF_SCORES,
    playoffFormat: 'gauntlet_top6',
    idPlayoffFormat: 'playin',
  });
  assert.equal(countPlayedLegs(phMid.matchups).played, 27);
  assert.equal(countPlayedLegs(myMid.matchups).played, 27);
  assert.equal(phMid.playoffScores.r1_m1.topScore, null);

  // At 45/45 ID matches + completed ID playoffs -> PH (double_elim_6) & MY (gauntlet_top6) finish too
  const phDone = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBase,
    cycleSeed: '0-S0:ph',
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: SEED_PLAYOFF_SCORES,
    playoffFormat: 'double_elim_6',
    idPlayoffFormat: 'playin',
  });
  const myDone = syncRegionalLeague({
    teams: MPL_MY_TEAMS,
    scheduleBase: myBase,
    cycleSeed: '0-S0:my',
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: SEED_PLAYOFF_SCORES,
    playoffFormat: 'gauntlet_top6',
    idPlayoffFormat: 'playin',
  });
  assert.equal(countPlayedLegs(phDone.matchups).played, 56);
  assert.notEqual(phDone.playoffScores.lb_r1_1.topScore, null);
  assert.notEqual(phDone.playoffScores.grand_final.topScore, null);
  assert.notEqual(myDone.playoffScores.grand_final.topScore, null);
});

test('5% undefeated probability triggers rare 0-loss powerhouse seasons while preserving ~95% anti-liga-tani competitiveness', () => {
  let undefeatedCount = 0;
  let nonUndefeatedSeedChecked = 0;

  for (let s = 1; s <= 500; s++) {
    const cycleSeed = `stat-seed-${s}`;
    const candidate = pickUndefeatedCandidateId(MPL_PH_TEAMS, cycleSeed);
    if (candidate !== null) {
      undefeatedCount += 1;
      if (undefeatedCount <= 10) {
        const phBase = createRandomizedEmptyMatchups(
          mulberry32(hashSeed(`ph-stat-${s}`)),
          MPL_PH_TEAMS.map((t) => t.id)
        );
        const phFull = syncRegionalLeague({
          teams: MPL_PH_TEAMS,
          scheduleBase: phBase,
          cycleSeed,
          idPlayedCount: 45,
          idTotalCount: 45,
          idPlayoffScores: SEED_PLAYOFF_SCORES,
          playoffFormat: 'double_elim_6',
        });
        const st = computeStandings(phFull.matchups, undefined, MPL_PH_TEAMS, 'double_elim_6');
        const row = st.find((r) => r.team.id === candidate)!;
        assert.equal(row.matchLosses, 0, `Undefeated candidate ${candidate} on ${cycleSeed} must finish 14-0`);
      }
    } else if (nonUndefeatedSeedChecked < 15) {
      nonUndefeatedSeedChecked += 1;
      const phBase = createRandomizedEmptyMatchups(
        mulberry32(hashSeed(`ph-stat-${s}`)),
        MPL_PH_TEAMS.map((t) => t.id)
      );
      const phFull = syncRegionalLeague({
        teams: MPL_PH_TEAMS,
        scheduleBase: phBase,
        cycleSeed,
        idPlayedCount: 45,
        idTotalCount: 45,
        idPlayoffScores: SEED_PLAYOFF_SCORES,
        playoffFormat: 'double_elim_6',
      });
      const st = computeStandings(phFull.matchups, undefined, MPL_PH_TEAMS, 'double_elim_6');
      for (const row of st) {
        assert.ok(row.matchWins < 14, `Non-undefeated seed ${cycleSeed} should not sweep 14-0`);
        assert.ok(row.matchWins >= 1, `Non-undefeated seed ${cycleSeed} should not go 0-14`);
      }
    }
  }

  assert.ok(
    undefeatedCount >= 10 && undefeatedCount <= 45,
    `Expected ~5% undefeated rolls across 500 seeds (got ${undefeatedCount})`
  );
});

test('auto-completion + regional slot resolution + archiving works across varied playoff formats (45 single-meeting matches for 10 teams)', () => {
  const idMatchups = createRandomizedEmptyMatchups(mulberry32(99));
  const firstLeg = getOrderedScheduledLegs(idMatchups)[0];
  idMatchups[firstLeg.pairKey][firstLeg.leg] = { team1Games: 2, team2Games: 0 };

  const completedId = autoCompleteMplSeason({
    teams: TEAMS,
    matchups: idMatchups,
    playoffScores: EMPTY_PLAYOFF_SCORES,
    cycleSeed: 'M0-S1:id',
    playoffFormat: 'double_elim_6',
  });
  assert.equal(countPlayedLegs(completedId.matchups).played, 45);
  assert.equal(countPlayedLegs(completedId.matchups).total, 45);

  const phBase = createRandomizedEmptyMatchups(
    mulberry32(101),
    MPL_PH_TEAMS.map((t) => t.id)
  );
  const myBase = createRandomizedEmptyMatchups(
    mulberry32(202),
    MPL_MY_TEAMS.map((t) => t.id)
  );

  const completedPh = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBase,
    cycleSeed: 'M0-S1:ph',
    idPlayedCount: 90,
    idTotalCount: 90,
    idPlayoffScores: completedId.playoffScores,
    playoffFormat: 'gauntlet_top6',
    idPlayoffFormat: 'double_elim_6',
  });
  const completedMy = syncRegionalLeague({
    teams: MPL_MY_TEAMS,
    scheduleBase: myBase,
    cycleSeed: 'M0-S1:my',
    idPlayedCount: 90,
    idTotalCount: 90,
    idPlayoffScores: completedId.playoffScores,
    playoffFormat: 'single_elim_8',
    idPlayoffFormat: 'double_elim_6',
  });

  const idSt = computeStandings(completedId.matchups, undefined, TEAMS, 'double_elim_6');
  const idBr = resolvePlayoffsBracket(idSt, completedId.playoffScores, 'double_elim_6');
  const phSt = computeStandings(completedPh.matchups, undefined, MPL_PH_TEAMS, 'gauntlet_top6');
  const phBr = resolvePlayoffsBracket(phSt, completedPh.playoffScores, 'gauntlet_top6');
  const mySt = computeStandings(completedMy.matchups, undefined, MPL_MY_TEAMS, 'single_elim_8');
  const myBr = resolvePlayoffsBracket(mySt, completedMy.playoffScores, 'single_elim_8');

  const slots = resolveAllRegionalSlots({
    idStandings: idSt,
    idBracket: idBr,
    phStandings: phSt,
    phBracket: phBr,
    myStandings: mySt,
    myBracket: myBr,
    idLabel: 'MPL ID S1',
    phLabel: 'MPL PH S1',
    myLabel: 'MPL MY S1',
  });
  assert.ok(slots.id1 && slots.id2 && slots.ph1 && slots.ph2 && slots.my1 && slots.my2);

  const grpATeams = applyRegionalRepresentatives(MSC_GROUP_A_BASE, slots);
  const grpBTeams = applyRegionalRepresentatives(MSC_GROUP_B_BASE, slots);
  assert.equal(grpATeams[0].name, idBr.grand_final.winner?.name);
  assert.equal(grpBTeams[0].name, phBr.grand_final.winner?.name);

  const archivedS1 = buildArchivedMplSeason({
    season: 1,
    region: 'ID',
    year: 0,
    splitLabel: 'Split 2',
    teams: TEAMS,
    matchups: completedId.matchups,
    playoffScores: completedId.playoffScores,
    playoffFormat: 'double_elim_6',
  });
  assert.equal(archivedS1.season, 1);
  assert.equal(archivedS1.region, 'ID');
  assert.equal(archivedS1.champion, idBr.grand_final.winner?.name);
  assert.equal(archivedS1.bracket, undefined);
  assert.equal(archivedS1.playoffSeries?.length, 10);

  const archivedPhS1 = buildArchivedMplSeason({
    season: 1,
    region: 'PH',
    year: 0,
    splitLabel: 'Split 2',
    teams: MPL_PH_TEAMS,
    matchups: completedPh.matchups,
    playoffScores: completedPh.playoffScores,
    playoffFormat: 'gauntlet_top6',
  });
  assert.equal(archivedPhS1.season, 1);
  assert.equal(archivedPhS1.region, 'PH');
  assert.equal(archivedPhS1.champion, phBr.grand_final.winner?.name);
  assert.equal(archivedPhS1.regularSeason.length, MPL_PH_TEAMS.length);
  assert.equal(archivedPhS1.playoffSeries?.length, 5);

  const archivedMyS1 = buildArchivedMplSeason({
    season: 1,
    region: 'MY',
    year: 0,
    splitLabel: 'Split 2',
    teams: MPL_MY_TEAMS,
    matchups: completedMy.matchups,
    playoffScores: completedMy.playoffScores,
    playoffFormat: 'single_elim_8',
  });
  assert.equal(archivedMyS1.season, 1);
  assert.equal(archivedMyS1.region, 'MY');
  assert.equal(archivedMyS1.champion, myBr.grand_final.winner?.name);
  assert.equal(archivedMyS1.regularSeason.length, MPL_MY_TEAMS.length);
  assert.equal(archivedMyS1.playoffSeries?.length, 8);

  const mscDone = autoCompleteMscTournament({
    groupATeams: grpATeams,
    groupBTeams: grpBTeams,
    groupAScores: {
      qf1: { topScore: null, bottomScore: null },
      qf2: { topScore: null, bottomScore: null },
      qf3: { topScore: null, bottomScore: null },
      qf4: { topScore: null, bottomScore: null },
      ub1: { topScore: null, bottomScore: null },
      ub2: { topScore: null, bottomScore: null },
      lb1: { topScore: null, bottomScore: null },
      lb2: { topScore: null, bottomScore: null },
      dec1: { topScore: null, bottomScore: null },
      dec2: { topScore: null, bottomScore: null },
    },
    groupBScores: {
      qf1: { topScore: null, bottomScore: null },
      qf2: { topScore: null, bottomScore: null },
      qf3: { topScore: null, bottomScore: null },
      qf4: { topScore: null, bottomScore: null },
      ub1: { topScore: null, bottomScore: null },
      ub2: { topScore: null, bottomScore: null },
      lb1: { topScore: null, bottomScore: null },
      lb2: { topScore: null, bottomScore: null },
      dec1: { topScore: null, bottomScore: null },
      dec2: { topScore: null, bottomScore: null },
    },
    knockoutScores: {
      qf1: { topScore: null, bottomScore: null },
      qf2: { topScore: null, bottomScore: null },
      qf3: { topScore: null, bottomScore: null },
      qf4: { topScore: null, bottomScore: null },
      sf1: { topScore: null, bottomScore: null },
      sf2: { topScore: null, bottomScore: null },
      third_place: { topScore: null, bottomScore: null },
      grand_final: { topScore: null, bottomScore: null },
    },
    seedKey: 'msc-0-test',
  });
  const archivedMsc = buildArchivedMscEdition({
    year: 0,
    groupATeams: grpATeams,
    groupBTeams: grpBTeams,
    groupAScores: mscDone.groupAScores,
    groupBScores: mscDone.groupBScores,
    knockoutScores: mscDone.knockoutScores,
  });
  assert.equal(archivedMsc.year, 0);
  assert.ok(archivedMsc.champion !== 'TBD');
});

test('syncRegionalLeague & buildArchivedMplSeason support Bo2 seriesMode with 1-1 draws and W-D-L records', () => {
  const myBase = createRandomizedEmptyMatchups(
    mulberry32(777),
    MPL_MY_TEAMS.map((t) => t.id)
  );
  const myFull = syncRegionalLeague({
    teams: MPL_MY_TEAMS,
    scheduleBase: myBase,
    cycleSeed: '0-S0:my-bo2',
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: SEED_PLAYOFF_SCORES,
    playoffFormat: 'gauntlet_top6',
    idPlayoffFormat: 'playin',
    seriesMode: 'bo2',
  });

  const standings = computeStandings(myFull.matchups, undefined, MPL_MY_TEAMS, 'gauntlet_top6', 'bo2');
  const totalDraws = standings.reduce((sum, r) => sum + r.matchDraws, 0);
  assert.ok(totalDraws > 0, `Expected 1-1 draws across 56 Bo2 matches (got ${totalDraws})`);
  for (const row of standings) {
    assert.equal(row.matchesPlayed, 14);
    assert.equal(row.points, row.matchWins * 3 + row.matchDraws);
  }

  const archived = buildArchivedMplSeason({
    season: 0,
    region: 'MY',
    year: 0,
    splitLabel: 'Split 1 · Kualifikasi MSC',
    teams: MPL_MY_TEAMS,
    matchups: myFull.matchups,
    playoffScores: myFull.playoffScores,
    playoffFormat: 'gauntlet_top6',
    seriesMode: 'bo2',
  });
  assert.ok(archived.regularSeason.every((r) => r.matchRecord.split(' - ').length === 3));
});

test('pickUndefeatedCandidate produces both perfect_game (0 game losses) and match_only (drops games or draws) seasons', () => {
  let perfectSeed: string | null = null;
  let perfectTeam: string | null = null;
  let matchOnlySeed: string | null = null;
  let matchOnlyTeam: string | null = null;

  for (let s = 1; s <= 1500 && (!perfectSeed || !matchOnlySeed); s++) {
    const seed = `unbeaten-mode-${s}`;
    const c = pickUndefeatedCandidate(MPL_PH_TEAMS, seed);
    if (!c) continue;
    if (c.mode === 'perfect_game' && !perfectSeed) {
      perfectSeed = seed;
      perfectTeam = c.teamId;
    } else if (c.mode === 'match_only' && !matchOnlySeed) {
      matchOnlySeed = seed;
      matchOnlyTeam = c.teamId;
    }
  }

  assert.ok(perfectSeed && perfectTeam, 'Expected at least one perfect_game seed');
  assert.ok(matchOnlySeed && matchOnlyTeam, 'Expected at least one match_only seed');

  const phBasePerfect = createRandomizedEmptyMatchups(
    mulberry32(hashSeed(`perf:${perfectSeed}`)),
    MPL_PH_TEAMS.map((t) => t.id)
  );
  const perfSynced = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBasePerfect,
    cycleSeed: perfectSeed,
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: SEED_PLAYOFF_SCORES,
    playoffFormat: 'double_elim_6',
    seriesMode: 'bo3',
  });
  const perfRow = computeStandings(perfSynced.matchups, undefined, MPL_PH_TEAMS, 'double_elim_6', 'bo3').find(
    (r) => r.team.id === perfectTeam
  )!;
  assert.equal(perfRow.matchLosses, 0);
  assert.equal(perfRow.matchDraws, 0);
  assert.equal(perfRow.gameLosses, 0, 'perfect_game must lose 0 games');

  const phBaseMatchOnly = createRandomizedEmptyMatchups(
    mulberry32(hashSeed(`mo:${matchOnlySeed}`)),
    MPL_PH_TEAMS.map((t) => t.id)
  );
  const moBo3Synced = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBaseMatchOnly,
    cycleSeed: matchOnlySeed,
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: SEED_PLAYOFF_SCORES,
    playoffFormat: 'double_elim_6',
    seriesMode: 'bo3',
  });
  const moBo3Row = computeStandings(moBo3Synced.matchups, undefined, MPL_PH_TEAMS, 'double_elim_6', 'bo3').find(
    (r) => r.team.id === matchOnlyTeam
  )!;
  assert.equal(moBo3Row.matchLosses, 0);
  assert.ok(moBo3Row.gameLosses > 0, 'match_only in Bo3 must drop at least 1 game (2-1)');

  const moBo2Synced = syncRegionalLeague({
    teams: MPL_PH_TEAMS,
    scheduleBase: phBaseMatchOnly,
    cycleSeed: matchOnlySeed,
    idPlayedCount: 45,
    idTotalCount: 45,
    idPlayoffScores: SEED_PLAYOFF_SCORES,
    playoffFormat: 'double_elim_6',
    seriesMode: 'bo2',
  });
  const moBo2Row = computeStandings(moBo2Synced.matchups, undefined, MPL_PH_TEAMS, 'double_elim_6', 'bo2').find(
    (r) => r.team.id === matchOnlyTeam
  )!;
  assert.equal(moBo2Row.matchLosses, 0);
  assert.ok(moBo2Row.matchDraws > 0 && moBo2Row.gameLosses > 0, 'match_only in Bo2 must draw at least once (1-1)');
});

test('10-team 2-leg (Double RR) MPL ID schedule keeps exact match positions & Leg 2 when filling scores', () => {
  const idIds = TEAMS.map((t) => t.id);
  const base = createRandomizedEmptyMatchups(mulberry32(2026), idIds, 2);
  const before = getOrderedScheduledLegs(base);
  assert.equal(before.length, 90, '10-team Double RR must expose all 90 matches (Leg 1 + Leg 2)');
  const snapshot = before.map((m) => `${m.week}-${m.day}-${m.order}:${m.pairKey}:${m.leg}`);

  // Simulate user editing several match scores one by one
  let current = { ...base };
  for (let i = 0; i < 6; i++) {
    const leg = before[i];
    const prev = current[leg.pairKey];
    current = {
      ...current,
      [leg.pairKey]: {
        ...prev,
        [leg.leg]: { team1Games: 2, team2Games: i % 2 === 0 ? 0 : 1 },
      },
    };
    const afterLegs = getOrderedScheduledLegs(current);
    assert.equal(afterLegs.length, 90, 'Editing a score must never drop Leg 2 matches');
    const afterSnap = afterLegs.map((m) => `${m.week}-${m.day}-${m.order}:${m.pairKey}:${m.leg}`);
    assert.deepEqual(afterSnap, snapshot, 'Every match must remain in the exact same Week/Day/slot after score edit');
  }

  // Reshuffle preserves 2-leg meetings on 10-team Double RR
  const reshuffled = reshuffleMatchupsSchedule(current, mulberry32(99), idIds);
  assert.equal(getOrderedScheduledLegs(reshuffled).length, 90);

  // Even a genuinely broken schedule repairs deterministically across calls (no Math.random jitter)
  const firstKey = Object.keys(base)[0];
  const broken = {
    ...base,
    [firstKey]: { ...base[firstKey], leg1Day: undefined },
  };
  const rep1 = ensureScheduleDays(broken);
  const rep2 = ensureScheduleDays(broken);
  assert.deepEqual(
    getOrderedScheduledLegs(rep1).map((m) => `${m.week}-${m.day}-${m.order}:${m.pairKey}:${m.leg}`),
    getOrderedScheduledLegs(rep2).map((m) => `${m.week}-${m.day}-${m.order}:${m.pairKey}:${m.leg}`)
  );
});

test('frozen completed PH/MY snapshot keeps archived History champion unchanged after power evolution', () => {
  const seed = 'evo-0';
  const init = createInitialCampaignTeamStates(seed);
  const idTeams = applyDynamicPowersToTeams([...TEAMS], init.powers);
  const phTeams = applyDynamicPowersToTeams([...MPL_PH_TEAMS], init.powers);
  const myTeams = applyDynamicPowersToTeams([...MPL_MY_TEAMS], init.powers);
  const idMeetings = rollRegionalMeetings({
    region: 'ID',
    teamCount: idTeams.length,
    seasonSeed: `${seed}:0-S0:id`,
  });
  const idMatchups = createRandomizedEmptyMatchups(
    mulberry32(hashSeed(`${seed}:0-S0:id`)),
    idTeams.map((t) => t.id),
    idMeetings
  );
  const phBase = createRandomizedEmptyMatchups(
    mulberry32(hashSeed(`${seed}:0-S0:ph`)),
    phTeams.map((t) => t.id)
  );
  const myBase = createRandomizedEmptyMatchups(
    mulberry32(hashSeed(`${seed}:0-S0:my`)),
    myTeams.map((t) => t.id)
  );
  const cycleSeed = `${seed}:M0-S0`;
  const idFmt = pickRandomizedPlayoffFormat('ID', 0, seed);
  const phFmt = pickRandomizedPlayoffFormat('PH', 0, seed);
  const myFmt = pickRandomizedPlayoffFormat('MY', 0, seed);
  const idMode = pickRandomizedSeriesMode('ID', 0, seed);
  const phMode = pickRandomizedSeriesMode('PH', 0, seed);
  const myMode = pickRandomizedSeriesMode('MY', 0, seed);

  const completedId = autoCompleteMplSeason({
    teams: idTeams,
    matchups: idMatchups,
    playoffScores: { ...EMPTY_PLAYOFF_SCORES },
    cycleSeed: `${cycleSeed}:id`,
    playoffFormat: idFmt,
    seriesMode: idMode,
    season: 0,
    dynamicPowers: init.powers,
    trajectories: init.trajectories,
  });
  const idProg = countPlayedLegs(completedId.matchups);

  const completedPh = syncRegionalLeague({
    teams: phTeams,
    scheduleBase: phBase,
    cycleSeed: `${cycleSeed}:ph`,
    idPlayedCount: idProg.played,
    idTotalCount: idProg.total,
    idPlayoffScores: completedId.playoffScores,
    playoffFormat: phFmt,
    idPlayoffFormat: idFmt,
    idTeamCount: idTeams.length,
    seriesMode: phMode,
    season: 0,
    idSeason: 0,
    dynamicPowers: init.powers,
    trajectories: init.trajectories,
  });
  const completedMy = syncRegionalLeague({
    teams: myTeams,
    scheduleBase: myBase,
    cycleSeed: `${cycleSeed}:my`,
    idPlayedCount: idProg.played,
    idTotalCount: idProg.total,
    idPlayoffScores: completedId.playoffScores,
    playoffFormat: myFmt,
    idPlayoffFormat: idFmt,
    idTeamCount: idTeams.length,
    seriesMode: myMode,
    season: 0,
    idSeason: 0,
    dynamicPowers: init.powers,
    trajectories: init.trajectories,
  });

  const archivedPh = buildArchivedMplSeason({
    season: 0,
    region: 'PH',
    year: 0,
    splitLabel: 'Split 1',
    teams: phTeams,
    matchups: completedPh.matchups,
    playoffScores: completedPh.playoffScores,
    playoffFormat: phFmt,
    seriesMode: phMode,
  });
  const archivedMy = buildArchivedMplSeason({
    season: 0,
    region: 'MY',
    year: 0,
    splitLabel: 'Split 1',
    teams: myTeams,
    matchups: completedMy.matchups,
    playoffScores: completedMy.playoffScores,
    playoffFormat: myFmt,
    seriesMode: myMode,
  });

  const evolved = evolveAllTeamPowers({
    campaignSeed: seed,
    cycleTag: 'Y0-odd-S0',
    currentPowers: init.powers,
    contexts: {},
    extraTeams: [...idTeams, ...phTeams, ...myTeams],
  });
  const phTeamsAfter = applyDynamicPowersToTeams(phTeams, evolved.powers);
  const myTeamsAfter = applyDynamicPowersToTeams(myTeams, evolved.powers);

  // Confirm re-running live sync after evolution DOES diverge on evo-0 (the original bug)
  const driftedPh = syncRegionalLeague({
    teams: phTeamsAfter,
    scheduleBase: phBase,
    cycleSeed: `${cycleSeed}:ph`,
    idPlayedCount: idProg.played,
    idTotalCount: idProg.total,
    idPlayoffScores: completedId.playoffScores,
    playoffFormat: phFmt,
    idPlayoffFormat: idFmt,
    idTeamCount: idTeams.length,
    seriesMode: phMode,
    season: 0,
    idSeason: 0,
    dynamicPowers: evolved.powers,
    trajectories: evolved.trajectories,
  });
  const driftedPhChamp = resolvePlayoffsBracket(
    computeStandings(driftedPh.matchups, undefined, phTeamsAfter, phFmt, phMode),
    driftedPh.playoffScores,
    phFmt,
    0
  ).grand_final.winner?.name;
  assert.notEqual(
    driftedPhChamp,
    archivedPh.champion,
    'Without frozen snapshot, evolved powers would silently rewrite the finished PH champion'
  );

  // Using the frozen snapshots with post-evolution team objects must match History 1:1
  const frozenPhChamp = resolvePlayoffsBracket(
    computeStandings(completedPh.matchups, undefined, phTeamsAfter, phFmt, phMode),
    completedPh.playoffScores,
    phFmt,
    0
  ).grand_final.winner?.name;
  const frozenMyChamp = resolvePlayoffsBracket(
    computeStandings(completedMy.matchups, undefined, myTeamsAfter, myFmt, myMode),
    completedMy.playoffScores,
    myFmt,
    0
  ).grand_final.winner?.name;
  assert.equal(frozenPhChamp, archivedPh.champion);
  assert.equal(frozenMyChamp, archivedMy.champion);
});
