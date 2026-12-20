import { ALL_TEAMS_MAP } from '../data/regionalData';
import { CountryFlagSvg, hasCountryFlagSvg } from './CountryFlagSvg';
import type { IntlTeam } from '../types/international';
import type { TeamId } from '../types/mpl';

interface TeamLogoProps {
  teamId: TeamId;
  size?: number;
  className?: string;
}

const PNG_TEAM_ASSET: Record<string, string> = {
  // MPL ID Official PNGs
  ae: '/assets/teams/ae.png',
  btr: '/assets/teams/btr.png',
  dewa: '/assets/teams/dewa.png',
  evos: '/assets/teams/evos.png',
  geek: '/assets/teams/geek.png',
  navi: '/assets/teams/navi.png',
  onic: '/assets/teams/onic.png',
  rrq: '/assets/teams/rrq.png',
  tlid: '/assets/teams/tlid.png',
  // MPL PH S18 Official PNGs
  rora_ph: '/assets/teams/aur.png',
  flcn_ph: '/assets/teams/flcn.png',
  tlph: '/assets/teams/tlid.png',
  onph: '/assets/teams/onic.png',
  omg: '/assets/teams/omg.png',
  tnc: '/assets/teams/tnc.png',
  bren: '/assets/teams/bren.png',
  tm_ph: '/assets/teams/tm.png',
  // MPL MY S18 Official PNGs
  srg: '/assets/teams/srg.png',
  rey: '/assets/teams/rey.png',
  vms: '/assets/teams/vms.png',
  btrm: '/assets/teams/btr.png',
  ig: '/assets/teams/ig.png',
  fl_my: '/assets/teams/fl_my.png',
  ac: '/assets/teams/ac.png',
  rrqt: '/assets/teams/rrq.png',
  // Expansion League Franchises
  rbl_id: '/assets/teams/rbl.png',
  aura_id: '/assets/teams/aura.png',
  lvr_id: '/assets/teams/lvr.png',
  aw_id: '/assets/teams/aw.png',
  nxl_id: '/assets/teams/nxl.png',
  blck_ph: '/assets/teams/blck.png',
  rsg_ph: '/assets/teams/rsg.png',
  echo_ph: '/assets/teams/echo.png',
  exe_ph: '/assets/teams/exe.png',
  hb_my: '/assets/teams/hb.png',
  tdk_my: '/assets/teams/tdk.png',
  rsg_my: '/assets/teams/rsg.png',
  cg_my: '/assets/teams/cg.png',
  // MSC & M-Series International Official PNGs
  ts: '/assets/teams/ts.png',
  aur_tr: '/assets/teams/aur.png',
  flcn: '/assets/teams/flcn.png',
  tm: '/assets/teams/tm.png',
  cfu: '/assets/teams/cfu.png',
  yg: '/assets/teams/yg.png',
  ms: '/assets/teams/ms.png',
  nip: '/assets/teams/nip.png',
  dfyg: '/assets/teams/dfyg.png',
  vamp: '/assets/teams/vamp.png',
  a77: '/assets/teams/a77.png',
  pro: '/assets/teams/pro.png',
  rrqa: '/assets/teams/rrqa.png',
  evil: '/assets/teams/evil.png',
  tz: '/assets/teams/tz.png',
  bs: '/assets/teams/bs.png',
  bg: '/assets/teams/bg.png',
  vp: '/assets/teams/vp.png',
  cor: '/assets/teams/cor.png',
  ul: '/assets/teams/ul.png',
  gk: '/assets/teams/gk.png',
  ignt: '/assets/teams/ignt.png',
  e7: '/assets/teams/e7.png',
  mgl: '/assets/teams/mgl.png',
  // Historical / Varied International Official PNGs
  hb: '/assets/teams/hb.png',
  cg: '/assets/teams/cg.png',
  blck: '/assets/teams/blck.png',
  echo: '/assets/teams/echo.png',
  rsg: '/assets/teams/rsg.png',
  rsg_sg: '/assets/teams/rsg.png',
  exe: '/assets/teams/exe.png',
  bg_mm: '/assets/teams/bg_mm.png',
  sys: '/assets/teams/sys.png',
  ff: '/assets/teams/ff.png',
  dv: '/assets/teams/dv.png',
  flc_mm: '/assets/teams/flc_mm.png',
  burn: '/assets/teams/burn.png',
  btk: '/assets/teams/btk.png',
  rbl: '/assets/teams/rbl.png',
  aura: '/assets/teams/aura.png',
  lvr: '/assets/teams/lvr.png',
  aw: '/assets/teams/aw.png',
  tdk: '/assets/teams/tdk.png',
  saints: '/assets/teams/saints.png',
  nxl: '/assets/teams/nxl.png',
  fnatic_onph: '/assets/teams/fnatic_onph.png',
  bren_old: '/assets/teams/bren_old.png',
  kbg: '/assets/teams/kbg.png',
  xyg: '/assets/teams/xyg.png',
  cyber: '/assets/teams/cyber.png',
  a7: '/assets/teams/a7.png',
  triple: '/assets/teams/triple.png',
  tmax: '/assets/teams/tmax.png',
  zeta: '/assets/teams/zeta.png',
  insilio: '/assets/teams/insilio.png',
};

function FontaineCustomEmblem({ size, className = '' }: { size: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fnt-shield" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284c7" />
          <stop offset="55%" stopColor="#0c4a6e" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="fnt-crown" x1="9" y1="7" x2="23" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="50%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.2L27.5 7.5V16.2C27.5 22.8 22.4 27.8 16 30C9.6 27.8 4.5 22.8 4.5 16.2V7.5L16 2.2Z"
        fill="url(#fnt-shield)"
        stroke="#7dd3fc"
        strokeWidth="1.5"
      />
      <path d="M16 6.2L18.2 10.5L16 12.8L13.8 10.5L16 6.2Z" fill="#e0f2fe" />
      <path
        d="M9.2 12.2C11.8 11.4 13.8 12.9 14.5 14.8H17.5C18.2 12.9 20.2 11.4 22.8 12.2C21.5 15.2 19.6 16.8 17.6 17.2V24.8L16 26.2L14.4 24.8V17.2C12.4 16.8 10.5 15.2 9.2 12.2Z"
        fill="url(#fnt-crown)"
      />
      <path d="M11.2 19.6H20.8" stroke="#bae6fd" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function TeamLogo({ teamId, size = 22, className = '' }: TeamLogoProps) {
  const pngSrc = PNG_TEAM_ASSET[teamId];
  if (pngSrc) {
    return (
      <img
        src={pngSrc}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`shrink-0 object-contain ${className}`}
        draggable={false}
      />
    );
  }

  if (teamId === 'fnt') {
    return <FontaineCustomEmblem size={size} className={className} />;
  }

  const knownTeam = ALL_TEAMS_MAP[teamId];
  return (
    <ShieldCrest
      bg="#1b1f27"
      stroke={knownTeam?.color ?? '#9ca3af'}
      label={(knownTeam?.shortName ?? teamId.toUpperCase()).slice(0, 4)}
      size={size}
    />
  );
}

/**
 * Resolves MPL ID, regional, international, and historical team names to official Liquipedia PNG IDs.
 */
export function resolveHistoricalTeamId(teamName: string): TeamId | null {
  const n = teamName.toLowerCase();
  if (n.includes('liquid ph') || n.includes('liquid echo')) return 'tlph';
  if (n.includes('fnatic onic ph')) return 'fnatic_onph';
  if (n.includes('onic ph')) return 'onph';
  if (n.includes('liquid')) return 'tlid';
  if (n.includes('navi') || n.includes('natus vincere')) return 'navi';
  if (n.includes('alter ego')) return 'ae';
  if (n.includes('bigetron my')) return 'btrm';
  if (n.includes('bigetron') || n.includes('btr') || n.includes('team vitality')) return 'btr';
  if (n.includes('minana evos')) return 'min_ph';
  if (n.includes('evos')) return 'evos';
  if (n.includes('onic')) return 'onic';
  if (n.includes('dewa')) return 'dewa';
  if (n.includes('rrq akira')) return 'rrqa';
  if (n.includes('rrq tora')) return 'rrqt';
  if (n.includes('rrq')) return 'rrq';
  if (n.includes('geekay')) return 'gk';
  if (n.includes('geek')) return 'geek';
  if (n.includes('fontaine')) return 'fnt';
  if (n.includes('aura')) return 'aura';
  if (n.includes('rebellion')) return 'rbl';
  if (n.includes('louvre')) return 'lvr';
  if (n.includes('aerowolf')) return 'aw';
  if (n.includes('todak')) return 'tdk';
  if (n.includes('saints')) return 'saints';
  if (n.includes('nxl')) return 'nxl';
  // Regional & International Teams
  if (n.includes('selangor') || n.includes('srg')) return 'srg';
  if (n.includes('team rey')) return 'rey';
  if (n.includes('vamos')) return 'vms';
  if (n.includes('invictus')) return 'ig';
  if (n.includes('nip flash') || n.includes('nip')) return 'nip';
  if (n.includes('team flash')) return 'fl_my';
  if (n.includes('ac esports')) return 'ac';
  if (n.includes('aurora gaming ph') || n.includes('aurora gaming')) return 'rora_ph';
  if (n.includes('falcons ph')) return 'flcn_ph';
  if (n.includes('team falcons') || n.includes('falcons ap.bren')) return 'flcn';
  if (n.includes('falcon esports')) return 'flc_mm';
  if (n.includes('ap.bren')) return 'bren';
  if (n.includes('bren esports') || n === 'bren') return 'bren_old';
  if (n.includes('omega')) return 'omg';
  if (n.includes('tnc')) return 'tnc';
  if (n.includes('twisted minds')) return 'tm';
  if (n.includes('team spirit')) return 'ts';
  if (n.includes('cyberhero')) return 'cyber';
  if (n.includes('insilio')) return 'insilio';
  if (n.includes('yangon')) return 'yg';
  if (n.includes('cfu')) return 'cfu';
  if (n.includes('team max')) return 'tmax';
  if (n.includes('mythic seal')) return 'ms';
  if (n.includes('dfyg')) return 'dfyg';
  if (n.includes('keepbest')) return 'kbg';
  if (n.includes('xianyou')) return 'xyg';
  if (n.includes('vampire')) return 'vamp';
  if (n.includes('area 77')) return 'a77';
  if (n.includes('pro esports')) return 'pro';
  if (n.includes('evil')) return 'evil';
  if (n.includes('team zone')) return 'tz';
  if (n.includes('black sentence')) return 'bs';
  if (n.includes('alpha7')) return 'a7';
  if (n.includes('boostgate')) return 'bg';
  if (n.includes('virtus.pro')) return 'vp';
  if (n.includes('corinthians')) return 'cor';
  if (n.includes('ultra legends')) return 'ul';
  if (n.includes('triple')) return 'triple';
  if (n.includes('ignite')) return 'ignt';
  if (n.includes('entity7')) return 'e7';
  if (n.includes('mongolz')) return 'mgl';
  if (n.includes('zeta')) return 'zeta';
  // Legacy / Historical World & Regional Orgs
  if (n.includes('homebois')) return 'hb';
  if (n.includes('cg esports') || n === 'cg' || n.includes('/ cg /')) return 'cg';
  if (n.includes('blacklist')) return 'blck';
  if (n.includes('echo')) return 'echo';
  if (n.includes('rsg')) return 'rsg';
  if (n.includes('execration')) return 'exe';
  if (n.includes('burmese')) return 'bg_mm';
  if (n.includes('see you soon')) return 'sys';
  if (n.includes('fire flux')) return 'ff';
  if (n.includes('deus vult')) return 'dv';
  if (n.includes('burn x flash') || n.includes('burn')) return 'burn';
  if (n.includes('btk')) return 'btk';
  return null;
}

const LEGACY_BADGE_MAP: { match: string; bg: string; stroke: string; label: string }[] = [
  { match: 'kagendra', bg: '#2e1065', stroke: '#a855f7', label: 'KG' },
  { match: 'minana', bg: '#172554', stroke: '#60a5fa', label: 'MIN' },
  { match: 'lazy', bg: '#422006', stroke: '#fbbf24', label: 'LZY' },
  { match: 'smg', bg: '#2e1065', stroke: '#a855f7', label: 'SMG' },
  { match: 'monster vicious', bg: '#4c0519', stroke: '#f43f5e', label: 'MV' },
  { match: 'todak', bg: '#172554', stroke: '#3b82f6', label: 'TDK' },
  { match: 'aura', bg: '#7c2d12', stroke: '#f97316', label: 'A' },
  { match: 'rebellion', bg: '#1e1b4b', stroke: '#38bdf8', label: 'RBL' },
  { match: 'nxl', bg: '#18181b', stroke: '#facc15', label: 'NXL' },
  { match: 'louvre', bg: '#3f1d0b', stroke: '#f59e0b', label: 'LVR' },
  { match: 'aerowolf', bg: '#1e293b', stroke: '#94a3b8', label: 'AW' },
  { match: 'saints', bg: '#27272a', stroke: '#e4e4e7', label: 'SI' },
  { match: 'sfi', bg: '#1e293b', stroke: '#38bdf8', label: 'SFI' },
  { match: 'elite 8', bg: '#312e81', stroke: '#a5b4fc', label: 'E8' },
  { match: 'rev indo', bg: '#3f1d1d', stroke: '#f87171', label: 'REV' },
  { match: 'pandora', bg: '#3b0764', stroke: '#c084fc', label: 'PND' },
  { match: 'domino', bg: '#1e3a8a', stroke: '#f87171', label: 'DH' },
  { match: 'boom', bg: '#18181b', stroke: '#ef4444', label: 'BM' },
  { match: 'capcorn', bg: '#14532d', stroke: '#4ade80', label: 'CC' },
  { match: 'prime', bg: '#1c1917', stroke: '#fbbf24', label: 'TP' },
  { match: 'star8', bg: '#172554', stroke: '#60a5fa', label: 'S8' },
  { match: 'idns', bg: '#1e1b4b', stroke: '#38bdf8', label: 'IDN' },
  { match: 'aether', bg: '#172554', stroke: '#93c5fd', label: 'AE' },
  { match: 'sunsparks', bg: '#422006', stroke: '#fbbf24', label: 'SUN' },
];

function ShieldCrest({
  bg,
  stroke,
  label,
  size,
}: {
  bg: string;
  stroke: string;
  label: string;
  size: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M16 3L27 7.5V16.5C27 22.8 22.2 27.6 16 29.5C9.8 27.6 5 22.8 5 16.5V7.5L16 3Z"
        fill={bg}
        stroke={stroke}
        strokeWidth="1.8"
      />
      <text
        x="16"
        y="19"
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={label.length >= 4 ? '6.6' : label.length >= 3 ? '8' : '10'}
        fontWeight="700"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {label}
      </text>
    </svg>
  );
}

export function CountryFlagBadge({
  code,
  size = 18,
}: {
  code: string;
  size?: number;
}) {
  const upper = code.toUpperCase();
  if (hasCountryFlagSvg(upper)) {
    return <CountryFlagSvg code={upper} size={size} title={upper} />;
  }
  return (
    <ShieldCrest
      bg="#1b1f27"
      stroke="#64748b"
      label={upper.slice(0, 3)}
      size={size}
    />
  );
}

export function IntlTeamBadge({ team, size = 18 }: { team: IntlTeam; size?: number }) {
  // Show real cross-platform SVG country flag for Nations Cup / national teams
  if (
    team.id.startsWith('nation_') ||
    team.id.startsWith('nat_') ||
    ('flagCode' in team && typeof (team as { flagCode?: string }).flagCode === 'string')
  ) {
    const code =
      ('countryCode' in team && typeof (team as { countryCode?: string }).countryCode === 'string'
        ? (team as { countryCode: string }).countryCode
        : team.shortName) || team.region;
    return <CountryFlagBadge code={code} size={size} />;
  }
  if (team.id.startsWith('tbd_') || team.region === 'TBD' || team.region === 'WC') {
    return (
      <ShieldCrest
        bg="#1b1f27"
        stroke={team.color}
        label={team.shortName.slice(0, 4)}
        size={size}
      />
    );
  }
  if (team.mplTeamId) {
    return <TeamLogo teamId={team.mplTeamId} size={size} />;
  }
  if (PNG_TEAM_ASSET[team.id]) {
    return <TeamLogo teamId={team.id} size={size} />;
  }
  const mapped = resolveHistoricalTeamId(team.name);
  if (mapped && !team.name.includes('Wakil')) {
    return <TeamLogo teamId={mapped} size={size} />;
  }
  return (
    <ShieldCrest
      bg="#1b1f27"
      stroke={team.color}
      label={team.shortName.slice(0, 4)}
      size={size}
    />
  );
}

export function HistoricalTeamLogo({
  teamName,
  size = 20,
}: {
  teamName: string;
  size?: number;
}) {
  const mapped = resolveHistoricalTeamId(teamName);
  if (mapped) {
    return <TeamLogo teamId={mapped} size={size} />;
  }

  const lower = teamName.toLowerCase();
  const legacy = LEGACY_BADGE_MAP.find((item) => lower.includes(item.match)) ?? {
    bg: '#27272a',
    stroke: '#9ca3af',
    label: teamName.slice(0, 3).toUpperCase(),
  };

  return <ShieldCrest bg={legacy.bg} stroke={legacy.stroke} label={legacy.label} size={size} />;
}
