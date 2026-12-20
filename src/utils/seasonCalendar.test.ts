import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractExtraIdClubTournamentsForCalendar,
  generateAnnualSeasonCalendar,
  getIndonesianParticipantsFromArchive,
  isExcludedFromExtraCalendar,
  isMscUnlocked,
  isMSeriesUnlocked,
  MSC_UNLOCK_MPL_SEASON,
  MSERIES_UNLOCK_MPL_SEASON,
  TIER_A_REGIONAL_QUALIFIERS,
} from './seasonCalendar';

test('annual calendar stays within 12-15 months, opens Jan-Feb, and includes Club Cup + ASEAN Cup', () => {
  assert.equal(MSC_UNLOCK_MPL_SEASON, 2);
  assert.equal(MSERIES_UNLOCK_MPL_SEASON, 4);
  assert.ok(TIER_A_REGIONAL_QUALIFIERS.length >= 9);

  const seenDurations = new Set<number>();
  for (let year = 0; year < 12; year++) {
    const cal = generateAnnualSeasonCalendar({
      cycleYear: year,
      oddIdSeason: year * 2,
      evenIdSeason: year * 2 + 1,
      phOddSeason: year * 2,
      phEvenSeason: year * 2 + 1,
      myOddSeason: year * 2,
      myEvenSeason: year * 2 + 1,
      mSeriesEdition: year + 1,
    });
    assert.ok(cal.totalMonths >= 12 && cal.totalMonths <= 15, `Year ${year} must be 12-15 months (got ${cal.totalMonths})`);
    seenDurations.add(cal.totalMonths);
    assert.equal(cal.slots[0].id, 'regional_s1');
    assert.equal(cal.slots[0].startMonth, 1);
    assert.equal(cal.slots[0].endMonth, 2);
    assert.ok(cal.slots.some((s) => s.id === 'club_cup' && s.active));
    assert.ok(cal.slots.some((s) => s.id === 'asean_games' && s.active));

    const msc = cal.slots.find((s) => s.id === 'msc')!;
    const mseries = cal.slots.find((s) => s.id === 'mseries')!;
    assert.equal(msc.active, isMscUnlocked(year * 2));
    assert.equal(mseries.active, isMSeriesUnlocked(year * 2 + 1));

    // Deterministic output for identical cycleYear
    const calRepeat = generateAnnualSeasonCalendar({
      cycleYear: year,
      oddIdSeason: year * 2,
      evenIdSeason: year * 2 + 1,
      phOddSeason: year * 2,
      phEvenSeason: year * 2 + 1,
      myOddSeason: year * 2,
      myEvenSeason: year * 2 + 1,
      mSeriesEdition: year + 1,
    });
    assert.equal(calRepeat.totalMonths, cal.totalMonths);
  }
  assert.ok(seenDurations.size >= 2, 'Randomized cycle durations should vary across years');
});

test('MSC unlocks strictly at MPL S2 and M-Series unlocks strictly at MPL S4', () => {
  assert.equal(isMscUnlocked(0), false);
  assert.equal(isMscUnlocked(1), false);
  assert.equal(isMscUnlocked(2), true);
  assert.equal(isMscUnlocked(3), true);

  assert.equal(isMSeriesUnlocked(0), false);
  assert.equal(isMSeriesUnlocked(2), false);
  assert.equal(isMSeriesUnlocked(3), false);
  assert.equal(isMSeriesUnlocked(4), true);
  assert.equal(isMSeriesUnlocked(5), true);
});

test('isExcludedFromExtraCalendar excludes MPL, Club Cup, MSC, and M-Series but allows external club cups', () => {
  assert.equal(isExcludedFromExtraCalendar('MPL Indonesia S0'), true);
  assert.equal(isExcludedFromExtraCalendar('MDL ID S1'), true);
  assert.equal(isExcludedFromExtraCalendar('Piala Presiden MLBB'), true);
  assert.equal(isExcludedFromExtraCalendar('Indonesia National Cup'), true);
  assert.equal(isExcludedFromExtraCalendar('Indonesia Masters Cup'), true);
  assert.equal(isExcludedFromExtraCalendar('Garuda Invitational'), true);
  assert.equal(isExcludedFromExtraCalendar('Custom Event', 'cup-id-S0-Y0'), true);
  assert.equal(isExcludedFromExtraCalendar('MSC 2026'), true);
  assert.equal(isExcludedFromExtraCalendar('M4 World Championship'), true);
  assert.equal(isExcludedFromExtraCalendar('M-Series S1'), true);

  assert.equal(isExcludedFromExtraCalendar('SPS Asia Challenge S0'), false);
  assert.equal(isExcludedFromExtraCalendar('Continental Masters S1'), false);
  assert.equal(isExcludedFromExtraCalendar('SEA Invitational Cup'), false);
});

test('extractExtraIdClubTournamentsForCalendar adds external Indonesian club events to annual calendar', () => {
  const tournaments = [
    {
      id: 'y0:sps:s0',
      year: 0,
      name: 'SPS Asia Challenge S0',
      splitLabel: 'Split 1',
      tier: 'A',
      championName: 'Alter Ego',
      championRegion: 'ID',
      indonesianParticipants: [
        { id: 'ae', shortName: 'AE', name: 'Alter Ego' },
        { id: 'btr', shortName: 'BTR', name: 'Bigetron by Vitality' },
      ],
    },
    {
      // Legacy bracket-only entry with Indonesian team in Split 2
      id: 'y0:sea-inv',
      year: 0,
      name: 'SEA Invitational S1',
      splitLabel: 'Split 2',
      tier: 'A',
      championName: 'Team Liquid PH',
      championRegion: 'PH',
      bracket: [
        {
          team1ShortName: 'ONIC',
          team1Region: 'ID',
          team2ShortName: 'TLPH',
          team2Region: 'PH',
        },
      ],
    },
    {
      // Should be excluded: no Indonesian club
      id: 'y0:cont',
      year: 0,
      name: 'Continental Masters S0',
      splitLabel: 'Split 1',
      tier: 'A',
      championRegion: 'EECA',
      runnerUpRegion: 'MENA',
      participantRegions: ['EECA', 'MENA', 'TR'],
    },
    {
      // Should be excluded: Club Cup
      id: 'cup-id-S0-Y0',
      year: 0,
      name: 'Piala Presiden MLBB',
      splitLabel: 'Split 1',
      tier: 'A',
      championRegion: 'ID',
    },
    {
      // Should be excluded: different year
      id: 'y1:sps:s2',
      year: 1,
      name: 'SPS Asia Challenge S2',
      splitLabel: 'Split 1',
      tier: 'A',
      indonesianParticipants: [{ id: 'rrq', shortName: 'RRQ', name: 'RRQ Hoshi' }],
    },
  ];

  assert.deepEqual(getIndonesianParticipantsFromArchive(tournaments[0]), ['AE', 'BTR']);
  assert.deepEqual(getIndonesianParticipantsFromArchive(tournaments[1]), ['ONIC']);
  assert.deepEqual(getIndonesianParticipantsFromArchive(tournaments[2]), []);

  const extras = extractExtraIdClubTournamentsForCalendar({
    cycleYear: 0,
    oddIdSeason: 0,
    evenIdSeason: 1,
    tournaments,
  });

  assert.equal(extras.length, 2);
  assert.equal(extras[0].name, 'SPS Asia Challenge S0');
  assert.equal(extras[0].half, 's1');
  assert.equal(extras[0].shortTitle, 'SPS Asia S0');
  assert.deepEqual(extras[0].clubShortNames, ['AE', 'BTR']);

  assert.equal(extras[1].name, 'SEA Invitational S1');
  assert.equal(extras[1].half, 's2');
  assert.deepEqual(extras[1].clubShortNames, ['ONIC']);

  const cal = generateAnnualSeasonCalendar({
    cycleYear: 0,
    oddIdSeason: 0,
    evenIdSeason: 1,
    phOddSeason: 0,
    phEvenSeason: 1,
    myOddSeason: 0,
    myEvenSeason: 1,
    mSeriesEdition: 1,
    extraIdTournaments: extras,
  });

  assert.equal(cal.slots[0].id, 'regional_s1');
  const spsSlot = cal.slots.find((s) => s.extraTournamentName === 'SPS Asia Challenge S0');
  const invSlot = cal.slots.find((s) => s.extraTournamentName === 'SEA Invitational S1');
  assert.ok(spsSlot && spsSlot.isExtra);
  assert.ok(invSlot && invSlot.isExtra);
  assert.ok(spsSlot.startMonth >= 1 && spsSlot.endMonth <= cal.totalMonths);
  assert.ok(invSlot.startMonth >= 1 && invSlot.endMonth <= cal.totalMonths);
  assert.ok(cal.totalMonths >= 12 && cal.totalMonths <= 15);
  assert.equal(cal.slots.findIndex((s) => s.id === spsSlot.id) < cal.slots.findIndex((s) => s.id === 'msc'), true);
  assert.equal(cal.slots.findIndex((s) => s.id === invSlot.id) > cal.slots.findIndex((s) => s.id === 'regional_s2'), true);
  assert.equal(cal.slots.findIndex((s) => s.id === invSlot.id) < cal.slots.findIndex((s) => s.id === 'mseries'), true);
});
