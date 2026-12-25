# Repository Guidelines

## Project Structure & Module Organization
- `src/`: Main React + TypeScript app code.
- `src/pages/`: Route-level screens (`Home`, `Oracle`, `Horoscope`, `Spread`, `Blog`, etc.).
- `src/components/`: Reusable UI building blocks.
- `src/lib/`: Services and helpers (Supabase client, horoscope/blog services, image utilities).
- `public/`: Static assets served as-is.
- `scripts/`: Utility scripts for content/data operations.
- SQL setup and data files live at repo root (e.g., `supabase_schema.sql`, `supabase_seed.sql`, `*_ingest.sql`).
- Build output is generated in `dist/` (do not edit manually).

## Build, Test, and Development Commands
- `npm run dev`: Start local Vite dev server.
- `npm run build`: Type-check (`tsc -b`) and create production build in `dist/`.
- `npm run preview`: Preview production build locally.
- `npm run lint`: Run ESLint across the repository.

Example:
```bash
npm install
npm run dev
```

## Coding Style & Naming Conventions
- Language: TypeScript with React function components.
- Indentation: 2 spaces; keep imports grouped by external/internal.
- Components/pages: `PascalCase` file names (`OracleCard.tsx`, `Horoscope.tsx`).
- Helpers/hooks: `camelCase` exports; hooks use `use*` naming.
- Prefer explicit types on exported APIs and shared interfaces.
- Linting uses `eslint.config.js` with TypeScript + React Hooks rules.

## Testing Guidelines
- There is currently no dedicated test framework configured (no Vitest/Jest setup).
- Minimum quality gate before merge: `npm run lint` and `npm run build` must pass.
- If adding tests, colocate as `*.test.ts(x)` near source or under `src/__tests__/`.

## Commit & Pull Request Guidelines
- Use clear, scoped commits (Conventional Commit style recommended):
  - `feat:`, `fix:`, `chore:`, `refactor:`, `docs:`.
- Keep commits focused (UI, data, and infra changes separated when possible).
- PRs should include:
  - What changed and why.
  - Affected routes/files.
  - Screenshots or short video for UI changes (desktop + mobile).
  - Verification steps (`lint`, `build`, and any data migration/script run).

## Security & Configuration Tips
- Never commit secrets (`.env`, service-role keys).
- Required env vars commonly include `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and OpenRouter key(s).
- Treat `service_role` keys as temporary operational credentials; rotate after use.
