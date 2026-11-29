# Literature & Verse Books (`@comify.art/thuli/features/literature`)

Canonical specification for the multi-book bilingual verse reader, audio, and admin authoring module.

---

## 1. Architecture & Data Model

All books share a flat top-level Firestore schema with predictable slug-based IDs:

```
books/{bookId}             ← bookId === slug (e.g. 'thirumandhiram')
chapters/{chapterId}       ← `${bookId}-${chapterIndex}`
verses/{verseId}           ← `${bookId}-${chapterIndex}-${verseIndex}`
verse_contents/{verseId}   ← 1:1 split doc with heavy markdown (original + translations[])
audio_items/{audioId}      ← audio metadata, playback URL, optional waveformUrl & durationSeconds
```

- **Verse / VerseContent split:** Keeps list queries cheap by isolating multi-kilobyte Tamil + translation markdown into `verse_contents/{verseId}`.
- **Reader modes:** `Book.readerMode` defaults to `'standard'` (`VersePage`). Books set to `'chandaflow'` can be rendered by `ChandaFlowReader` via `createChandaFlowFirestoreSource` (see [ChandaFlow PRD](./chandaflow-prd.md)).
- **Translations:** `VerseContent.translations` is an array of `{ language, variant?, body }`. Translator attribution lives on `Book.translator` in v1/v2; `Book.rights` renders on `BookHome` and `VersePage` footers.
- **Audio (P2):** `Verse.audioId` links to `audio_items/{audioId}`. Storage layout:
  - `audio/{bookId}/{audioId}.{mp3|webm}` — primary playback file
  - `audio/{bookId}/source/{audioId}.webm` — optional raw recording
  - `audio/{bookId}/waveforms/{audioId}.png` — client-generated waveform thumbnail
- **Slug references:** `MarkdownRenderer` resolves `verse:<book>/<chapter>/<verse>` via `verseLinkResolver()` and `audio:<slug>` via `audioLinkResolver()`, alongside `slug:<media-slug>` from `@comify.art/thuli/features/publishing`.

---

## 2. Firestore Indexes & Security Rules

### Composite Indexes
- `chapters`: `(bookId ASC, index ASC)`
- `verses`: `(bookId ASC, chapterIndex ASC, verseIndex ASC)`
- `verses`: `(bookId ASC, status ASC, updatedAt DESC)`
- `verses`: `(bookId ASC, status ASC, publishedAt DESC)`
- `verses`: `(bookId ASC, status ASC, chapterIndex ASC, verseIndex ASC)`
- `audio_items`: `(bookId ASC, createdAt DESC)`

### Security Rules
All five collections (`books`, `chapters`, `verses`, `verse_contents`, `audio_items`) and Storage `audio/**` use public read (`allow read: if true;`) and admin-only writes (`allow write: if isAdmin();`).

---

## 3. Services

All services extend `BaseAdminService<T>` and are exported from `@comify.art/thuli/features/literature` (and re-exported from `@comify.art/thuli/services`):

| Service | Key Methods |
|---|---|
| `BookService` | `listBooks`, `listBooksPage`, `listPublishedBooks`, `getBookBySlug`, `saveBook`, `publishBook`, `unpublishBook`, `getStats`, `recomputeCounts` |
| `ChapterService` | `listChapters`, `saveChapter`, `deleteChapter` |
| `VerseService` | `listVersesPage`, `getVerseByPath`, `getVerseWithContent`, `saveDraft`, `publish`, `prevNext` (ID-walking + 5m TTL cache), `bulkImport`, `clearCache` |
| `AudioService` | `listAudioPage`, `getBySlug`, `uploadAudio` (with Web Audio waveform PNG generation), `bulkUpload`, `renameItem`, `attachToVerse`, `detachFromVerse`, `listOrphanedAudioBlobs`, `deleteStorageBlob` |

---

## 4. UI Components

### Public Reader
- `BookListPublic` — published books grid (uses `BlogList` `renderCard` prop).
- `BookHome` — cover (`AsyncImage`), title, subtitle, translator, rights, chapter index, and `VerseNavigator`.
- `ChapterTOC` — cursor-paginated verse list within a chapter.
- `VersePage` — breadcrumb, prev/next navigation, `VerseNavigator`, canonical original, `VerseAudioPlayer` (when `verse.audioId` is set and `audioService` is passed), stacked translations, and rights footer.
- `VerseAudioPlayer` — play/pause, scrubbable progress bar, optional waveform backdrop, duration, and attribution.
- `VerseNavigator` — jump-to-verse input.

### Admin Authoring (gated by `AdminGate`)
- `BookList`, `BookEditor` (metadata + chapter scaffold + `MediaPicker` cover)
- `VerseList`, `VerseEditor` (split-pane original | translations + Settings tab with audio upload/library picker/detach)
- `VerseImporter` — parses legacy `---TAMIL_MANDHIRAM_PACK_v1` (`parsePackText`, `parsePackBatch`) and JSON arrays with dry-run preview
- `AudioLibrary` — book-scoped pagination, bulk upload with `resolveVerseIdFromFilename` auto-attach, in-modal `MediaRecorder` capture, inline rename, manual verse attach, and picker mode
- `OrphanedAudioManager` — scans `audio/` Storage blobs unreferenced by `audio_items`

---

## 5. Host App Wiring

Typical routes in a host app:
- `/p/verse` → `BookListPublic`
- `/p/verse/:book` → `BookHome`
- `/p/verse/:book/:chapter` → `ChapterTOC`
- `/p/verse/:book/:chapter/:verse` → `VersePage` (pass `audioService` to enable audio playback)

Admin dashboard sections:
- `Books` (`BookList` → `BookEditor` / `VerseList` → `VerseEditor`)
- `Verse Import` (`VerseImporter`)
- `Audio Library` (`AudioLibrary`)
- `Orphaned Audio` (`OrphanedAudioManager`)

---

## 6. Roadmap Phases

| Phase | Scope | Status |
|---|---|---|
| **P1 — Foundation** | Schema, `BookService`/`ChapterService`/`VerseService`, public reader, admin authoring, `VerseImporter` | Implemented |
| **P2 — Audio** | `AudioService`, `VerseAudioPlayer`, `AudioLibrary`, `OrphanedAudioManager`, `VerseEditor` audio picker | Implemented in `thuli` |
| **P3 — Identity & Search** | `BookThemeProvider` (consuming `Book.theme` tokens) + `BookSearch` (in-book bilingual search + IndexedDB cache) | Planned |
| **P4 — Cross-Book** | Multi-book discovery, cross-book search, optional server-side FFmpeg audio mixing | Planned |
| **ChandaFlow (Sanskrit / Stotras)** | Minimal borderless single-column reader (`ChandaFlowReader`, `pada-chheda`, chunked JSON + Firestore adapter, audio line-sync) — see [ChandaFlow PRD](./chandaflow-prd.md) | Proposed |
