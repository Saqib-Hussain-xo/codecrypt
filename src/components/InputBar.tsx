import { useRef, useState } from 'react';
import { FileCode2, FolderUp, Github, Loader2 } from 'lucide-react';
import { PRESET_REPOS } from '../engine/presets';
import type { VirtualFile } from '../engine/types';

interface InputBarProps {
  loading: boolean;
  error: string | null;
  onScanGitHub: (repoUrl: string) => void;
  onSelectPreset: (presetId: string) => void;
  onAnalyzeLocalFiles: (label: string, files: VirtualFile[]) => void;
}

export function InputBar({
  loading,
  error,
  onScanGitHub,
  onSelectPreset,
  onAnalyzeLocalFiles,
}: InputBarProps) {
  const [repoInput, setRepoInput] = useState('https://github.com/expressjs/express');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteFilename, setPasteFilename] = useState('legacy-module.ts');
  const [pasteContent, setPasteContent] = useState(
    '// FIXME: remove any casts before v3\nexport function parsePayload(data: any) {\n  console.log(data);\n  return data;\n}',
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim() || loading) return;
    onScanGitHub(repoInput.trim());
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const virtualFiles: VirtualFile[] = [];
    for (const file of Array.from(fileList).slice(0, 40)) {
      const text = await file.text();
      virtualFiles.push({
        path: file.webkitRelativePath || file.name,
        content: text,
        sizeBytes: file.size,
      });
    }
    onAnalyzeLocalFiles(`Local Upload (${virtualFiles.length} files)`, virtualFiles);
    e.target.value = '';
  };

  const handleAnalyzePaste = () => {
    if (!pasteContent.trim()) return;
    onAnalyzeLocalFiles('Pasted Snippet', [
      {
        path: pasteFilename.trim() || 'snippet.ts',
        content: pasteContent,
      },
    ]);
    setPasteOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Github className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="Enter public GitHub URL or owner/repo..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900/90 pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {loading ? 'Summoning...' : 'Scan GitHub Repo'}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">Haunted Presets:</span>
            {PRESET_REPOS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className="rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300 hover:border-emerald-500/40 hover:text-emerald-200 transition cursor-pointer"
                title={preset.tagline}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              <FolderUp className="w-3.5 h-3.5" />
              Upload Files
            </button>
            <button
              type="button"
              onClick={() => setPasteOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-600 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Paste Code
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}

        {pasteOpen && (
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={pasteFilename}
                onChange={(e) => setPasteFilename(e.target.value)}
                placeholder="Filename (e.g. package.json or app.ts)"
                className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono-code text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAnalyzePaste}
                className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                Analyze Snippet
              </button>
            </div>
            <textarea
              rows={5}
              value={pasteContent}
              onChange={(e) => setPasteContent(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono-code text-xs text-slate-200 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
        )}
      </div>
    </div>
  );
}
