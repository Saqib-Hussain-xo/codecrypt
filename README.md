# CodeCrypt — Haunted Codebase Graveyard

**Category:** Costume Contest (Kiroween 2026)  
**License:** MIT

CodeCrypt transforms static codebase metrics—technical debt markers (`TODO`, `FIXME`, `HACK`), unsafe type escapes (`any`, `@ts-ignore`), debug leftovers, monolithic file bloat, missing sibling tests, and deprecated dependencies—into an interactive **haunted cemetery**.

## Features
- **Multi-Source Ingestion:** Scan any public GitHub repository URL/`owner/repo`, upload local source files, paste a snippet, or explore built-in haunted presets.
- **Data-Driven Gothic Visuals:** Monument shapes (`headstone`, `cross`, `obelisk`, `mausoleum`), spectral glow colors, stone cracks, and cobweb coupling threads directly encode real code health metrics.
- **Exorcism Chamber:** Inspect line-level findings, copy a Markdown remediation checklist, and mark files as *Exorcised* to watch your Crypt Haunt Score drop in real time.
- **Crypt Report Export:** Download a Markdown summary (`codecrypt-report.md`) for your team.

## Getting Started

```bash
npm install
npm run dev
```

### Run Tests (Unit + Property-Based)

```bash
npm test
```

### Production Build

```bash
npm run build
```

## Kiro Integration (`/.kiro`)
- `/.kiro/specs/codecrypt/` — `requirements.md`, `design.md`, and `tasks.md`
- `/.kiro/steering/` — `architecture.md` and `ui-aesthetics.md`
- `/.kiro/hooks/` — `test-on-save.kiro.hook`
