import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Sparkles, Skull } from 'lucide-react';
import type { Tombstone } from '../engine/types';
import { TombstoneSvg } from './TombstoneSvg';

interface CemeterySceneProps {
  tombstones: Tombstone[];
  selectedId: string | null;
  exorcisedIds: Set<string>;
  showCobwebs: boolean;
  onSelect: (tombstone: Tombstone) => void;
}

interface Point {
  x: number;
  y: number;
}

const SEVERITY_BADGE: Record<Tombstone['severity'], string> = {
  whispering: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  restless: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  cursed: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  eldritch: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export function CemeteryScene({
  tombstones,
  selectedId,
  exorcisedIds,
  showCobwebs,
  onSelect,
}: CemeterySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [positions, setPositions] = useState<Record<string, Point>>({});

  const updatePositions = () => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const next: Record<string, Point> = {};
    cardRefs.current.forEach((el, id) => {
      const r = el.getBoundingClientRect();
      next[id] = {
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height * 0.42,
      };
    });
    setPositions(next);
  };

  useLayoutEffect(() => {
    updatePositions();
  }, [tombstones, showCobwebs]);

  useEffect(() => {
    window.addEventListener('resize', updatePositions);
    return () => window.removeEventListener('resize', updatePositions);
  }, []);

  const activeFocusId = hoveredId ?? selectedId;

  const cobwebEdges: Array<{ from: string; to: string; highlighted: boolean }> = [];
  if (showCobwebs || activeFocusId) {
    const seen = new Set<string>();
    for (const t of tombstones) {
      for (const targetId of t.coupledWith) {
        const key = [t.id, targetId].sort().join('::');
        if (seen.has(key)) continue;
        seen.add(key);
        const highlighted = activeFocusId === t.id || activeFocusId === targetId;
        if (showCobwebs || highlighted) {
          cobwebEdges.push({ from: t.id, to: targetId, highlighted });
        }
      }
    }
  }

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-gradient-to-b from-[#080b14] via-[#0b101d] to-[#07090f] p-6 sm:p-8 min-h-[420px] shadow-2xl"
    >
      {/* Moon & Stars */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-6 right-10 w-16 h-16 rounded-full bg-amber-100/90 shadow-[0_0_50px_rgba(254,243,199,0.35)]" />
        <div className="absolute top-5 right-7 w-14 h-14 rounded-full bg-[#080b14]" />
        <div className="absolute top-10 left-[12%] w-1 h-1 rounded-full bg-slate-300/70" />
        <div className="absolute top-16 left-[32%] w-1.5 h-1.5 rounded-full bg-emerald-300/50" />
        <div className="absolute top-8 left-[58%] w-1 h-1 rounded-full bg-slate-200/60" />
        <div className="absolute top-20 left-[74%] w-1 h-1 rounded-full bg-amber-200/50" />
        {/* Drifting Mist */}
        <div className="animate-mist absolute -bottom-10 -left-16 right-0 h-32 bg-gradient-to-t from-emerald-950/25 via-slate-900/20 to-transparent blur-2xl" />
      </div>

      {/* Cobweb Coupling SVG Overlay */}
      {cobwebEdges.length > 0 && (
        <svg className="pointer-events-none absolute inset-0 w-full h-full z-10">
          {cobwebEdges.map((edge) => {
            const p1 = positions[edge.from];
            const p2 = positions[edge.to];
            if (!p1 || !p2) return null;
            const mx = (p1.x + p2.x) / 2;
            const my = (p1.y + p2.y) / 2 - 28;
            return (
              <path
                key={`${edge.from}-${edge.to}`}
                d={`M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`}
                fill="none"
                stroke={edge.highlighted ? '#34d399' : '#64748b'}
                strokeOpacity={edge.highlighted ? 0.75 : 0.25}
                strokeWidth={edge.highlighted ? 2 : 1.1}
                strokeDasharray="4 4"
              />
            );
          })}
        </svg>
      )}

      {tombstones.length === 0 ? (
        <div className="relative z-20 flex flex-col items-center justify-center py-20 text-center">
          <Skull className="w-12 h-12 text-slate-600 mb-3" />
          <p className="font-gothic text-lg text-slate-300">No Tombstones Match This Filter</p>
          <p className="text-sm text-slate-500 mt-1">
            Clear your search or severity filter to reveal the rest of the crypt.
          </p>
        </div>
      ) : (
        <div className="relative z-20 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 pt-6">
          {tombstones.map((t) => {
            const exorcised = exorcisedIds.has(t.id);
            const selected = selectedId === t.id;
            return (
              <button
                key={t.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(t.id, el);
                  else cardRefs.current.delete(t.id);
                }}
                type="button"
                onClick={() => onSelect(t)}
                onMouseEnter={() => setHoveredId(t.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`group relative flex flex-col items-center rounded-xl border p-3.5 text-center transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'border-emerald-400/70 bg-slate-900/90 ring-1 ring-emerald-400/40'
                    : 'border-slate-800/70 bg-slate-950/55 hover:border-slate-600/80 hover:bg-slate-900/75'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1.5 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${
                      exorcised
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : SEVERITY_BADGE[t.severity]
                    }`}
                  >
                    {exorcised ? (
                      <>
                        <Sparkles className="w-3 h-3" /> Purified
                      </>
                    ) : (
                      <>Haunt {t.hauntScore}</>
                    )}
                  </span>
                  <span className="font-mono-code text-slate-500">{t.lines}L</span>
                </div>

                <TombstoneSvg
                  monument={t.monument}
                  severity={t.severity}
                  exorcised={exorcised}
                  findingsCount={t.findings.length}
                  selected={selected}
                />

                <div className="mt-2 w-full">
                  <p className="font-mono-code text-xs font-semibold text-slate-200 truncate" title={t.path}>
                    {t.name}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5" title={t.epitaph}>
                    {t.findings.length} {t.findings.length === 1 ? 'curse' : 'curses'}
                    {t.coupledWith.length > 0 ? ` · ${t.coupledWith.length} linked` : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
