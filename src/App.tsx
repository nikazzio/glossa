import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { initLogger } from './utils/logger';
import { Header } from './components/layout';
import { TranslationStudio } from './components/translation/TranslationStudio';
import { WorkspaceShellNext } from './components/layout/shell-next/WorkspaceShellNext';
import { AppStatusBar } from './components/layout/AppStatusBar';
import { ErrorBoundary, ConfirmDialog, PreflightDialog, RunResumeBanner, PanelTransitionVeil } from './components/common';
import { MotionConfig, motion } from 'motion/react';
import { EASE_EDITORIAL, MOTION_DURATION, MOTION_SHIFT } from './components/layout/motion';
import { usePipeline } from './hooks/usePipeline';
import { useProjectAutosave } from './hooks/useProjectAutosave';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useJobsFeed } from './hooks/useJobsFeed';
import { useRestoreFollowUp } from './hooks/useRestoreFollowUp';
import { useCloseGuard } from './hooks/useCloseGuard';
import { useIsDarkTheme } from './hooks/useIsDarkTheme';
import { useUiStore } from './stores/uiStore';
import type { UiFont, DocumentLineHeight } from './stores/uiStore';
import { DOC_FONT_SIZE_CSS } from './stores/uiStore';
import { useModelSelectionStore } from './stores/modelSelectionStore';
import { useModelCatalogStore } from './stores/modelCatalogStore';
import { useConfigStore } from './stores/configStore';
import { useProjectStore } from './stores/projectStore';
import { useLibraryStore } from './stores/libraryStore';
import { useChunksStore } from './stores/chunksStore';
import { usePipelineStore } from './stores/pipelineStore';
import { useWorkspaceStore } from './stores/workspaceStore';
import { WorkspaceWizard } from './components/workspace/WorkspaceWizard';
import { HomeArea, SearchArea } from './components/dashboard/AreaPage';
import { WorkspaceOverview } from './components/workspace/WorkspaceOverview';
import { TranslationsArea } from './components/workspace/TranslationsArea';
import { LibraryCatalogArea } from './components/workspace/LibraryCatalogArea';
import { TranscriptionsCatalogArea } from './components/workspace/TranscriptionsCatalogArea';
import { AnalysisArea } from './components/workspace/AnalysisArea';
import { importErrorMessageKey, importTextFile, type ImportedTextFile } from './services/fileService';
import { ollamaService } from './services/llmService';
import { savePipelineConfig } from './services/pipelineService';
import { extractFootnotes } from './utils/footnoteExtractor';
import { getContextWindow } from './models/catalog';
import { logger } from './utils/logger';
import type { DocumentFormat, DocumentRenderProfile } from './types';
import type { ImportDialogPipelineConfig } from './components/document/ImportPreviewDialog';
import { Toaster } from 'sonner';
import { toast } from 'sonner';
import { HL_COLORS_LIGHT, HL_COLORS_DARK } from './stores/uiStore';

function HighlightColorSync() {
  const isDark = useIsDarkTheme();
  const highlightColors = useUiStore((s) => s.highlightColors);
  useEffect(() => {
    const fallback = isDark ? HL_COLORS_DARK : HL_COLORS_LIGHT;
    // Merge chiave per chiave (non solo a livello di oggetto): uno stato persistito
    // incompleto (chiavi mancanti da una migrazione precedente) non deve scrivere
    // "undefined" come valore CSS e spegnere quell'evidenziazione.
    const colors = { ...fallback, ...(isDark ? highlightColors.dark : highlightColors.light) };
    const root = document.documentElement;
    root.style.setProperty('--hl-source-term-color', colors.sourceTerm);
    root.style.setProperty('--hl-match-bg', colors.matchTerm);
    root.style.setProperty('--hl-mismatch-bg', colors.mismatchTerm);
    root.style.setProperty('--hl-search-bg', colors.search);
    root.style.setProperty('--hl-audit-bg', colors.auditPhrase);
    root.style.setProperty('--hl-annot-bg', colors.annotation);
  }, [isDark, highlightColors]);
  return null;
}

function AccentColorSync() {
  const isDark = useIsDarkTheme();
  const editorialAccentColor = useUiStore((s) => s.editorialAccentColor);
  useEffect(() => {
    const color = isDark ? editorialAccentColor.dark : editorialAccentColor.light;
    document.documentElement.style.setProperty('--color-editorial-accent', color);
  }, [isDark, editorialAccentColor]);
  return null;
}

const UI_FONT_STACK: Record<UiFont, string> = {
  jakarta: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  geist: '"Geist", system-ui, -apple-system, sans-serif',
  inter: '"Inter", system-ui, -apple-system, sans-serif',
  plex: '"IBM Plex Sans", system-ui, -apple-system, sans-serif',
};

function FontSync() {
  const uiFont = useUiStore((s) => s.uiFont);
  useEffect(() => {
    document.documentElement.style.setProperty('--font-sans', UI_FONT_STACK[uiFont]);
  }, [uiFont]);
  return null;
}


const DOC_LINE_HEIGHT_VALUES: Record<DocumentLineHeight, string> = {
  tight: '1.6',
  normal: '2',
  relaxed: '2.4',
};

function DocTypographySync() {
  const documentFontSize = useUiStore((s) => s.documentFontSize);
  const documentLineHeight = useUiStore((s) => s.documentLineHeight);
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--doc-font-size', DOC_FONT_SIZE_CSS[documentFontSize]);
    root.style.setProperty('--doc-line-height', DOC_LINE_HEIGHT_VALUES[documentLineHeight]);
  }, [documentFontSize, documentLineHeight]);
  return null;
}

function ThemeSync() {
  const isDark = useIsDarkTheme();
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);
  return null;
}

function RunStatusAnnouncer() {
  const { t } = useTranslation();
  const runStatus = usePipelineStore((state) => state.runStatus);
  const lastRunOutcome = usePipelineStore((state) => state.lastRunOutcome);
  const [message, setMessage] = useState('');
  const previousStatusRef = useRef(runStatus);

  useEffect(() => {
    const previousStatus = previousStatusRef.current;
    if (runStatus === previousStatus) return;

    if (runStatus === 'running') {
      setMessage(t('a11y.runStarted'));
    } else if (runStatus === 'completed') {
      setMessage(t('a11y.runCompleted'));
    } else if (runStatus === 'interrupted') {
      setMessage(lastRunOutcome === 'cancelled' ? t('a11y.runCancelled') : t('a11y.runFailed'));
    }

    previousStatusRef.current = runStatus;
  }, [lastRunOutcome, runStatus, t]);

  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}

const ConfigDrawer = lazy(() =>
  import('./components/document/ConfigDrawer').then((m) => ({ default: m.ConfigDrawer })),
);
const DocumentView = lazy(() =>
  import('./components/document/DocumentView').then((m) => ({ default: m.DocumentView })),
);
const SettingsModal = lazy(() =>
  import('./components/settings/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const LibraryPanel = lazy(() =>
  import('./components/library/LibraryPanel').then((m) => ({ default: m.LibraryPanel })),
);
const ImportPreviewDialog = lazy(() =>
  import('./components/document/ImportPreviewDialog').then((m) => ({ default: m.ImportPreviewDialog })),
);

interface PendingImport {
  fileName: string;
  text: string;
  rawText: string;
  useChunking: boolean;
  wordsPerChunk: number;
  headingAware: boolean;
  carryTrailingShortBlocks: boolean;
  format?: 'plain' | 'markdown';
  experimental?: 'docx-markdown';
}

/**
 * Editor view — hooks usati solo quando c'è un progetto aperto.
 * Estratto in un componente separato per evitare violazioni Rules of Hooks
 * nella shell gating di App.
 */
function EditorView() {
  const { t } = useTranslation();
  const {
    runPipeline,
    runSingleChunk,
    auditSingleChunk,
    runCoherenceAudit,
    cancelPipeline,
  } = usePipeline();

  const handleRetranslateChunk = useCallback((chunkId: string) => {
    runSingleChunk(chunkId);
  }, [runSingleChunk]);
  useProjectAutosave();
  useKeyboardShortcuts({ onRunPipeline: runPipeline, onRunSingleChunk: handleRetranslateChunk });
  const setShowConfigDrawer = useUiStore((state) => state.setShowConfigDrawer);
  const showSettings = useUiStore((state) => state.showSettings);
  const chunkPresetMedium = useConfigStore((state) => state.chunkPresetMedium);
  const chunkPresetShort = useConfigStore((state) => state.chunkPresetShort);
  const chunkPresetLong = useConfigStore((state) => state.chunkPresetLong);
  const currentProjectId = useProjectStore((state) => state.currentProjectId);
  const activePipelineId = useProjectStore((state) => state.activePipelineId);
  const showLibraryPanel = useLibraryStore((state) => state.showLibraryPanel);
  const { config, setConfig } = usePipelineStore();
  const { loadDocument } = useChunksStore();

  const settingsLoaded = useRef(false);
  const libraryPanelLoaded = useRef(false);
  if (showSettings) settingsLoaded.current = true;
  if (showLibraryPanel) libraryPanelLoaded.current = true;

  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const leaveProject = useProjectStore((state) => state.leaveProject);
  const updateWorkLanguages = useProjectStore((state) => state.updateWorkLanguages);
  const navigate = useUiStore((state) => state.navigate);
  const leaveTranslation = useCallback(async () => {
    if (await leaveProject()) navigate({ area: 'translations' });
  }, [leaveProject, navigate]);
  const editorContentKey = `editor-panel-${currentProjectId ?? 'none'}`;

  /** Apre l'anteprima dell'import con un file già letto: dal comando
   *  dell'editor o dalla finestra che crea una traduzione con il suo file. */
  const startImport = useCallback((imported: ImportedTextFile) => {
    const isMarkdown = imported.format === 'markdown';
    const cleanText = isMarkdown ? extractFootnotes(imported.text).cleanText : imported.text;
    setPendingImport({
      fileName: imported.name,
      text: cleanText,
      rawText: imported.text,
      useChunking: config.useChunking !== false,
      wordsPerChunk: config.wordsPerChunk ?? chunkPresetMedium,
      headingAware: config.headingAware ?? true,
      carryTrailingShortBlocks: config.carryTrailingShortBlocks ?? true,
      format: imported.format,
      experimental: imported.experimental,
    });
  }, [chunkPresetMedium, config]);

  const handleImportDocument = useCallback(async () => {
    try {
      const imported = await importTextFile();
      if (imported) startImport(imported);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const key = importErrorMessageKey(msg);
      if (key === 'files.importError') toast.error(t(key), { description: msg });
      else toast.error(t(key));
    }
  }, [startImport, t]);

  // Il file scelto nella finestra che crea la traduzione arriva qui quando
  // l'editor della traduzione appena creata è montato.
  const pendingImportFile = useUiStore((state) => state.pendingImportFile);
  const setPendingImportFile = useUiStore((state) => state.setPendingImportFile);
  useEffect(() => {
    if (!pendingImportFile) return;
    setPendingImportFile(null);
    startImport(pendingImportFile);
  }, [pendingImportFile, setPendingImportFile, startImport]);

  const handleConfirmImport = useCallback(async (
    manualChunks?: string[],
    pipelineConfig?: ImportDialogPipelineConfig,
  ) => {
    if (!pendingImport) return;
    const provider = pipelineConfig?.provider ?? config.stages[0]?.provider;
    const model = pipelineConfig?.model ?? config.stages[0]?.model;
    const contextWindow = provider && model ? getContextWindow(provider, model) : undefined;
    const wordsPerChunk =
      pendingImport.wordsPerChunk > 0 ? pendingImport.wordsPerChunk : chunkPresetMedium;
    const presets = [chunkPresetShort, chunkPresetMedium, chunkPresetLong];
    const nearestPreset = presets.reduce(
      (nearest, preset) =>
        Math.abs(wordsPerChunk - preset) < Math.abs(wordsPerChunk - nearest) ? preset : nearest,
      presets[0]!,
    );
    const minWords = Math.round(nearestPreset * 0.5);
    const maxWords = Math.round(nearestPreset * 1.5);
    const updatedStages = pipelineConfig
      ? config.stages.map((stage, index) =>
          index === 0
            ? { ...stage, provider: pipelineConfig.provider, model: pipelineConfig.model }
            : stage,
        )
      : config.stages;
    const updatedConfig = {
      ...config,
      stages: updatedStages,
      useChunking: pendingImport.useChunking,
      wordsPerChunk,
      minWords,
      maxWords,
      headingAware: pendingImport.headingAware,
      carryTrailingShortBlocks: pendingImport.carryTrailingShortBlocks,
      documentFormat: (pendingImport.format ?? 'plain') as DocumentFormat,
      renderProfile: (pendingImport.format === 'markdown'
        ? 'markdown'
        : 'plain-text') as DocumentRenderProfile,
      markdownAware: pendingImport.format === 'markdown',
      experimentalImport: pendingImport.experimental ?? null,
      chunkedWithContextWindow: contextWindow,
    };
    setConfig(() => updatedConfig);
    if (pipelineConfig) {
      try {
        await updateWorkLanguages(pipelineConfig.languages);
      } catch (err: unknown) {
        logger.error('saveWorkLanguages after import failed', {
          error: err instanceof Error ? err.message : String(err),
        });
        toast.warning(t('files.languagesSaveAfterImportFailed'));
      }
    }
    loadDocument(
      pendingImport.rawText,
      {
        useChunking: pendingImport.useChunking,
        targetWordsPerChunk: wordsPerChunk,
        markdownAware: pendingImport.format === 'markdown',
        minWords,
        maxWords,
        headingAware: pendingImport.headingAware,
        carryTrailingShortBlocks: pendingImport.carryTrailingShortBlocks,
        extractFootnotes: pendingImport.experimental === 'docx-markdown',
      },
      manualChunks,
    );
    if (activePipelineId) {
      try {
        await savePipelineConfig(activePipelineId, updatedConfig);
      } catch (err: unknown) {
        logger.error('savePipelineConfig after import failed', {
          error: err instanceof Error ? err.message : String(err),
        });
        toast.warning(t('files.pipelineSaveAfterImportFailed'));
      }
    }
    setPendingImport(null);
    setShowConfigDrawer(false);
    toast.success(t('files.imported'));
  }, [
    activePipelineId,
    chunkPresetLong,
    chunkPresetMedium,
    chunkPresetShort,
    config,
    loadDocument,
    pendingImport,
    setConfig,
    setShowConfigDrawer,
    t,
    updateWorkLanguages,
  ]);

  return (
    <>
      <Suspense fallback={null}>
        <main className="relative flex flex-1 min-h-0 overflow-hidden">
          <TranslationStudio
            onBack={leaveTranslation}
            onImportDocument={handleImportDocument}
            onRunPipeline={runPipeline}
            onCancelPipeline={cancelPipeline}
            onRetranslateChunk={handleRetranslateChunk}
            onReauditChunk={auditSingleChunk}
            onRunCoherenceAudit={runCoherenceAudit}
          >
            <ConfigDrawer />
            <div className="relative flex min-w-0 flex-1">
              <DocumentView
                onRetranslateChunk={handleRetranslateChunk}
                onImportDocument={handleImportDocument}
              />
              <PanelTransitionVeil panelKey={editorContentKey} tone="paper" variant="project" />
            </div>
          </TranslationStudio>
        </main>
      </Suspense>

      {settingsLoaded.current && (
        <Suspense fallback={null}>
          <SettingsModal />
        </Suspense>
      )}
      {libraryPanelLoaded.current && (
        <Suspense fallback={null}>
          <LibraryPanel />
        </Suspense>
      )}

      <ConfirmDialog />
      <PreflightDialog />
      <RunResumeBanner />
      {pendingImport && (
        <Suspense fallback={null}>
          <ImportPreviewDialog
            fileName={pendingImport.fileName}
            text={pendingImport.text}
            useChunking={pendingImport.useChunking}
            wordsPerChunk={pendingImport.wordsPerChunk}
            headingAware={pendingImport.headingAware}
            carryTrailingShortBlocks={pendingImport.carryTrailingShortBlocks}
            markdownAware={pendingImport.format === 'markdown'}
            format={pendingImport.format}
            experimental={pendingImport.experimental}
            onUseChunkingChange={(value) =>
              setPendingImport((current) => (current ? { ...current, useChunking: value } : current))
            }
            onWordsPerChunkChange={(value) =>
              setPendingImport((current) => (current ? { ...current, wordsPerChunk: value } : current))
            }
            onHeadingAwareChange={(value) =>
              setPendingImport((current) => (current ? { ...current, headingAware: value } : current))
            }
            onCarryTrailingShortBlocksChange={(value) =>
              setPendingImport((current) => (current ? { ...current, carryTrailingShortBlocks: value } : current))
            }
            onCancel={() => setPendingImport(null)}
            onConfirm={handleConfirmImport}
          />
        </Suspense>
      )}
    </>
  );
}

export default function App() {
  useEffect(() => { void initLogger(); }, []);
  // Le funzioni del catalogo leggono i due store senza iscriversi: è la radice a
  // ridisegnare ogni schermata aperta quando cambiano i modelli o quelli attivati.
  useModelCatalogStore((s) => s.entries);
  useModelSelectionStore((s) => s.enabled);

  const ollamaAutoDiscover = useConfigStore((s) => s.ollamaAutoDiscover);
  useEffect(() => {
    if (!ollamaAutoDiscover) return;
    const { setOllamaModels, setOllamaStatus } = useConfigStore.getState();
    ollamaService
      .listModels()
      .then((models) => {
        setOllamaModels(models);
        setOllamaStatus('connected');
      })
      .catch(() => {
        setOllamaModels([]);
        setOllamaStatus('disconnected');
      });
    // Solo all'avvio: cambiare il flag a runtime non deve riprovare da solo,
    // l'utente ha già "Aggiorna" in Impostazioni per un check esplicito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // I lavori in background non appartengono a una schermata: l'ascolto sta qui,
  // nel componente radice, e vale per tutta l'applicazione. Stava dentro
  // `EditorView`, montato solo con un progetto aperto: in Dashboard la coda
  // risultava vuota, entrando in una traduzione compariva, e uscendo restava
  // l'elenco vecchio senza più nessuno in ascolto.
  useJobsFeed();
  // Il controllo del deposito messo in coda da un ripristino può finire molto
  // dopo, anche in una sessione successiva: chi aspetta la sua risposta sta qui.
  useRestoreFollowUp();
  useCloseGuard();

  const { isLoaded, workspaces, activeWorkspace, loadWorkspaces } = useWorkspaceStore();
  const currentProjectId = useProjectStore((s) => s.currentProjectId);
  const isShellView = Boolean(activeWorkspace && !currentProjectId);

  // La Dashboard è app-level: cambiare workspace non tocca la vista corrente
  // (un'area mostra il contenuto del nuovo workspace, la Dashboard è globale).
  const location = useUiStore((s) => s.location);

  useEffect(() => {
    loadWorkspaces().catch((err: unknown) => console.error('[App] loadWorkspaces failed:', err));
  }, [loadWorkspaces]);

  // ── Shell loading ────────────────────────────────────────────────────
  if (!isLoaded) {
    return (
      <div className="flex h-dvh min-h-[var(--app-min-height)] min-w-[var(--app-min-width)] items-center justify-center bg-editorial-bg">
        <div className="text-sm text-editorial-muted">Caricamento...</div>
      </div>
    );
  }

  // ── First run: nessun workspace ──────────────────────────────────────
  if (workspaces.length === 0) {
    return (
      <ErrorBoundary>
        <WorkspaceWizard />
        <Toaster
          position="bottom-right"
          toastOptions={{ style: { fontFamily: 'var(--font-sans, system-ui)', fontSize: '12px' } }}
          richColors
          closeButton
        />
      </ErrorBoundary>
    );
  }

  return (
      <ErrorBoundary>
      <HighlightColorSync />
      <AccentColorSync />
      <FontSync />
      <DocTypographySync />
      <ThemeSync />
      <RunStatusAnnouncer />
      {/* Chi ha chiesto meno animazioni al sistema le vede ferme ovunque, senza
          che ogni componente debba ricordarsene. */}
      <MotionConfig reducedMotion="user">
      <div className="flex h-dvh min-h-[var(--app-min-height)] min-w-[var(--app-min-width)] flex-col overflow-hidden bg-editorial-bg font-sans text-editorial-ink">
        <div className="flex-shrink-0">
          <Header />
        </div>
        {/* La barra principale resta anche dentro una traduzione, come nelle
            altre aree: da lì si cambia area senza passare dal catalogo. */}
        <div className="flex flex-1 min-h-0">
          <WorkspaceShellNext>
            <div className="relative flex min-w-0 flex-1">
              {/* Cambiando area il contenuto entra con una dissolvenza e
                  pochi pixel di scivolo: il salto secco fra due schermate
                  piene non dice se si è arrivati o se qualcosa è saltato.
                  Niente uscita animata — l'area vecchia se ne va subito,
                  tenerne due montate insieme costa letture doppie. */}
              {isShellView ? (
                <motion.div
                  key={
                    location.area === 'workspace'
                      ? `workspace-${location.workspaceId}`
                      : `area-${location.area}`
                  }
                  initial={{ opacity: 0, y: MOTION_SHIFT }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: MOTION_DURATION, ease: EASE_EDITORIAL }}
                  className="flex min-w-0 flex-1"
                >
                  {location.area === 'translations' ? (
                    <TranslationsArea />
                  ) : location.area === 'library' ? (
                    <LibraryCatalogArea itemId={location.itemId} />
                  ) : location.area === 'transcriptions' ? (
                    <TranscriptionsCatalogArea documentId={location.documentId} />
                  ) : location.area === 'analysis' ? (
                    <AnalysisArea />
                  ) : location.area === 'workspace' ? (
                    <WorkspaceOverview />
                  ) : location.area === 'search' ? (
                    <SearchArea searchId={location.searchId} query={location.query} />
                  ) : (
                    <HomeArea />
                  )}
                </motion.div>
              ) : (
                <EditorView />
              )}
            </div>
          </WorkspaceShellNext>
        </div>
        {isShellView ? (
          <Suspense fallback={null}>
            <SettingsModal />
            <LibraryPanel />
          </Suspense>
        ) : null}
        <AppStatusBar />
        <ConfirmDialog />
      </div>
      </MotionConfig>
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            fontFamily: 'var(--font-sans, system-ui)',
            fontSize: '12px',
          },
        }}
        richColors
        closeButton
      />
    </ErrorBoundary>
  );
}
