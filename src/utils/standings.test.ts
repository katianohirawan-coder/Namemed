import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_PREVIOUS_RANKS,
  createEmptyMatchups,
  createSeedMatchups,
  EMPTY_PLAYOFF_SCORES,
  makePairKey,
  SEED_PLAYOFF_SCORES,
  TEAMS,
} from '../data/initialData';
import { createRandomizedEmptyMatchups } from './schedule';
import {
  ALL_MPL_PLAYOFF_FORMATS,
  computeStandings,
  getBracketThirdPlace,
  getCrossTableCell,
  getPlayoffFormatMeta,
  isUnbeatenMatchRecord,
  pickMplBracketSystem,
  pickRegionalSeriesMode,
  resolvePlayoffsBracket,
} from './standings';

test('seed data produces 10 teams with top 5 direct playoffs, ranks 6-8 Play-In, and ranks 9-10 eliminated', () => {
  const matchups = createSeedMatchups();
  const standings = computeStandings(matchups, BASELINE_PREVIOUS_RANKS);

  assert.equal(standings.length, 10);
  assert.equal(standings.filter((r) => r.qualifiedPlayoffs).length, 5);
  assert.equal(standings.filter((r) => r.inPlayIn).length, 3);
  assert.equal(standings.filter((r) => r.qualificationZone === 'eliminated').length, 2);

  assert.deepEqual(
    standings.slice(0, 5).map((r) => r.team.id),
    ['tlid', 'navi', 'ae', 'btr', 'evos']
  );
  assert.deepEqual(
    standings.slice(5, 8).map((r) => r.team.id),
    ['onic', 'fnt', 'dewa']
  );

  const fontaine = standings.find((r) => r.team.id === 'fnt');
  assert.ok(fontaine);
  assert.equal(fontaine.matchesPlayed, 18);
  assert.equal(fontaine.rank, 7);
  assert.equal(fontaine.inPlayIn, true);
});

test('MPL ID head-to-head tiebreaker resolves RRQ above Geek Fam when points and GD tie', () => {
  const matchups = createSeedMatchups();
  const key = makePairKey('fnt', 'geek');
  matchups[key] = {
    ...matchups[key],
    leg1: { team1Games: 2, team2Games: 0 },
    leg2: { team1Games: 2, team2Games: 0 },
  };

  const standings = computeStandings(matchups);
  const rrq = standings.find((r) => r.team.id === 'rrq')!;
  const geek = standings.find((r) => r.team.id === 'geek')!;

  assert.equal(rrq.points, geek.points);
  assert.equal(rrq.gameDiff, geek.gameDiff);
  assert.ok(rrq.rank < geek.rank, 'RRQ won 2-0 and 2-1 H2H vs Geek Fam so RRQ must rank higher');
});

test('editing a match result updates standings and cross table symmetrically in real time', () => {
  const matchups = createSeedMatchups();
  const key = makePairKey('fnt', 'onic');
  matchups[key] = {
    ...matchups[key],
    leg1: { team1Games: 2, team2Games: 0 },
    leg2: { team1Games: 2, team2Games: 0 },
  };

  const standings = computeStandings(matchups);
  const fontaine = standings.find((r) => r.team.id === 'fnt')!;
  const onic = standings.find((r) => r.team.id === 'onic')!;
  assert.ok(fontaine.rank < onic.rank, 'Fontaine should overtake ONIC in standings');
  assert.ok(fontaine.rank <= 6);
  assert.equal(fontaine.qualifiedPlayoffs || fontaine.inPlayIn, true);

  const cellFnt = getCrossTableCell('fnt', 'onic', matchups);
  const cellOnic = getCrossTableCell('onic', 'fnt', matchups);
  assert.equal(cellFnt.totalRowGames, 4);
  assert.equal(cellFnt.totalColGames, 0);
  assert.equal(cellFnt.status, 'win');
  assert.equal(cellOnic.totalRowGames, 0);
  assert.equal(cellOnic.totalColGames, 4);
  assert.equal(cellOnic.status, 'loss');
});

test('empty season starts at 0-0 with unplayed cross table cells and TBD playoffs seeds', () => {
  const empty = createEmptyMatchups();
  const standings = computeStandings(empty);
  assert.equal(standings.length, 10);
  for (const row of standings) {
    assert.equal(row.matchesPlayed, 0);
    assert.equal(row.points, 0);
    assert.equal(row.gameDiff, 0);
  }
  const cell = getCrossTableCell('fnt', 'tlid', empty);
  assert.equal(cell.status, 'unplayed');
  assert.equal(cell.leg1Text, '-');

  const bracket = resolvePlayoffsBracket(standings, EMPTY_PLAYOFF_SCORES);
  assert.equal(bracket.pi_m1.topTeam, null);
  assert.equal(bracket.pi_final.topTeam, null);
  assert.equal(bracket.r1_m1.topTeam, null);
  assert.equal(bracket.r1_m1.bottomTeam, null);
  assert.equal(bracket.r2_m2.topTeam, null);
});

test('randomized empty season for 10 teams (>9) creates 45 single-meeting matches across Weeks 1-6 with every team playing 9 matches', () => {
  const randomMatchups = createRandomizedEmptyMatchups();
  const pairs = Object.values(randomMatchups);
  assert.equal(pairs.length, 45);

  const countByTeam = new Map<string, number>();
  for (const t of TEAMS) countByTeam.set(t.id, 0);

  for (const p of pairs) {
    assert.equal(p.meetings, 1);
    assert.equal(p.leg1, null);
    assert.equal(p.leg2, null);
    assert.ok(p.leg1Week >= 1 && p.leg1Week <= 6);
    assert.equal(p.leg2Week, 0);
    countByTeam.set(p.team1Id, (countByTeam.get(p.team1Id) ?? 0) + 1);
    countByTeam.set(p.team2Id, (countByTeam.get(p.team2Id) ?? 0) + 1);
  }

  for (const t of TEAMS) {
    assert.equal(countByTeam.get(t.id), 9);
  }
});

test('play-in gauntlet resolves #7 vs #8 -> #6 vs winner -> #6 seed enters Round 1', () => {
  const standings = computeStandings(createSeedMatchups());
  const bracket = resolvePlayoffsBracket(standings, SEED_PLAYOFF_SCORES);

  assert.equal(bracket.pi_m1.topTeam?.id, 'fnt'); // #7
  assert.equal(bracket.pi_m1.bottomTeam?.id, 'dewa'); // #8
  assert.equal(bracket.pi_m1.winner?.id, 'fnt');

  assert.equal(bracket.pi_final.topTeam?.id, 'onic'); // #6
  assert.equal(bracket.pi_final.bottomTeam?.id, 'fnt');
  assert.equal(bracket.pi_final.winner?.id, 'onic');

  assert.equal(bracket.r1_m1.topTeam?.id, 'ae');
  assert.equal(bracket.r1_m1.bottomTeam?.id, 'onic');
  assert.equal(bracket.r1_m1.winner?.id, 'ae');

  assert.equal(bracket.r2_m1.topTeam?.id, 'navi');
  assert.equal(bracket.r2_m1.bottomTeam?.id, 'ae');
  assert.equal(bracket.r2_m1.winner?.id, 'navi');
  assert.equal(bracket.r2_m1.loser?.id, 'ae');

  assert.equal(bracket.lb_semi.topTeam?.id, 'ae');
  assert.equal(bracket.lb_semi.bottomTeam?.id, 'btr');
  assert.equal(bracket.lb_semi.winner?.id, 'btr');

  assert.equal(bracket.grand_final.topTeam?.id, 'navi');
  assert.equal(bracket.grand_final.bottomTeam?.id, 'btr');
  assert.equal(bracket.grand_final.winner?.id, 'btr');
});

test('pickMplBracketSystem rotates distinct formats across regions and seasons', () => {
  assert.equal(pickMplBracketSystem('ID', 0), 'playin');
  assert.equal(pickMplBracketSystem('PH', 0), 'double_elim_6');
  assert.equal(pickMplBracketSystem('MY', 0), 'gauntlet_top6');

  assert.equal(pickMplBracketSystem('ID', 1), 'double_elim_8');
  assert.equal(pickMplBracketSystem('ID', 2), 'double_elim_6');
  assert.equal(pickMplBracketSystem('ID', 3), 'page_playoff_4');
  assert.equal(pickMplBracketSystem('ID', 4), 'gauntlet_top6');
  assert.equal(pickMplBracketSystem('ID', 5), 'hybrid_8');
  assert.equal(pickMplBracketSystem('ID', 6), 'single_elim_8');
  assert.equal(pickMplBracketSystem('ID', 7), 'double_elim_4');
  assert.equal(pickMplBracketSystem('ID', 8), 'gauntlet_top8');
});

test('gauntlet_top6, double_elim_6, and single_elim_8 brackets resolve champions and 3rd place accurately', () => {
  const standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'gauntlet_top6');

  // Step-Ladder Gauntlet: #6 beats everyone up to #1
  const gauntletScores = {
    ...EMPTY_PLAYOFF_SCORES,
    r1_m1: { topScore: 0, bottomScore: 3 }, // #6 beats #5
    r1_m2: { topScore: 0, bottomScore: 3 }, // #6 beats #4
    r2_m1: { topScore: 0, bottomScore: 3 }, // #6 beats #3
    r2_m2: { topScore: 0, bottomScore: 3 }, // #6 beats #2
    grand_final: { topScore: 2, bottomScore: 4 }, // #6 beats #1
  };
  const gauntlet = resolvePlayoffsBracket(standings, gauntletScores, 'gauntlet_top6');
  assert.equal(gauntlet.grand_final.winner?.id, standings[5].team.id);
  assert.equal(getBracketThirdPlace(gauntlet, 'gauntlet_top6')?.id, standings[1].team.id);

  // 6-Team Full Double Elim: R1 losers drop to LB R1
  const deScores = {
    ...EMPTY_PLAYOFF_SCORES,
    r1_m1: { topScore: 3, bottomScore: 1 },
    r1_m2: { topScore: 3, bottomScore: 2 },
    r2_m1: { topScore: 3, bottomScore: 0 },
    r2_m2: { topScore: 3, bottomScore: 1 },
    ub_final: { topScore: 3, bottomScore: 2 },
    lb_r1_1: { topScore: 3, bottomScore: 0 },
    lb_r1_2: { topScore: 3, bottomScore: 1 },
    lb_semi: { topScore: 3, bottomScore: 2 },
    lb_final: { topScore: 1, bottomScore: 4 },
    grand_final: { topScore: 4, bottomScore: 2 },
  };
  const de = resolvePlayoffsBracket(standings, deScores, 'double_elim_6');
  assert.equal(de.lb_r1_1.topTeam?.id, de.r1_m1.loser?.id);
  assert.equal(de.lb_r1_1.bottomTeam?.id, de.r2_m2.loser?.id);
  assert.equal(de.grand_final.winner?.id, standings[1].team.id);
  assert.equal(getBracketThirdPlace(de, 'double_elim_6')?.id, de.lb_final.loser?.id);

  // 8-Team Single Elim: Top 8 qualify and 3rd Place match determines 3rd
  const s8Standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'single_elim_8');
  assert.equal(s8Standings.filter((r) => r.qualifiedPlayoffs).length, 8);
  const s8Scores = {
    ...EMPTY_PLAYOFF_SCORES,
    qf_1: { topScore: 3, bottomScore: 0 },
    qf_2: { topScore: 3, bottomScore: 1 },
    qf_3: { topScore: 3, bottomScore: 0 },
    qf_4: { topScore: 3, bottomScore: 2 },
    r2_m1: { topScore: 3, bottomScore: 1 },
    r2_m2: { topScore: 3, bottomScore: 1 },
    third_place: { topScore: 3, bottomScore: 2 },
    grand_final: { topScore: 4, bottomScore: 1 },
  };
  const s8 = resolvePlayoffsBracket(s8Standings, s8Scores, 'single_elim_8');
  assert.equal(s8.grand_final.winner?.id, s8Standings[0].team.id);
  assert.equal(getBracketThirdPlace(s8, 'single_elim_8')?.id, s8Standings[3].team.id);
});

test('pickRegionalSeriesMode + Bo2 standings score 3-1-0 points with 1-1 ties in CrossTable', () => {
  assert.equal(pickRegionalSeriesMode('ID', 0), 'bo3');
  assert.equal(pickRegionalSeriesMode('MY', 0), 'bo2');
  assert.equal(pickRegionalSeriesMode('MY', 1), 'bo3');
  assert.equal(pickRegionalSeriesMode('PH', 0), 'bo3');
  assert.equal(pickRegionalSeriesMode('PH', 1), 'bo2');

  const matchups = createRandomizedEmptyMatchups();
  const keyDraw = makePairKey('tlid', 'btr');
  const keyWin = makePairKey('tlid', 'navi');
  matchups[keyDraw] = { ...matchups[keyDraw], leg1: { team1Games: 1, team2Games: 1 } };
  matchups[keyWin] = { ...matchups[keyWin], leg1: { team1Games: 2, team2Games: 0 } };

  const standings = computeStandings(matchups, undefined, TEAMS, 'playin', 'bo2');
  const tlid = standings.find((r) => r.team.id === 'tlid')!;
  const btr = standings.find((r) => r.team.id === 'btr')!;

  assert.equal(tlid.matchDraws, 1);
  assert.equal(btr.matchDraws, 1);
  assert.equal(btr.matchesPlayed, 1);
  assert.equal(btr.points, 1);
  // Whether tlid was team1 or team2 in keyWin, tlid either won (3+1=4p) or lost (0+1=1p)
  const cellDraw = getCrossTableCell('tlid', 'btr', matchups);
  assert.equal(cellDraw.status, 'tie');
  assert.equal(cellDraw.leg1Text, '1-1');
});

test('Seasons 0-5 MPL playoffs use Bo3 across all matches except Bo5 Grand Final, while Season 6+ uses Bo5/Bo7', () => {
  const standings = computeStandings(createSeedMatchups());
  for (const s of [0, 1, 3, 5]) {
    const b = resolvePlayoffsBracket(standings, EMPTY_PLAYOFF_SCORES, 'playin', s);
    assert.equal(b.pi_m1.bestOf, 3);
    assert.equal(b.pi_final.bestOf, 3);
    assert.equal(b.r1_m1.bestOf, 3);
    assert.equal(b.ub_final.bestOf, 3);
    assert.equal(b.lb_semi.bestOf, 3);
    assert.equal(b.lb_final.bestOf, 3);
    assert.equal(b.grand_final.bestOf, 5);
  }

  const bS6 = resolvePlayoffsBracket(standings, EMPTY_PLAYOFF_SCORES, 'playin', 6);
  assert.equal(bS6.pi_m1.bestOf, 5);
  assert.equal(bS6.ub_final.bestOf, 5);
  assert.equal(bS6.lb_final.bestOf, 7);
  assert.equal(bS6.grand_final.bestOf, 7);

  const bS8Single = resolvePlayoffsBracket(
    computeStandings(createSeedMatchups(), undefined, TEAMS, 'single_elim_8'),
    EMPTY_PLAYOFF_SCORES,
    'single_elim_8',
    4
  );
  assert.equal(bS8Single.qf_1.bestOf, 3);
  assert.equal(bS8Single.r2_m1.bestOf, 3);
  assert.equal(bS8Single.third_place.bestOf, 3);
  assert.equal(bS8Single.grand_final.bestOf, 5);
});

test('isUnbeatenMatchRecord ignores unplayed or winless records and detects real unbeaten seasons', () => {
  assert.equal(isUnbeatenMatchRecord(undefined), false);
  assert.equal(isUnbeatenMatchRecord('0 - 0'), false);
  assert.equal(isUnbeatenMatchRecord('0 - 0 - 0'), false);
  assert.equal(isUnbeatenMatchRecord('0 - 1 - 0'), false);
  assert.equal(isUnbeatenMatchRecord('9 - 1'), false);
  assert.equal(isUnbeatenMatchRecord('8 - 2 - 1'), false);
  assert.equal(isUnbeatenMatchRecord('9 - 0'), true);
  assert.equal(isUnbeatenMatchRecord('12 - 2 - 0'), true);
});

test('new MPL playoff formats (double_elim_4, page_playoff_4, double_elim_8, hybrid_8, gauntlet_top8) resolve brackets and cutoffs accurately', () => {
  assert.equal(ALL_MPL_PLAYOFF_FORMATS.length, 10);
  for (const fmt of ALL_MPL_PLAYOFF_FORMATS) {
    const meta = getPlayoffFormatMeta(fmt, TEAMS.length);
    assert.ok(meta.matchOrder.includes('grand_final'), `${fmt} must end with grand_final`);
    assert.ok(meta.cutoff >= 4 && meta.cutoff <= 8, `${fmt} cutoff in valid range`);
  }

  // 1. double_elim_4: top 4 qualify, 6 matches
  const de4Standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'double_elim_4');
  assert.equal(de4Standings.filter((r) => r.qualifiedPlayoffs).length, 4);
  const de4 = resolvePlayoffsBracket(
    de4Standings,
    {
      ...EMPTY_PLAYOFF_SCORES,
      r2_m1: { topScore: 3, bottomScore: 1 }, // #1 beats #4
      r2_m2: { topScore: 3, bottomScore: 2 }, // #2 beats #3
      ub_final: { topScore: 3, bottomScore: 0 }, // #1 beats #2
      lb_semi: { topScore: 3, bottomScore: 1 }, // #4 beats #3
      lb_final: { topScore: 4, bottomScore: 2 }, // #2 beats #4
      grand_final: { topScore: 4, bottomScore: 3 }, // #1 beats #2
    },
    'double_elim_4',
    6
  );
  assert.equal(de4.grand_final.winner?.id, de4Standings[0].team.id);
  assert.equal(getBracketThirdPlace(de4, 'double_elim_4')?.id, de4Standings[3].team.id);

  // 2. page_playoff_4: #1 vs #2 qualifier, #3 vs #4 eliminator
  const pp4Standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'page_playoff_4');
  assert.equal(pp4Standings.filter((r) => r.qualifiedPlayoffs).length, 4);
  const pp4 = resolvePlayoffsBracket(
    pp4Standings,
    {
      ...EMPTY_PLAYOFF_SCORES,
      r2_m1: { topScore: 2, bottomScore: 3 }, // #2 beats #1
      r2_m2: { topScore: 3, bottomScore: 1 }, // #3 beats #4
      lb_final: { topScore: 4, bottomScore: 1 }, // #1 beats #3
      grand_final: { topScore: 3, bottomScore: 4 }, // #1 wins rematch over #2
    },
    'page_playoff_4',
    6
  );
  assert.equal(pp4.lb_final.topTeam?.id, pp4Standings[0].team.id);
  assert.equal(pp4.lb_final.bottomTeam?.id, pp4Standings[2].team.id);
  assert.equal(pp4.grand_final.winner?.id, pp4Standings[0].team.id);
  assert.equal(getBracketThirdPlace(pp4, 'page_playoff_4')?.id, pp4Standings[2].team.id);

  // 3. double_elim_8: top 8 qualify, 14 matches including lb_r2_1 & lb_r2_2
  const de8Standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'double_elim_8');
  assert.equal(de8Standings.filter((r) => r.qualifiedPlayoffs).length, 8);
  const de8 = resolvePlayoffsBracket(
    de8Standings,
    {
      ...EMPTY_PLAYOFF_SCORES,
      qf_1: { topScore: 3, bottomScore: 0 }, // #1 beats #8
      qf_2: { topScore: 3, bottomScore: 1 }, // #4 beats #5
      qf_3: { topScore: 3, bottomScore: 0 }, // #2 beats #7
      qf_4: { topScore: 3, bottomScore: 2 }, // #3 beats #6
      r2_m1: { topScore: 3, bottomScore: 1 }, // #1 beats #4
      r2_m2: { topScore: 3, bottomScore: 2 }, // #2 beats #3
      ub_final: { topScore: 3, bottomScore: 1 }, // #1 beats #2
      lb_r1_1: { topScore: 0, bottomScore: 3 }, // #5 beats #8
      lb_r1_2: { topScore: 1, bottomScore: 3 }, // #6 beats #7
      lb_r2_1: { topScore: 3, bottomScore: 2 }, // #3 beats #5
      lb_r2_2: { topScore: 3, bottomScore: 0 }, // #4 beats #6
      lb_semi: { topScore: 3, bottomScore: 1 }, // #3 beats #4
      lb_final: { topScore: 4, bottomScore: 2 }, // #2 beats #3
      grand_final: { topScore: 4, bottomScore: 1 }, // #1 beats #2
    },
    'double_elim_8',
    6
  );
  assert.equal(de8.lb_r2_1.topTeam?.id, de8.r2_m2.loser?.id);
  assert.equal(de8.lb_r2_1.bottomTeam?.id, de8.lb_r1_1.winner?.id);
  assert.equal(de8.lb_r2_2.topTeam?.id, de8.r2_m1.loser?.id);
  assert.equal(de8.lb_r2_2.bottomTeam?.id, de8.lb_r1_2.winner?.id);
  assert.equal(de8.grand_final.winner?.id, de8Standings[0].team.id);
  assert.equal(getBracketThirdPlace(de8, 'double_elim_8')?.id, de8Standings[2].team.id);

  // 4. hybrid_8: R1 QF single elim -> Top 4 double elim
  const h8Standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'hybrid_8');
  assert.equal(h8Standings.filter((r) => r.qualifiedPlayoffs).length, 8);
  const h8 = resolvePlayoffsBracket(
    h8Standings,
    {
      ...EMPTY_PLAYOFF_SCORES,
      qf_1: { topScore: 3, bottomScore: 0 },
      qf_2: { topScore: 3, bottomScore: 2 },
      qf_3: { topScore: 3, bottomScore: 1 },
      qf_4: { topScore: 3, bottomScore: 1 },
      r2_m1: { topScore: 3, bottomScore: 0 },
      r2_m2: { topScore: 3, bottomScore: 2 },
      ub_final: { topScore: 3, bottomScore: 1 },
      lb_semi: { topScore: 3, bottomScore: 0 },
      lb_final: { topScore: 2, bottomScore: 4 },
      grand_final: { topScore: 4, bottomScore: 2 },
    },
    'hybrid_8',
    6
  );
  assert.equal(h8.grand_final.winner?.id, h8Standings[0].team.id);
  assert.equal(getBracketThirdPlace(h8, 'hybrid_8')?.id, h8Standings[1].team.id);

  // 5. gauntlet_top8: #8 miracle run beating #7 -> #6 -> #5 -> #4 -> #3 -> #2 -> #1
  const g8Standings = computeStandings(createSeedMatchups(), undefined, TEAMS, 'gauntlet_top8');
  assert.equal(g8Standings.filter((r) => r.qualifiedPlayoffs).length, 8);
  const g8 = resolvePlayoffsBracket(
    g8Standings,
    {
      ...EMPTY_PLAYOFF_SCORES,
      qf_4: { topScore: 1, bottomScore: 3 },
      qf_3: { topScore: 1, bottomScore: 3 },
      qf_2: { topScore: 1, bottomScore: 3 },
      r1_m1: { topScore: 1, bottomScore: 3 },
      r1_m2: { topScore: 1, bottomScore: 3 },
      r2_m2: { topScore: 1, bottomScore: 3 },
      grand_final: { topScore: 2, bottomScore: 4 },
    },
    'gauntlet_top8',
    6
  );
  assert.equal(g8.grand_final.winner?.id, g8Standings[7].team.id);
  assert.equal(getBracketThirdPlace(g8, 'gauntlet_top8')?.id, g8Standings[1].team.id);
});

