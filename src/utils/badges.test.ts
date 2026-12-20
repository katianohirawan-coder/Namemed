import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BADGE_META,
  computeChronologicalStreakBadges,
  computeDynamicRankingBadges,
  evaluateIntlEditionBadges,
  evaluateLocalEditionBadges,
  getBadgeMeta,
  normalizeBadgeCode,
  sortBadgesByPrestige,
} from './badges';
import { clampCountryQuota, computeCountryIntlQuotas } from './international';
import { buildRegionalArchiveBracket, type ArchivedRegionalTournament } from './milpRanking';

test('All 7 badge tiers match exact user color labels and prestige ordering', () => {
  assert.equal(BADGE_META.Champion.tier, 'C');
  assert.equal(BADGE_META.Champion.tierLabel, 'Perak Polosan');
  assert.equal(BADGE_META['Champion Rookie'].tier, 'C');
  assert.equal(BADGE_META['Champion Rookie'].tierLabel, 'Perak Polosan');
  assert.equal(BADGE_META['Back to Champions'].tier, 'B');
  assert.equal(BADGE_META['Back to Champions'].tierLabel, 'Hijau Modern');
  assert.equal(BADGE_META.Honor.tier, 'A');
  assert.equal(BADGE_META.Honor.tierLabel, 'Biru Laut');
  assert.equal(BADGE_META['Long Journey'].tier, 'A');
  assert.equal(BADGE_META['World Honor'].tier, 'A');
  assert.equal(BADGE_META['Glory Legend'].tier, 'A+');
  assert.equal(BADGE_META['Glory Legend'].tierLabel, 'Ungu Menyala');
  assert.equal(BADGE_META.Invisible.tier, 'A+');
  assert.equal(BADGE_META.Seraphiem.tier, 'A+');
  assert.equal(BADGE_META['Second Great Ever'].tier, 'S-');
  assert.equal(BADGE_META['Second Great Ever'].tierLabel, 'Hitam');
  assert.equal(BADGE_META['Master of All'].tier, 'S-');
  assert.equal(BADGE_META.Greatest.tier, 'S');
  assert.equal(BADGE_META.Greatest.tierLabel, 'Merah Menyala');
  assert.equal(BADGE_META['All Greatest'].tier, 'S');
  assert.equal(BADGE_META['Third Proxima'].tier, 'S');
  assert.equal(BADGE_META['World Greatest'].tier, 'S+');
  assert.equal(BADGE_META['World Greatest'].tierLabel, 'Emas Kehitaman');

  const sorted = sortBadgesByPrestige([
    { code: 'Champion' as const },
    { code: 'Back to Champions' as const },
    { code: 'Honor' as const },
    { code: 'Invisible' as const },
    { code: 'Second Great Ever' as const },
    { code: 'Greatest' as const },
    { code: 'World Greatest' as const },
  ]);
  assert.deepEqual(
    sorted.map((b) => b.code),
    [
      'World Greatest',
      'Greatest',
      'Second Great Ever',
      'Invisible',
      'Honor',
      'Back to Champions',
      'Champion',
    ]
  );
});

test('Legacy badge codes normalize cleanly without crashing', () => {
  assert.equal(normalizeBadgeCode('KING PREMIER'), 'Long Journey');
  assert.equal(normalizeBadgeCode('INVISIBLE PREMIER'), 'Long Journey');
  assert.equal(normalizeBadgeCode('ABSOLUTE INVISIBLE'), 'Invisible');
  assert.equal(normalizeBadgeCode('GLORY JOURNEY'), 'Champion');
  assert.equal(normalizeBadgeCode('WORLD CHAMPION'), 'Champion');
  assert.equal(normalizeBadgeCode('HONOR OF THE WORLD'), 'World Honor');
  assert.equal(normalizeBadgeCode('GOD OF THE WORLD'), 'Seraphiem');
  assert.equal(getBadgeMeta('GOD OF THE WORLD').tier, 'A+');
});

test('Local edition rules award Champion, Rookie, streaks, Long Journey, Invisible, and Greatest', () => {
  const baseStat = {
    teamId: 'onic',
    teamName: 'ONIC Esports',
    regMatchesPlayed: 16,
    regMatchLosses: 2,
    regGameLosses: 8,
    poMatchesPlayed: 3,
    poMatchLosses: 0,
    poGameLosses: 1,
  };

  // Rule 1: Rookie first-time champ
  const rookie = evaluateLocalEditionBadges({
    stats: [baseStat],
    championId: 'onic',
    tournamentName: 'MPL ID',
    seasonLabel: 'S1',
    streak: { consecutiveTitles: 1, isFirstTimeChampion: true, isRookie: true },
  });
  assert.deepEqual(rookie.map((b) => b.code), ['Champion Rookie']);

  // Rule 2: Back-to-back
  const b2b = evaluateLocalEditionBadges({
    stats: [baseStat],
    championId: 'onic',
    tournamentName: 'MPL ID',
    seasonLabel: 'S2',
    streak: { consecutiveTitles: 2, isFirstTimeChampion: false },
  });
  assert.deepEqual(b2b.map((b) => b.code), ['Back to Champions']);

  // Rule 3: 3-peat
  const threePeat = evaluateLocalEditionBadges({
    stats: [baseStat],
    championId: 'onic',
    tournamentName: 'MPL ID',
    seasonLabel: 'S3',
    streak: { consecutiveTitles: 3, isFirstTimeChampion: false },
  });
  assert.deepEqual(threePeat.map((b) => b.code), ['Honor']);

  // Rule 4: 4+ peat
  const fourPeat = evaluateLocalEditionBadges({
    stats: [baseStat],
    championId: 'onic',
    tournamentName: 'MPL ID',
    seasonLabel: 'S4',
    streak: { consecutiveTitles: 4, isFirstTimeChampion: false },
  });
  assert.deepEqual(fourPeat.map((b) => b.code), ['Glory Legend']);

  // Rule 5: Unbeaten Phase 1 only -> Long Journey
  const p1Unbeaten = evaluateLocalEditionBadges({
    stats: [{ ...baseStat, regMatchLosses: 0, poMatchLosses: 1 }],
    championId: 'onic',
    tournamentName: 'MPL ID',
    seasonLabel: 'S5',
  });
  assert.deepEqual(p1Unbeaten.map((b) => b.code), ['Long Journey', 'Champion']);

  // Rule 6 & 7: Unbeaten Phase 1 & 2 back-to-back -> Greatest + Invisible + Back to Champions
  const greatest = evaluateLocalEditionBadges({
    stats: [{ ...baseStat, regMatchLosses: 0, poMatchLosses: 0 }],
    championId: 'onic',
    tournamentName: 'MPL ID',
    seasonLabel: 'S6',
    streak: { consecutiveTitles: 2, prevWasInvisible: true },
  });
  assert.deepEqual(greatest.map((b) => b.code), ['Greatest', 'Invisible', 'Back to Champions']);
});

test('International rules award World Honor, Seraphiem, and All Greatest', () => {
  const honor = evaluateIntlEditionBadges({
    championStats: {
      teamId: 'tlph',
      teamName: 'Team Liquid PH',
      p1MatchesPlayed: 4,
      p1MatchLosses: 0,
      p1GameLosses: 1,
      p2MatchesPlayed: 3,
      p2MatchLosses: 1,
      p2GameLosses: 4,
    },
    championName: 'Team Liquid PH',
    tournamentName: 'MSC',
    seasonLabel: 'S2',
  });
  assert.deepEqual(honor.map((b) => b.code), ['World Honor', 'Champion']);

  const allGreatest = evaluateIntlEditionBadges({
    championStats: {
      teamId: 'tlph',
      teamName: 'Team Liquid PH',
      p1MatchesPlayed: 4,
      p1MatchLosses: 0,
      p1GameLosses: 0,
      p2MatchesPlayed: 3,
      p2MatchLosses: 0,
      p2GameLosses: 0,
    },
    championName: 'Team Liquid PH',
    tournamentName: 'MSC',
    seasonLabel: 'S3',
    streak: { consecutiveTitles: 2, prevWasInvisible: true },
  });
  assert.deepEqual(allGreatest.map((b) => b.code), ['All Greatest', 'Seraphiem', 'Back to Champions']);
});

test('Rules 8 & 9 award World Greatest, Second Great Ever, Third Proxima, and Master of All', () => {
  const awards = computeDynamicRankingBadges([
    { id: 'c1', name: 'Team Liquid PH', shortName: 'TLPH', region: 'PH', rank: 1, matchesPlayed: 10 },
    { id: 'c2', name: 'ONIC Esports', shortName: 'ONIC', region: 'ID', rank: 2, matchesPlayed: 10 },
    { id: 'c3', name: 'Selangor Red Giants', shortName: 'SRG', region: 'MY', rank: 3, matchesPlayed: 10 },
    { id: 'c4', name: 'RRQ Hoshi', shortName: 'RRQ', region: 'ID', rank: 4, matchesPlayed: 10 },
  ]);

  assert.ok(awards.some((b) => b.teamId === 'c1' && b.code === 'World Greatest'));
  assert.ok(awards.some((b) => b.teamId === 'c2' && b.code === 'Second Great Ever'));
  assert.ok(awards.some((b) => b.teamId === 'c3' && b.code === 'Third Proxima'));
  assert.ok(awards.some((b) => b.teamId === 'c1' && b.code === 'Master of All'));
  assert.ok(awards.some((b) => b.teamId === 'c2' && b.code === 'Master of All'));
  assert.ok(awards.some((b) => b.teamId === 'c3' && b.code === 'Master of All'));
  assert.ok(!awards.some((b) => b.teamId === 'c4' && b.code === 'Master of All'));
});

test('computeChronologicalStreakBadges detects expansion team Champion Rookie and 4-peat Glory Legend', () => {
  const out = computeChronologicalStreakBadges([
    {
      championName: 'Alpha',
      participants: ['Alpha', 'Beta'],
      tournamentName: 'MPL ID',
      seasonLabel: 'S0',
      scope: 'local',
      existingBadges: [],
    },
    {
      championName: 'Alpha',
      participants: ['Alpha', 'Beta', 'Newcomer'],
      tournamentName: 'MPL ID',
      seasonLabel: 'S1',
      scope: 'local',
      existingBadges: [],
    },
    {
      championName: 'Alpha',
      participants: ['Alpha', 'Beta', 'Newcomer'],
      tournamentName: 'MPL ID',
      seasonLabel: 'S2',
      scope: 'local',
      existingBadges: [],
    },
    {
      championName: 'Alpha',
      participants: ['Alpha', 'Beta', 'Newcomer'],
      tournamentName: 'MPL ID',
      seasonLabel: 'S3',
      scope: 'local',
      existingBadges: [],
    },
    {
      championName: 'RookieX',
      participants: ['Alpha', 'Beta', 'RookieX'],
      tournamentName: 'MPL ID',
      seasonLabel: 'S4',
      scope: 'local',
      existingBadges: [],
    },
  ]);

  assert.equal(out[0].code, 'Champion');
  assert.equal(out[1].code, 'Back to Champions');
  assert.equal(out[2].code, 'Honor');
  assert.equal(out[3].code, 'Glory Legend');
  assert.equal(out[4].code, 'Champion Rookie');
});

test('clampCountryQuota and computeCountryIntlQuotas enforce Top 3 (2+1 WC), Top 5 (2+0), Top 10 (1+0), and max 3 cap', () => {
  assert.deepEqual(clampCountryQuota(3, 2), { direct: 2, wildcard: 1, total: 3 });
  assert.deepEqual(clampCountryQuota(2, 2), { direct: 2, wildcard: 1, total: 3 });
  assert.deepEqual(clampCountryQuota(0, 5), { direct: 0, wildcard: 3, total: 3 });

  const countries = Array.from({ length: 12 }, (_, idx) => ({
    country: `C${idx + 1}`,
    label: `Country ${idx + 1}`,
    rank: idx + 1,
    rating: 1600 - idx * 20,
  }));

  const quotas = computeCountryIntlQuotas({
    countries,
    tournamentSize: 16,
    overrides: {
      C6: { direct: 2, wildcard: 1, pot: 'Pot 1' },
    },
  });

  // Top 3 -> 2 Direct + 1 Wildcard
  assert.equal(quotas[0].direct, 2);
  assert.equal(quotas[0].wildcard, 1);
  assert.equal(quotas[0].total, 3);
  assert.equal(quotas[0].pot, 'Pot 1');

  // #4-#5 -> 2 Direct + 0 Wildcard
  assert.equal(quotas[3].direct, 2);
  assert.equal(quotas[3].wildcard, 0);
  assert.equal(quotas[3].pot, 'Pot 2');

  // #6 manual override -> 2 Direct + 1 Wildcard Pot 1
  assert.equal(quotas[5].isManual, true);
  assert.equal(quotas[5].direct, 2);
  assert.equal(quotas[5].wildcard, 1);
  assert.equal(quotas[5].pot, 'Pot 1');

  // #7-#10 -> 1 Direct + 0 Wildcard
  assert.equal(quotas[6].direct, 1);
  assert.equal(quotas[6].wildcard, 0);
  assert.equal(quotas[6].pot, 'Pot 3');

  // #11+ -> 0 Direct (Wildcard only)
  assert.equal(quotas[10].direct, 0);
});

test('buildRegionalArchiveBracket produces deterministic SF1, SF2, and GF matching recorded result', () => {
  const entry: ArchivedRegionalTournament = {
    id: 'test-cup-1',
    year: 2,
    splitLabel: 'Musim 2',
    name: 'Challenger Cup S2',
    tier: 'B',
    region: 'SG',
    championId: 'flash_sg',
    championLogoId: 'flash_sg',
    championName: 'Team Flash SG',
    championShortName: 'FL',
    championRegion: 'SG',
    championColor: '#facc15',
    runnerUpId: 'rsg_sg',
    runnerUpLogoId: 'rsg_sg',
    runnerUpName: 'RSG Singapore',
    runnerUpShortName: 'RSG',
    runnerUpRegion: 'SG',
    runnerUpColor: '#3b82f6',
    finalScore: '3 - 1',
  };

  const bracket = buildRegionalArchiveBracket(entry);
  assert.equal(bracket.length, 3);
  assert.equal(bracket[0].stage, 'SF1');
  assert.equal(bracket[1].stage, 'SF2');
  assert.equal(bracket[2].stage, 'GF');
  assert.equal(bracket[2].team1Name, 'Team Flash SG');
  assert.equal(bracket[2].team2Name, 'RSG Singapore');
  assert.equal(bracket[2].score1, 3);
  assert.equal(bracket[2].score2, 1);
  assert.equal(bracket[2].winner, 1);
});
