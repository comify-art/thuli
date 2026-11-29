// Container 4: Literature Feature (Verse Books)

// Public reader UI
export { BookHome } from './ui/BookHome';
export { ChapterTOC } from './ui/ChapterTOC';
export { VersePage } from './ui/VersePage';
export { VerseNavigator } from './ui/VerseNavigator';
export { BookListPublic } from './ui/BookListPublic';
export { VerseAudioPlayer } from './ui/VerseAudioPlayer';

// ChandaFlow Sanskrit / stotra reader UI
export { ChandaFlowReader } from './ui/ChandaFlowReader';
export { ChandaFlowVerseStage } from './ui/ChandaFlowVerseStage';
export { ChandaFlowIndexDrawer } from './ui/ChandaFlowIndexDrawer';
export { ChandaFlowSettingsPopover } from './ui/ChandaFlowSettingsPopover';
export { ChandaFlowAudioSyncBar } from './ui/ChandaFlowAudioSyncBar';
export { ChandaFlowNavArrows } from './ui/ChandaFlowNavArrows';
export { useChandaFlowData } from './hooks/useChandaFlowData';
export { useChandaFlowSettings, DEFAULT_CHANDAFLOW_SETTINGS } from './hooks/useChandaFlowSettings';
export { useAudioLineSync } from './hooks/useAudioLineSync';
export { createChandaFlowJsonSource, createChandaFlowFirestoreSource } from './services/chandaflowSources';

// Admin authoring UI
export { BookList } from './admin/BookList';
export { BookEditor } from './admin/BookEditor';
export { VerseList } from './admin/VerseList';
export { VerseEditor } from './admin/VerseEditor';
export { AudioLibrary, resolveVerseIdFromFilename } from './admin/AudioLibrary';
export { OrphanedAudioManager } from './admin/OrphanedAudioManager';

// Importer
export { VerseImporter } from './admin/VerseImporter';
export { parsePackText, parsePackBatch } from './parsers/packFormat';
export type { ParsedFile } from './parsers/packFormat';

// Link resolver factory
export { verseLinkResolver, audioLinkResolver } from './linkResolvers';

// Services
export { BookService } from './services/bookService';
export type { BookStats } from './services/bookService';
export { ChapterService } from './services/chapterService';
export { VerseService } from './services/verseService';
export { AudioService } from './services/audioService';
export type { UploadAudioOptions, AudioBulkUploadResult } from './services/audioService';

// Domain types
export type {
    Book,
    Chapter,
    Verse,
    VerseContent,
    Translation,
    BookTheme,
    ImportedVerse,
    ImportFailure,
    BookStatus,
    VerseStatus,
    AudioItem,
} from './types';

export type {
    ChandaFlowThemeMode,
    ChandaFlowFontScale,
    ChandaFlowSettings,
    AudioTrackMeta,
    ChandaFlowChunkRef,
    ChandaFlowManifest,
    ChandaFlowVersePerformance,
    ChandaFlowVerse,
    ChandaFlowChunk,
    ChandaFlowDataSource,
} from './types/chandaflow';
