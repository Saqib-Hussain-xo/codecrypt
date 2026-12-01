# CodeCrypt — Requirements Specification

## Overview
CodeCrypt transforms static codebase metrics (file bloat, TODO/FIXME debt, unsafe type escapes, stale dependencies, and coupling) into an interactive **haunted cemetery**. Every visual element—tombstone monument type, height, cracks, spectral aura, and cobweb lines—directly encodes real engineering health data.

## Functional Requirements

### FR-1: Multi-Source Repository Ingestion
- **FR-1.1:** Users can load built-in sample haunted codebases with one click for instant evaluation.
- **FR-1.2:** Users can enter any public GitHub repository URL or `owner/repo` slug to fetch and analyze its tree and key files via the GitHub REST API.
- **FR-1.3:** Users can upload local source files or paste `package.json` / code snippets directly in the browser for offline analysis.

### FR-2: Deterministic Haunt Scoring & Classification
- **FR-2.1:** Each analyzed file receives a bounded **Haunt Score** in `[0, 100]` computed deterministically from file size, line count, debt markers (`TODO`, `FIXME`, `HACK`, `XXX`, `@deprecated`), type/debug smells (`: any`, `console.log`, `@ts-ignore`, `eslint-disable`), and missing test coverage.
- **FR-2.2:** Each tombstone is classified into a **Curse Severity**: `whispering` (0–24), `restless` (25–49), `cursed` (50–74), or `eldritch` (75–100).
- **FR-2.3:** Each tombstone is assigned a **Monument Type** (`headstone`, `cross`, `obelisk`, `mausoleum`) based on its structural role and severity.
- **FR-2.4:** Dependency manifests (`package.json`) are audited for deprecated/risky packages, unpinned wildcards, and dependency bloat.

### FR-3: Interactive Cemetery Visualization
- **FR-3.1:** Render tombstones in an atmospheric SVG cemetery with parallax moon/stars, drifting mist, and severity-coded spectral glows.
- **FR-3.2:** Support toggling **Cobweb Coupling** lines between related files/modules.
- **FR-3.3:** Provide real-time filtering by Curse Severity, Smell Category, and filename search.

### FR-4: Exorcism Chamber & Actionable Output
- **FR-4.1:** Clicking any tombstone opens the **Exorcism Chamber** drawer showing exact line-level findings, metrics, and a generated refactoring checklist/patch.
- **FR-4.2:** Users can mark tombstones as **Exorcised** to preview the reduced overall Haunt Score.
- **FR-4.3:** Users can export a **Crypt Report** in Markdown format.
