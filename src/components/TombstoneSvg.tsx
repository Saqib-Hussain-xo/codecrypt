import type { CurseSeverity, MonumentType } from '../engine/types';

interface TombstoneSvgProps {
  monument: MonumentType;
  severity: CurseSeverity;
  exorcised: boolean;
  findingsCount: number;
  selected: boolean;
}

const SEVERITY_COLORS: Record<CurseSeverity, { glow: string; stroke: string; accent: string }> = {
  whispering: { glow: 'rgba(52, 211, 153, 0.25)', stroke: '#34d399', accent: '#6ee7b7' },
  restless: { glow: 'rgba(251, 191, 36, 0.3)', stroke: '#fbbf24', accent: '#fde68a' },
  cursed: { glow: 'rgba(249, 115, 22, 0.35)', stroke: '#f97316', accent: '#fdba74' },
  eldritch: { glow: 'rgba(244, 63, 94, 0.45)', stroke: '#f43f5e', accent: '#fda4af' },
};

export function TombstoneSvg({
  monument,
  severity,
  exorcised,
  findingsCount,
  selected,
}: TombstoneSvgProps) {
  const palette = exorcised
    ? { glow: 'rgba(56, 189, 248, 0.32)', stroke: '#38bdf8', accent: '#bae6fd' }
    : SEVERITY_COLORS[severity];

  const showCracks = !exorcised && findingsCount >= 3;
  const stoneFill = exorcised ? '#1e293b' : '#151924';
  const stoneShade = exorcised ? '#0f172a' : '#0d1018';

  return (
    <svg
      viewBox="0 0 120 130"
      className="w-24 h-28 overflow-visible transition-transform duration-300 group-hover:-translate-y-1.5"
      style={{
        filter: selected
          ? `drop-shadow(0 0 14px ${palette.stroke})`
          : `drop-shadow(0 0 8px ${palette.glow})`,
      }}
      aria-hidden="true"
    >
      {/* Ground mound */}
      <ellipse cx="60" cy="118" rx="44" ry="8" fill="#090b12" stroke={palette.stroke} strokeOpacity="0.35" strokeWidth="1" />

      {monument === 'headstone' && (
        <g>
          <path
            d="M32 115 L32 52 C32 28, 88 28, 88 52 L88 115 Z"
            fill={stoneFill}
            stroke={palette.stroke}
            strokeWidth={selected ? 2.2 : 1.3}
          />
          <path d="M38 115 L38 55 C38 38, 82 38, 82 55 L82 115 Z" fill={stoneShade} opacity="0.55" />
          <text x="60" y="64" textAnchor="middle" fill={palette.accent} fontSize="11" fontFamily="Cinzel, serif" fontWeight="700">
            R.I.P
          </text>
          <line x1="44" y1="74" x2="76" y2="74" stroke={palette.stroke} strokeOpacity="0.4" strokeWidth="1.5" />
          <line x1="48" y1="84" x2="72" y2="84" stroke={palette.stroke} strokeOpacity="0.28" strokeWidth="1.5" />
        </g>
      )}

      {monument === 'cross' && (
        <g>
          <rect x="34" y="102" width="52" height="14" rx="2" fill={stoneFill} stroke={palette.stroke} strokeWidth={selected ? 2.2 : 1.3} />
          <path
            d="M52 102 L52 52 L34 52 L34 38 L52 38 L52 18 L68 18 L68 38 L86 38 L86 52 L68 52 L68 102 Z"
            fill={stoneFill}
            stroke={palette.stroke}
            strokeWidth={selected ? 2.2 : 1.3}
          />
          <circle cx="60" cy="45" r="4" fill={palette.accent} opacity="0.8" />
        </g>
      )}

      {monument === 'obelisk' && (
        <g>
          <rect x="34" y="102" width="52" height="14" rx="2" fill={stoneFill} stroke={palette.stroke} strokeWidth={selected ? 2.2 : 1.3} />
          <polygon
            points="44,102 49,28 60,12 71,28 76,102"
            fill={stoneFill}
            stroke={palette.stroke}
            strokeWidth={selected ? 2.2 : 1.3}
          />
          <polygon points="60,12 71,28 76,102 60,102" fill={stoneShade} opacity="0.5" />
          <circle cx="60" cy="44" r="5" fill="none" stroke={palette.accent} strokeWidth="1.4" />
        </g>
      )}

      {monument === 'mausoleum' && (
        <g>
          <rect x="20" y="104" width="80" height="12" rx="1" fill={stoneFill} stroke={palette.stroke} strokeWidth="1.2" />
          <rect x="26" y="48" width="68" height="56" fill={stoneFill} stroke={palette.stroke} strokeWidth={selected ? 2.2 : 1.4} />
          <polygon points="18,48 60,18 102,48" fill={stoneShade} stroke={palette.stroke} strokeWidth={selected ? 2.2 : 1.4} />
          <path d="M48 104 L48 72 C48 62, 72 62, 72 72 L72 104 Z" fill="#06070c" stroke={palette.stroke} strokeOpacity="0.6" strokeWidth="1.2" />
          <circle cx="60" cy="36" r="4.5" fill={palette.accent} opacity="0.85" />
        </g>
      )}

      {/* Cracks for heavily cursed files */}
      {showCracks && (
        <path
          d="M62 42 L56 54 L63 62 L57 76"
          fill="none"
          stroke={palette.accent}
          strokeOpacity="0.65"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      )}

      {/* Exorcised halo */}
      {exorcised && (
        <ellipse
          cx="60"
          cy="10"
          rx="14"
          ry="3.5"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.6"
          opacity="0.9"
        />
      )}
    </svg>
  );
}
