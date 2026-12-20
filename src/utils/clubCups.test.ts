import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  autoSimulateClubCup,
  buildArchivedClubCup,
  createClubCupState,
  createInitialClubCupMap,
  resolveClubCup,
} from './clubCups';

describe('clubCups', () => {
  it('supports all bracket sizes from 5 to 9 teams and crowns champion after auto-sim', () => {
    for (const size of [5, 6, 7, 8, 9] as const) {
      const state = createClubCupState({
        region: 'ID',
        editionNumber: 1,
        campaignSeed: `test-cup-${size}`,
        forceTeamCount: size,
      });
      assert.equal(state.teams.length, size);
      const before = resolveClubCup(state);
      assert.equal(before.isComplete, false);
      assert.equal(before.doneCount, 0);

      const simmed = autoSimulateClubCup({ state, salt: `salt-${size}` });
      const after = resolveClubCup(simmed);
      assert.equal(after.isComplete, true, `Size ${size} did not complete`);
      assert.ok(after.champion, `Size ${size} missing champion`);
      assert.ok(after.runnerUp, `Size ${size} missing runner-up`);
      assert.ok(after.thirdPlace, `Size ${size} missing third place`);
      assert.notEqual(after.champion.id, after.runnerUp.id);
      assert.equal(after.doneCount, after.totalCount);

      const archived = buildArchivedClubCup(simmed, 1);
      assert.ok(archived, `Size ${size} failed to archive`);
      assert.equal(archived.region, 'ID');
      assert.equal(archived.championId, after.champion.id);
      assert.ok((archived.bracket?.length ?? 0) === after.totalCount);
    }
  });

  it('creates initial Club Cup map for ID, PH, and MY with 5-9 participants each', () => {
    const map = createInitialClubCupMap({ campaignSeed: 'map-seed-1', editionNumber: 0 });
    for (const region of ['ID', 'PH', 'MY'] as const) {
      const len = map[region].teams.length;
      assert.ok(len >= 5 && len <= 9, `${region} cup team count out of range: ${len}`);
    }
  });

  it('produces varied participants across different salts', () => {
    const a = createClubCupState({
      region: 'ID',
      editionNumber: 0,
      campaignSeed: 'camp-x',
      forceTeamCount: 6,
      salt: 'r1',
    });
    const b = createClubCupState({
      region: 'ID',
      editionNumber: 0,
      campaignSeed: 'camp-x',
      forceTeamCount: 6,
      salt: 'r2',
    });
    const sigA = a.teams.map((t) => t.id).join(',');
    const sigB = b.teams.map((t) => t.id).join(',');
    assert.notEqual(sigA, sigB);
  });
});
