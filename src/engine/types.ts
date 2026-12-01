export type CurseSeverity = 'whispering' | 'restless' | 'cursed' | 'eldritch';

export type MonumentType = 'headstone' | 'cross' | 'obelisk' | 'mausoleum';

export type SmellCategory =
  | 'debt-marker'
  | 'type-escape'
  | 'debug-leftover'
  | 'bloat'
  | 'dependency-rot'
  | 'untested';

export interface Finding {
  id: string;
  category: SmellCategory;
  severity: CurseSeverity;
  message: string;
  line?: number;
  snippet?: string;
  suggestion: string;
}

export interface VirtualFile {
  path: string;
  content: string;
  sizeBytes?: number;
  lastModifiedDaysAgo?: number;
}

export interface Tombstone {
  id: string;
  path: string;
  name: string;
  extension: string;
  lines: number;
  sizeBytes: number;
  hauntScore: number;
  severity: CurseSeverity;
  monument: MonumentType;
  epitaph: string;
  findings: Finding[];
  imports: string[];
  coupledWith: string[];
}

export interface CryptSummary {
  eldritchCount: number;
  cursedCount: number;
  restlessCount: number;
  whisperingCount: number;
  totalFindings: number;
  topSmell: SmellCategory | null;
}

export interface CryptReport {
  repoName: string;
  sourceLabel: string;
  analyzedAt: string;
  totalFiles: number;
  totalLines: number;
  overallHauntScore: number;
  tombstones: Tombstone[];
  summary: CryptSummary;
}
