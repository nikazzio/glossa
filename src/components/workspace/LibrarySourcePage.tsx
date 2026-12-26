import { type ReactNode, useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  AlertCircle,
  BookOpenText,
  Check,
  ExternalLink,
  FileText,
  Image,
  Images,
  Info,
  Library,
  Link2,
  Loader2,
  MoreVertical,
  NotebookText,
  RefreshCw,
  Tags,
  Trash2,
} from 'lucide-react';
import { Group, Panel, usePanelCallbackRef } from 'react-resizable-panels';
import { useTranslation } from 'react-i18next';
import { ProviderSiteLink } from '../library/ProviderSiteLink';
import { libraryItemUrl } from '../../services/libraryLinks';
import { isTerminal } from '../../services/jobsService';
import { useJobsStore } from '../../stores/jobsStore';
import { versionInventory } from '../../services/inventoryService';
import { MergeWorkLinks } from './MergeWorkLinks';
import { CopyProvenance } from './CopyProvenance';
import { SOURCE_KINDS } from '../../utils/libraryCatalogFilters';
import { type ShownPage } from './OpenPageSection';
import {
  ClickPopover,
  clampInspectorWidth,
  IconButton,
  INSPECTOR_WIDTH,
  IconLink,
  InspectorShell,
  LinkChip,
  MenuActionRow,
  PageHeader,
  PopoverItem,
  ResizeHandle,
  StatBlock,
  SectionLabel,
  Tooltip,
} from '../ui';
import { FIELD_CLASSNAME } from '../ui/fieldStyles';
import { PANEL_FLEX_TRANSITION_CLASS } from '../layout/motion';
import { useResizeDragging } from '../layout/shell-next/useResizeDragging';
import { useUiStore } from '../../stores/uiStore';
import { confirm } from '../../stores/confirmStore';
import { useSourceActions } from './useSourceActions';
import { InspectorSection } from './InspectorSection';
import { CopiesSection } from './CopiesSection';
import { SourceFieldRow } from './SourceFieldRow';
import { MarkdownEditor, WorkIdentity } from '../common';
import { PageViewer, type PageStatus } from '../viewer/PageViewer';
import { DocumentViewer } from '../viewer/DocumentViewer';
import { isImportUrl } from '../../services/importedCopies';
import { useDebounce } from '../../hooks/useDebounce';
import { MULTI_VALUE_SEPARATOR } from '../../types';
import type {
  IIIFProvider,
  LibraryCatalogEntry,
  LibrarySourceDetail,
  SourceCollection,
  SourceField,
  Workspace,
} from '../../types';

const VIEWER_MIN = 480;

interface LibrarySourcePageProps {
  detail: LibrarySourceDetail;
  /** La riga di catalogo della stessa opera: porta disponibilità e comandi.
   *  Manca solo finché il catalogo non è stato letto. */
  entry?: LibraryCatalogEntry;
  /** Etichetta leggibile della biblioteca, già risolta dal chiamante
   *  (che ha già l'elenco provider caricato per il filtro del catalogo). */
  providerLabel?: string;
  /** La biblioteca di provenienza, per riaprirla sul suo sito. */
  provider?: IIIFProvider;
  workspaces: Workspace[];
  onBack: () => void;
  onRemoved: () => Promise<void>;
  onSetArchived: (archived: boolean) => Promise<void>;
  onRefresh: () => void;
  onToggleLink: (workspaceId: string, linked: boolean) => void;
  /** Corregge un campo a mano; `null` riporta il valore della biblioteca. */
  onCorrectField: (field: SourceField, value: string | null) => Promise<void>;
  collections: SourceCollection[];
  onSetCollection: (collectionId: string, member: boolean) => Promise<void>;
  onCreateCollection: (name: string) => Promise<void>;
  /** Rilegge il manifesto e riscrive i dati anagrafici, cancellando le
   *  correzioni a mano (Note escluse). */
  onResyncSource: () => Promise<void>;
}

/** La scheda di un'opera: cosa è, quanto ne hai, cosa puoi farci, dove sta. */
export function LibrarySourcePage({
  detail,
  entry,
  providerLabel,
  provider,
  workspaces,
  onBack,
  onRemoved,
  onSetArchived,
  onRefresh,
  onToggleLink,
  onCorrectField,
  collections,
  onSetCollection,
  onCreateCollection,
  onResyncSource,
}: LibrarySourcePageProps) {
  const { t } = useTranslation();
  // Si legge quello che ha un indirizzo e una forma che Glossa sa aprire: la
  // sequenza di immagini della biblioteca e il documento unico. Sono due
  // letture distinte della stessa opera, e restano due voci separate.
  const documents = detail.versions.filter((version) => version.versionKind === 'pdf');
  const [selectedVersionId, setSelectedVersionId] = useState('');
  const [manifestRevision, setManifestRevision] = useState(0);
  const finishedCopyJobs = useJobsStore(state => state.jobs
    .filter(job => isTerminal(job) && documents.some(v => job.id === 'pdf:' + v.id || job.id === 'extract:' + v.id))
    .map(job => [job.id, job.status, job.updatedAt].join('/')).join('|'));
  const refresh = useEffectEvent(onRefresh);
  const previousJobs = useRef(finishedCopyJobs);
  useEffect(() => {
    if (previousJobs.current !== finishedCopyJobs && finishedCopyJobs) refresh();
    previousJobs.current = finishedCopyJobs;
  }, [finishedCopyJobs]);
  const [fileChecks, setFileChecks] = useState<Map<string, { ready: boolean; failed: boolean }>>(new Map());
  useEffect(() => {
    let current = true;
    const local = detail.versions.filter((v) => v.versionKind === 'pdf' || isImportUrl(v.sourceUrl));
    void Promise.all(local.map(async (version) => {
      try {
        const inventory = await versionInventory(version.id);
        const ready = version.versionKind === 'pdf' ? Boolean(inventory?.document)
          : Boolean(inventory?.hasManifest && inventory.sizes.some((size) => size.pages > 0));
        return { id: version.id, ready };
      } catch {
        return { id: version.id, ready: null };
      }
    })).then((files) => {
      if (!current) return;
      setFileChecks((previous) => new Map(files.map(({ id, ready }) => [
        id, { ready: ready ?? previous.get(id)?.ready ?? false, failed: ready === null },
      ])));
    });
    return () => { current = false; };
  }, [detail, finishedCopyJobs]);
  const readableVersions = detail.versions.filter((version) =>
    fileChecks.get(version.id)?.ready || (version.versionKind === 'iiif_manifest'
      && version.sourceUrl && !isImportUrl(version.sourceUrl)));
  const imageVersions = readableVersions.filter((version) => version.versionKind === 'iiif_manifest');
  const initialManifestVersion = imageVersions.find((version) => version.isPrimary)
    ?? imageVersions[0] ?? readableVersions[0];
  const manifestVersion = readableVersions.find((version) => version.id === selectedVersionId) ?? initialManifestVersion;
  const readingDocument = manifestVersion?.versionKind === 'pdf';
  // Un'opera nata da un PDF del computer: nessuna biblioteca da interrogare.
  const importedWork = detail.versions.some(
    (version) => version.isPrimary && version.versionKind === 'pdf' && isImportUrl(version.sourceUrl),
  );
  // L'opera sul sito della biblioteca: quello che ha dichiarato lei, e in
  // mancanza quello che si ricava dall'indirizzo del manifesto per le fonti di
  // cui la forma è verificata. Trovato il libro, la ricerca generica della
  // biblioteca non serve più: si mostra solo quando non c'è nient'altro.
  const libraryPageUrl =
    detail.pageUrl
    ?? detail.catalogUrl
    ?? libraryItemUrl(manifestVersion?.providerKey ?? null, manifestVersion?.sourceUrl ?? '');
  /** La pagina aperta nel visore: i dati tecnici ne mostrano gli indirizzi. */
  const [pdfPosition, setPdfPosition] = useState<{ index: number; total: number } | null>(null);
  const [shownPage, setShownPage] = useState<ShownPage | null>(null);
  /** La pagina che il visore sta aprendo o ha appena fallito, quando è
   *  diversa da `shownPage`: senza, i pannelli a destra continuerebbero a
   *  mostrare i dati della pagina precedente come se fossero già quelli
   *  della pagina appena scelta. */
  const [pageStatus, setPageStatus] = useState<PageStatus | null>(null);
  const [activeTab, setActiveTab] = useState<InspectorTabId>('info');
  const inspectorWidth = useUiStore((state) => state.librarySourceInspectorWidth);
  const setInspectorWidth = useUiStore((state) => state.setLibrarySourceInspectorWidth);
  const [inspectorPanel, setInspectorPanel] = usePanelCallbackRef();
  const [dragging, setDragging] = useResizeDragging();
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  /**
   * Quale versione locale sta leggendo il visore, quando ce n'è più di una sul
   * computer. Vive qui perché la scelta si fa nella scheda a destra e il
   * risultato si vede nel visore a sinistra.
   */
  const [chosenLocalSize, setChosenLocalSize] = useState<string | null>(null);
  /**
   * Quale versione locale il visore sta **davvero** leggendo, dichiarata da
   * lui. Senza, nessuna riga risultava «in lettura» finché non si sceglieva a
   * mano — nemmeno quando di versioni ce n'era una sola.
   */
  const [readingLocalSize, setReadingLocalSize] = useState<string | null>(null);
  /** La digitalizzazione per cui la scheda è già stata riletta dopo il nuovo
   *  conteggio: una volta basta, senza si rileggerebbe a ogni pagina. */
  const countRefreshedFor = useRef<string | null>(null);
  /** Cresce ogni volta che il visore conserva una pagina: la scheda delle
   *  digitalizzazioni rilegge il deposito senza aspettare un lavoro in coda. */
  const initialInspectorWidth = useRef(clampInspectorWidth(inspectorWidth));

  // Un'altra opera: la posizione di quella precedente non va lasciata a
  // schermo finché il nuovo manifesto non è arrivato.
  useEffect(() => {
    setSelectedVersionId('');
    setChosenLocalSize(null);
    setReadingLocalSize(null);
    countRefreshedFor.current = null;
  }, [detail.source.id]);

  // Cambiata la copia mostrata (un'altra digitalizzazione, oppure PDF↔immagini):
  // la posizione della copia precedente non deve restare in mano ai comandi
  // sulla pagina finché il nuovo manifesto non ha pubblicato la sua. Senza
  // questo, un comando premuto in quella finestra breve agirebbe sulla pagina
  // sbagliata della copia appena scelta.
  useEffect(() => {
    setPdfPosition(null);
    setShownPage(null);
    setPageStatus(null);
  }, [manifestVersion?.id]);

  const copyName = (version: LibrarySourceDetail['versions'][number]) => {
    if (version.versionKind === 'pdf') return documents.length > 1 ? 'PDF ' + (documents.findIndex((v) => v.id === version.id) + 1) : 'PDF';
    if (isImportUrl(version.sourceUrl)) return t('areas.library.extractedImages') + (documents.length > 1 ? ' · PDF ' + (documents.findIndex(v => v.id + '-img' === version.id) + 1) : '');
    return detail.versions.filter((v) => v.versionKind === 'iiif_manifest' && !isImportUrl(v.sourceUrl)).length > 1
      ? t('areas.library.namedLibraryImages', { name: version.label })
      : t('areas.library.libraryImages');
  };

  const libraryImages = detail.versions.filter((version) =>
    version.versionKind === 'iiif_manifest' && !isImportUrl(version.sourceUrl));
  const extractedImages = detail.versions.filter((version) =>
    version.versionKind === 'iiif_manifest' && isImportUrl(version.sourceUrl));
  const viewChoices = [
    ...(libraryImages.length ? libraryImages : [undefined]).map((version) => ({
      id: version?.id, local: false, icon: Images, readable: 'areas.library.viewLibraryImagesReady', unavailable: 'areas.library.viewLibraryImagesUnavailable', name: version ? copyName(version) : t('areas.library.libraryImages'),
    })),
    ...(extractedImages.length ? extractedImages : [undefined]).map(version => ({ id: version?.id, local: true, icon: Image, readable: 'areas.library.viewExtractedReady', unavailable: 'areas.library.viewExtractedUnavailable', name: version ? copyName(version) : t('areas.library.extractedImages') })),
    ...(documents.length ? documents : [undefined]).map(version => ({ id: version?.id, local: true, icon: FileText, readable: 'areas.library.viewPdfReady', unavailable: 'areas.library.pdfNotOnComputer', name: version ? copyName(version) : 'PDF' })),
  ];
  const viewSelector = (
    <div role="group" aria-label={t('areas.library.viewCopy')} className="flex flex-wrap items-center gap-1">
      {viewChoices.map(({ id, local, icon: Icon, name, readable, unavailable }) => {
        const available = readableVersions.some((version) => version.id === id);
        let reason = available ? readable : unavailable;
        if (id && local) {
          const check = fileChecks.get(id);
          if (!check) reason = 'areas.library.inventoryLoading';
          else if (check.failed) reason = available ? 'areas.library.viewLastKnown' : 'areas.library.inventoryFailed';
        }
        const description = t(reason);
        return <IconButton key={id ?? name} size="sm" ariaLabel={name}
          ariaPressed={Boolean(id && id === manifestVersion?.id)}
          tone={id && id === manifestVersion?.id ? 'accent' : 'default'}
          disabled={!available} title={name + ' · ' + description} aria-description={description}
          onClick={() => { if (id) { setSelectedVersionId(id); setChosenLocalSize(null); } }}>
          <Icon size={14} />
        </IconButton>;
      })}
    </div>
  );
  const persistLayout = () => {
    if (!inspectorPanel || inspectorPanel.isCollapsed()) return;
    const px = Math.round(inspectorPanel.getSize().inPixels);
    if (px !== inspectorWidth) setInspectorWidth(px);
  };

  // Stesso meccanismo della colonna Insight della traduzione: il collasso è
  // del riquadro vero (react-resizable-panels), lo stato qui è solo lo
  // specchio di quel che il riquadro dice dopo ogni ridimensionamento.
  const syncInspectorCollapsed = () => {
    setInspectorCollapsed(inspectorPanel?.isCollapsed() ?? false);
  };
  const toggleInspectorCollapsed = (next: boolean) => {
    if (!inspectorPanel) return;
    if (next) inspectorPanel.collapse();
    else inspectorPanel.expand();
    setInspectorCollapsed(next);
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-surface-panel">
      {/* Una riga sola: identità dell'opera a sinistra, tutto il resto a
          destra — biblioteca, uscite verso il suo sito, comandi dell'opera. Il
          titolo prende lo spazio che avanza e si tronca solo quando serve
          davvero. La parola «Digitalizzazione» non si scrive: resta come
          etichetta per chi legge con la voce, perché a schermo il nome della
          biblioteca basta. */}
      <PageHeader
        area="library"
        icon={BookOpenText}
        onBack={onBack}
        backLabel={t('areas.library.backToCatalogue')}
        title={
          <WorkIdentity
            variant="header"
            work={{
              title: detail.source.title,
              creator: detail.creator,
              date: detail.date,
              place: detail.originPlace,
              publisher: detail.publisher,
            }}
          />
        }
        actions={
          // Biblioteca e uscite stanno con i comandi, a destra: al centro
          // rubavano larghezza al titolo, che è la cosa che si legge.
          <>
            {(activeTab !== 'copies' || inspectorCollapsed) && (
              <div className="min-w-0 max-w-48">{viewSelector}</div>
            )}
            {importedWork && !providerLabel ? (
              <span className="text-xs text-editorial-muted">{t('areas.library.localPdfOrigin')}</span>
            ) : manifestVersion && <CopyProvenance providerLabel={providerLabel} />}
            {libraryPageUrl && (
              <IconLink
                size="sm"
                href={libraryPageUrl}
                title={t('areas.library.openOnLibrarySite')}
                tooltipSide="bottom"
              >
                <ExternalLink size={13} />
              </IconLink>
            )}
            {/* Senza l'indirizzo dell'opera resta la porta della biblioteca:
                si cerca lì e si torna con l'indirizzo giusto. */}
            {!libraryPageUrl && <ProviderSiteLink provider={provider} tooltipSide="bottom" />}
            {entry && (
              <SourceHeaderActions
                entry={entry}
                onRemoved={onRemoved}
                onSetArchived={onSetArchived}
                onRefresh={onRefresh}
              />
            )}
          </>
        }
      />

      <Group orientation="horizontal" className="flex min-h-0 flex-1" onLayoutChanged={persistLayout}>
      <Panel id="library-source-viewer" minSize={VIEWER_MIN} className="flex min-w-0 flex-col bg-surface-panel">
        {/* Il visore delle pagine nasce come lavoro a sé e verrà riusato anche
            dallo Studio di trascrizione: questo componente resta la stessa
            dimensione minima predisposta prima che esistesse. */}
        {readingDocument && manifestVersion ? (
          <DocumentViewer
            onPageChange={(index, total) => setPdfPosition({ index, total })}
            onPageStatusChange={setPageStatus}
            key={manifestVersion.id}
            versionId={manifestVersion.id}
            providerKey={manifestVersion.providerKey ?? 'generic'}
          />
        ) : manifestVersion?.sourceUrl ? (
          <PageViewer
            key={`${manifestVersion.id}:${manifestRevision}`}
            sourceId={detail.source.id}
            versionId={manifestVersion.id}
            manifestUrl={manifestVersion.sourceUrl}
            providerKey={manifestVersion.providerKey}
            preferredLocalSize={chosenLocalSize}
            onLocalSizeChange={setReadingLocalSize}
            onPageStatusChange={setPageStatus}
            onPageChange={(position) => {
              setShownPage({
                index: position.index,
                imageUrl: position.imageUrl,
                imageService: position.imageService,
                presentation2: position.presentation2,
                pageWidth: position.pageWidth,
              });
              // Il manifesto letto dal visore dice quante pagine ha il libro, e
              // il motore lo registra. La scheda però tiene in mano il numero
              // di prima — a volte «1», dichiarato dalla ricerca — e diceva
              // «1 di 1 · completa» su un libro intero: se il conteggio è
              // cambiato, la si rilegge una volta.
              if (position.total <= 0 || !manifestVersion) return;
              if (manifestVersion.expectedPages === position.total) return;
              if (countRefreshedFor.current === manifestVersion.id) return;
              countRefreshedFor.current = manifestVersion.id;
              onRefresh();
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center text-sm text-editorial-muted">
            <span className="flex flex-col items-center gap-2">
              <Images size={28} className="text-editorial-muted/60" aria-hidden="true" />
              {/* Il visore c'è: quello che manca è una digitalizzazione da
                  aprire. Promettere che «arriverà» descriveva l'app di prima. */}
              {t('areas.library.viewerNoManifest')}
            </span>
          </div>
        )}
      </Panel>

      <ResizeHandle dragging={dragging} onDragStart={() => setDragging(true)} />

      <Panel
        id="library-source-inspector"
        collapsible
        collapsedSize={INSPECTOR_WIDTH.collapsed}
        minSize={INSPECTOR_WIDTH.min}
        maxSize={INSPECTOR_WIDTH.max}
        defaultSize={initialInspectorWidth.current}
        panelRef={setInspectorPanel}
        onResize={syncInspectorCollapsed}
        className={`flex min-w-0 flex-col border-l border-editorial-border bg-surface-panel ${
          dragging ? '' : PANEL_FLEX_TRANSITION_CLASS
        }`}
      >
        {/* Guscio identico alla colonna Insight della traduzione (stesso
            componente condiviso): tre tab oggi, un domani se ne può
            aggiungere un'altra (es. il visore), e la stessa versione
            collassata — sono la stessa colonna, non due da tenere allineate
            a mano. */}
        <InspectorShell
          ariaLabel={t('areas.library.inspectorLabel')}
          headerHeightClassName="h-12"
          tabRowHeightClassName="h-12"
          tabs={INSPECTOR_TABS.map((tab) => ({ ...tab, label: t(tab.labelKey) }))}
          activeTab={activeTab}
          onTabChange={(id) => setActiveTab(id as InspectorTabId)}
          actions={
            <span className="font-display text-sm italic text-editorial-ink">
              {t(INSPECTOR_TABS.find((tab) => tab.id === activeTab)?.labelKey ?? 'areas.library.infoTab')}
            </span>
          }
          panelIcon={<Info size={15} />}
          panelLabel={t('areas.library.inspectorPanelTitle')}
          collapsed={inspectorCollapsed}
          onCollapsedChange={toggleInspectorCollapsed}
        >
          {activeTab === 'notes' ? (
            <div key={activeTab} className="library-tab-content flex h-full min-h-0 flex-1 flex-col p-4">
              <InspectorSection label={t('areas.library.notesTab')} icon={NotebookText} fillHeight>
                <NotesTab
                  sourceId={detail.source.id}
                  notes={detail.notes}
                  onCorrectField={onCorrectField}
                />
              </InspectorSection>
            </div>
          ) : (
            <div key={activeTab} className="library-tab-content flex flex-col gap-6 px-4 py-5">
              {activeTab === 'info' ? (
                <>
                  {/* Prima da dove viene l'opera, poi cosa dice di sé: chi
                      apre la scheda sa già il titolo, e la prima domanda è di
                      chi è la copia che sta guardando. */}
                  <SourceInfoSection
                    detail={detail}
                    providerLabel={providerLabel}
                    onResyncSource={importedWork ? undefined : onResyncSource}
                  />
                  <DataSection detail={detail} onCorrectField={onCorrectField} />
                </>
              ) : activeTab === 'copies' ? (
                <>
                  <div className="space-y-2">
                    <SectionLabel icon={Images} label={t('areas.library.viewCopy')} />
                    {viewSelector}
                    <span className="text-xs text-editorial-muted">{manifestVersion ? copyName(manifestVersion) : t('areas.library.noReadableCopy')}</span>
                  </div>
                  {readingDocument && <section className="space-y-2">
                    <SectionLabel icon={BookOpenText} label={t('areas.library.openPageSectionIdle')} />
                    {pageStatus ? <span role="status" className="text-xs text-editorial-muted">
                      {t(pageStatus.state === 'error' ? 'areas.library.viewerLoadError' : 'areas.library.viewerOpeningPage',
                        { index: pageStatus.index + 1 })}
                    </span> : pdfPosition && <StatBlock label="PDF" value={t('areas.library.resolutionPages',
                      { done: pdfPosition.index + 1, total: pdfPosition.total })} />}
                  </section>}
                  <MergeWorkLinks sourceId={detail.source.id} />
                  <CopiesSection
                    detail={detail}
                    entry={entry}
                    onRefresh={onRefresh}
                    onManifestImported={() => { setManifestRevision((revision) => revision + 1); onRefresh(); }}
                    openVersionId={manifestVersion?.id ?? null}
                    viewedLocalSize={readingLocalSize}
                    onViewLocalSize={(id, size) => { setSelectedVersionId(id); setChosenLocalSize(size); }}
                    provider={provider}
                    shownPage={readingDocument && pdfPosition ? { index: pdfPosition.index, imageUrl: null, imageService: '', presentation2: false, pageWidth: null } : shownPage}
                    pageStatus={pageStatus}
                    localPdfIds={documents.filter((v) => fileChecks.get(v.id)?.ready).map((v) => v.id)}
                  />
                </>
              ) : (
                <>
                  <InspectorSection icon={Link2} label={t('areas.library.linkedWorkspaces')}>
                    <WorkspaceLinkPicker
                      workspaces={workspaces}
                      linkedIds={detail.linkedWorkspaceIds}
                      onToggleLink={onToggleLink}
                    />
                  </InspectorSection>

                  <InspectorSection icon={Tags} label={t('areas.library.collectionsSection')}>
                    <CollectionPicker
                      collections={collections}
                      memberIds={detail.collections.map((collection) => collection.id)}
                      onSetCollection={onSetCollection}
                      onCreateCollection={onCreateCollection}
                    />
                  </InspectorSection>
                </>
              )}
            </div>
          )}
        </InspectorShell>
      </Panel>
      </Group>
    </div>
  );
}

type InspectorTabId = 'info' | 'copies' | 'links' | 'notes';

const INSPECTOR_TABS: { id: InspectorTabId; labelKey: string; icon: ReactNode }[] = [
  { id: 'info', labelKey: 'areas.library.infoTab', icon: <Info size={16} /> },
  { id: 'copies', labelKey: 'areas.library.copiesTab', icon: <BookOpenText size={16} /> },
  { id: 'links', labelKey: 'areas.library.linksTab', icon: <Link2 size={16} /> },
  { id: 'notes', labelKey: 'areas.library.notesTab', icon: <NotebookText size={16} /> },
];

/** I workspace collegati come etichette rimovibili, più un comando per
 *  collegarne un altro — stesso pattern già in uso nella riga di catalogo,
 *  invece dell'elenco di ogni workspace con un interruttore acceso/spento. */
function WorkspaceLinkPicker({
  workspaces,
  linkedIds,
  onToggleLink,
}: {
  workspaces: Workspace[];
  linkedIds: string[];
  onToggleLink: (workspaceId: string, linked: boolean) => void;
}) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const linked = new Set(linkedIds);
  const linkedWorkspaces = workspaces.filter((workspace) => linked.has(workspace.id));
  const available = workspaces.filter((workspace) => !linked.has(workspace.id));

  return (
    <div className="flex flex-wrap items-center gap-1">
      {linkedWorkspaces.map((workspace) => (
        <LinkChip
          key={workspace.id}
          label={workspace.name}
          hint={t('areas.library.unlinkWorkspace', { name: workspace.name })}
          onClick={() => onToggleLink(workspace.id, false)}
        />
      ))}
      {available.length > 0 && (
        <ClickPopover
          open={picking}
          onOpenChange={setPicking}
          trigger={
            <IconButton size="sm" title={t('areas.library.linkToWorkspace')} ariaPressed={picking}>
              <Link2 size={13} />
            </IconButton>
          }
        >
          <ul className="flex min-w-40 flex-col py-1">
            {available.map((workspace) => (
              <li key={workspace.id} className="flex">
                <PopoverItem
                  label={workspace.name}
                  onSelect={() => {
                    setPicking(false);
                    onToggleLink(workspace.id, true);
                  }}
                />
              </li>
            ))}
          </ul>
        </ClickPopover>
      )}
    </div>
  );
}

/**
 * I dati dell'opera: **sempre tutti**, con o senza valore.
 *
 * Un campo vuoto è un'informazione — dice che quella biblioteca non l'ha data —
 * e nasconderlo toglieva anche il modo di scriverlo a mano. Ogni riga si
 * corregge con la matita e conserva il valore originale della biblioteca, così
 * la scheda è la stessa per ogni fonte e quello che manca lo puoi mettere tu.
 *
 * I gruppi oltre il primo sono richiudibili e ricordano se sono aperti: la
 * scelta vale per tutta la Biblioteca, non per la singola opera — chi lavora su
 * un tipo di materiale tiene aperti sempre gli stessi.
 */
function DataSection({
  detail,
  onCorrectField,
}: {
  detail: LibrarySourceDetail;
  onCorrectField: (field: SourceField, value: string | null) => Promise<void>;
}) {
  const { t } = useTranslation();
  const openGroups = useUiStore((state) => state.librarySourceGroups);
  const setGroupOpen = useUiStore((state) => state.setLibrarySourceGroupOpen);

  const join = (values: string[]) => values.join(MULTI_VALUE_SEPARATOR);
  const row = (field: SourceField, value: string): SourceFieldSpec => ({
    field,
    label: t(`areas.library.fieldLabels.${field}`),
    value,
    original: detail.original[field],
  });

  const groups: SourceFieldGroup[] = [
    {
      id: 'identity',
      fields: [
        row('title', detail.source.title),
        {
          ...row('kind', t(`areas.library.kindLabels.${detail.source.kind}`, {
            defaultValue: t('areas.library.kindLabels.other'),
          })),
          // Si mostra tradotto, si salva com'è nei dati: senza questa
          // distinzione finirebbe nel database l'etichetta italiana.
          editableValue: detail.source.kind,
          options: SOURCE_KINDS.map((kind) => ({
            value: kind,
            label: t(`areas.library.kindLabels.${kind}`),
          })),
        },
        row('creator', detail.creator ?? ''),
        row('date', detail.date ?? ''),
        row('publisher', detail.publisher ?? ''),
        row('primary_language', detail.source.primaryLanguage ?? ''),
      ],
    },
    {
      id: 'content',
      fields: [
        row('description', detail.description ?? ''),
        row('subjects', join(detail.subjects)),
        row('genre_form', join(detail.genreForm)),
        row('coverage', join(detail.coverage)),
        row('contributors', join(detail.contributors)),
      ],
    },
    {
      id: 'copy',
      fields: [
        row('physical_description', detail.physicalDescription ?? ''),
        row('volume', detail.volume ?? ''),
        row('series', detail.series ?? ''),
        row('standard_identifier', detail.standardIdentifier ?? ''),
      ],
    },
    {
      id: 'provenance',
      fields: [
        row('origin_place', detail.originPlace ?? ''),
        row('provenance', join(detail.provenance)),
        row('related_works', join(detail.relatedWorks)),
      ],
    },
    {
      id: 'rights',
      fields: [row('rights', join(detail.rights)), row('notes', detail.notes ?? '')],
    },
  ];

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <InspectorSection key={group.id} label={t(`areas.library.fieldGroups.${group.id}`)} icon={BookOpenText}
          expanded={openGroups[group.id] ?? (group.id === 'identity')}
          onExpandedChange={(open) => setGroupOpen(group.id, open)}>
          <dl className="mt-3 space-y-2.5">
            {group.fields.map((spec) => (
              <SourceFieldRow
                key={spec.field}
                label={spec.label}
                value={spec.value}
                editableValue={spec.editableValue}
                original={spec.original}
                options={spec.options}
                onSave={(value) => onCorrectField(spec.field, value)}
              />
            ))}
          </dl>
        </InspectorSection>
      ))}
    </div>
  );
}

/** Una riga della scheda: il campo dei dati, come si legge e come si corregge. */
interface SourceFieldSpec {
  field: SourceField;
  label: string;
  value: string;
  editableValue?: string;
  original?: string;
  options?: { value: string; label: string }[];
}

interface SourceFieldGroup {
  id: string;
  fields: SourceFieldSpec[];
}

/** La provenienza dell'opera: riconoscibile a colpo d'occhio, con i
 *  riferimenti specifici della biblioteca — testo semplice, mai una pastiglia
 *  colorata (il design system la vieta per i metadati di provenienza).
 *
 *  Sempre presente, come le altre sezioni anagrafiche: un'opera aggiunta
 *  riconoscendo una segnatura/indirizzo diretto (invece che da un risultato
 *  di ricerca) non porta fondo/pagina web/scheda del catalogo — quei campi
 *  restano «—», la sezione non sparisce. */
function SourceInfoSection({
  detail,
  providerLabel,
  onResyncSource,
}: {
  detail: LibrarySourceDetail;
  providerLabel?: string;
  /** Assente per le opere importate: non c'è una biblioteca da rileggere. */
  onResyncSource?: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [resyncing, setResyncing] = useState(false);
  // Riallineare riguarda quello che la biblioteca dice dell'opera: il comando
  // sta dove si legge la biblioteca, non sotto i dati che andrebbe a cambiare.
  const resync = async () => {
    const confirmed = await confirm({
      title: t('areas.library.resyncTitle'),
      message: t('areas.library.resyncMessage'),
      confirmLabel: t('areas.library.resyncConfirm'),
      danger: true,
    });
    if (!confirmed || !onResyncSource) return;
    setResyncing(true);
    try {
      await onResyncSource();
    } finally {
      setResyncing(false);
    }
  };
  const externalRef = detail.source.externalRef;
  const identifier =
    externalRef && detail.providerKey && externalRef.startsWith(`${detail.providerKey}:`)
      ? externalRef.slice(detail.providerKey.length + 1)
      : externalRef;
  // Un campo per riga, **sempre gli stessi e sempre tutti**: è la stessa regola
  // della scheda dell'opera. Prima tre di questi stavano in un blocco
  // richiudibile che compariva solo quando almeno uno era pieno, quindi la
  // sezione cambiava forma da una biblioteca all'altra e non si poteva vedere
  // cosa quella biblioteca non dà.
  const libraryFields: [string, string][] = [
    [t('areas.library.sourceProviderField'), providerLabel ?? ''],
    [t('areas.library.sourceIdentifierField'), identifier ?? ''],
    [t('areas.library.sourceHoldingField'), detail.holdingInstitution ?? ''],
    [t('areas.library.sourcePageUrlField'), detail.pageUrl ?? ''],
    [t('areas.library.sourceCatalogUrlField'), detail.catalogUrl ?? ''],
  ];

  return (
    <InspectorSection
      icon={Library}
      label={t('areas.library.sourceSection')}
      actions={
        onResyncSource && (
          <IconButton
            size="sm"
            onClick={() => void resync()}
            disabled={resyncing}
            title={t('areas.library.resyncAction')}
          >
            <RefreshCw size={13} className={resyncing ? 'animate-spin' : undefined} />
          </IconButton>
        )
      }
    >
      <dl className="space-y-2.5">
        {libraryFields.map(([label, value]) => (
          <StatBlock
            key={label}
            label={label}
            value={value}
            href={value.startsWith('http') ? value : undefined}
          />
        ))}
      </dl>
    </InspectorSection>
  );
}

const NOTES_SAVE_DELAY_MS = 800;

/** Le note libere sull'opera: sempre di Niki, mai dalla biblioteca — stesso
 *  editor con formattazione già in uso per le note della traduzione, non un
 *  campo a parte scritto da zero. Salva da sola, con un breve ritardo dopo
 *  che si smette di scrivere, come un campo di testo qualunque della scheda. */
function NotesTab({
  sourceId,
  notes,
  onCorrectField,
}: {
  sourceId: string;
  notes: string | null;
  onCorrectField: (field: SourceField, value: string | null) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(notes ?? '');
  const debouncedDraft = useDebounce(draft, NOTES_SAVE_DELAY_MS);
  /** L'ultimo testo **arrivato** al deposito. */
  const savedRef = useRef(notes ?? '');
  /**
   * L'ultimo testo per cui si è provato a salvare, riuscito o no.
   *
   * Sta separato da quello salvato: prima si segnava come salvato il testo
   * appena mandato, e un salvataggio fallito diventava indistinguibile da uno
   * riuscito — nessun tentativo successivo, e uscendo dall'opera la nota si
   * perdeva.
   */
  const attemptRef = useRef<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');

  // Un'altra opera è stata aperta: si riparte dalle sue note, non da quelle
  // lasciate a metà sull'opera precedente.
  useEffect(() => {
    setDraft(notes ?? '');
    savedRef.current = notes ?? '';
    attemptRef.current = null;
    setSaveState('saved');
  }, [sourceId, notes]);

  const save = useCallback(
    async (value: string) => {
      attemptRef.current = value;
      setSaveState('saving');
      try {
        await onCorrectField('notes', value || null);
        savedRef.current = value;
        if (attemptRef.current === value) setSaveState('saved');
      } catch {
        if (attemptRef.current === value) setSaveState('error');
      }
    },
    [onCorrectField],
  );

  useEffect(() => {
    if (debouncedDraft === savedRef.current) return;
    // Un testo già provato non si ritenta da sé: scrivendo si riprova, e
    // sull'errore resta il comando per riprovare quello che c'è.
    if (attemptRef.current === debouncedDraft) return;
    void save(debouncedDraft);
  }, [debouncedDraft, save]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2">
      <span
        className={`flex shrink-0 items-center justify-end gap-1 text-xs ${
          saveState === 'error' ? 'text-editorial-danger' : 'text-editorial-muted'
        }`}
        role="status"
      >
        {saveState === 'saving' ? (
          <Loader2 size={12} className="animate-spin" aria-hidden="true" />
        ) : saveState === 'error' ? (
          <AlertCircle size={12} aria-hidden="true" />
        ) : (
          <Check size={12} aria-hidden="true" />
        )}
        {t(`areas.library.notes${saveState === 'saved' ? 'Saved' : saveState === 'saving' ? 'Saving' : 'SaveError'}`)}
        {saveState === 'error' && (
          <IconButton
            size="xs"
            tone="danger"
            onClick={() => void save(draft)}
            title={t('areas.library.notesRetry')}
          >
            <RefreshCw size={12} />
          </IconButton>
        )}
      </span>
      <MarkdownEditor
        identityKey={sourceId}
        value={draft}
        onChange={setDraft}
        markdownEnabled
        fillHeight
        initialMode="preview"
        placeholder={t('areas.library.notesPlaceholder')}
      />
    </div>
  );
}

/** Comandi sull'opera intera (non su una copia): un pulsante primario per lo
 *  scaricamento e un menu per Archivia/Rimuovi — non più icone sparse in fila. */
function SourceHeaderActions({
  entry,
  onRemoved,
  onSetArchived,
  onRefresh,
}: {
  entry: LibraryCatalogEntry;
  onRemoved: () => Promise<void>;
  onSetArchived: (archived: boolean) => Promise<void>;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const actions = useSourceActions(entry, { onRemove: onRemoved, onSetArchived, onRefresh });
  const { busy, runningJob, archived, summary } = actions;

  return (
    <div className="flex shrink-0 items-center gap-1">
      <span className="mr-1 flex h-6 w-6 items-center justify-center text-caption text-editorial-muted">
        {runningJob ? (
          <Tooltip label={t('areas.library.downloadRunning')} side="top">
            <span className="text-editorial-accent">{Math.round(runningJob.progress * 100)}%</span>
          </Tooltip>
        ) : summary.availability === 'complete' ? (
          <Tooltip label={t('areas.library.availabilityComplete')} side="top">
            <span aria-label={t('areas.library.availabilityComplete')}>
              <Check size={15} />
            </span>
          </Tooltip>
        ) : null}
      </span>
      <ClickPopover
        open={menuOpen}
        onOpenChange={setMenuOpen}
        trigger={
          <IconButton size="md" title={t('areas.library.moreActions')} ariaPressed={menuOpen}>
            <MoreVertical size={15} />
          </IconButton>
        }
      >
        <div className="min-w-44 py-1">
          <MenuActionRow
            icon={archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
            label={archived ? t('areas.library.restore') : t('areas.library.archive')}
            onClick={() => { setMenuOpen(false); void actions.toggleArchived(); }}
            disabled={busy}
          />
          <MenuActionRow
            icon={<Trash2 size={14} />}
            label={t('areas.library.remove')}
            tone="danger"
            onClick={() => { setMenuOpen(false); void actions.askRemoval(); }}
            disabled={busy}
          />
        </div>
      </ClickPopover>
    </div>
  );
}

/**
 * Le collezioni dell'opera: etichette che si aggiungono e si tolgono, sempre
 * reversibili. Toglierne una non tocca l'opera né le altre collezioni.
 */
function CollectionPicker({
  collections,
  memberIds,
  onSetCollection,
  onCreateCollection,
}: {
  collections: SourceCollection[];
  memberIds: string[];
  onSetCollection: (collectionId: string, member: boolean) => Promise<void>;
  onCreateCollection: (name: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const [newName, setNewName] = useState('');
  const member = new Set(memberIds);
  const available = collections.filter((collection) => !member.has(collection.id));

  const create = () => {
    const name = newName.trim();
    if (!name) return;
    void onCreateCollection(name);
    setNewName('');
    setPicking(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-1">
      {collections
        .filter((collection) => member.has(collection.id))
        .map((collection) => (
          <LinkChip
            key={collection.id}
            label={collection.name}
            hint={t('areas.library.removeFromCollection', { name: collection.name })}
            onClick={() => void onSetCollection(collection.id, false)}
          />
        ))}
      <ClickPopover
        open={picking}
        onOpenChange={setPicking}
        trigger={
          <IconButton size="sm" title={t('areas.library.addToCollection')} ariaPressed={picking}>
            <Tags size={13} />
          </IconButton>
        }
      >
        <div className="flex min-w-52 flex-col gap-1 p-2">
          {available.map((collection) => (
            <PopoverItem
              key={collection.id}
              label={collection.name}
              onSelect={() => {
                setPicking(false);
                void onSetCollection(collection.id, true);
              }}
            />
          ))}
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') create();
            }}
            placeholder={t('areas.library.newCollectionPlaceholder')}
            aria-label={t('areas.library.newCollectionLabel')}
            className={`${FIELD_CLASSNAME} py-1 text-xs`}
          />
        </div>
      </ClickPopover>
    </div>
  );
}
