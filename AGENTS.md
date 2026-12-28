# KERNEL//ZERO — Project Invariants

Mobile-first cybersecurity idle/incremental browser game built for seamless CapacitorJS packaging (iOS & Android).

## Tech Stack
- **Runtime**: React 19, TypeScript (`strict: true`), Vite (`base: './'`), Zustand v5, `break_eternity.js`, `lucide-react`.
- **Styling**: Tailwind CSS v4 via `@tailwindcss/vite` (`@import "tailwindcss";` + `@theme` in `src/index.css`). **Zero** `tailwind.config.js` and **zero** `postcss.config.js`.
- **Testing**: Vitest, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`.

## Hard Invariants
1. **Currency Math (`Decimal`)**: ALL currency, BPS, cost, firewall HP, and `#ROOT` arithmetic uses `Decimal` from `break_eternity.js`. Remember `.log()`, `.log10()`, and `.ln()` return `Decimal` — call `.toNumber()` explicitly for small safe JS numbers, and add `1e-9` epsilon before `Math.floor` on exact power thresholds.
2. **Zustand Selectors**: Never allocate new objects/arrays inside raw `useGameStore((s) => ({ ... }))` selectors. Use atomic selectors or `useShallow`. Keep high-frequency floating `+X B` hit popups in local component state/refs, never in Zustand.
3. **UTC Delta-Time Game Loop**: Loop runs at 10 Hz (`100 ms`) using real UTC `dt = (Date.now() - lastTick) / 1000`. Autosave every `5 s`, immediate save on `visibilitychange` (`document.hidden`) and `pagehide` (never `beforeunload`). Offline progress is capped at `7 days` and simulated in `<= 1000` bounded steps.
4. **Terminal Dark Mobile-First UI**:
   - Palette: `#0A0E14` root, `#111827` cards, `#1F2937` hairline borders, `#E2E8F0` text, `#94A3B8` muted; accents: `#10B981` (Bytes), `#06B6D4` (0x/Network), `#F59E0B` (Redline), `#EF4444` (Throttle), `#A855F7` (`#ROOT`/Kernel).
   - Fonts: `JetBrains Mono` for counters/prices/logs/hex, `Inter` for descriptions. `font-variant-numeric: tabular-nums` on every counter, price, and timer.
   - Viewport: `.app-shell` uses `width: 100%` (NEVER `w-screen`), `height: 100vh` fallback + `@supports (height: 100dvh) { height: 100dvh; }`, `padding-top/bottom: env(safe-area-inset-*)` ONLY on `.app-shell`, `overscroll-behavior: none`.
   - Touch: `touch-action: manipulation` on interactive controls; touch targets `>= 44×44 px`; primary actions `>= 48 px`.
   - Modals: native `<dialog>` opened via `showModal()`, `overscroll-behavior: contain`, light-dismiss fallback for Safari. Never set unconditional `display` on `dialog`.
   - Motion & Theme: `<meta name="color-scheme" content="dark">`, `:root { color-scheme: dark; }`, respect `prefers-reduced-motion` and in-app Reduced Motion toggle.
5. **Capacitor-Ready Separation**: Persistence and haptics are isolated behind `StorageAdapter` (`src/platform/storage.ts`) and `HapticsAdapter` (`src/platform/haptics.ts`).
6. **Zero External Media**: No external audio or image files. All SFX come from the procedural Web Audio API singleton (`src/audio/synth.ts`), unlocked synchronously on first `pointerup` / `touchend` / `keydown` and resumed on `visibilitychange` (iOS `interrupted` state).

## Project Layout
- `src/engine/decimal.ts` — `Decimal` helpers, geometric `bulkCost`/`maxBuy`, formatters.
- `src/engine/types.ts` — strict game state & UI types.
- `src/engine/data/*` — static tables (generators, upgrades, targets, shardShop, kernelTree, factions, achievements).
- `src/engine/math.ts` — pure formulas & bounded offline simulation.
- `src/engine/breach.ts` — 4×4 hex Breach Matrix generator (guaranteed solvable) & validator.
- `src/engine/save.ts` — versioned serialization, migrations, UTF-8 safe Base64 export/import.
- `src/platform/*` — `StorageAdapter` & `HapticsAdapter`.
- `src/audio/synth.ts` — procedural Web Audio synth (7 SFX).
- `src/store/gameStore.ts` — Zustand v5 store (gameplay state & actions).
- `src/hooks/useGameLoop.ts` — 10 Hz UTC loop, autosave, offline reconnect trigger.
- `src/components/*` — Terminal Dark UI components & native `<dialog>` modals.
- `src/engine/__tests__/*` — Vitest unit tests (`math`, `breach`, `save`).

## Verification Commands
```bash
npx tsc --noEmit
npm run test:run
npm run build
```
