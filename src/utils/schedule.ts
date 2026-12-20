import { makePairKey, TEAMS } from '../data/initialData';
import type {
  PairMatchup,
  ScheduledMatchLeg,
  TeamId,
  WeekScheduleGroup,
} from '../types/mpl';

function shuffleArray<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface ScheduleMeta {
  meetings: 1 | 2;
  leg1Week: number;
  leg2Week: number;
  leg1Round: number;
  leg2Round: number;
  leg1Day: 1 | 2 | 3;
  leg2Day: 1 | 2 | 3;
  leg1Order: number;
  leg2Order: number;
}

/**
 * Leagues with more than 9 teams (> 9) use Single Round Robin (1x meeting)
 * so the regular season stays compact without too many weeks.
 */
export function getMeetingsPerPair(teamCount: number): 1 | 2 {
  return teamCount > 9 ? 1 : 2;
}

export function getExpectedWeekCount(teamCount: number): number {
  const meetings = getMeetingsPerPair(teamCount);
  const totalMatches =
    meetings === 1 ? (teamCount * (teamCount - 1)) / 2 : teamCount * (teamCount - 1);
  return Math.max(1, Math.ceil(totalMatches / 8));
}

interface RawMatchSlot {
  pairKey: string;
  leg: 'leg1' | 'leg2';
  teamA: TeamId;
  teamB: TeamId;
  roundIdx: number;
}

interface DayTarget {
  week: number;
  day: 1 | 2 | 3;
  count: number;
}

/**
 * Builds week/day slot capacities strictly matching:
 * - Full weeks: Day 1 = 2 matches, Day 2 = 3 matches, Day 3 = 3 matches (8 matches/week)
 * - 8 teams (Double RR = 56 matches): Weeks 1–7 exact
 * - 9 teams (Double RR = 72 matches): Weeks 1–9 exact
 * - 10 teams (Single RR = 45 matches): Weeks 1–5 (8/wk) + Week 6 (Day 1: 2, Day 2: 3)
 * - 11–14 teams (Single RR = 55..91 matches): Weeks 1–7..12 compact
 */
function buildDayTargets(totalMatches: number): DayTarget[] {
  const targets: DayTarget[] = [];
  let remaining = totalMatches;
  let week = 1;
  const pattern: readonly (readonly [1 | 2 | 3, number])[] = [
    [1, 2],
    [2, 3],
    [3, 3],
  ];

  while (remaining > 0) {
    for (const [day, cap] of pattern) {
      if (remaining <= 0) break;
      const take = Math.min(cap, remaining);
      targets.push({ week, day, count: take });
      remaining -= take;
    }
    week++;
  }

  return targets;
}

/**
 * Recursively selects `needed` mutually disjoint matches (no team appears twice on the same day)
 * from the sorted candidate pool.
 */
function pickDisjointMatches(
  candidates: RawMatchSlot[],
  needed: number,
  startIdx: number,
  usedTeams: Set<TeamId>,
  chosen: RawMatchSlot[]
): RawMatchSlot[] | null {
  if (chosen.length === needed) return [...chosen];
  if (candidates.length - startIdx < needed - chosen.length) return null;

  for (let i = startIdx; i < candidates.length; i++) {
    const m = candidates[i];
    if (usedTeams.has(m.teamA) || usedTeams.has(m.teamB)) continue;
    usedTeams.add(m.teamA);
    usedTeams.add(m.teamB);
    chosen.push(m);
    const res = pickDisjointMatches(candidates, needed, i + 1, usedTeams, chosen);
    if (res) return res;
    chosen.pop();
    usedTeams.delete(m.teamA);
    usedTeams.delete(m.teamB);
  }
  return null;
}

function packIntoDayTargets(
  matches: RawMatchSlot[],
  targets: DayTarget[],
  enforceLegOrder: boolean,
  rng: () => number
): Map<string, { week: number; day: 1 | 2 | 3; order: number }> | null {
  const remaining = [...matches];
  const assigned = new Map<string, { week: number; day: 1 | 2 | 3; order: number }>();
  const weekTeamCounts = new Map<number, Map<TeamId, number>>();
  const leg1SlotIndex = new Map<string, number>();

  for (let slotIdx = 0; slotIdx < targets.length; slotIdx++) {
    const target = targets[slotIdx];
    if (!weekTeamCounts.has(target.week)) {
      weekTeamCounts.set(target.week, new Map());
    }
    const weekMap = weekTeamCounts.get(target.week)!;

    const eligible = remaining.filter((m) => {
      if (enforceLegOrder && m.leg === 'leg2') {
        const l1 = leg1SlotIndex.get(m.pairKey);
        if (l1 === undefined || l1 >= slotIdx) return false;
      }
      return true;
    });

    const ranked = [...eligible]
      .map((m) => {
        const wA = weekMap.get(m.teamA) ?? 0;
        const wB = weekMap.get(m.teamB) ?? 0;
        const over2Penalty = (wA >= 2 ? 100 : 0) + (wB >= 2 ? 100 : 0);
        const weekLoad = wA + wB;
        const score = m.roundIdx * 10 + over2Penalty + weekLoad * 2 + rng() * 0.5;
        return { m, score };
      })
      .sort((a, b) => a.score - b.score)
      .map((x) => x.m);

    const strictWeekly = ranked.filter(
      (m) => (weekMap.get(m.teamA) ?? 0) < 2 && (weekMap.get(m.teamB) ?? 0) < 2
    );

    const picked =
      pickDisjointMatches(strictWeekly, target.count, 0, new Set(), []) ??
      pickDisjointMatches(ranked, target.count, 0, new Set(), []);

    if (!picked) return null;

    picked.forEach((m, order) => {
      const id = `${m.pairKey}:${m.leg}`;
      assigned.set(id, { week: target.week, day: target.day, order });
      if (m.leg === 'leg1') {
        leg1SlotIndex.set(m.pairKey, slotIdx);
      }
      weekMap.set(m.teamA, (weekMap.get(m.teamA) ?? 0) + 1);
      weekMap.set(m.teamB, (weekMap.get(m.teamB) ?? 0) + 1);

      const remIdx = remaining.findIndex(
        (r) => r.pairKey === m.pairKey && r.leg === m.leg
      );
      if (remIdx >= 0) remaining.splice(remIdx, 1);
    });
  }

  return assigned;
}

const BYE_SENTINEL = '__BYE__';

/**
 * Generates a randomized Round Robin schedule for any MPL league (even or odd team count):
 * - <= 9 teams: Double Round Robin (2 meetings per pair)
 * - > 9 teams: Single Round Robin (1 meeting per pair) to keep week count compact
 * Guarantees NO team ever plays twice on the same day.
 */
export function generateRandomizedScheduleMeta(
  teamIds: TeamId[] = TEAMS.map((t) => t.id),
  rng: () => number = Math.random,
  legsPerPair: 1 | 2 = getMeetingsPerPair(teamIds.length)
): Record<string, ScheduleMeta> {
  const n = teamIds.length;
  const paddedLength = n % 2 === 1 ? n + 1 : n;
  const roundsPerLeg = paddedLength - 1;
  const matchesPerRound = paddedLength / 2;
  const pairCount = (n * (n - 1)) / 2;
  const totalMatches = legsPerPair === 1 ? pairCount : pairCount * 2;
  const targets = buildDayTargets(totalMatches);

  for (let attempt = 0; attempt < 80; attempt++) {
    const shuffled = shuffleArray(teamIds, rng);
    const effective = n % 2 === 1 ? [...shuffled, BYE_SENTINEL] : shuffled;
    const fixed = effective[0];
    const rotating = effective.slice(1);

    const leg1Rounds: [TeamId, TeamId][][] = [];
    for (let r = 0; r < roundsPerLeg; r++) {
      const order = [fixed, ...rotating];
      const roundPairs: [TeamId, TeamId][] = [];
      for (let i = 0; i < matchesPerRound; i++) {
        const a = r % 2 === 0 ? order[i] : order[paddedLength - 1 - i];
        const b = r % 2 === 0 ? order[paddedLength - 1 - i] : order[i];
        if (a !== BYE_SENTINEL && b !== BYE_SENTINEL) {
          roundPairs.push([a, b]);
        }
      }
      leg1Rounds.push(roundPairs);
      const last = rotating.pop()!;
      rotating.unshift(last);
    }

    const indices = Array.from({ length: roundsPerLeg }, (_, i) => i);
    const leg1Order = shuffleArray(indices, rng);
    const leg2Order = shuffleArray(indices, rng);
    if (legsPerPair === 2 && roundsPerLeg >= 2 && leg2Order[0] === leg1Order[roundsPerLeg - 1]) {
      [leg2Order[0], leg2Order[1]] = [leg2Order[1], leg2Order[0]];
    }

    const rawMatches: RawMatchSlot[] = [];
    const roundLookup = new Map<string, number>();

    leg1Order.forEach((origRoundIdx, pos) => {
      const rNum = pos + 1;
      leg1Rounds[origRoundIdx].forEach(([a, b]) => {
        const key = makePairKey(a, b);
        const t1 = a < b ? a : b;
        const t2 = a < b ? b : a;
        rawMatches.push({
          pairKey: key,
          leg: 'leg1',
          teamA: t1,
          teamB: t2,
          roundIdx: rNum,
        });
        roundLookup.set(`${key}:leg1`, rNum);
      });
    });

    if (legsPerPair === 2) {
      leg2Order.forEach((origRoundIdx, pos) => {
        const rNum = roundsPerLeg + pos + 1;
        leg1Rounds[origRoundIdx].forEach(([a, b]) => {
          const key = makePairKey(a, b);
          const t1 = a < b ? a : b;
          const t2 = a < b ? b : a;
          rawMatches.push({
            pairKey: key,
            leg: 'leg2',
            teamA: t2,
            teamB: t1,
            roundIdx: rNum,
          });
          roundLookup.set(`${key}:leg2`, rNum);
        });
      });
    }

    const packed = packIntoDayTargets(rawMatches, targets, legsPerPair === 2, rng);
    if (!packed) continue;

    const meta: Record<string, ScheduleMeta> = {};
    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        const a = teamIds[i];
        const b = teamIds[j];
        const key = makePairKey(a, b);
        const s1 = packed.get(`${key}:leg1`)!;
        const s2 = legsPerPair === 2 ? packed.get(`${key}:leg2`) : undefined;
        meta[key] = {
          meetings: legsPerPair,
          leg1Week: s1.week,
          leg1Day: s1.day,
          leg1Order: s1.order,
          leg1Round: roundLookup.get(`${key}:leg1`) ?? s1.week,
          leg2Week: s2 ? s2.week : 0,
          leg2Day: s2 ? s2.day : 1,
          leg2Order: s2 ? s2.order : 0,
          leg2Round: s2 ? roundLookup.get(`${key}:leg2`) ?? s2.week : 0,
        };
      }
    }
    return meta;
  }

  throw new Error(`Unable to pack disjoint schedule for ${n} teams (${legsPerPair} leg)`);
}

export function createRandomizedEmptyMatchups(
  rng: () => number = Math.random,
  teamIds: TeamId[] = TEAMS.map((t) => t.id),
  legsPerPair: 1 | 2 = getMeetingsPerPair(teamIds.length)
): Record<string, PairMatchup> {
  const meta = generateRandomizedScheduleMeta(teamIds, rng, legsPerPair);
  const result: Record<string, PairMatchup> = {};
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      const a = teamIds[i];
      const b = teamIds[j];
      const team1Id = a < b ? a : b;
      const team2Id = a < b ? b : a;
      const key = makePairKey(team1Id, team2Id);
      const m = meta[key];
      result[key] = {
        team1Id,
        team2Id,
        meetings: m.meetings,
        leg1: null,
        leg2: null,
        leg1Week: m.leg1Week,
        leg2Week: m.leg2Week,
        leg1Day: m.leg1Day,
        leg2Day: m.meetings === 2 ? m.leg2Day : undefined,
        leg1Order: m.leg1Order,
        leg2Order: m.meetings === 2 ? m.leg2Order : undefined,
      };
    }
  }
  return result;
}

function inferConsistentMeetings(
  matchups: Record<string, PairMatchup>,
  teamCount: number
): 1 | 2 {
  const values = Object.values(matchups);
  if (values.length === 0) return getMeetingsPerPair(teamCount);
  let seen: 1 | 2 | null = null;
  for (const pair of values) {
    const m: 1 | 2 = pair.meetings ?? (pair.leg2Week === 0 ? 1 : 2);
    if (seen === null) {
      seen = m;
    } else if (seen !== m) {
      return getMeetingsPerPair(teamCount);
    }
  }
  return seen ?? getMeetingsPerPair(teamCount);
}

function deterministicScheduleRng(teamIds: TeamId[], meetings: 1 | 2): () => number {
  let h = 2166136261;
  const seedKey = `${teamIds.join('|')}:${meetings}`;
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function reshuffleMatchupsSchedule(
  current: Record<string, PairMatchup>,
  rng: () => number = Math.random,
  teamIds: TeamId[] = TEAMS.map((t) => t.id)
): Record<string, PairMatchup> {
  const legsPerPair = inferConsistentMeetings(current, teamIds.length);
  const meta = generateRandomizedScheduleMeta(teamIds, rng, legsPerPair);
  const next: Record<string, PairMatchup> = {};
  for (const [key, pair] of Object.entries(current)) {
    const m = meta[key];
    next[key] = {
      ...pair,
      meetings: m ? m.meetings : pair.meetings,
      leg1Week: m ? m.leg1Week : pair.leg1Week,
      leg2Week: m ? m.leg2Week : pair.leg2Week,
      leg1Day: m ? m.leg1Day : pair.leg1Day,
      leg2Day: m ? (m.meetings === 2 ? m.leg2Day : undefined) : pair.leg2Day,
      leg1Order: m ? m.leg1Order : pair.leg1Order,
      leg2Order: m ? (m.meetings === 2 ? m.leg2Order : undefined) : pair.leg2Order,
    };
  }
  return next;
}

/**
 * Verifies whether matchups follow the strict Day 1 (<=2), Day 2 (<=3), Day 3 (<=3),
 * consistent meetings (1x or 2x — preserving rolled Double RR for 10+ team MPL ID),
 * and zero same-team-per-day constraints; if stale/invalid, re-packs deterministically
 * while preserving all played leg scores.
 */
export function ensureScheduleDays(
  matchups: Record<string, PairMatchup>
): Record<string, PairMatchup> {
  const teamIdSet = new Set<TeamId>();
  for (const pair of Object.values(matchups)) {
    teamIdSet.add(pair.team1Id);
    teamIdSet.add(pair.team2Id);
  }
  const teamIds = Array.from(teamIdSet).sort();
  if (teamIds.length < 4) return matchups;

  const expectedMeetings = inferConsistentMeetings(matchups, teamIds.length);
  const dayBuckets = new Map<string, Set<TeamId>>();
  const dayCounts = new Map<string, number>();
  let needsUpgrade = false;

  for (const pair of Object.values(matchups)) {
    const pairMeetings = pair.meetings ?? (pair.leg2Week === 0 ? 1 : 2);
    if (pairMeetings !== expectedMeetings) {
      needsUpgrade = true;
      break;
    }

    const legs: Array<{ week: number; day?: 1 | 2 | 3 }> =
      expectedMeetings === 1
        ? [{ week: pair.leg1Week, day: pair.leg1Day }]
        : [
            { week: pair.leg1Week, day: pair.leg1Day },
            { week: pair.leg2Week, day: pair.leg2Day },
          ];

    for (const item of legs) {
      if (!item.day || item.week <= 0) {
        needsUpgrade = true;
        break;
      }
      const bucketKey = `${item.week}-${item.day}`;
      if (!dayBuckets.has(bucketKey)) dayBuckets.set(bucketKey, new Set());
      const teamsInDay = dayBuckets.get(bucketKey)!;
      if (teamsInDay.has(pair.team1Id) || teamsInDay.has(pair.team2Id)) {
        needsUpgrade = true;
        break;
      }
      teamsInDay.add(pair.team1Id);
      teamsInDay.add(pair.team2Id);

      const cnt = (dayCounts.get(bucketKey) ?? 0) + 1;
      dayCounts.set(bucketKey, cnt);
      const maxCap = item.day === 1 ? 2 : 3;
      if (cnt > maxCap) {
        needsUpgrade = true;
        break;
      }
    }
    if (needsUpgrade) break;
  }

  if (!needsUpgrade) return matchups;

  const freshMeta = generateRandomizedScheduleMeta(
    teamIds,
    deterministicScheduleRng(teamIds, expectedMeetings),
    expectedMeetings
  );
  const upgraded: Record<string, PairMatchup> = {};
  for (const [key, pair] of Object.entries(matchups)) {
    const m = freshMeta[key];
    upgraded[key] = m
      ? {
          ...pair,
          meetings: expectedMeetings,
          leg2: expectedMeetings === 1 ? null : pair.leg2,
          leg1Week: m.leg1Week,
          leg2Week: m.leg2Week,
          leg1Day: m.leg1Day,
          leg2Day: expectedMeetings === 2 ? m.leg2Day : undefined,
          leg1Order: m.leg1Order,
          leg2Order: expectedMeetings === 2 ? m.leg2Order : undefined,
        }
      : { ...pair };
  }
  return upgraded;
}

/**
 * Returns flattened, chronologically ordered match legs sorted by (week, day, order, pairKey).
 * Emits only leg1 when pair.meetings === 1 (Single Round Robin).
 */
export function getOrderedScheduledLegs(
  matchups: Record<string, PairMatchup>
): ScheduledMatchLeg[] {
  const hydrated = ensureScheduleDays(matchups);
  const legs: ScheduledMatchLeg[] = [];

  for (const [pairKey, pair] of Object.entries(hydrated)) {
    const isSingle = pair.meetings === 1 || pair.leg2Week === 0;
    legs.push({
      pairKey,
      leg: 'leg1',
      week: pair.leg1Week,
      day: pair.leg1Day ?? 1,
      order: pair.leg1Order ?? 0,
      leftTeamId: pair.team1Id,
      rightTeamId: pair.team2Id,
      leftGames: pair.leg1 ? pair.leg1.team1Games : null,
      rightGames: pair.leg1 ? pair.leg1.team2Games : null,
    });
    if (!isSingle) {
      legs.push({
        pairKey,
        leg: 'leg2',
        week: pair.leg2Week,
        day: pair.leg2Day ?? 1,
        order: pair.leg2Order ?? 0,
        leftTeamId: pair.team2Id,
        rightTeamId: pair.team1Id,
        leftGames: pair.leg2 ? pair.leg2.team2Games : null,
        rightGames: pair.leg2 ? pair.leg2.team1Games : null,
      });
    }
  }

  legs.sort((a, b) => {
    if (a.week !== b.week) return a.week - b.week;
    if (a.day !== b.day) return a.day - b.day;
    if (a.order !== b.order) return a.order - b.order;
    return a.pairKey.localeCompare(b.pairKey);
  });

  return legs;
}

/**
 * Groups scheduled match legs into Week 1..N -> Day 1..3 matching Liquipedia schedule layout.
 */
export function buildWeekDaySchedule(
  matchups: Record<string, PairMatchup>
): WeekScheduleGroup[] {
  const ordered = getOrderedScheduledLegs(matchups);
  const byWeek = new Map<number, Record<1 | 2 | 3, ScheduledMatchLeg[]>>();

  for (const item of ordered) {
    if (!byWeek.has(item.week)) {
      byWeek.set(item.week, { 1: [], 2: [], 3: [] });
    }
    byWeek.get(item.week)![item.day].push(item);
  }

  return Array.from(byWeek.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([week, daysObj]) => ({
      week,
      days: ([1, 2, 3] as const)
        .filter((d) => daysObj[d].length > 0)
        .map((d) => ({
          day: d,
          matches: daysObj[d],
        })),
    }));
}
