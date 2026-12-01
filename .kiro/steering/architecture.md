# Architecture & Coding Steering

- Keep all analysis logic in `src/engine/` pure, synchronous where possible, and free of React/DOM imports so it can be tested directly in Node via Vitest.
- Every scoring function must be deterministic and bounded (`0 <= score <= 100`).
- Handle malformed `package.json`, empty files, and GitHub API rate limits gracefully without throwing uncaught exceptions in the UI.
- Prefer small, single-purpose components and explicit TypeScript types (`strict: true`).
