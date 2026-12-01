import { useState } from 'react';
import { AlertTriangle, Check, Copy, RotateCcw, Sparkles, X } from 'lucide-react';
import { generateExorcismChecklist } from '../engine/report';
import type { Tombstone } from '../engine/types';

interface ExorcismDrawerProps {
  tombstone: Tombstone | null;
  exorcised: boolean;
  onClose: () => void;
  onToggleExorcise: (id: string) => void;
}

export function ExorcismDrawer({
  tombstone,
  exorcised,
  onClose,
  onToggleExorcise,
}: ExorcismDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!tombstone) return null;

  const handleCopyPlan = async () => {
    const md = generateExorcismChecklist(tombstone);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-slate-800 bg-[#0b0f19]/95 backdrop-blur-xl shadow-2xl flex flex-col">
      <div className="flex items-start justify-between border-b border-slate-800 p-5">
        <div className="min-w-0 pr-3">
          <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
            Exorcism Chamber · {tombstone.monument}
          </p>
          <h2 className="font-mono-code text-sm font-bold text-slate-100 truncate mt-1" title={tombstone.path}>
            {tombstone.path}
          </h2>
          <p className="text-xs text-slate-400 mt-1">{tombstone.epitaph}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
          aria-label="Close drawer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-slate-800/80 px-5 py-3 bg-slate-950/50 text-center">
        <div>
          <div className="text-[11px] text-slate-500">Haunt Score</div>
          <div className="font-gothic text-lg font-bold text-rose-300">
            {exorcised ? 0 : tombstone.hauntScore}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">Lines</div>
          <div className="font-mono-code text-sm font-semibold text-slate-200 mt-0.5">
            {tombstone.lines}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">Coupled</div>
          <div className="font-mono-code text-sm font-semibold text-slate-200 mt-0.5">
            {tombstone.coupledWith.length} files
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {tombstone.findings.length === 0 ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
            This file rests peacefully—no spectral tech debt or type escapes were detected.
          </div>
        ) : (
          tombstone.findings.map((f) => (
            <div
              key={f.id}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{f.message}</span>
                </div>
                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-400">
                  {f.category}
                </span>
              </div>

              {f.snippet && (
                <pre className="overflow-x-auto rounded-lg bg-[#07090f] p-2 font-mono-code text-[11px] text-amber-200/90 border border-slate-800/80">
                  {f.snippet}
                </pre>
              )}

              <p className="text-xs text-emerald-300/90">
                <span className="font-semibold text-emerald-400">Exorcism:</span> {f.suggestion}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="border-t border-slate-800 p-4 flex items-center gap-2 bg-slate-950/90">
        <button
          type="button"
          onClick={() => onToggleExorcise(tombstone.id)}
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
            exorcised
              ? 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
          }`}
        >
          {exorcised ? (
            <>
              <RotateCcw className="w-4 h-4" /> Restore Curse
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Mark Exorcised
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCopyPlan}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied' : 'Copy Plan'}
        </button>
      </div>
    </aside>
  );
}
