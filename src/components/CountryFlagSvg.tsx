import type { ReactNode } from 'react';

function starPoints(cx: number, cy: number, rOuter: number, rInner: number, spikes = 5, startAngle = -Math.PI / 2): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const angle = startAngle + (i * Math.PI) / spikes;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return pts.join(' ');
}

const FLAG_SVG_MAP: Record<string, ReactNode> = {
  // === ASEAN (9 negara) ===
  ID: (
    <>
      <rect width="24" height="8" fill="#CE1126" />
      <rect y="8" width="24" height="8" fill="#FFFFFF" />
    </>
  ),
  PH: (
    <>
      <rect width="24" height="8" fill="#0038A8" />
      <rect y="8" width="24" height="8" fill="#CE1126" />
      <polygon points="0,0 11,8 0,16" fill="#FFFFFF" />
      <circle cx="3.8" cy="8" r="1.55" fill="#FCD116" />
      <polygon points={starPoints(3.8, 8, 2.7, 1.3, 8)} fill="#FCD116" />
      <polygon points={starPoints(1.6, 2.9, 0.9, 0.4, 5)} fill="#FCD116" />
      <polygon points={starPoints(1.6, 13.1, 0.9, 0.4, 5)} fill="#FCD116" />
      <polygon points={starPoints(8.3, 8, 0.9, 0.4, 5)} fill="#FCD116" />
    </>
  ),
  MY: (
    <>
      <rect width="24" height="16" fill="#FFFFFF" />
      {[0, 2, 4, 6, 8, 10, 12].map((idx) => (
        <rect key={idx} y={(idx * 16) / 14} width="24" height={16 / 14} fill="#CC0001" />
      ))}
      <rect width="12" height={(8 * 16) / 14} fill="#010066" />
      <circle cx="4.8" cy="4.6" r="2.75" fill="#FFCC00" />
      <circle cx="5.7" cy="4.6" r="2.25" fill="#010066" />
      <polygon points={starPoints(8.5, 4.6, 1.85, 0.85, 14)} fill="#FFCC00" />
    </>
  ),
  SG: (
    <>
      <rect width="24" height="8" fill="#EF3340" />
      <rect y="8" width="24" height="8" fill="#FFFFFF" />
      <circle cx="5.1" cy="4" r="2.45" fill="#FFFFFF" />
      <circle cx="6.0" cy="4" r="2.0" fill="#EF3340" />
      <polygon points={starPoints(7.8, 2.4, 0.58, 0.25)} fill="#FFFFFF" />
      <polygon points={starPoints(9.2, 3.5, 0.58, 0.25)} fill="#FFFFFF" />
      <polygon points={starPoints(8.7, 5.2, 0.58, 0.25)} fill="#FFFFFF" />
      <polygon points={starPoints(6.9, 5.2, 0.58, 0.25)} fill="#FFFFFF" />
      <polygon points={starPoints(6.4, 3.5, 0.58, 0.25)} fill="#FFFFFF" />
    </>
  ),
  MM: (
    <>
      <rect width="24" height="5.34" fill="#FECB00" />
      <rect y="5.33" width="24" height="5.34" fill="#34B233" />
      <rect y="10.66" width="24" height="5.34" fill="#EA2839" />
      <polygon points={starPoints(12, 8.3, 4.9, 1.9)} fill="#FFFFFF" />
    </>
  ),
  KH: (
    <>
      <rect width="24" height="4" fill="#032EA1" />
      <rect y="4" width="24" height="8" fill="#E00025" />
      <rect y="12" width="24" height="4" fill="#032EA1" />
      {/* Stylized white Angkor Wat */}
      <rect x="7.5" y="10.4" width="9" height="1.1" fill="#FFFFFF" />
      <rect x="8.2" y="8.8" width="7.6" height="1.7" fill="#FFFFFF" />
      <rect x="8.6" y="7.1" width="1.2" height="2" fill="#FFFFFF" />
      <polygon points="8.6,7.1 9.2,6.0 9.8,7.1" fill="#FFFFFF" />
      <rect x="14.2" y="7.1" width="1.2" height="2" fill="#FFFFFF" />
      <polygon points="14.2,7.1 14.8,6.0 15.4,7.1" fill="#FFFFFF" />
      <rect x="11.1" y="6.2" width="1.8" height="2.8" fill="#FFFFFF" />
      <polygon points="11.1,6.2 12,4.8 12.9,6.2" fill="#FFFFFF" />
    </>
  ),
  TH: (
    <>
      <rect width="24" height="16" fill="#A51931" />
      <rect y="2.67" width="24" height="10.66" fill="#F4F5F8" />
      <rect y="5.33" width="24" height="5.34" fill="#2D2A4A" />
    </>
  ),
  VN: (
    <>
      <rect width="24" height="16" fill="#DA251D" />
      <polygon points={starPoints(12, 8.2, 4.6, 1.8)} fill="#FFFF00" />
    </>
  ),
  LA: (
    <>
      <rect width="24" height="4" fill="#CE1126" />
      <rect y="4" width="24" height="8" fill="#002868" />
      <rect y="12" width="24" height="4" fill="#CE1126" />
      <circle cx="12" cy="8" r="2.9" fill="#FFFFFF" />
    </>
  ),

  // === Asia Lainnya ===
  CN: (
    <>
      <rect width="24" height="16" fill="#DE2910" />
      <polygon points={starPoints(4.5, 4.6, 2.2, 0.85)} fill="#FFDE00" />
      <polygon points={starPoints(8.2, 2.3, 0.75, 0.3)} fill="#FFDE00" />
      <polygon points={starPoints(9.6, 4.0, 0.75, 0.3)} fill="#FFDE00" />
      <polygon points={starPoints(9.5, 6.2, 0.75, 0.3)} fill="#FFDE00" />
      <polygon points={starPoints(8.0, 7.7, 0.75, 0.3)} fill="#FFDE00" />
    </>
  ),
  JP: (
    <>
      <rect width="24" height="16" fill="#FFFFFF" />
      <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
    </>
  ),
  MGL: (
    <>
      <rect width="8" height="16" fill="#C4272F" />
      <rect x="8" width="8" height="16" fill="#015197" />
      <rect x="16" width="8" height="16" fill="#C4272F" />
      <circle cx="4" cy="4.4" r="1.2" fill="#F9CF02" />
      <rect x="2.6" y="6.1" width="2.8" height="5.2" rx="0.4" fill="#F9CF02" />
      <circle cx="4" cy="8.7" r="0.95" fill="#C4272F" />
    </>
  ),
  MN: (
    <>
      <rect width="8" height="16" fill="#C4272F" />
      <rect x="8" width="8" height="16" fill="#015197" />
      <rect x="16" width="8" height="16" fill="#C4272F" />
      <circle cx="4" cy="4.4" r="1.2" fill="#F9CF02" />
      <rect x="2.6" y="6.1" width="2.8" height="5.2" rx="0.4" fill="#F9CF02" />
      <circle cx="4" cy="8.7" r="0.95" fill="#C4272F" />
    </>
  ),
  NP: (
    <>
      <rect width="24" height="16" fill="#18202c" />
      <polygon points="3,1 14,7.5 8.5,7.5 16,15 3,15" fill="#003893" />
      <polygon points="4,2.4 12,7 7,7 13.7,14 4,14" fill="#DC143C" />
      <circle cx="6.8" cy="11.3" r="1.35" fill="#FFFFFF" />
      <circle cx="6.8" cy="5.6" r="1.1" fill="#FFFFFF" />
    </>
  ),
  BD: (
    <>
      <rect width="24" height="16" fill="#006A4E" />
      <circle cx="10.8" cy="8" r="4.8" fill="#F42A41" />
    </>
  ),
  PK: (
    <>
      <rect width="6" height="16" fill="#FFFFFF" />
      <rect x="6" width="18" height="16" fill="#01411C" />
      <circle cx="15" cy="8" r="4" fill="#FFFFFF" />
      <circle cx="16.1" cy="7.2" r="3.4" fill="#01411C" />
      <polygon points={starPoints(17.7, 6.2, 1.35, 0.52)} fill="#FFFFFF" />
    </>
  ),

  // === EMEA / CIS ===
  TR: (
    <>
      <rect width="24" height="16" fill="#E30A17" />
      <circle cx="9.6" cy="8" r="4" fill="#FFFFFF" />
      <circle cx="10.8" cy="8" r="3.2" fill="#E30A17" />
      <polygon points={starPoints(15.2, 8, 1.9, 0.72, 5, -Math.PI)} fill="#FFFFFF" />
    </>
  ),
  RU: (
    <>
      <rect width="24" height="5.34" fill="#FFFFFF" />
      <rect y="5.33" width="24" height="5.34" fill="#0039A6" />
      <rect y="10.66" width="24" height="5.34" fill="#D52B1E" />
    </>
  ),
  KZ: (
    <>
      <rect width="24" height="16" fill="#00AFCA" />
      <rect x="1.6" y="1.5" width="1.6" height="13" fill="#FEC50C" opacity="0.9" />
      <circle cx="13" cy="7.6" r="2.9" fill="#FEC50C" />
      <path d="M8.8,10.9 Q13,13.6 17.2,10.9" stroke="#FEC50C" strokeWidth="1.2" fill="none" />
    </>
  ),
  UZ: (
    <>
      <rect width="24" height="5" fill="#1EB53A" />
      <rect y="11" width="24" height="5" fill="#1EB53A" />
      <rect width="24" height="5" fill="#0099B5" />
      <rect y="5" width="24" height="0.7" fill="#CE1126" />
      <rect y="5.7" width="24" height="4.6" fill="#FFFFFF" />
      <rect y="10.3" width="24" height="0.7" fill="#CE1126" />
      <circle cx="4.2" cy="2.6" r="1.5" fill="#FFFFFF" />
      <circle cx="4.9" cy="2.6" r="1.25" fill="#0099B5" />
      <circle cx="7.4" cy="2.1" r="0.45" fill="#FFFFFF" />
      <circle cx="8.9" cy="2.1" r="0.45" fill="#FFFFFF" />
      <circle cx="8.1" cy="3.5" r="0.45" fill="#FFFFFF" />
    </>
  ),
  UA: (
    <>
      <rect width="24" height="8" fill="#0057B7" />
      <rect y="8" width="24" height="8" fill="#FFD700" />
    </>
  ),
  SA: (
    <>
      <rect width="24" height="16" fill="#165D31" />
      <rect x="5.5" y="5.5" width="13" height="2" rx="0.6" fill="#FFFFFF" opacity="0.92" />
      <rect x="6.5" y="10.1" width="11" height="1.15" rx="0.5" fill="#FFFFFF" />
      <rect x="16" y="9.2" width="1.2" height="2.8" rx="0.4" fill="#FFFFFF" />
    </>
  ),
  AE: (
    <>
      <rect width="24" height="5.34" fill="#00732F" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.66" width="24" height="5.34" fill="#000000" />
      <rect width="6.2" height="16" fill="#FF0000" />
    </>
  ),
  EG: (
    <>
      <rect width="24" height="5.34" fill="#CE1126" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.66" width="24" height="5.34" fill="#000000" />
      <circle cx="12" cy="8" r="1.4" fill="#C09300" />
    </>
  ),
  MA: (
    <>
      <rect width="24" height="16" fill="#C1272D" />
      <polygon
        points={starPoints(12, 8.2, 4.1, 1.65)}
        fill="none"
        stroke="#006233"
        strokeWidth="1.2"
      />
    </>
  ),
  JO: (
    <>
      <rect width="24" height="5.34" fill="#000000" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.66" width="24" height="5.34" fill="#007A3D" />
      <polygon points="0,0 11.5,8 0,16" fill="#CE1126" />
      <polygon points={starPoints(3.7, 8, 1.4, 0.6, 7)} fill="#FFFFFF" />
    </>
  ),
  DE: (
    <>
      <rect width="24" height="5.34" fill="#000000" />
      <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
      <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
    </>
  ),
  FR: (
    <>
      <rect width="8" height="16" fill="#0055A4" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#EF4135" />
    </>
  ),
  GB: (
    <>
      <rect width="24" height="16" fill="#012169" />
      <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="3.2" />
      <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.6" />
      <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.6" />
    </>
  ),

  // === Americas ===
  BR: (
    <>
      <rect width="24" height="16" fill="#009739" />
      <polygon points="12,2.1 21.5,8 12,13.9 2.5,8" fill="#FEDD00" />
      <circle cx="12" cy="8" r="3.1" fill="#012169" />
      <path d="M9.1,7.5 Q12,6.4 14.9,8.3" stroke="#FFFFFF" strokeWidth="0.9" fill="none" />
    </>
  ),
  PE: (
    <>
      <rect width="8" height="16" fill="#D91023" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#D91023" />
    </>
  ),
  AR: (
    <>
      <rect width="24" height="5.34" fill="#74ACDF" />
      <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
      <rect y="10.66" width="24" height="5.34" fill="#74ACDF" />
      <circle cx="12" cy="8" r="1.75" fill="#F6B40E" />
    </>
  ),
  MX: (
    <>
      <rect width="8" height="16" fill="#006847" />
      <rect x="8" width="8" height="16" fill="#FFFFFF" />
      <rect x="16" width="8" height="16" fill="#CE1126" />
      <circle cx="12" cy="8" r="1.5" fill="#8B5E34" />
    </>
  ),
  CL: (
    <>
      <rect width="24" height="8" fill="#FFFFFF" />
      <rect y="8" width="24" height="8" fill="#D52B1E" />
      <rect width="8" height="8" fill="#0039A6" />
      <polygon points={starPoints(4, 4.1, 2.0, 0.78)} fill="#FFFFFF" />
    </>
  ),
  US: (
    <>
      <rect width="24" height="16" fill="#FFFFFF" />
      {[0, 2, 4, 6, 8, 10, 12].map((idx) => (
        <rect key={idx} y={(idx * 16) / 13} width="24" height={16 / 13} fill="#B22234" />
      ))}
      <rect width="10.5" height={(7 * 16) / 13} fill="#3C3B6E" />
      {[1.6, 3.6, 5.6, 7.6, 9.2].map((x) =>
        [1.5, 3.6, 5.7, 7.5].map((y) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.45" fill="#FFFFFF" />
        ))
      )}
    </>
  ),
  CA: (
    <>
      <rect width="6" height="16" fill="#FF0000" />
      <rect x="6" width="12" height="16" fill="#FFFFFF" />
      <rect x="18" width="6" height="16" fill="#FF0000" />
      <polygon points="12,3.6 13.1,6.5 15.2,6.0 14.1,8.3 15.7,9.6 13.2,10.0 12.5,12.5 11.5,12.5 10.8,10.0 8.3,9.6 9.9,8.3 8.8,6.0 10.9,6.5" fill="#FF0000" />
    </>
  ),
};

export const SUPPORTED_COUNTRY_FLAG_CODES: readonly string[] = Object.keys(FLAG_SVG_MAP);

export function hasCountryFlagSvg(code: string): boolean {
  return Boolean(FLAG_SVG_MAP[code.toUpperCase()]);
}

export function CountryFlagSvg({
  code,
  size = 18,
  title,
}: {
  code: string;
  size?: number;
  title?: string;
}) {
  const upper = code.toUpperCase();
  const artwork = FLAG_SVG_MAP[upper];
  if (!artwork) return null;

  const width = Math.max(16, Math.round(size * 1.32));
  const height = Math.max(11, Math.round((width * 2) / 3));

  return (
    <svg
      role="img"
      aria-label={`Bendera ${upper}`}
      viewBox="0 0 24 16"
      width={width}
      height={height}
      data-testid={`flag-svg-${upper}`}
      className="inline-block shrink-0 rounded-[2px] border border-white/20 bg-[#141518] align-middle shadow-sm"
    >
      {title && <title>{title}</title>}
      {artwork}
    </svg>
  );
}
