import { analyzeCodebase } from './analyzer';
import type { CryptReport, VirtualFile } from './types';

const CODE_EXTENSIONS = new Set([
  'ts',
  'tsx',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'py',
  'go',
  'rs',
  'java',
  'rb',
  'php',
  'css',
  'scss',
  'json',
]);

const IGNORED_SEGMENTS = [
  'node_modules/',
  'dist/',
  'build/',
  '.next/',
  '.git/',
  'coverage/',
  'vendor/',
  '__pycache__/',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
];

export function parseGitHubSlug(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/\/+$/, '').replace(/\.git$/, '');
  const urlMatch = trimmed.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }
  const slugMatch = trimmed.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (slugMatch) {
    return { owner: slugMatch[1], repo: slugMatch[2] };
  }
  return null;
}

interface TreeItem {
  path: string;
  type: string;
  size?: number;
}

function isCandidateFile(item: TreeItem): boolean {
  if (item.type !== 'blob') return false;
  if (IGNORED_SEGMENTS.some((seg) => item.path.includes(seg))) return false;
  const name = item.path.split('/').pop() ?? '';
  if (name === 'package.json') return true;
  const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() ?? '' : '';
  return CODE_EXTENSIONS.has(ext) && (item.size ?? 0) < 250_000;
}

export async function fetchGitHubCrypt(input: string): Promise<CryptReport> {
  const parsed = parseGitHubSlug(input);
  if (!parsed) {
    throw new Error('Enter a valid GitHub URL or owner/repo slug (e.g. facebook/react).');
  }

  const { owner, repo } = parsed;
  const metaRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`);
  if (metaRes.status === 404) {
    throw new Error(`Repository "${owner}/${repo}" was not found or is private.`);
  }
  if (metaRes.status === 403) {
    throw new Error('GitHub API rate limit reached. Try a built-in preset or upload local files.');
  }
  if (!metaRes.ok) {
    throw new Error(`GitHub API error (${metaRes.status}).`);
  }

  const meta = (await metaRes.json()) as { default_branch?: string };
  const branch = meta.default_branch ?? 'main';

  const treeRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
  );
  if (!treeRes.ok) {
    throw new Error(`Could not read repository tree for ${owner}/${repo}.`);
  }

  const treeData = (await treeRes.json()) as { tree?: TreeItem[] };
  const candidates = (treeData.tree ?? []).filter(isCandidateFile);

  if (candidates.length === 0) {
    throw new Error(`No supported source files found in ${owner}/${repo}.`);
  }

  // Prioritize package.json + largest source files (up to 24 files)
  const prioritized = [...candidates].sort((a, b) => {
    const aPkg = a.path.endsWith('package.json') ? 1 : 0;
    const bPkg = b.path.endsWith('package.json') ? 1 : 0;
    if (aPkg !== bPkg) return bPkg - aPkg;
    return (b.size ?? 0) - (a.size ?? 0);
  });

  const selected = prioritized.slice(0, 24);

  const fetchedFiles: VirtualFile[] = await Promise.all(
    selected.map(async (item) => {
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${item.path}`;
      try {
        const res = await fetch(rawUrl);
        const content = res.ok ? await res.text() : '';
        return {
          path: item.path,
          content,
          sizeBytes: item.size,
        };
      } catch {
        return {
          path: item.path,
          content: '',
          sizeBytes: item.size,
        };
      }
    }),
  );

  return analyzeCodebase(`${owner}/${repo}`, `GitHub (${branch})`, fetchedFiles);
}
