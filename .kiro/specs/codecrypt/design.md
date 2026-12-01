# CodeCrypt — Architecture & Design

## Architecture
CodeCrypt is a 100% client-side TypeScript + React application so it deploys anywhere with zero backend dependencies and zero secret management.

```
src/
├── engine/
│   ├── types.ts          # Core domain types (Tombstone, Finding, CryptReport, etc.)
│   ├── analyzer.ts       # Deterministic file & package.json scanner + Haunt Score math
│   ├── github.ts         # Public GitHub REST API fetcher with graceful fallback
│   ├── presets.ts        # Built-in haunted sample repositories
│   └── report.ts         # Markdown Crypt Report & Exorcism Plan generator
├── components/
│   ├── CemeteryScene.tsx # Interactive SVG graveyard with moon, mist, cobwebs, tombstones
│   ├── TombstoneSvg.tsx  # Procedural SVG monuments (headstone, cross, obelisk, mausoleum)
│   ├── ExorcismDrawer.tsx# Slide-over inspection & remediation panel
│   ├── InputBar.tsx      # GitHub URL, preset selector, local file dropzone & paste modal
│   └── CryptStats.tsx    # Haunt Score gauge, severity breakdown, filter pills
└── App.tsx
```

## Correctness Properties (Verified via Property-Based Testing)
1. **Score Boundedness:** For any arbitrary file content and metadata, `hauntScore` is always an integer in `[0, 100]`.
2. **Severity Monotonicity:** Higher `hauntScore` never maps to a lower `CurseSeverity` tier.
3. **Exorcism Reduction:** Marking any non-purified cursed tombstone as exorcised strictly reduces or preserves the aggregate graveyard Haunt Score, and exorcising all tombstones yields a score of `0`.
4. **Determinism:** Analyzing the same input files twice yields identical tombstones, scores, and findings.
