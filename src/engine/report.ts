import { computeAggregateScore } from './analyzer';
import type { CryptReport, Tombstone } from './types';

export function generateExorcismChecklist(tombstone: Tombstone): string {
  const lines: string[] = [
    `# Exorcism Plan: ${tombstone.path}`,
    `- **Haunt Score:** ${tombstone.hauntScore}/100 (${tombstone.severity.toUpperCase()})`,
    `- **Monument:** ${tombstone.monument}`,
    `- **Lines:** ${tombstone.lines}`,
    '',
    '## Spectral Findings & Remediation',
  ];

  if (tombstone.findings.length === 0) {
    lines.push('- [x] No active curses detected. Keep this module clean!');
  } else {
    for (const f of tombstone.findings) {
      const loc = f.line ? ` (Line ${f.line})` : '';
      lines.push(`- [ ] **${f.message}${loc}**`);
      lines.push(`  - *Fix:* ${f.suggestion}`);
    }
  }

  return lines.join('\n');
}

export function generateCryptMarkdownReport(
  report: CryptReport,
  exorcisedIds: Set<string>,
): string {
  const currentScore = computeAggregateScore(report.tombstones, exorcisedIds);
  const lines: string[] = [
    `# CodeCrypt Report — ${report.repoName}`,
    `Generated: ${report.analyzedAt} | Source: ${report.sourceLabel}`,
    '',
    `- **Overall Haunt Score:** ${currentScore}/100 (Initial: ${report.overallHauntScore}/100)`,
    `- **Files Analyzed:** ${report.totalFiles} (${report.totalLines} lines)`,
    `- **Exorcised:** ${exorcisedIds.size}/${report.tombstones.length}`,
    '',
    '## Most Haunted Tombstones',
  ];

  const top = report.tombstones.slice(0, 10);
  for (const t of top) {
    const status = exorcisedIds.has(t.id) ? 'PURIFIED' : t.severity.toUpperCase();
    lines.push(`- **${t.path}** — \`${t.hauntScore}/100\` [${status}] (${t.findings.length} findings)`);
  }

  return lines.join('\n');
}
