# ADME Supplement Timing Planner

A VS Code extension that visualizes simplified pharmacokinetic (ADME) timing for common supplements and workout recovery routines.

> **Educational only — not medical advice.** This project is a learning tool for pharmacokinetic concepts such as absorption, half-life, exposure, and timing overlap. It does not diagnose, treat, prescribe, or recommend supplement doses. Consult a qualified clinician before changing caffeine, supplements, sleep aids, nutrition plans, or medications.

## Features

- **ADME planner webview** with embedded HTML/CSS/SVG concentration-time curves.
- **Pure TypeScript PK engine** for one-compartment first-order absorption and elimination:
  - absorption rate (`ka`)
  - elimination from half-life (`ke = ln(2) / t½`)
  - bioavailability (`F`)
  - volume of distribution (`Vd`)
  - superposition of repeated doses
  - AUC and peak summaries
- **Preset educational substances**:
  - caffeine
  - creatine
  - protein / amino acids
  - melatonin
  - magnesium
  - electrolytes
  - optional BCAA/EAA blend
- **Timing analysis**:
  - bedtime stimulant carryover risk
  - supplement stack overlap visualization
  - workout/pre-workout alignment hints
  - post-workout recovery window score
  - sleep compatibility score
- **Local-only persistence** using VS Code `ExtensionContext.globalState` Memento storage. No cloud service and no SQLite database.

## Commands

Open the Command Palette and run:

- `ADME: Open Planner` — opens the webview using the saved schedule or sample default.
- `ADME: Load Sample Stack` — stores and displays a sample day with caffeine, creatine, electrolytes, protein, magnesium, and melatonin.
- `ADME: Analyze Schedule` — analyzes the saved schedule or a webview draft, then opens updated curves and warnings.

## Webview workflow

The planner renders a local webview with:

1. sleep compatibility and recovery score cards;
2. SVG concentration-time curves over a 24-hour day;
3. the modeled supplement schedule;
4. warning and recommendation cards;
5. PK peak/AUC summaries;
6. a small client-side dose-entry control that saves a draft via VS Code webview messaging.

After adding a draft dose in the webview, run `ADME: Analyze Schedule` to persist and recompute the full engine output.

## Scientific model

The engine uses a simplified Bateman-style oral dosing curve:

```text
C(t) = (Dose × F × ka) / (Vd × (ka - ke)) × (e^(-ke×t) - e^(-ka×t))
ke = ln(2) / half-life
```

This is deliberately conservative and educational. Real supplement effects vary by genetics, body composition, diet, training status, organ function, pregnancy status, medications, substance form, and product quality.

## Development

```bash
npm install
npm run compile
npm test
```

The default test command avoids launching real Electron. It compiles TypeScript and runs Mocha against pure compiled domain modules under `out/test/suite`.

## Project structure

```text
src/domain/types.ts       Shared schedule, supplement, and analysis types
src/domain/presets.ts     Built-in supplement parameter database
src/domain/pk.ts          Pure pharmacokinetic math and curve helpers
src/domain/analyzer.ts    Warnings, recovery score, sleep score, sample schedule
src/webview.ts            HTML/CSS/SVG renderer for the planner panel
src/extension.ts          Thin VS Code command and Memento integration layer
src/test/suite/*.ts       Mocha tests for pure TypeScript modules
```

## Packaging notes

`.gitignore` excludes generated and local files such as `node_modules/`, `out/`, `.vscode-test/`, `*.vsix`, and logs while keeping all source files tracked.
