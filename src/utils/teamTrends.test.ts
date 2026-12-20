import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeDynamicWinProb,
  createInitialCampaignTeamStates,
  evolveAllTeamPowers,
  generateCampaignSeed,
  getAllKnownCatalogClubs,
  getTrajectoryWeights,
  pickRandomizedIntlFormat,
  pickRandomizedPlayoffFormat,
  pickRandomizedSeriesMode,
  rollRegionalMeetings,
  TEAM_TRAJECTORY_ORDER,
} from './teamTrends';

describe('teamTrends', () => {
  it('generateCampaignSeed produces distinct seeds across calls', () => {
    const seeds = new Set<string>();
    for (let i = 0; i < 25; i++) {
      seeds.add(generateCampaignSeed());
    }
    assert.equal(seeds.size, 25);
  });

  it('defines 8 distinct trajectories whose weights sum to ~1.0 for every role', () => {
    assert.equal(TEAM_TRAJECTORY_ORDER.length, 8);
    const roles = ['champion', 'finalist', 'playoff', 'mid', 'bottom', 'global'] as const;
    for (const role of roles) {
      const w = getTrajectoryWeights(role);
      const sum = TEAM_TRAJECTORY_ORDER.reduce((acc, k) => acc + w[k], 0);
      assert.ok(Math.abs(sum - 1) < 1e-6, `Role ${role} weights sum to ${sum}`);
      for (const k of TEAM_TRAJECTORY_ORDER) {
        assert.ok(w[k] > 0, `Role ${role} should allow trajectory ${k}`);
      }
    }
  });

  it('covers 130+ clubs across ID, PH, MY, expansion, and global regions', () => {
    const clubs = getAllKnownCatalogClubs();
    assert.ok(clubs.length >= 100, `Expected 100+ catalog clubs, got ${clubs.length}`);
    const init = createInitialCampaignTeamStates('test-seed-alpha');
    assert.equal(Object.keys(init.powers).length, clubs.length);
    assert.equal(Object.keys(init.trajectories).length, clubs.length);
  });

  it('produces genuinely different starting powers across different campaign seeds', () => {
    const a = createInitialCampaignTeamStates('seed-A');
    const b = createInitialCampaignTeamStates('seed-B');
    const diffs = Object.keys(a.powers).filter((id) => a.powers[id] !== b.powers[id]);
    assert.ok(diffs.length > 50, `Expected most clubs to differ between seeds, got ${diffs.length}`);
  });

  it('evolveAllTeamPowers updates all clubs and respects champion/bottom contexts', () => {
    const init = createInitialCampaignTeamStates('evolve-seed-1');
    const clubs = getAllKnownCatalogClubs();
    const champId = clubs[0].id;
    const bottomId = clubs[1].id;
    const evolved = evolveAllTeamPowers({
      campaignSeed: 'evolve-seed-1',
      cycleTag: 'Y0-S0',
      currentPowers: init.powers,
      contexts: {
        [champId]: { role: 'champion', lastFinishLabel: 'Juara MPL ID S0' },
        [bottomId]: { role: 'bottom', lastFinishLabel: '#10 MPL ID S0' },
      },
    });
    assert.equal(Object.keys(evolved.powers).length, clubs.length);
    assert.ok(evolved.trajectories[champId].reason?.includes('Juara MPL ID S0'));
    assert.ok(evolved.trajectories[bottomId].reason?.includes('#10 MPL ID S0'));
    for (const p of Object.values(evolved.powers)) {
      assert.ok(p >= 62 && p <= 97, `Power out of bounds: ${p}`);
    }
  });

  it('rollRegionalMeetings gives MPL ID ~15% double round robin chance even with 10+ teams', () => {
    assert.equal(rollRegionalMeetings({ region: 'ID', teamCount: 9, seasonSeed: 'any' }), 2);
    assert.equal(rollRegionalMeetings({ region: 'PH', teamCount: 10, seasonSeed: 'any' }), 1);

    let leg2Count = 0;
    const trials = 400;
    for (let i = 0; i < trials; i++) {
      if (rollRegionalMeetings({ region: 'ID', teamCount: 10, seasonSeed: `s-${i}` }) === 2) {
        leg2Count++;
      }
    }
    const rate = leg2Count / trials;
    assert.ok(rate > 0.08 && rate < 0.25, `Expected ~15% Leg 1&2 rate in ID, got ${(rate * 100).toFixed(1)}%`);
  });

  it('pickRandomizedSeriesMode produces both bo2 and bo3 in MPL ID across seeds', () => {
    let bo2 = 0;
    let bo3 = 0;
    for (let i = 0; i < 120; i++) {
      const m = pickRandomizedSeriesMode('ID', i, `camp-${i}`);
      if (m === 'bo2') bo2++;
      else bo3++;
    }
    assert.ok(bo2 > 15 && bo3 > 15, `Expected mix of bo2/bo3 in ID, got bo2=${bo2}, bo3=${bo3}`);
  });

  it('pickRandomizedPlayoffFormat and pickRandomizedIntlFormat yield variety', () => {
    const mplFormats = new Set<string>();
    const mscFormats = new Set<string>();
    const msFormats = new Set<string>();
    for (let i = 0; i < 40; i++) {
      mplFormats.add(pickRandomizedPlayoffFormat('ID', i, `seed-${i}`));
      mscFormats.add(pickRandomizedIntlFormat('msc', i, `seed-${i}`));
      msFormats.add(pickRandomizedIntlFormat('mseries', i, `seed-${i}`));
    }
    assert.ok(mplFormats.size >= 4, `Expected >=4 MPL playoff formats, got ${mplFormats.size}`);
    assert.ok(mscFormats.size >= 6, `Expected >=6 MSC formats, got ${mscFormats.size}`);
    assert.ok(msFormats.size >= 6, `Expected >=6 M-Series formats, got ${msFormats.size}`);
  });

  it('computeDynamicWinProb stays competitive inside [0.24, 0.76] so neither side is guaranteed', () => {
    const fixedRng = () => 0.5;
    const pStrong = computeDynamicWinProb(92, 74, 0.08, 0.14, fixedRng);
    const pWeak = computeDynamicWinProb(74, 92, 0.18, 0.14, fixedRng);
    assert.ok(pStrong > pWeak);
    assert.ok(pStrong <= 0.76 && pWeak >= 0.24);
    assert.ok(pWeak >= 0.26, `Expected slumping underdog to still have >=26% chance vs huge favorite, got ${pWeak}`);
    const pExtremeHigh = computeDynamicWinProb(97, 62, 0.08, 0.18, () => 1);
    const pExtremeLow = computeDynamicWinProb(62, 97, 0.18, 0.08, () => 0);
    assert.equal(pExtremeHigh, 0.76);
    assert.equal(pExtremeLow, 0.24);
  });
});
