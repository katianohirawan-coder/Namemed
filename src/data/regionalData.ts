import { TEAMS } from './initialData';
import type { Team, TeamId } from '../types/mpl';

/**
 * 8 Authentic MPL Philippines Season 18 Franchise Teams (Double Round Robin Bo3 = 56 matches, Top 6 Playoffs)
 * Power ratings calibrated with anti-"liga tani" variance so top contenders lead realistically
 * while mid/bottom teams regularly take games and upset series.
 */
export const MPL_PH_TEAMS: Team[] = [
  { id: 'rora_ph', name: 'Aurora Gaming PH', shortName: 'RORA', color: '#38bdf8', power: 88 },
  { id: 'flcn_ph', name: 'Team Falcons PH', shortName: 'FLCN', color: '#10b981', power: 86 },
  { id: 'tlph', name: 'Team Liquid PH', shortName: 'TLPH', color: '#60a5fa', power: 86 },
  { id: 'onph', name: 'ONIC Philippines', shortName: 'ONPH', color: '#facc15', power: 84 },
  { id: 'omg', name: 'Omega Esports', shortName: 'OMG', color: '#22c55e', power: 78 },
  { id: 'tnc', name: 'TNC Pro Team', shortName: 'TNC', color: '#f97316', power: 76 },
  { id: 'bren', name: 'AP.Bren', shortName: 'BREN', color: '#f59e0b', power: 74 },
  { id: 'tm_ph', name: 'Twisted Minds PH', shortName: 'TMPH', color: '#eab308', power: 72 },
];

/**
 * 8 Authentic MPL Malaysia Season 18 Franchise Partner Teams (Double Round Robin Bo3 = 56 matches, Top 6 Playoffs)
 * Matches Liquipedia MPL MY S18 partnership roster: SRG, Team Rey, Team Vamos, Bigetron MY by VIT,
 * Invictus Gaming, Team Flash, AC Esports, and RRQ Tora.
 */
export const MPL_MY_TEAMS: Team[] = [
  { id: 'srg', name: 'Selangor Red Giants', shortName: 'SRG', color: '#ef4444', power: 88 },
  { id: 'rey', name: 'Team Rey', shortName: 'TR', color: '#3b82f6', power: 85 },
  { id: 'vms', name: 'Team Vamos', shortName: 'VMS', color: '#f43f5e', power: 84 },
  { id: 'btrm', name: 'Bigetron MY by VIT', shortName: 'BTRM', color: '#dc2626', power: 81 },
  { id: 'ig', name: 'Invictus Gaming', shortName: 'iG', color: '#e5e7eb', power: 78 },
  { id: 'fl_my', name: 'Team Flash', shortName: 'FL', color: '#facc15', power: 76 },
  { id: 'ac', name: 'AC Esports', shortName: 'AC', color: '#38bdf8', power: 74 },
  { id: 'rrqt', name: 'RRQ Tora', shortName: 'RRQT', color: '#f59e0b', power: 73 },
];

export const MAX_LEAGUE_TEAMS = 14;

/**
 * Expansion candidate pools for dynamic league growth across seasons (ID, PH, MY).
 * Teams are added organically when an expansion roll succeeds on a new season start.
 */
export const EXPANSION_CANDIDATES: Record<'ID' | 'PH' | 'MY', Team[]> = {
  ID: [
    { id: 'rbl_id', name: 'Rebellion Esports', shortName: 'RBL', color: '#38bdf8', power: 78 },
    { id: 'aura_id', name: 'Aura Fire', shortName: 'AURA', color: '#f97316', power: 80 },
    { id: 'kag_id', name: 'Kagendra', shortName: 'KG', color: '#a855f7', power: 76 },
    { id: 'lvr_id', name: 'Louvre Esports', shortName: 'LVR', color: '#f59e0b', power: 77 },
    { id: 'aw_id', name: 'Aerowolf Pro', shortName: 'AW', color: '#94a3b8', power: 75 },
    { id: 'nxl_id', name: 'Team NXL', shortName: 'NXL', color: '#facc15', power: 74 },
  ],
  PH: [
    { id: 'blck_ph', name: 'Blacklist Int.', shortName: 'BLCK', color: '#e5e7eb', power: 83 },
    { id: 'rsg_ph', name: 'RSG Philippines', shortName: 'RSG', color: '#38bdf8', power: 80 },
    { id: 'echo_ph', name: 'Team ECHO', shortName: 'ECHO', color: '#a855f7', power: 82 },
    { id: 'exe_ph', name: 'Execration', shortName: 'EXE', color: '#f43f5e', power: 79 },
    { id: 'min_ph', name: 'Minana EVOS', shortName: 'MIN', color: '#60a5fa', power: 76 },
    { id: 'lzy_ph', name: 'Lazy Esports', shortName: 'LZY', color: '#fbbf24', power: 74 },
  ],
  MY: [
    { id: 'hb_my', name: 'HomeBois', shortName: 'HB', color: '#facc15', power: 83 },
    { id: 'tdk_my', name: 'Todak', shortName: 'TDK', color: '#3b82f6', power: 81 },
    { id: 'rsg_my', name: 'RSG Malaysia', shortName: 'RSGM', color: '#38bdf8', power: 79 },
    { id: 'cg_my', name: 'CG Esports', shortName: 'CG', color: '#22c55e', power: 77 },
    { id: 'smg_my', name: 'Team SMG', shortName: 'SMG', color: '#a855f7', power: 78 },
    { id: 'mv_my', name: 'Monster Vicious', shortName: 'MV', color: '#f43f5e', power: 75 },
  ],
};

export const ALL_EXPANSION_TEAMS: Team[] = [
  ...EXPANSION_CANDIDATES.ID,
  ...EXPANSION_CANDIDATES.PH,
  ...EXPANSION_CANDIDATES.MY,
];

export const ALL_TEAMS_MAP: Record<TeamId, Team> = [
  ...TEAMS,
  ...MPL_PH_TEAMS,
  ...MPL_MY_TEAMS,
  ...ALL_EXPANSION_TEAMS,
].reduce(
  (acc, team) => {
    acc[team.id] = team;
    return acc;
  },
  {} as Record<TeamId, Team>
);
