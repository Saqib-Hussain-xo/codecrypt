import { useMemo, useState } from 'react';
import { Flame, Ghost } from 'lucide-react';
import { CemeteryScene } from './components/CemeteryScene';
import { CryptStats } from './components/CryptStats';
import { ExorcismDrawer } from './components/ExorcismDrawer';
import { InputBar } from './components/InputBar';
import { analyzeCodebase } from './engine/analyzer';
import { fetchGitHubCrypt } from './engine/github';
import { loadPresetCrypt } from './engine/presets';
import { generateCryptMarkdownReport } from './engine/report';
import type { CryptReport, CurseSeverity, Tombstone, VirtualFile } from './engine/types';

export function App() {
  const [report, setReport] = useState<CryptReport>(() => loadPresetCrypt('ecommerce-monolith'));
  const [exorcisedIds, setExorcisedIds] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<CurseSeverity | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCobwebs, setShowCobwebs] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTombstones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.tombstones.filter((t) => {
      if (severityFilter !== 'all' && t.severity !== severityFilter) return false;
      if (q && !t.path.toLowerCase().includes(q) && !t.epitaph.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [report.tombstones, severityFilter, searchQuery]);

  const selectedTombstone: Tombstone | null = useMemo(
    () => report.tombstones.find((t) => t.id === selectedId) ?? null,
    [report.tombstones, selectedId],
  );

  const applyNewReport = (next: CryptReport) => {
    setReport(next);
    setExorcisedIds(new Set());
    setSelectedId(null);
    setSeverityFilter('all');
    setSearchQuery('');
    setError(null);
  };

  const handleScanGitHub = async (repoUrl: string) => {
    setLoading(true);
    setError(null);
    try {
      const next = await fetchGitHubCrypt(repoUrl);
      applyNewReport(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scan GitHub repository.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (presetId: string) => {
    applyNewReport(loadPresetCrypt(presetId));
  };

  const handleAnalyzeLocalFiles = (label: string, files: VirtualFile[]) => {
    applyNewReport(analyzeCodebase(label, 'Local Browser Scan', files));
  };

  const handleToggleExorcise = (id: string) => {
    setExorcisedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportReport = () => {
    const md = generateCryptMarkdownReport(report, exorcisedIds);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'codecrypt-report.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#07080d] text-slate-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="animate-lantern flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/40 bg-emerald-500/10 shadow-[0_0_24px_rgba(52,211,153,0.2)]">
              <Ghost className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h1 className="font-gothic text-2xl sm:text-3xl font-bold tracking-wide text-slate-100">
                CodeCrypt
              </h1>
              <p className="text-xs sm:text-sm text-slate-400">
                Haunted Codebase Graveyard · Viewing{' '}
                <span className="text-emerald-300 font-medium">{report.repoName}</span>{' '}
                <span className="text-slate-500">({report.sourceLabel})</span>
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs text-amber-200">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Click any tombstone to open the Exorcism Chamber
          </div>
        </header>

        <InputBar
          loading={loading}
          error={error}
          onScanGitHub={handleScanGitHub}
          onSelectPreset={handleSelectPreset}
          onAnalyzeLocalFiles={handleAnalyzeLocalFiles}
        />

        <CryptStats
          report={report}
          exorcisedIds={exorcisedIds}
          severityFilter={severityFilter}
          searchQuery={searchQuery}
          showCobwebs={showCobwebs}
          onSeverityChange={setSeverityFilter}
          onSearchChange={setSearchQuery}
          onToggleCobwebs={() => setShowCobwebs((v) => !v)}
          onExportReport={handleExportReport}
        />

        <CemeteryScene
          tombstones={filteredTombstones}
          selectedId={selectedId}
          exorcisedIds={exorcisedIds}
          showCobwebs={showCobwebs}
          onSelect={(t) => setSelectedId(t.id)}
        />
      </div>

      <ExorcismDrawer
        tombstone={selectedTombstone}
        exorcised={selectedTombstone ? exorcisedIds.has(selectedTombstone.id) : false}
        onClose={() => setSelectedId(null)}
        onToggleExorcise={handleToggleExorcise}
      />
    </div>
  );
}

export default App;
