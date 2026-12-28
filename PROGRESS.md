# KERNEL//ZERO — Build Progress Tracker

Persistent session handoff log tracking completed work, active work, remaining tasks, and verification status.

- **Repository**: Pending creation (`https://github.com/Lord-Ahmed/KERNELZERO`)
- **Last Updated**: 2026-12-28

## Phase Status

- [~] **Phase 0 — Project Setup & GitHub Repo**
  - [x] `AGENTS.md` created
  - [x] `PROGRESS.md` created
  - [ ] `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/index.css`, `src/test/setup.ts`
  - [ ] `npm install` completed
  - [ ] Git init, initial commit, GitHub repo created & pushed
- [ ] **Phase 1 — Core Engine & Static Data (`src/engine/`)**
  - [ ] `decimal.ts`
  - [ ] `types.ts`
  - [ ] `data/generators.ts` (8 generators T1–T8 + milestones)
  - [ ] `data/upgrades.ts` (15 Research Upgrades)
  - [ ] `data/targets.ts` (8 Network Targets)
  - [ ] `data/shardShop.ts` (9 Black-Market upgrades)
  - [ ] `data/kernelTree.ts` (12 `#ROOT` nodes, 4 rows)
  - [ ] `data/factions.ts` (3 Factions)
  - [ ] `data/achievements.ts` (20 Achievements)
  - [ ] `math.ts` (pure formulas + bounded offline sim)
  - [ ] `breach.ts` (4×4 solvable Breach Matrix)
  - [ ] `save.ts` (version 1 serializer, migrations, Base64 + checksum)
- [ ] **Phase 2 — Platform Adapters, Audio, Store & Game Loop**
  - [ ] `src/platform/storage.ts` (`StorageAdapter` + WebLocalStorageAdapter)
  - [ ] `src/platform/haptics.ts` (`HapticsAdapter` + WebHapticsAdapter)
  - [ ] `src/audio/synth.ts` (Web Audio singleton + 7 procedural SFX)
  - [ ] `src/store/gameStore.ts` (Zustand v5 store)
  - [ ] `src/hooks/useGameLoop.ts` (10 Hz UTC dt loop + autosave + reconnect)
- [ ] **Phase 3 — Terminal Dark Mobile-First UI (`src/components/`)**
  - [ ] `ModalDialog.tsx`, `PacketCanvas.tsx`, `TopHud.tsx`, `SignalToast.tsx`
  - [ ] `TerminalPane.tsx`, `ActionDock.tsx`, `BottomNav.tsx`
  - [ ] `GeneratorsTab.tsx`, `UpgradesTab.tsx`, `NetworkTab.tsx`
  - [ ] `BreachModal.tsx`, `DarknetTab.tsx`, `KernelTab.tsx`
  - [ ] `AchievementsModal.tsx`, `SettingsModal.tsx`, `ReconnectModal.tsx`
  - [ ] `AppShell.tsx`, `src/App.tsx`, `src/main.tsx`
- [ ] **Phase 4 — Unit Tests (`src/engine/__tests__/`)**
  - [ ] `math.test.ts`
  - [ ] `breach.test.ts`
  - [ ] `save.test.ts`
- [ ] **Phase 5 — Automated Verification**
  - [ ] `npx tsc --noEmit`
  - [ ] `npm run test:run`
  - [ ] `npm run build`
- [ ] **Phase 6 — Live Browser Verification & Walkthrough**
  - [ ] Desktop `1280×800` verified + screenshot
  - [ ] Mobile `390×844` verified + screenshot
  - [ ] Final push & `walkthrough.md` artifact
