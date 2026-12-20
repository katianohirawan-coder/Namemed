import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyExternalBracketToArchive,
  buildExternalBracketState,
  mergeArchivesPreservingManual,
  resolveExternalBracket,
  simulateExternalBracketScores,
} from './externalTournament';
import { buildMilpCatalog } from './milpRanking';

test('buildExternalBracketState creates a playable bracket for scheduled SPS Asia Challenge', () => {
  const catalog = buildMilpCatalog();
  const state = buildExternalBracketState({
    scheduledName: 'SPS Asia Challenge S0',
    year: 0,
    oddIdSeason: 0,
    evenIdSeason: 1,
    catalog,
  });

  assert.equal(state.name, 'SPS Asia Challenge S0');
  assert.ok(state.seeds.some((t) => t.region === 'ID'));
  const resolved = resolveExternalBracket(state);
  assert.equal(resolved.isComplete, false);
  assert.equal(resolved.doneCount, 0);
  assert.ok(resolved.totalCount >= 5);
});

test('simulateExternalBracketScores fills all matches and cascades to a champion', () => {
  const catalog = buildMilpCatalog();
  const state = buildExternalBracketState({
    scheduledName: 'SPS Asia Challenge S0',
    year: 0,
    oddIdSeason: 0,
    evenIdSeason: 1,
    catalog,
  });

  const simScores = simulateExternalBracketScores(state, 'seed-99', true);
  const resolved = resolveExternalBracket({ ...state, scores: simScores });
  assert.equal(resolved.isComplete, true);
  assert.equal(resolved.doneCount, resolved.totalCount);
  assert.ok(resolved.champion);
  assert.ok(resolved.runnerUp);
  assert.notEqual(resolved.champion.id, resolved.runnerUp.id);

  const archived = applyExternalBracketToArchive({ ...state, scores: simScores });
  assert.ok(archived);
  assert.equal(archived.manualEdited, true);
  assert.equal(archived.championId, resolved.champion.id);
  assert.equal(archived.runnerUpId, resolved.runnerUp.id);
  assert.ok((archived.indonesianParticipants?.length ?? 0) > 0);
});

test('manual match score edit cascades winner to next round in bracket', () => {
  const catalog = buildMilpCatalog();
  const state = buildExternalBracketState({
    scheduledName: 'SPS Asia Challenge S0',
    year: 0,
    oddIdSeason: 0,
    evenIdSeason: 1,
    catalog,
  });

  const before = resolveExternalBracket(state);
  const qf1 = before.matches.qf1 ?? before.matches.pi_1;
  assert.ok(qf1?.topTeam && qf1?.bottomTeam);

  const scores = { [qf1.id]: { topScore: 2, bottomScore: 1 } };
  const after = resolveExternalBracket({ ...state, scores });
  assert.equal(after.matches[qf1.id].winner?.id, qf1.topTeam.id);
  assert.equal(after.matches.sf1.bottomTeam?.id, qf1.topTeam.id);
});

test('mergeArchivesPreservingManual keeps simulated/edited tournament intact', () => {
  const catalog = buildMilpCatalog();
  const state = buildExternalBracketState({
    scheduledName: 'SPS Asia Challenge S0',
    year: 0,
    oddIdSeason: 0,
    evenIdSeason: 1,
    catalog,
  });
  const scores = simulateExternalBracketScores(state, 'seed-12', true);
  const manual = applyExternalBracketToArchive({ ...state, scores })!;

  const autoSimIncoming = {
    ...manual,
    id: 'Y0-S0:cupA:sea',
    manualEdited: false,
    finalScore: '3 - 0',
  };

  const merged = mergeArchivesPreservingManual([manual], [autoSimIncoming]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].manualEdited, true);
  assert.equal(merged[0].finalScore, manual.finalScore);
});
