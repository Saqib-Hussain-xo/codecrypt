import { Download, Network, Search, ShieldCheck, Skull } from 'lucide-react';
import { computeAggregateScore } from '../engine/analyzer';
import type { CryptReport, CurseSeverity } from '../engine/types';

interface CryptStatsProps {
  report: CryptReport;
  exorcisedIds: Set<string>;
  severityFilter: CurseSeverity | 'all';
  searchQuery: string;
  showCobwebs: boolean;
  onSeverityChange: (s: CurseSeverity | 'all') => void;
  onSearchChange: (q: string) => void;
  onToggleCobwebs: () => void;
  onExportReport: () => void;
}

const FILTER_OPTIONS: Array<{ value: CurseSeverity | 'all'; label: string }> = [
  { value: 'all', label: 'All Graves' },
  { value: 'eldritch', label: 'Eldritch (75+)' },
  { value: 'cursed', label: 'Cursed (50+)' },
  { value: 'restless', label: 'Restless (25+)' },
  { value: 'whispering', label: 'Whispering (<25)' },
];

export function CryptStats({
  report,
  exorcisedIds,
  severityFilter,
  searchQuery,
  showCobwebs,
  onSeverityChange,
  onSearchChange,
  onToggleCobwebs,
  onExportReport,
}: CryptStatsProps) {
  const currentScore = computeAggregateScore(report.tombstones, exorcisedIds);
  const scoreColor =
    currentScore >= 60
      ? 'text-rose-400'
      : currentScore >= 35
        ? 'text-amber-300'
        : 'text-emerald-300';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Crypt Haunt Score</span>
            <Skull className="w-4 h-4 text-rose-400/80" />
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={`font-gothic text-3xl font-bold ${scoreColor}`}>{currentScore}</span>
            <span className="text-xs text-slate-500">/ 100</span>
            {exorcisedIds.size > 0 && currentScore < report.overallHauntScore && (
              <span className="text-xs text-sky-400">(was {report.overallHauntScore})</span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          <div className="text-xs text-slate-400">Graves & Lines</div>
          <div className="mt-1 font-gothic text-2xl font-bold text-slate-100">
            {report.totalFiles}{' '}
            <span className="font-sans text-xs font-normal text-slate-400">
              files · {report.totalLines.toLocaleString()} lines
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          <div className="text-xs text-slate-400">Active Curses</div>
          <div className="mt-1 font-gothic text-2xl font-bold text-amber-300">
            {report.summary.totalFindings}
            <span className="ml-2 font-sans text-xs font-normal text-slate-400">
              {report.summary.eldritchCount} eldritch · {report.summary.cursedCount} cursed
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Exorcism Progress</span>
            <ShieldCheck className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-1 font-gothic text-2xl font-bold text-sky-300">
            {exorcisedIds.size} / {report.totalFiles}
            <span className="ml-2 font-sans text-xs font-normal text-slate-400">purified</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSeverityChange(opt.value)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                severityFilter === opt.value
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter files..."
              className="rounded-lg border border-slate-800 bg-slate-900/90 pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none w-44"
            />
          </div>

          <button
            type="button"
            onClick={onToggleCobwebs}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              showCobwebs
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            Cobwebs
          </button>

          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .md
          </button>
        </div>
      </div>
    </div>
  );
}
