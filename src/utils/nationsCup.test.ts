import assert from 'node:assert/strict';
import test from 'node:test';
import {
  autoSimulateNationsCup,
  buildArchivedNationsCup,
  createInitialNationsCupState,
  resolveNationsCup,
} from './nationsCup';

test('Nations Cup Season 0-5 uses Bo3 Knockout and Bo5 Grand Final, while Season 6+ uses Bo5/Bo7', () => {
  const s2State = createInitialNationsCupState(2);
  const s2Resolved = resolveNationsCup(s2State.asean_cup);
  assert.equal(s2Resolved.knockout.sf1.bestOf, 3);
  assert.equal(s2Resolved.knockout.third_place.bestOf, 3);
  assert.equal(s2Resolved.knockout.grand_final.bestOf, 5);

  const s6State = createInitialNationsCupState(6);
  const s6Resolved = resolveNationsCup(s6State.world_cup);
  assert.equal(s6Resolved.knockout.qf1.bestOf, 5);
  assert.equal(s6Resolved.knockout.sf1.bestOf, 5);
  assert.equal(s6Resolved.knockout.grand_final.bestOf, 7);
});

test('Nations Cup auto-simulation resolves all 5 scopes and archives Champion + International Badge + Country Wins', () => {
  const initial = createInitialNationsCupState(0);
  for (const scope of ['asean_cup', 'asia_cup', 'emea_cup', 'americas_cup', 'world_cup'] as const) {
    const simmed = autoSimulateNationsCup(initial[scope], 'test');
    const resolved = resolveNationsCup(simmed);
    assert.equal(resolved.isGroupComplete, true, `${scope} group stage should complete`);
    assert.equal(resolved.isComplete, true, `${scope} KO should complete`);
    assert.ok(resolved.champion, `${scope} must crown a champion`);
    assert.ok(resolved.badges.length >= 1, `${scope} must issue champion badge(s)`);
    assert.ok(
      resolved.badges.every((b) =>
        ['Seraphiem', 'World Honor', 'Champion', 'Champion Rookie', 'All Greatest'].includes(b.code)
      ),
      `Unexpected badge codes: ${resolved.badges.map((b) => b.code).join(', ')}`
    );

    const archived = buildArchivedNationsCup(simmed);
    assert.ok(archived);
    assert.ok(archived!.countryMatchWins[archived!.championCountryCode] > 0);
  }
});
