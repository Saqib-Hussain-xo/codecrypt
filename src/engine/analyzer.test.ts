import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  analyzeCodebase,
  analyzeFile,
  classifySeverity,
  computeAggregateScore,
} from './analyzer';
import { parseGitHubSlug } from './github';
import { loadPresetCrypt } from './presets';

const SEVERITY_ORDER = {
  whispering: 0,
  restless: 1,
  cursed: 2,
  eldritch: 3,
} as const;

describe('CodeCrypt analyzer — unit tests', () => {
  it('parses GitHub URLs and owner/repo slugs', () => {
    expect(parseGitHubSlug('https://github.com/expressjs/express')).toEqual({
      owner: 'expressjs',
      repo: 'express',
    });
    expect(parseGitHubSlug('vercel/next.js/')).toEqual({
      owner: 'vercel',
      repo: 'next.js',
    });
    expect(parseGitHubSlug('not-a-repo')).toBeNull();
  });

  it('detects deprecated and wildcard dependencies in package.json', () => {
    const tombstone = analyzeFile({
      path: 'package.json',
      content: JSON.stringify({
        dependencies: {
          moment: '^2.29.4',
          colors: '*',
        },
      }),
    });

    expect(tombstone.monument).toBe('mausoleum');
    expect(tombstone.findings.some((f) => f.message.includes('moment'))).toBe(true);
    expect(tombstone.findings.some((f) => f.message.includes('wildcard'))).toBe(true);
    expect(tombstone.hauntScore).toBeGreaterThanOrEqual(25);
  });

  it('handles malformed package.json gracefully', () => {
    const tombstone = analyzeFile({
      path: 'package.json',
      content: '{ broken json',
    });
    expect(tombstone.findings).toHaveLength(1);
    expect(tombstone.findings[0].category).toBe('dependency-rot');
  });

  it('resolves relative import coupling between files in a codebase', () => {
    const report = analyzeCodebase('test-repo', 'unit', [
      { path: 'src/a.ts', content: "import { b } from './b';\nexport const a = b;" },
      { path: 'src/b.ts', content: 'export const b = 42;' },
    ]);
    const a = report.tombstones.find((t) => t.path === 'src/a.ts');
    expect(a?.coupledWith).toContain('src/b.ts');
  });

  it('loads built-in haunted presets without errors', () => {
    const report = loadPresetCrypt('ecommerce-monolith');
    expect(report.totalFiles).toBeGreaterThan(0);
    expect(report.overallHauntScore).toBeGreaterThan(0);
  });
});

describe('CodeCrypt analyzer — property-based tests', () => {
  it('always produces an integer hauntScore bounded within [0, 100]', () => {
    fc.assert(
      fc.property(fc.string(), fc.string(), (rawPath, content) => {
        const path = rawPath.trim() || 'file.ts';
        const tombstone = analyzeFile({ path, content });
        expect(Number.isInteger(tombstone.hauntScore)).toBe(true);
        expect(tombstone.hauntScore).toBeGreaterThanOrEqual(0);
        expect(tombstone.hauntScore).toBeLessThanOrEqual(100);
      }),
      { numRuns: 100 },
    );
  });

  it('maintains severity monotonicity with respect to score', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), fc.integer({ min: 0, max: 100 }), (a, b) => {
        const low = Math.min(a, b);
        const high = Math.max(a, b);
        expect(SEVERITY_ORDER[classifySeverity(low)]).toBeLessThanOrEqual(
          SEVERITY_ORDER[classifySeverity(high)],
        );
      }),
    );
  });

  it('is deterministic for identical inputs', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            path: fc.constantFrom('src/a.ts', 'src/b.ts', 'package.json', 'src/c.js'),
            content: fc.string(),
          }),
          { minLength: 1, maxLength: 6 },
        ),
        (files) => {
          const r1 = analyzeCodebase('repo', 'test', files);
          const r2 = analyzeCodebase('repo', 'test', files);
          expect(r1.overallHauntScore).toBe(r2.overallHauntScore);
          expect(r1.tombstones.map((t) => t.hauntScore)).toEqual(
            r2.tombstones.map((t) => t.hauntScore),
          );
        },
      ),
      { numRuns: 50 },
    );
  });

  it('strictly reduces or preserves aggregate score when exorcising, and reaches 0 when all are exorcised', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            path: fc.string({ minLength: 1, maxLength: 20 }),
            content: fc.string(),
          }),
          { minLength: 1, maxLength: 8 },
        ),
        (rawFiles) => {
          const uniqueFiles = rawFiles.map((f, i) => ({
            path: `src/file_${i}_${f.path.replace(/[/\\]/g, '_')}.ts`,
            content: f.content,
          }));
          const report = analyzeCodebase('repo', 'pbt', uniqueFiles);
          const initial = computeAggregateScore(report.tombstones, new Set());
          const firstExorcised = computeAggregateScore(
            report.tombstones,
            new Set([report.tombstones[0].id]),
          );
          const allExorcised = computeAggregateScore(
            report.tombstones,
            new Set(report.tombstones.map((t) => t.id)),
          );

          expect(firstExorcised).toBeLessThanOrEqual(initial);
          expect(allExorcised).toBe(0);
        },
      ),
      { numRuns: 60 },
    );
  });
});
