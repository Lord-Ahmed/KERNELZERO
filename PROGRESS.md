# KERNEL//ZERO — Build Progress Tracker

Persistent session handoff log tracking completed work, active work, remaining tasks, and verification status.

- **Repository**: https://github.com/Lord-Ahmed/KERNELZERO
- **Status**: ITERATION 3 VERIFIED (Cyberdeck Hardware Rig, 28 Upgrades, Target Mastery Stars & 32 Achievements verified)
- **Last Updated**: 2026-12-28

## Iteration 3 — Cyberdeck Hardware Rig, Expanded Research (28), Target Mastery Ranks & 32 Achievements

- [x] **Google Stitch Screens Added (`projects/12880550477772090509`)**
  - [x] `Darknet Cyberdeck Hardware Rig & Target Mastery - Desktop`
  - [x] `Mobile Cyberdeck Rig & Target Mastery`
- [x] **Engine & Save (`SAVE_VERSION = 4` with non-mutating `v1 -> v2 -> v3 -> v4` migration & `10 * 3600` Flux clamp)**
  - [x] Cyberdeck Hardware Rig (`src/engine/data/hardware.ts`): 4 hot-swappable slots (`cpu`, `nic`, `cooling`, `decryptor`), 12 permanent `0x Shard` modules (`cpu_overclock`, `cpu_threadripper`, `cpu_neural`, `nic_dual`, `nic_ghost`, `nic_harvester`, `cool_vapor`, `cool_redline`, `cool_siphon`, `dec_matrix`, `dec_rootkit`, `dec_chronos`), retained permanently across `wipeAndReboot()`
  - [x] Expanded Research (`src/engine/data/upgrades.ts`): `15 -> 28` upgrades (`u_keylog`, `u_combo_pipe`, T1–T8 ×3 upgrades, `u_hyperbus`, `u_exascale`, `u_rootzero`)
  - [x] Target Mastery Ranks (`5 / 15 / 30` breaches -> `★/★★/★★★`, `+5%` global BPS per star up to `+120%`, `+10%` target `0x` Shards per rank)
  - [x] Expanded Achievements (`20 -> 32`) covering crits, contracts, breach streak, mastery stars, hardware rig, full research, `1 PB` lifetime bytes, and `100 #ROOT`
- [x] **UI & Component Updates (`src/components/`)**
  - [x] `DarknetTab.tsx`: Cyberdeck Hardware Rig 4-slot status strip + 12 permanent unlock/equip cards (`>= 44×44 px`)
  - [x] `UpgradesTab.tsx`: Category filter pills (`ALL`, `NODES`, `GLOBAL`, `ACTIVE`) alongside `HIDE COMPILED` and global `COMPILE ALL` across all 28 upgrades
  - [x] `NetworkTab.tsx`: Mastery Star summary (`★ X/24`) & 3-star rank indicators with next star threshold
  - [x] `TelemetryModal.tsx`, `ManualModal.tsx`, `BreachModal.tsx`, `TopHud.tsx`, `ActionDock.tsx`, `GeneratorsTab.tsx`: Hardware, Thermal Siphon & Mastery breakdown rows/docs, `DEC_MATRIX` (`+3s`, `+20% 0x`) Breach display, and `AchievementToastStack` 2-toast cap (`toasts.slice(-2)`)
- [x] **Verification Status (Iteration 3)**
  - [x] `npx tsc --noEmit` — 0 errors
  - [x] `npm run test:run` — 4/4 files, 57/57 tests passed (`math`, `breach`, `save`, `ui`)
  - [x] `npm run build` — clean `dist/` (`./` relative paths verified in `dist/index.html`)
  - [x] Live headless Chrome verification (`1280×800` & `390×844`) — 0 console errors, 0 failed network requests, 0 horizontal overflow, `0` `<44×44 px` violations, Hardware Rig unlock/equip, Target Mastery `★ 6/24`, 28 upgrades + category filters, `BreachModal` `DEC_MATRIX` +3s, `AchievementToastStack` 2-toast cap verified
- [ ] **Next Iteration Preview (Iteration 4)**
  - [ ] Endgame Kernel Overdrive / Challenge Runs / Audio Polish

## Iteration 2 — Tactical Contracts, Keystroke Combo & Critical Exploits, Target ICE Modifiers & Breach Streak

- [x] **Google Stitch Screens Added (`projects/12880550477772090509`)**
  - [x] `OPS Contracts & Combo HUD - Desktop`
  - [x] `Mobile OPS & 6-Tab BottomNav`
- [x] **Engine & Save (`SAVE_VERSION = 3` with `v1 -> v2 -> v3` migration)**
  - [x] Keystroke Combo (`comboCount` 0..10, `1.0×–2.0×` click scaling, `2.2s` decay window) & Critical Exploits (`8%` base / `15%` with `RED_LINE`, `3.0×–3.3×` dmg, `+0% Heat` on crit, `stats.totalCrits`)
  - [x] Tactical Contracts (`src/engine/data/contracts.ts`): 3 dynamic slots across 8 Act-gated kinds (`inject_clicks`, `earn_bytes` with `Decimal` targets, `buy_nodes`, `crit_hits`, `hold_redline`, `breach_targets`, `breach_matrix`, `claim_signals`), `claimContract`, and `rerollContract` (`45s` cooldown)
  - [x] Target ICE Security Modifiers across all 8 hosts (`WEAK_AUTH`, `OPEN_PORT`, `CACHE_LEAK`, `THERMAL_TAP`, `KEY_ESCROW`, `CORP_VAULT`, `SIGNAL_RELAY`, `ROOT_EXFIL`) + Breach Matrix Streak (`0..5`, `+10%` `0x` Shards per stack)
  - [x] Non-mutating `v1 -> v2 -> v3` save migration in `src/engine/save.ts` preserving `> 1e350` `Decimal` contracts and `stats.maxBps`
- [x] **UI & Component Updates (`src/components/`)**
  - [x] `OpsTab.tsx` (NEW): `OPS // TACTICAL CONTRACTS` with 3 contract cards, `Decimal` & integer/sec progress bars, reward chips, `CLAIM REWARD` & cooldown-aware `REROLL` (`>= 44×44 px`)
  - [x] `AppShell.tsx` & 6-tab `BottomNav.tsx`: `OPS` tab integration with claimable contract badge and `390×844` fit
  - [x] `ActionDock.tsx`: Keystroke Combo meter, `CRIT! (+0% HEAT)` floating popup feedback, and Breach Streak badge
  - [x] `NetworkTab.tsx`: Target ICE security tag & effect descriptions on unlocked targets
  - [x] `BreachModal.tsx`: Active Breach Streak (`+10%/stack`) & `gov_db` ICE modifier display + post-breach streak delta
  - [x] `TelemetryModal.tsx` & `ManualModal.tsx`: Combo/Crit telemetry metrics, contract stats, and updated tactical field guide
- [x] **Verification Status (Iteration 2)**
  - [x] `npx tsc --noEmit` — 0 errors
  - [x] `npm run test:run` — 4/4 files, 40/40 tests passed (`math`, `breach`, `save`, `ui`)
  - [x] `npm run build` — clean `dist/` (`./` relative paths verified in `dist/index.html`)
  - [x] Live headless Chrome verification (`1280×800` & `390×844`) — 0 console errors, 0 failed network requests, 0 horizontal overflow, 6-tab `BottomNav` at `65×52 px` each, `0` `<44×44 px` violations, `OpsTab` claim/reroll, Combo/Crit, ICE tags, `BreachModal` streak verified
- [ ] **Next Iteration Preview (Iteration 3)**
  - [ ] Cyberdeck Hardware Rig, Expanded Research (`15 → 28+` Upgrades), Target Mastery Ranks

## Iteration 1 — Complete Stitch UI Redesign & Core Telemetry/Manual/QoL Expansion

- [x] **Google Stitch Design System & Reference Screens**
  - [x] Stitch Project created: https://stitch.google.com/projects/12880550477772090509
  - [x] `DESIGN.md` Terminal Dark intrusion-deck design tokens & typography (`JetBrains Mono` / `Inter`, `tabular-nums`, hairline borders, `>= 44×44 px` touch targets)
  - [x] 5 full redesign screens generated & aligned: `Desktop Command Center - Nodes`, `Mobile Thumb-Zone Command`, `Research Compiler & Darknet`, `Kernel Tree & Wipe Reboot`, `Modals - Breach Matrix & Telemetry`
- [x] **Terminal Dark Cyberdeck UI Redesign (`src/components/`, `src/index.css`, `index.html`)**
  - [x] Layout & Shell: `AppShell`, `TopHud` (interactive Rate telemetry trigger & `?` Tactical Manual button), `PacketCanvas` (`NET::STREAM`), `TerminalPane`, `ActionDock`, `BottomNav`, inline SVG favicon (`index.html`), Terminal Dark surface & crosshair utilities (`src/index.css`)
  - [x] Tab Modules:
    - `GeneratorsTab`: per-unit BPS, total generator BPS, share %, milestone progress bar + 6 milestone pips (`10, 25, 50, 100, 150, 200`), `>= 44×44 px` buy-mode (`1×, 10×, 25×, NEXT, MAX`) and Cron toggle controls
    - `UpgradesTab`: `Hide Compiled` toggle, sequential-cost `Compile All` batch compiler button, and `ALL EXPLOITS COMPILED` terminal empty state
    - `NetworkTab`: Stitch target dossier cards (`SEC LV`, `IP`, firewall integrity meter)
    - `DarknetTab`: refined `GHOST_NET`, `RED_LINE`, `SWARM_AI` faction cards and `0x` Shard Black Market cards
    - `KernelTab`: visual row hierarchy connectors (`Row 1 -> Row 2 -> Row 3 -> Row 4`, violet-lit when unlocked), explicit prerequisite lock progress badges (`LOCKED · X/Y ROW Z`), and `#ROOT` progress meter
  - [x] Native `<dialog>` Modals: `BreachModal` (row/column directional crosshairs), `TelemetryModal` (full multiplicative BPS/click breakdown & run/lifetime stats), `ManualModal` (interactive 5-section Tactical Field Guide), `AchievementsModal` (closed-state zero-subscription isolation & `>= 44×44 px` toast dismiss), `SettingsModal` (Telemetry & Manual quick links), `ReconnectModal`
- [x] **Engine & Store Upgrades (`src/engine/`, `src/store/gameStore.ts`)**
  - [x] `SAVE_VERSION = 2` with non-mutating v1→v2 migration preserving `> 1e350` `Decimal` exponents
  - [x] `stats.maxBps` peak BPS tracking across `tick()`, player actions, offline simulation, and `wipeAndReboot()` persistence
  - [x] `computeProductionBreakdown`, `unitBps` in `ProductionSnapshot`, narrow slice helpers (`computeProductionFromInput`, `computeBuyQuantityForGen`, `isTargetBreachUnlocked`, `getTargetRewardForCount`, `isRedlineActive`), and `buyAllAffordableUpgrades()`
  - [x] Zustand v5 selector hygiene across all HUD/dock/tab/modal components + lazy cloning in `tick()` & `evaluateAchievements()`
- [x] **Verification Status (Iteration 1)**
  - [x] `npx tsc --noEmit` — 0 errors
  - [x] `npm run test:run` — 4/4 files, 28/28 tests passed (`math`, `breach`, `save`, `ui`)
  - [x] `npm run build` — clean `dist/` (`./` relative asset paths verified)
  - [x] Live headless Chrome verification (`1280×800` desktop & `390×844` mobile) — 0 console errors, 0 failed network requests, 0 horizontal overflow
- [ ] **Next Iteration Preview (Iteration 2)**
  - [ ] Tactical Contracts / Bounties, Active Payload Combo & Critical Exploits, Target Security Modifiers & Breach Streak

## Phase Status (MVP)

- [x] **Phase 0 — Project Setup & GitHub Repo**
  - [x] `AGENTS.md` created (< 120 lines, no YAML frontmatter)
  - [x] `PROGRESS.md` created & updated continuously
  - [x] `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/index.css`, `src/test/setup.ts`, `src/vite-env.d.ts`
  - [x] `npm install` completed (`break_eternity.js` 2.2.2 ships native types)
  - [x] Git init, initial commit (`dda426d`), GitHub repo created (`Lord-Ahmed/KERNELZERO`)
- [x] **Phase 1 — Core Engine & Static Data (`src/engine/`)**
  - [x] `decimal.ts`, `types.ts`, `defaults.ts`
  - [x] `data/generators.ts` (8 generators T1–T8 + 6 milestones)
  - [x] `data/upgrades.ts` (15 Research Upgrades)
  - [x] `data/targets.ts` (8 Network Targets)
  - [x] `data/shardShop.ts` (9 Black-Market upgrades + Cron pairs)
  - [x] `data/kernelTree.ts` (12 `#ROOT` nodes, 4 rows + prerequisites)
  - [x] `data/factions.ts` (3 Factions)
  - [x] `data/achievements.ts` (20 Achievements)
  - [x] `math.ts` (pure formulas + bounded <= 1000-step offline sim)
  - [x] `breach.ts` (4×4 backward-path solvable Breach Matrix)
  - [x] `save.ts` (`SAVE_VERSION = 1`, migrations, UTF-8 Base64 + FNV-1a checksum)
- [x] **Phase 2 — Platform Adapters, Audio, Store & Game Loop**
  - [x] `src/platform/storage.ts`, `src/platform/haptics.ts`
  - [x] `src/audio/synth.ts` (Web Audio singleton + 7 procedural SFX + iOS resume)
  - [x] `src/store/gameStore.ts` (Zustand v5 store, circular 40-line log, Immutable Cron)
  - [x] `src/hooks/useGameLoop.ts` (10 Hz UTC dt loop, 5s autosave, `visibilitychange`/`pagehide`, reconnect)
- [x] **Phase 3 — Terminal Dark Mobile-First UI (`src/components/`)**
  - [x] `ModalDialog.tsx`, `PacketCanvas.tsx`, `TopHud.tsx`, `SignalToast.tsx`, `goalHelper.ts`
  - [x] `TerminalPane.tsx`, `ActionDock.tsx`, `BottomNav.tsx`
  - [x] `GeneratorsTab.tsx`, `UpgradesTab.tsx`, `NetworkTab.tsx`
  - [x] `BreachModal.tsx`, `DarknetTab.tsx`, `KernelTab.tsx`
  - [x] `AchievementsModal.tsx`, `SettingsModal.tsx`, `ReconnectModal.tsx`
  - [x] `AppShell.tsx`, `src/App.tsx`, `src/main.tsx`
  - [x] Fixed `useShallow` selector bug (commit `7b2dfb1`): moved derived `Decimal`/object computations into `useMemo`
- [x] **Phase 4 — Unit Tests (`src/engine/__tests__/`)**
  - [x] `math.test.ts` (6 tests passed)
  - [x] `breach.test.ts` (2 tests passed — 50 random boards)
  - [x] `save.test.ts` (4 tests passed — >1e350 Decimal, corrupt Base64, Immutable Cron)
- [x] **Phase 5 — Automated Verification**
  - [x] `npx tsc --noEmit` — 0 errors
  - [x] `npm run test:run` — 3/3 files, 12/12 tests passed
  - [x] `npm run build` — clean `dist/` (`./` relative paths verified in `dist/index.html`)
- [x] **Phase 6 — Live Browser Verification & Walkthrough**
  - [x] Desktop `1280×800` verified (0 console errors, 0 failed requests, T1 + Bash Alias Loop purchased, no horizontal overflow) + screenshot
  - [x] Mobile `390×844` verified (thumb-zone layout in `100dvh`, RESEARCH tab switched, no horizontal overflow) + screenshot
  - [x] `walkthrough.md` artifact generated & final commit pushed to `origin main`

## Commit History
- `dda426d` — `feat(core): scaffold KERNEL//ZERO engine, adapters, audio, store, and loop`
- `ad7785f` — `feat(ui,test): implement Terminal Dark mobile-first UI, modals, and Vitest suite`
- `7b2dfb1` — `fix(ui): avoid allocating Decimal/objects inside Zustand useShallow selectors`
- Final commit — `docs: finalize PROGRESS.md after full browser verification`
