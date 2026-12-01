import type {
  CryptReport,
  CryptSummary,
  CurseSeverity,
  Finding,
  MonumentType,
  SmellCategory,
  Tombstone,
  VirtualFile,
} from './types';

const DEPRECATED_PACKAGES: Record<string, string> = {
  request: 'Deprecated HTTP client; migrate to native fetch or undici.',
  moment: 'Heavy legacy date library; migrate to date-fns, dayjs, or Temporal.',
  tslint: 'Deprecated linter; migrate to ESLint with typescript-eslint.',
  'node-sass': 'Deprecated native bindings; migrate to Dart sass.',
  uuidv4: 'Deprecated package; use built-in crypto.randomUUID() or uuid.',
  faker: 'Legacy unmaintained package; migrate to @faker-js/faker.',
  leftpad: 'Unnecessary micro-dependency; use String.prototype.padStart().',
  colors: 'Historically compromised/unstable; use picocolors or chalk.',
};

const DEBT_MARKER_REGEX = /\b(TODO|FIXME|HACK|XXX|BUG)\b|@deprecated\b/i;
const TYPE_ESCAPE_REGEX = /:\s*any\b|as\s+any\b|@ts-ignore\b|@ts-nocheck\b|eslint-disable/;
const DEBUG_LEFTOVER_REGEX = /\bconsole\.(log|debug|warn)\s*\(|\bdebugger\b/;
const IMPORT_REGEX = /(?:import\s+.*?\s+from\s+|require\s*\(\s*)['"]([^'"]+)['"]/g;

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function classifySeverity(score: number): CurseSeverity {
  const s = clampScore(score);
  if (s >= 75) return 'eldritch';
  if (s >= 50) return 'cursed';
  if (s >= 25) return 'restless';
  return 'whispering';
}

export function selectMonument(lines: number, score: number, isManifest: boolean): MonumentType {
  if (isManifest || lines >= 400 || score >= 80) return 'mausoleum';
  if (lines >= 200 || score >= 55) return 'obelisk';
  if (score >= 30) return 'cross';
  return 'headstone';
}

function getBaseName(filePath: string): string {
  const parts = filePath.split(/[/\\]/);
  return parts[parts.length - 1] || filePath;
}

function getExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx > 0 ? name.slice(idx + 1).toLowerCase() : '';
}

function isSourceCodeFile(ext: string): boolean {
  return ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'py', 'go', 'rs', 'java', 'rb', 'php', 'css', 'scss'].includes(ext);
}

function buildEpitaph(severity: CurseSeverity, findings: Finding[], lines: number): string {
  if (findings.length === 0) {
    return lines > 200
      ? 'A quiet monolith resting beneath clean stone.'
      : 'Rests in peace. No curses detected.';
  }
  const top = findings[0];
  switch (severity) {
    case 'eldritch':
      return `Awakened horror: ${findings.length} curses (${top.category.replace('-', ' ')}).`;
    case 'cursed':
      return `Haunted by ${findings.length} unresolved spectral debts.`;
    case 'restless':
      return `Stirring in the mist — ${findings.length} minor hexes linger.`;
    default:
      return `Faint whispers: ${top.message}`;
  }
}

function scanPackageJson(path: string, content: string): { findings: Finding[]; points: number } {
  const findings: Finding[] = [];
  let points = 0;

  try {
    const parsed = JSON.parse(content) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = {
      ...(parsed.dependencies ?? {}),
      ...(parsed.devDependencies ?? {}),
    };
    const depNames = Object.keys(allDeps);

    for (const [pkg, version] of Object.entries(allDeps)) {
      if (DEPRECATED_PACKAGES[pkg]) {
        points += 18;
        findings.push({
          id: `${path}-dep-${pkg}`,
          category: 'dependency-rot',
          severity: 'cursed',
          message: `Deprecated dependency "${pkg}" (${version})`,
          snippet: `"${pkg}": "${version}"`,
          suggestion: DEPRECATED_PACKAGES[pkg],
        });
      }
      if (version === '*' || version === 'latest') {
        points += 12;
        findings.push({
          id: `${path}-wildcard-${pkg}`,
          category: 'dependency-rot',
          severity: 'restless',
          message: `Unpinned wildcard version for "${pkg}": "${version}"`,
          snippet: `"${pkg}": "${version}"`,
          suggestion: 'Pin to a semver range (e.g. ^1.2.3) for reproducible builds.',
        });
      }
    }

    if (depNames.length > 40) {
      points += 15;
      findings.push({
        id: `${path}-bloat`,
        category: 'bloat',
        severity: 'restless',
        message: `Heavy dependency tree (${depNames.length} direct packages)`,
        suggestion: 'Audit unused dependencies with knip or depcheck to slim the bundle.',
      });
    }
  } catch {
    points += 20;
    findings.push({
      id: `${path}-invalid-json`,
      category: 'dependency-rot',
      severity: 'cursed',
      message: 'Malformed package.json cannot be parsed',
      suggestion: 'Fix JSON syntax errors so tooling and CI can resolve dependencies.',
    });
  }

  return { findings, points };
}

function extractImports(content: string): string[] {
  const found = new Set<string>();
  let match: RegExpExecArray | null;
  const regex = new RegExp(IMPORT_REGEX.source, 'g');
  while ((match = regex.exec(content)) !== null) {
    if (match[1]) {
      found.add(match[1]);
    }
  }
  return Array.from(found);
}

export function analyzeFile(file: VirtualFile, allPaths?: Set<string>): Tombstone {
  const name = getBaseName(file.path);
  const extension = getExtension(name);
  const rawLines = file.content.length === 0 ? [] : file.content.split(/\r?\n/);
  const lines = rawLines.length;
  const sizeBytes = file.sizeBytes ?? new TextEncoder().encode(file.content).length;
  const isManifest = name === 'package.json';

  const findings: Finding[] = [];
  let score = 0;

  if (isManifest) {
    const pkgResult = scanPackageJson(file.path, file.content);
    findings.push(...pkgResult.findings);
    score += pkgResult.points;
  } else {
    // Line-by-line smell scan (cap individual finding list at 40 to keep UI crisp)
    let debtCount = 0;
    let typeEscapeCount = 0;
    let debugCount = 0;

    rawLines.forEach((lineText, idx) => {
      const lineNum = idx + 1;
      const trimmed = lineText.trim();

      if (DEBT_MARKER_REGEX.test(lineText)) {
        debtCount++;
        if (findings.length < 40) {
          findings.push({
            id: `${file.path}-debt-${lineNum}`,
            category: 'debt-marker',
            severity: /FIXME|HACK|XXX/i.test(lineText) ? 'cursed' : 'restless',
            message: `Unresolved debt marker on line ${lineNum}`,
            line: lineNum,
            snippet: trimmed.slice(0, 100),
            suggestion: 'Convert into a tracked issue or resolve the underlying workaround.',
          });
        }
      }

      if (TYPE_ESCAPE_REGEX.test(lineText)) {
        typeEscapeCount++;
        if (findings.length < 40) {
          findings.push({
            id: `${file.path}-type-${lineNum}`,
            category: 'type-escape',
            severity: 'cursed',
            message: `Type-safety or lint suppression on line ${lineNum}`,
            line: lineNum,
            snippet: trimmed.slice(0, 100),
            suggestion: 'Replace `any` / `@ts-ignore` with an explicit interface or `unknown` narrowing.',
          });
        }
      }

      if (DEBUG_LEFTOVER_REGEX.test(lineText)) {
        debugCount++;
        if (findings.length < 40) {
          findings.push({
            id: `${file.path}-debug-${lineNum}`,
            category: 'debug-leftover',
            severity: 'whispering',
            message: `Debug statement left in code on line ${lineNum}`,
            line: lineNum,
            snippet: trimmed.slice(0, 100),
            suggestion: 'Remove debug logging or route through a structured logger.',
          });
        }
      }
    });

    score += Math.min(35, debtCount * 9);
    score += Math.min(35, typeEscapeCount * 11);
    score += Math.min(18, debugCount * 5);

    // File bloat check
    if (lines >= 500) {
      score += 28;
      findings.push({
        id: `${file.path}-bloat-severe`,
        category: 'bloat',
        severity: 'eldritch',
        message: `Monolithic file (${lines} lines)`,
        suggestion: 'Split into focused modules with single responsibilities.',
      });
    } else if (lines >= 250) {
      score += 14;
      findings.push({
        id: `${file.path}-bloat-mod`,
        category: 'bloat',
        severity: 'restless',
        message: `Growing file size (${lines} lines)`,
        suggestion: 'Consider extracting helper functions or subcomponents.',
      });
    }

    // Staleness bonus if provided
    if (file.lastModifiedDaysAgo !== undefined && file.lastModifiedDaysAgo > 365 && score > 0) {
      score += 10;
    }

    // Check for missing sibling test on larger source files
    if (
      allPaths &&
      isSourceCodeFile(extension) &&
      !name.includes('.test.') &&
      !name.includes('.spec.') &&
      lines >= 80
    ) {
      const stem = name.replace(/\.[^.]+$/, '');
      const hasTest = Array.from(allPaths).some(
        (p) => (p.includes('.test.') || p.includes('.spec.')) && p.includes(stem),
      );
      if (!hasTest) {
        score += 10;
        findings.push({
          id: `${file.path}-untested`,
          category: 'untested',
          severity: 'restless',
          message: 'No matching *.test.* or *.spec.* file detected',
          suggestion: `Add unit or property-based tests for ${name}.`,
        });
      }
    }
  }

  const hauntScore = clampScore(score);
  const severity = classifySeverity(hauntScore);
  const monument = selectMonument(lines, hauntScore, isManifest);
  const imports = extractImports(file.content);

  return {
    id: file.path,
    path: file.path,
    name,
    extension,
    lines,
    sizeBytes,
    hauntScore,
    severity,
    monument,
    epitaph: buildEpitaph(severity, findings, lines),
    findings,
    imports,
    coupledWith: [],
  };
}

function resolveCoupling(tombstones: Tombstone[]): void {
  const byStem = new Map<string, string>();
  for (const t of tombstones) {
    const stem = t.path.replace(/\.[^.]+$/, '');
    byStem.set(stem, t.id);
    byStem.set(t.name.replace(/\.[^.]+$/, ''), t.id);
  }

  for (const t of tombstones) {
    const coupled = new Set<string>();
    for (const imp of t.imports) {
      if (!imp.startsWith('.')) continue;
      const clean = imp.replace(/^\.\//, '').replace(/^(\.\.\/)+/, '').replace(/\.[^.]+$/, '');
      const lastSeg = clean.split('/').pop() ?? clean;
      const target = byStem.get(clean) ?? byStem.get(lastSeg);
      if (target && target !== t.id) {
        coupled.add(target);
      }
    }
    t.coupledWith = Array.from(coupled);
  }
}

export function computeAggregateScore(
  tombstones: Tombstone[],
  exorcisedIds: Set<string> = new Set(),
): number {
  if (tombstones.length === 0) return 0;
  let activeSum = 0;
  for (const t of tombstones) {
    if (!exorcisedIds.has(t.id)) {
      activeSum += t.hauntScore;
    }
  }
  return clampScore(activeSum / tombstones.length);
}

export function summarizeTombstones(tombstones: Tombstone[]): CryptSummary {
  const counts: Record<SmellCategory, number> = {
    'debt-marker': 0,
    'type-escape': 0,
    'debug-leftover': 0,
    bloat: 0,
    'dependency-rot': 0,
    untested: 0,
  };

  let eldritchCount = 0;
  let cursedCount = 0;
  let restlessCount = 0;
  let whisperingCount = 0;
  let totalFindings = 0;

  for (const t of tombstones) {
    if (t.severity === 'eldritch') eldritchCount++;
    else if (t.severity === 'cursed') cursedCount++;
    else if (t.severity === 'restless') restlessCount++;
    else whisperingCount++;

    for (const f of t.findings) {
      counts[f.category]++;
      totalFindings++;
    }
  }

  let topSmell: SmellCategory | null = null;
  let maxCount = 0;
  for (const [cat, count] of Object.entries(counts) as [SmellCategory, number][]) {
    if (count > maxCount) {
      maxCount = count;
      topSmell = cat;
    }
  }

  return {
    eldritchCount,
    cursedCount,
    restlessCount,
    whisperingCount,
    totalFindings,
    topSmell,
  };
}

export function analyzeCodebase(
  repoName: string,
  sourceLabel: string,
  files: VirtualFile[],
): CryptReport {
  const allPaths = new Set(files.map((f) => f.path));
  const tombstones = files
    .map((file) => analyzeFile(file, allPaths))
    .sort((a, b) => b.hauntScore - a.hauntScore || a.path.localeCompare(b.path));

  resolveCoupling(tombstones);

  const totalLines = tombstones.reduce((acc, t) => acc + t.lines, 0);
  const overallHauntScore = computeAggregateScore(tombstones);
  const summary = summarizeTombstones(tombstones);

  return {
    repoName,
    sourceLabel,
    analyzedAt: new Date().toISOString(),
    totalFiles: tombstones.length,
    totalLines,
    overallHauntScore,
    tombstones,
    summary,
  };
}
