# PRD — ChandaFlow Reader (`@comify.art/thuli/features/literature`)

**Status:** Implemented in `@comify.art/thuli/features/literature` (`C1`–`C4` library code complete)
**Date:** 2026-11-28
**Module:** `@comify.art/thuli/features/literature`
**Related:** [Literature & Verse Books](./literature-verse-books.md)

---

## 1. Purpose & Product Vision

**ChandaFlow** is a minimal, distraction-free, single-column reading and chanting reader for poetic Sanskrit stotras and metered texts—starting with the *Vishnu Sahasranamam* (`Invocation` + 108 verses).

While `BookHome` / `VersePage` in `@comify.art/thuli/features/literature` target multi-translation Tamil verse books with card-based layouts, ChandaFlow provides a **quiet, borderless chanting stage** tuned for Devanagari *pada-chheda* (word-split) reading, singable transliteration, poetic English meaning, and optional line-synced audio playback.

Shipping ChandaFlow inside `@comify.art/thuli/features/literature` lets any host app render Sanskrit stotras using either static chunked JSON (`v1.1.0`) or the existing Firestore `BookService`/`VerseService`/`AudioService` backend.

---

## 2. Goals & Non-Goals

### Goals
1. **Borderless chanting stage:** Separate reading layers strictly via typography scale, color contrast, and vertical rhythm—never cards, borders, or section pills.
2. **Word-split Devanagari primary focus:** Elevate `devanagari.wordSplit` (`pada-chheda`) as the primary visual anchor, with traditional joined `devanagari.samhita` above as a quieter reference (auto-promoting `samhita` when word-split is toggled off).
3. **Minimal chrome & effortless navigation:** Top-left slide-over index drawer (`☰`), top-right settings popover (`⚙`), bottom icon-only `‹` / `›` arrows, `ArrowLeft` / `ArrowRight` keyboard navigation, and horizontal touch swipe.
4. **Chunked loading + prefetching (`v1.1.0`):** Load `book-manifest.json` first, fetch active verse chunks on demand, prefetch adjacent chunks (`chunkIndex ± 1`), and support `full-book.json` bulk load.
5. **Line-synced audio playback:** Highlight the active chanting line via `lineTimestampsSec` (`timeupdate` + `requestAnimationFrame`), degrading cleanly when audio metadata is omitted.
6. **Library-first packaging:** Export all ChandaFlow types, hooks, data adapters, and components from `@comify.art/thuli/features/literature`.

### Non-Goals
- No admin authoring UI for `v1.1.0` chunked JSON in v1 (authoring uses JSON/scripts or existing `VerseEditor` via the Firestore adapter).
- No multi-reciter track switcher or recording studio UI inside ChandaFlow (handled by `AudioLibrary`).
- No complex multi-column commentary layout; ChandaFlow is strictly single-column.

---

## 3. Visual & UX Specification

### 3.1 Theme & Surfaces
- **Default:** Dark theme (`#121316` ground, `#1A1C21` elevated surface) for low-glare early-morning or evening chanting.
- **Modes:** `dark` | `light` | `system` (via `prefers-color-scheme`), persisted to `localStorage`.
- **Strict Minimalism:** Do **not** draw border boxes around verse sections or render right-aligned pill/tag labels (no `[Traditional]`, `[Breath Pause]`, etc.) in the reading stage.

### 3.2 Reading Hierarchy (Top to Bottom)
1. **Traditional Sanskrit (`devanagari.samhita`):** Quieter secondary reference above the primary anchor (`min(1.125rem, 3.5vw)` at `M` scale). Automatically promoted to primary scale (`min(1.55rem, 4.2vw)`) and highest contrast if `showWordSplit` is `false` or `wordSplit` is omitted.
2. **Word-Split Devanagari (`devanagari.wordSplit`):** Primary chanting focus (`min(1.55rem, 5.0vw)` at `M`, scaling across `S` / `M` / `L` / `XL`) at highest text contrast. Devanagari and transliteration lines use `whitespace-nowrap` inside `overflow-x-auto` containers with viewport-responsive sizing to prevent orphan danda (`।` / `॥`) wrapping on mobile.
3. **Singable Transliteration (`transliteration.chantLines`):** Warm amber/gold prose aligned line-for-line with the verse (`min(1.0rem, 3.8vw)` at `M`).
4. **Poetic Meaning (`meaning.poeticLines`):** Clean off-white/slate prose (`0.95rem` at `M`).
5. **Context & Performance Notes:** Muted secondary text for `context`, plus subtle inline `performance.melody` (`raga`, `swaraNotes`) and `performance.rhythm` only when present on the active verse.

### 3.3 Navigation & Controls
- **Top Bar:**
  - Top-left: `☰` trigger opening `ChandaFlowIndexDrawer`.
  - Center: Compact verse indicator (`Invocation` or `Verse 1 / 108`) that also opens the index drawer.
  - Top-right: `⚙` trigger opening `ChandaFlowSettingsPopover`.
- **Slide-Over Index Drawer (`ChandaFlowIndexDrawer`):**
  - Search/filter by verse number, title/name, or preview text.
  - Instant random jump to any verse (`0` for Invocation through `N`).
- **Settings Popover (`ChandaFlowSettingsPopover`):**
  - Theme: `Dark` | `Light` | `System`
  - Font scale: `S` | `M` | `L` | `XL`
  - Toggle: Word-split Devanagari (`showWordSplit`)
  - Toggle: Audio line-highlight (`highlightSyncedLine`)
- **Bottom Navigation (`ChandaFlowNavArrows`):**
  - Sticky bottom bar (`sticky bottom-11 z-30`, clearing host app footers) with icon-only `‹` and `›` buttons (no verbose text labels).
  - Global `ArrowLeft` / `ArrowRight` keyboard shortcuts (ignored when typing in search/inputs).
  - Horizontal touch swipe gesture support.

---

## 4. Data Schema (`v1.1.0`) & Adapters

### 4.1 Types (`src/features/literature/types/chandaflow.ts`)

```ts
export interface ChandaFlowManifest {
  schemaVersion: '1.1.0';
  bookId: string;
  title: string;
  subtitle?: string;
  totalVerses: number; // excludes Invocation (index 0), or explicit count
  hasInvocation?: boolean;
  chunks: Array<{
    chunkIndex: number;
    startVerse: number;
    endVerse: number;
    path: string; // e.g. 'chunks/verses-001-012.json'
  }>;
  fullBookPath?: string; // optional 'full-book.json'
  audioTracks?: Record<string, AudioTrackMeta>;
}

export interface AudioTrackMeta {
  id: string;
  url: string;
  title?: string;
  reciter?: string;
  durationSeconds?: number;
}

export interface ChandaFlowChunk {
  chunkIndex: number;
  audioTrack?: AudioTrackMeta;
  verses: ChandaFlowVerse[];
}

export interface ChandaFlowVerse {
  index: number; // 0 = Invocation, 1..N = verses
  title?: string;
  devanagari: {
    samhita: string[];   // joined lines
    wordSplit?: string[]; // pada-chheda lines (optional; samhita promotes to primary if omitted)
  };
  transliteration?: {
    chantLines: string[];
  };
  meaning?: {
    poeticLines: string[];
  };
  context?: string;
  performance?: {
    rhythm?: string;
    melody?: {
      raga?: string;
      swaraNotes?: string;
    };
    audio?: {
      trackId?: string;
      startSec?: number;
      endSec?: number;
      lineTimestampsSec?: number[]; // [line0Start, line1Start, ...]
    };
  };
}
```

### 4.2 Data Source Interface & Adapters
All ChandaFlow UI components consume a `ChandaFlowDataSource` interface rather than hardcoding `fetch` URLs:

```ts
export interface ChandaFlowDataSource {
  loadManifest(): Promise<ChandaFlowManifest>;
  loadChunk(chunkIndex: number): Promise<ChandaFlowChunk>;
  loadFullBook?(): Promise<ChandaFlowVerse[]>;
}
```

- **`createChandaFlowJsonSource(baseUrl)`:** Fetches `book-manifest.json`, loads chunks on demand, and supports `full-book.json`.
- **`createChandaFlowFirestoreSource({ bookService, verseService, audioService, bookSlug })`:** Optional adapter mapping existing Firestore `Book`/`Verse`/`VerseContent`/`AudioItem` records into `ChandaFlowManifest`/`ChandaFlowVerse` so books authored in Admin can also use the ChandaFlow reader.

---

## 5. Hooks & Components (`@comify.art/thuli/features/literature`)

| Export | Responsibility |
|---|---|
| `ChandaFlowReader` | Top-level reader shell: wires data loading, settings, keyboard/swipe nav, header, stage, and audio bar. |
| `ChandaFlowVerseStage` | Renders the borderless reading hierarchy and highlights `activeLineIndex` when `highlightSyncedLine` is enabled. |
| `ChandaFlowIndexDrawer` | Slide-over searchable verse index (`0..N`). |
| `ChandaFlowSettingsPopover` | Theme, font scale (`S`/`M`/`L`/`XL`), `showWordSplit`, `highlightSyncedLine`. |
| `ChandaFlowAudioSyncBar` | Minimal play/pause, verse-scoped seek bar, optional raga/tempo badge. Hidden when `verse.performance?.audio` is absent. |
| `ChandaFlowNavArrows` | Minimal `‹` / `›` buttons + keyboard & touch-swipe handlers. |
| `useChandaFlowData` | Fetches manifest, caches loaded chunks, prefetches `chunkIndex ± 1`, and supports `full-book.json`. |
| `useAudioLineSync` | Tracks `<audio>` playback via `timeupdate` + `requestAnimationFrame`, computing `activeLineIndex` from `lineTimestampsSec`. |
| `useChandaFlowSettings` | Persists `ChandaFlowSettings` to `localStorage` and resolves `system` theme. |

### Shared vs. Separate with Literature Verse Books
- **Shared (reused without breaking changes):** `Drawer` (`@comify.art/thuli/ui/primitives`), `formatDuration` (`features/literature/utils/time.ts`), `updateMetadata` (`@comify.art/thuli/core`), `Book.readerMode?: 'standard' | 'chandaflow'` (`features/literature/types.ts`), and `BookService`/`VerseService`/`AudioService` (read via `createChandaFlowFirestoreSource`).
- **Intentionally separate:** `ChandaFlowVerseStage` (borderless Devanagari *pada-chheda* + line-sync chanting stage) stays separate from `VersePage` (card-based `MarkdownRenderer` multi-translation reader) so neither reader compromises the other's UX or requires upstream changes.

---

## 6. Host App Integration & Sample Data

1. **Public Route:** Host app mounts `<ChandaFlowReader dataSource={...} />` at its verse/stotra route (e.g. `/p/verse/vishnu-sahasranamam` or `/p/stotra/:book`).
2. **Sample Dataset:** Seed `public/data/vishnu-sahasranamam/book-manifest.json` and `chunks/verses-001-012.json` with `Invocation` + Verses 1–3 fully populated (`performance.rhythm`, `performance.melody`, `performance.audio.lineTimestampsSec`) and placeholder entries for Verses 4–12.

---

## 7. Phasing

- [x] **C1 — Schema, Settings & Data Hook:** `types/chandaflow.ts`, `useChandaFlowSettings`, `createChandaFlowJsonSource`, `useChandaFlowData` (chunk loading + `chunkIndex ± 1` prefetch).
- [x] **C2 — Core Reader UI:** `ChandaFlowVerseStage`, `ChandaFlowIndexDrawer`, `ChandaFlowSettingsPopover`, `ChandaFlowNavArrows` (keyboard + swipe), `ChandaFlowReader`.
- [x] **C3 — Audio Line-Sync:** `useAudioLineSync` and `ChandaFlowAudioSyncBar` (sample JSON dataset lives in the host app).
- [x] **C4 — Firestore Adapter & Tests:** `createChandaFlowFirestoreSource` and unit tests in `thuli`.
