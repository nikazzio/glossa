import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eraser, Eye, Images, Loader2, Minimize2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ClickPopover, Hint, IconButton, Select, StatBlock, StatRow } from '../ui';
import { useJobsStore } from '../../stores/jobsStore';
import { enqueueSourceDownload, isTerminal } from '../../services/jobsService';
import { versionProviderKey } from '../../services/libraryService';
import {
  versionInventory,
  type SizeFolder,
} from '../../services/inventoryService';
import { excludedPages } from '../../services/excludedPagesService';
import { enqueuePdfExtraction } from '../../services/pdfImportService';
import { errorMessage, logger } from '../../utils/logger';
import {
  enqueueOptimization,
  getOptimizeQuality,
  OPTIMIZE_QUALITIES,
} from '../../services/optimizeService';
import {
  DEFAULT_SIZE_CAP,
  getVersionSizeCap,
  setVersionSizeCap,
  SIZE_CAPS,
} from '../../services/downloadSettingsService';
import { confirm } from '../../stores/confirmStore';
import { freeVersionSize } from '../../services/vaultService';
import { toast } from 'sonner';
import { humanSize } from '../../utils';
import { resolutionLabel } from '../../utils/resolutionLabel';
import { InspectorSection } from './InspectorSection';
import { VersionTechnicalData, WorkLinks } from './VersionTechnicalData';
import { OpenPageSection, type ShownPage } from './OpenPageSection';
import type { PageStatus } from '../viewer/PageViewer';
import { DocumentBlock } from './DocumentBlock';
import { isImportUrl } from '../../services/importedCopies';
import type {
  IIIFProvider,
  LibraryCatalogEntry,
  LibrarySourceDetail,
  LibrarySourceVersion,
} from '../../types';

/** La misura scritta nella configurazione di un lavoro di scaricamento, per
 *  sapere davvero cosa **quel** lavoro ha portato a casa — e non quello che
 *  la preferenza dice adesso, che può essere cambiata nel frattempo. */
function sizeTagOfConfig(config: string): string | null {
  try {
    const parsed = JSON.parse(config) as { sizeTag?: unknown };
    return typeof parsed.sizeTag === 'string' ? parsed.sizeTag : null;
  } catch {
    return null;
  }
}

/** Le copie digitali dell'opera: per ognuna, cosa è (manifesto IIIF, PDF,
 *  altro), quanto ne hai sul computer — a ogni risoluzione davvero presente,
 *  non solo quella con cui è stata scaricata — e i comandi per cambiarlo:
 *  scaricare a una nuova risoluzione, ricavarne una compressa senza toccare
 *  l'originale, verificare o liberare spazio. Ogni copia è autosufficiente:
 *  non solo quella con cui l'opera è stata trovata. Archiviare e rimuovere
 *  restano nel menu dell'intestazione, perché riguardano l'opera intera, non
 *  una copia sola. */
export function CopiesSection({
  detail,
  entry,
  onRefresh,
  onManifestImported,
  openVersionId = null,
  viewedLocalSize = null,
  onViewLocalSize,
  reloadToken = 0,
  provider,
  shownPage = null,
  pageStatus = null,
  localPdfIds,
}: {
  detail: LibrarySourceDetail;
  entry?: LibraryCatalogEntry;
  onRefresh: () => void;
  onManifestImported?: () => void;
  /** Cambia quando qualcosa fuori da questa scheda ha toccato i file — una
   *  pagina conservata dal visore: le versioni locali si rileggono. */
  reloadToken?: number;
  /** La digitalizzazione che il visore sta mostrando: solo le sue versioni
   *  locali si possono aprire da qui. */
  openVersionId?: string | null;
  /** La versione locale che il visore sta leggendo, quando è stata scelta. */
  viewedLocalSize?: string | null;
  onViewLocalSize?: (versionId: string, sizeTag: string) => void;
  /** La biblioteca di questa copia: serve ai collegamenti dei dati tecnici. */
  provider?: IIIFProvider;
  /** La pagina aperta nel visore, per darne gli indirizzi fra i dati tecnici. */
  shownPage?: ShownPage | null;
  /** La pagina che il visore sta aprendo o ha appena fallito, quando è
   *  diversa da `shownPage`. */
  pageStatus?: PageStatus | null;
  /** Il PDF è disponibile sul disco per estrarre o ripristinare pagine. */
  localPdfIds: string[];
}) {
  const { t } = useTranslation();
  const imageVersions = detail.versions.filter((version) => version.versionKind !== 'pdf')
    .sort((left, right) => Number(isImportUrl(left.sourceUrl)) - Number(isImportUrl(right.sourceUrl)));
  const documents = detail.versions.filter((version) => version.versionKind === 'pdf');
  const documentVersion = documents.find((v) => openVersionId === v.id || openVersionId === v.id + '-img');
  const pdfLocal = !!documentVersion && localPdfIds.includes(documentVersion.id);
  const remoteImages = imageVersions.filter((version) => version.versionKind === 'iiif_manifest'
    && version.sourceUrl && !isImportUrl(version.sourceUrl));
  const pendingDeclarations = remoteImages.filter((version) =>
    !documents.some((pdf) => pdf.declarationOrigin === version.id));
  const extracted = imageVersions.find((version) => version.id === `${documentVersion?.id}-img`);
  const readingPdf = Boolean(documentVersion && openVersionId === documentVersion.id);
  const opened = readingPdf && shownPage ? extracted : imageVersions.find((version) => version.id === openVersionId && version.versionKind === 'iiif_manifest');
  const extracting = useJobsStore((state) => state.jobs.some((job) =>
    job.id === `extract:${documentVersion?.id}` && !isTerminal(job)));
  const [capRevision, setCapRevision] = useState(0);
  const versionLabel = (version: LibrarySourceVersion) => {
    if (isImportUrl(version.sourceUrl)) return t('areas.library.extractedImages');
    if (version.versionKind !== 'iiif_manifest') return t(`areas.library.versionKindLabels.${version.versionKind}`);
    return remoteImages.length > 1 ? t('areas.library.namedLibraryImages', { name: version.label }) : t('areas.library.libraryImages');
  };
  const renderDetails = (version: LibrarySourceVersion, parent = documents.find(v => v.id + '-img' === version.id)) => (
    <>
      <CopyDetails
        version={version}
        documentVersion={parent ?? null}
        pdfLocal={!!parent && localPdfIds.includes(parent.id)}
        onCapChanged={() => setCapRevision((value) => value + 1)}
        entry={entry && version.id === entry.versionId ? entry : undefined}
        onRefresh={onRefresh}
        reloadToken={reloadToken}
        isOpenInViewer={version.id === openVersionId}
        viewedLocalSize={viewedLocalSize}
        onViewLocalSize={onViewLocalSize}
      />
      <VersionTechnicalData version={version} shownPage={version.id === openVersionId ? shownPage : null} />
    </>
  );
  return (
    <div className="min-w-0 space-y-5">
      {opened && <CurrentPage key={opened.id} version={opened} shownPage={shownPage} pageStatus={pageStatus}
        pdfContext={readingPdf}
        restorePdfId={pdfLocal && opened.id === extracted?.id ? documentVersion?.id : undefined}
        locked={extracting && opened.id === extracted?.id} capRevision={capRevision} onRefresh={onRefresh} />}
      {(documents.length ? documents : [null]).map((pdf, index) => {
        const images = imageVersions.find((version) => version.id === pdf?.id + '-img');
        const origin = remoteImages.find((version) => version.id === pdf?.declarationOrigin);
        return <DocumentBlock key={pdf?.id ?? 'absent'} name={documents.length > 1 ? 'PDF ' + (index + 1) : 'PDF'}
          sourceId={detail.source.id} manifests={index === 0 ? pendingDeclarations : []}
          manifestProviderKey={origin?.providerKey ?? (remoteImages.length === 1 ? remoteImages[0].providerKey : null)}
          documentVersion={pdf} extractedVersionId={images?.id} onChanged={onRefresh}
          onManifestImported={onManifestImported} reloadToken={reloadToken}>
          {images ? renderDetails(images) : <InactiveImageFiles reason={t('areas.library.noExtractedImages')} />}
        </DocumentBlock>;
      })}
      {remoteImages.length === 0 && (
        <InspectorSection label={t('areas.library.libraryImages')} icon={Images}>
          <div className="flex items-center gap-2">
            <Select className="min-w-0 flex-1" disabled ariaLabel={t('areas.library.sizeCap')} value="" onChange={() => {}}
              options={[{ value: '', label: t('areas.library.noOnlineImages') }]} />
            <IconButton size="sm" disabled title={t('areas.library.noOnlineImages')}><Download size={13} /></IconButton>
          </div>
          <InactiveImageFiles reason={t('areas.library.noOnlineImages')} />
        </InspectorSection>
      )}
      {imageVersions.filter((version) => !documents.some((pdf) => pdf.id + '-img' === version.id)).map((version) => (
        <InspectorSection key={version.id} label={versionLabel(version)} icon={Images}>
          {renderDetails(version)}
        </InspectorSection>
      ))}
      <WorkLinks detail={detail} provider={provider} />
    </div>
  );
}

function InactiveImageFiles({ reason, pages = '—' }: { reason: string; pages?: string }) {
  const { t } = useTranslation();
  const commands = [
    { icon: Eye, label: 'localVersionRead' }, { icon: ShieldCheck, label: 'verify' },
    { icon: Minimize2, label: 'compressAction' }, { icon: Eraser, label: 'freeSizeAction' },
  ] as const;
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-1">{commands.map(({ icon: Icon, label }) => (
      <IconButton key={label} size="sm" disabled title={`${t(`areas.library.${label}`)} · ${reason}`}>
        <Icon size={13} />
      </IconButton>
    ))}</div>
    <StatRow label={t('areas.library.pagesField')} value={pages} />
    <StatRow label={t('areas.library.localVersionSpace')} value="—" />
    <StatBlock label={t('areas.library.statusField')} value={reason} />
  </div>;
}

function CurrentPage({ version, shownPage, pageStatus, locked, capRevision, onRefresh, pdfContext, restorePdfId }: {
  version: LibrarySourceVersion;
  shownPage: ShownPage | null;
  pageStatus: PageStatus | null;
  locked: boolean;
  capRevision: number;
  pdfContext: boolean;
  restorePdfId?: string;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<{ provider: string; size: string | null; cap: string }>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    void Promise.allSettled([versionInventory(version.id), getVersionSizeCap(version.id),
      version.providerKey ?? versionProviderKey(version.id)] as const).then(([inventory, cap, key]) => {
      if (!current) return;
      const local = inventory.status === 'fulfilled' ? inventory.value : null;
      const provider = local?.providerKey ?? (key.status === 'fulfilled' ? key.value : version.providerKey);
      setFailed(inventory.status === 'rejected' || (!provider && key.status === 'rejected'));
      setSettings({ provider: provider ?? 'generic', size: local?.principal ?? null,
        cap: (cap.status === 'fulfilled' ? cap.value : null) ?? DEFAULT_SIZE_CAP });
    });
    return () => { current = false; };
  }, [version, capRevision, retry]);
  return <>
    <OpenPageSection version={version} providerKey={settings?.provider ?? version.providerKey ?? 'generic'}
      shownPage={shownPage} pageStatus={pageStatus} pdfContext={pdfContext} restorePdfId={restorePdfId} bookSize={settings?.size ?? null}
      sizeCap={settings?.cap ?? DEFAULT_SIZE_CAP} extracted={isImportUrl(version.sourceUrl)}
      locked={locked || !settings || failed} onChanged={onRefresh} />
    {failed && <InventoryError onRetry={() => setRetry((value) => value + 1)} label={t('areas.library.inventoryFailed')} />}
  </>;
}

function InventoryError({ label, onRetry }: { label: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return <div className="flex flex-wrap items-center justify-between gap-2">
    <span role="status" className="text-xs text-editorial-warning">{label}</span>
    <IconButton size="sm" title={t('common.retry')} onClick={onRetry}><RefreshCw size={13} /></IconButton>
  </div>;
}

/** Quanto c'è sul computer di questa copia, a ogni risoluzione: lo chiede al
 *  motore, che legge le cartelle. La riga di catalogo ne porta una fotografia,
 *  scattata all'apertura della Biblioteca, e serve solo per il conteggio
 *  atteso e la chiave della biblioteca: dopo uno scaricamento o una
 *  compressione quella fotografia è vecchia, e mostrarla significava non far
 *  comparire la versione appena creata. */
function CopyDetails({
  version,
  documentVersion,
  pdfLocal,
  entry,
  onRefresh,
  reloadToken,
  isOpenInViewer,
  viewedLocalSize,
  onViewLocalSize,
  onCapChanged,
}: {
  version: LibrarySourceVersion;
  /** La copia PDF della stessa opera, quando la biblioteca l'ha dichiarata. */
  documentVersion: LibrarySourceVersion | null;
  /** La copia a immagini estratta dal PDF, se c'è. */
  pdfLocal: boolean;
  onCapChanged: () => void;
  entry?: LibraryCatalogEntry;
  onRefresh: () => void;
  reloadToken: number;
  isOpenInViewer: boolean;
  viewedLocalSize: string | null;
  onViewLocalSize?: (versionId: string, sizeTag: string) => void;
}) {
  const { t } = useTranslation();
  const jobs = useJobsStore((state) => state.jobs);
  const [inventoryFailed, setInventoryFailed] = useState(false);
  const [localSizes, setLocalSizes] = useState<SizeFolder[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [excludedList, setExcludedList] = useState<number[]>([]);
  const excluded = excludedList.length;
  const providerKeyRef = useRef<string | null>(null);

  // Si rilegge anche quando il catalogo l'aveva già dato: dopo una
  // compressione o una cancellazione la lista delle misure è cambiata, e la
  // fotografia scattata dal catalogo all'apertura non lo sa.
  // Sempre dal deposito, anche quando il catalogo aveva già una fotografia:
  // dopo una compressione, uno scaricamento o una cancellazione le cartelle
  // sono cambiate, e quella fotografia è di prima.
  useEffect(() => {
    let cancelled = false;
    void versionInventory(version.id).then((result) => {
      if (!cancelled) {
        setInventoryFailed(false);
        setLocalSizes(result?.sizes ?? []);
      }
    }).catch(() => { if (!cancelled) setInventoryFailed(true); });
    return () => {
      cancelled = true;
    };
  }, [version, reloadTick, reloadToken]);

  const reload = () => setReloadTick((tick) => tick + 1);

  /** Un lavoro ha cambiato i file: rilegge il deposito e la riga di catalogo. */
  const reloadAll = () => {
    reload();
    onRefresh();
  };

  const providerKey = async () => {
    if (providerKeyRef.current) return providerKeyRef.current;
    const key = entry?.providerKey ?? version.providerKey ?? (await versionProviderKey(version.id)) ?? 'generic';
    providerKeyRef.current = key;
    return key;
  };


  // Le pagine tolte di proposito non sono un buco: vanno dette, altrimenti la
  // copia sembra incompleta per un guasto.
  useEffect(() => {
    let cancelled = false;
    void excludedPages(version.id)
      .then((pages) => {
        if (!cancelled) setExcludedList([...pages].sort((a, b) => a - b));
      })
      .catch(() => {
        if (!cancelled) setExcludedList([]);
      });
    return () => {
      cancelled = true;
    };
  }, [version, reloadToken, reloadTick]);

  const reading = localSizes === null;
  const expectedPages = version.expectedPages ?? entry?.expectedPages ?? 0;
  const sizes = localSizes ?? [];
  const localBytes = sizes.reduce((sum, size) => sum + size.bytes, 0);
  const hasLocalPages = sizes.some((size) => size.pages > 0);
  const runningDownload = jobs.some((job) => job.id === `download:${version.id}` && !isTerminal(job));
  const lastDownload = jobs.find((job) => job.id === `download:${version.id}`);
  const extracted = isImportUrl(version.sourceUrl);
  const extractJob = extracted ? jobs.find((job) => job.id === `extract:${documentVersion?.id}`) : undefined;
  const extracting = Boolean(extractJob && !isTerminal(extractJob));
  const recover = async (page?: number) => {
    if (!documentVersion || !pdfLocal) return;
    setBusy(true);
    try {
      useJobsStore.getState().applyChange(await enqueuePdfExtraction(documentVersion.id, page));
    } catch (error) {
      logger.warn('library.document.extractFailed', { reason: errorMessage(error) });
      toast.error(t('areas.library.extractFailed'));
    } finally {
      setBusy(false);
    }
  };
  // Una compressione finita ha cambiato le cartelle: la lista delle versioni
  // locali va riletta, altrimenti la copia appena ricavata non compare finché
  // non si riapre l'opera. Un download fallito o annullato rilegge anche lui —
  // le pagine già arrivate potrebbero essere cambiate — ma **non consolida**:
  // quello lo fa solo il ramo qui sotto, e solo a scaricamento riuscito.
  const finishedOptimizeJobs = jobs.filter(
    (job) => job.id.startsWith(`optimize:${version.id}:`) && isTerminal(job),
  ).length;

  useEffect(() => {
    if (finishedOptimizeJobs === 0) return;
    setReloadTick((tick) => tick + 1);
  }, [finishedOptimizeJobs]);

  // Un download **riuscito** porta l'opera a una misura sola: le altre se ne
  // vanno adesso, non prima, così un guasto di rete non lascia il libro senza
  // niente. La misura da tenere è quella che **quel lavoro** ha scaricato
  // davvero — letta dalla sua configurazione — e non la preferenza corrente:
  // cambiarla mentre lo scaricamento era ancora in corso cancellava altrimenti
  // la copia appena arrivata invece di una vecchia.
  const completedDownload = jobs.find(
    (job) => job.id === `download:${version.id}` && job.status === 'completed',
  );
  // Chiave primitiva e non l'oggetto lavoro: lo stesso completamento non deve
  // far ripartire il consolidamento a ogni nuovo render, ma un rilancio con
  // un'altra misura — stesso identificativo, configurazione diversa — sì.
  const completedDownloadKey = completedDownload
    ? `${completedDownload.id}:${completedDownload.config}`
    : null;

  const consolidate = useCallback(async (kept: string) => {
    const inventory = await versionInventory(version.id);
    if (!inventory) return;
    const extra = inventory.sizes.filter((size) => size.sizeTag !== kept && !size.derived);
    if (extra.length === 0) return;
    for (const size of extra) {
      await freeVersionSize(inventory.providerKey ?? 'generic', version.id, size.sizeTag, false);
    }
    logger.info('library.version.consolidated', {
      versionId: version.id,
      kept,
      removed: extra.length,
    });
  }, [version.id]);

  const seenDownload = useRef(completedDownloadKey);
  useEffect(() => {
    if (seenDownload.current === completedDownloadKey) return;
    seenDownload.current = completedDownloadKey;
    if (!completedDownload) return;
    const kept = sizeTagOfConfig(completedDownload.config) ?? DEFAULT_SIZE_CAP;
    void consolidate(kept).catch((error: unknown) => {
      logger.warn('library.version.consolidateFailed', { reason: errorMessage(error) });
    });
    setReloadTick((tick) => tick + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `completedDownloadKey` è la chiave primitiva voluta: `completedDownload` cambierebbe riferimento a ogni render senza motivo.
  }, [completedDownloadKey, consolidate]);

  const startDownload = async (sizeTag: string) => {
    if (!version.sourceUrl) return;
    const job = await enqueueSourceDownload({
      providerKey: await providerKey(),
      manifestUrl: version.sourceUrl,
      versionId: version.id,
      sizeTag,
    });
    useJobsStore.getState().applyChange(job);
    toast.success(t('areas.library.downloadQueued'));
  };

  const verify = async (size: SizeFolder) => {
    setBusy(true);
    try {
      const current = await versionInventory(version.id);
      const pages = current?.sizes.find((copy) => copy.sizeTag === size.sizeTag && copy.derived === size.derived);
      const count = pages?.pages ?? 0;
      const exclusions = await excludedPages(version.id);
      reload();
      if (expectedPages <= 0) {
        toast.info(t('areas.library.verifyNoExpected', { count }));
        return;
      }
      // Stessa formula di "completo" usata sulla riga della misura: le pagine
      // escluse di proposito non sono un buco, e senza contarle qui il
      // comando proponeva di riscaricare quello che avevi già deciso di non
      // avere.
      const missing = Math.max(0, expectedPages - count - (pages?.missing ?? 0) - exclusions.size);
      if (missing === 0) {
        toast.success(t('areas.library.verifyIntact', { count }));
        return;
      }
      if (extracted && !pdfLocal) {
        toast.info(t('areas.library.recoverNeedsPdf'));
        return;
      }
      const confirmed = await confirm({
        title: t('areas.library.verifyMissingTitle', { count: missing }),
        message: t(extracted ? 'areas.library.recoverImages' : 'areas.library.verifyMissingMessage', { total: expectedPages }),
        confirmLabel: t(extracted ? 'areas.library.restoreMissing' : 'areas.library.verifyDownloadMissing'),
      });
      if (confirmed && extracted) await recover();
      else if (confirmed) await startDownload(size.sizeTag);
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      toast.error(
        reason.includes('vault_unreachable') ? t('areas.library.vaultUnreachable') : t('areas.library.verifyFailed'),
        { description: reason },
      );
    } finally {
      setBusy(false);
    }
  };


  const freeSizeRow = (size: SizeFolder) => async () => {
    const confirmed = await confirm({
      title: t('areas.library.freeSizeTitle', { size: humanSize(size.bytes) }),
      message: t('areas.library.freeSizeMessage'),
      confirmLabel: t('areas.library.freeSpaceConfirm'),
      danger: true,
    });
    if (!confirmed) return;
    try {
      const freed = await freeVersionSize(await providerKey(), version.id, size.sizeTag, size.derived);
      toast.success(t('areas.library.freeSpaceDone', { size: humanSize(freed.freedBytes) }));
      reloadAll();
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      if (reason.includes('version_work_in_progress')) {
        toast.info(t('areas.library.filesBusy'));
        return;
      }
      toast.error(t('areas.library.freeSpaceFailed'), { description: reason });
    }
  };

  return (
    <div className="space-y-3">
      <section className="min-w-0 space-y-3">
        {reading && !inventoryFailed && <span role="status" className="text-xs text-editorial-muted">{t('areas.library.inventoryLoading')}</span>}
        {inventoryFailed && <InventoryError label={t('areas.library.inventoryFailed')} onRetry={reload} />}
        {isImportUrl(version.sourceUrl) ? (
          <div className="space-y-2">
            {extractJob?.error?.includes('extraction_incomplete:') && <StatBlock
              label={t('areas.library.missingImages')} value={extractJob.error.split('extraction_incomplete:')[1]} />}
            <RestoreExcluded pages={excludedList} disabled={!pdfLocal || extracting || busy} onRestore={recover} />
          </div>
        ) : version.versionKind === 'iiif_manifest' ? (
          <DownloadRow
            version={version}
            existingSizes={sizes}
            expectedPages={expectedPages}
            excluded={excluded}
            disabled={busy || runningDownload || !version.sourceUrl}
            onDownloaded={reloadAll}
            onCapChanged={onCapChanged}
          />
        ) : (
          <p className="text-xs text-editorial-muted">{t('areas.library.downloadOnlyImages')}</p>
        )}

        {sizes.length > 1 && <StatRow label={t('areas.library.occupiedField')} value={humanSize(localBytes)} />}

        {!extracted && version.versionKind === 'iiif_manifest' && !reading && !hasLocalPages && (
          <p className="text-xs text-editorial-muted">
            {lastDownload?.status === 'error'
              ? t('areas.library.localVersionLastDownloadFailed')
              : t('areas.library.localVersionNeverDownloaded')}
          </p>
        )}

        {excluded > 0 && (
          // Dichiarate qui e non dentro una misura: l'esclusione vale per la
          // copia, e una copia «incompleta» senza spiegazione sembra guasta.
          <p className="text-xs text-editorial-muted">
            {t('areas.library.excludedPagesCount', { count: excluded })}
          </p>
        )}
        {sizes.length === 0 && <InactiveImageFiles
          reason={t(inventoryFailed ? 'areas.library.inventoryFailed' : reading ? 'areas.library.inventoryLoading' : 'areas.library.noLocalImages')}
          pages={expectedPages && !reading && !inventoryFailed ? t('areas.library.resolutionPages', { done: 0, total: expectedPages }) : '—'}
        />}
        {sizes.length > 0 && (
          <div className="space-y-4 pt-1">
            {sizes.map((size) => (
              <ResolutionRow
                key={`${size.sizeTag}-${size.derived ? 'derived' : 'native'}`}
                version={version}
                size={size}
                onCompressed={reloadAll}
                expectedPages={expectedPages}
                extracted={extracted}
                extracting={extracting}
                viewing={isOpenInViewer && viewedLocalSize === size.sizeTag}
                onView={() => onViewLocalSize?.(version.id, size.sizeTag)}
                onFree={freeSizeRow(size)}
                onVerify={() => verify(size)}
                excluded={excluded}
              />
            ))}
          </div>
        )}

      </section>
    </div>
  );
}

/** Una risoluzione già presente sul computer: quante pagine (su quante
 *  dichiarate), quanto occupa, se è l'originale o una copia ricavata in
 *  locale, e il comando per liberare solo questa — senza toccare le altre. */
function ResolutionRow({
  version,
  size,
  expectedPages,
  extracted,
  extracting,
  viewing,
  onView,
  onFree,
  onVerify,
  onCompressed,
  excluded,
}: {
  version: LibrarySourceVersion;
  size: SizeFolder;
  /** Pagine tolte di proposito: non sono un buco, e senza contarle la copia
   *  resterebbe «incompleta» per sempre. */
  excluded: number;
  expectedPages: number;
  /** Vero quando il visore sta leggendo proprio questa versione. */
  extracted: boolean;
  extracting: boolean;
  viewing: boolean;
  onView: () => void;
  /** Presente solo per la digitalizzazione aperta nel visore. */
  onFree: () => Promise<void>;
  onVerify: () => Promise<void>;
  onCompressed: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const pagesLabel =
    expectedPages > 0
      ? t('areas.library.resolutionPages', { done: size.pages, total: expectedPages })
      : t('areas.library.pageCount', { count: size.pages });
  // Le pagine che la biblioteca dichiara di non servire non sono un buco: una
  // versione con tutte quelle servite è completa, ed è lo stesso conto che fa
  // la disponibilità nel catalogo.
  const complete = expectedPages > 0 && size.pages + size.missing + excluded >= expectedPages;

  return (
    <div className="space-y-2 border-l border-rule pl-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0 truncate font-display text-sm italic text-editorial-ink">
          {extracted ? t('areas.library.pdfPageImages') : resolutionLabel(size.sizeTag, t)}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <IconButton size="sm" tone={viewing ? 'accent' : 'default'} ariaPressed={viewing}
            disabled={size.pages === 0 || viewing} onClick={onView}
            title={t(viewing ? 'areas.library.localVersionBeingRead' : 'areas.library.localVersionRead')}>
            <Eye size={13} />
          </IconButton>
          {/* I tre comandi che riguardano queste pagine, nell'ordine in cui si
              usano: controlla, alleggerisci, elimina. */}
          <IconButton
            size="sm"
            onClick={() => {
              setBusy(true);
              void onVerify().finally(() => setBusy(false));
            }}
            disabled={busy || extracting}
            title={t('areas.library.verify')}
          >
            <ShieldCheck size={13} />
          </IconButton>
          {/* Una copia già ridotta non si ricomprime: il motore la rifiuta, e
              offrire il comando prometterebbe qualcosa che non succede. */}
          <CompressPopover
              disabled={extracting || size.derived || size.pages === 0}
              version={version}
              sourceTag={size.sizeTag}
              onRefresh={onCompressed}
            />
          <IconButton
            size="sm"
            tone="danger"
            onClick={() => {
              setBusy(true);
              void onFree().finally(() => setBusy(false));
            }}
            disabled={busy || extracting}
            title={t('areas.library.freeSizeAction')}
          >
            <Eraser size={13} />
          </IconButton>
        </span>
      </div>
      {/* Una riga per informazione: su una riga sola erano quattro dati
          separati da punti, illeggibili in una colonna stretta. */}
      <dl className="space-y-1 pl-0.5">
        <StatRow
          label={t('areas.library.localVersionOrigin')}
          value={
            size.derived
              ? t('areas.library.localVersionDerived')
              : t(extracted ? 'areas.library.extractedImages' : 'areas.library.localVersionDownloaded')
          }
        />
        <StatRow label={t('areas.library.pagesField')} value={pagesLabel} />
        {size.largestPage && (
          <StatRow label={t('areas.library.largestPageField')}
            value={t('areas.library.pagePixels', { width: size.largestPage[0], height: size.largestPage[1] })} />
        )}
        <StatRow label={t('areas.library.localVersionSpace')} value={humanSize(size.bytes)} />
        <StatRow
          label={t('areas.library.statusField')}
          value={t(extracting ? 'areas.library.extractPending' : expectedPages <= 0 ? 'areas.library.totalUnknown' : complete ? 'areas.library.localVersionComplete' : 'areas.library.localVersionPartial')}
        />
        {size.missing > 0 && (
          <StatRow
            label={t('areas.library.localVersionNotServedLabel')}
            value={String(size.missing)}
          />
        )}
      </dl>
    </div>
  );
}

/** A che risoluzione scaricare **una nuova** cartella di misura — mirata, non
 *  un'impostazione da un'altra parte: il comando legge sempre quella scelta
 *  qui, e resta acceso finché quella specifica risoluzione non è davvero
 *  completa. */
function DownloadRow({
  version,
  existingSizes,
  expectedPages,
  excluded,
  disabled,
  onDownloaded,
  onCapChanged,
}: {
  version: LibrarySourceVersion;
  existingSizes: SizeFolder[];
  expectedPages: number;
  /** Pagine tolte di proposito: come per la riga della misura, non sono un
   *  buco da colmare. */
  excluded: number;
  disabled: boolean;
  /** Lo scaricamento è partito: chi mostra le versioni locali deve rileggere. */
  onDownloaded: () => void;
  onCapChanged: () => void;
}) {
  const { t } = useTranslation();
  const applyChange = useJobsStore((state) => state.applyChange);
  const [cap, setCap] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void getVersionSizeCap(version.id).then((stored) => {
      if (!cancelled) setCap(stored ?? DEFAULT_SIZE_CAP);
    });
    return () => {
      cancelled = true;
    };
  }, [version.id]);

  const changeCap = async (value: string) => {
    setCap(value);
    await setVersionSizeCap(version.id, value);
    onCapChanged();
  };

  const targetSize = existingSizes.find((size) => size.sizeTag === cap);
  const isComplete =
    Boolean(targetSize) &&
    expectedPages > 0 &&
    targetSize!.pages + targetSize!.missing + excluded >= expectedPages;

  const download = async () => {
    if (!cap || !version.sourceUrl) return;
    // Di un'opera si tiene una misura sola: chiederne un'altra sostituisce
    // quella che c'è, e va detto prima — non dopo, quando lo spazio è già
    // sparito. Le altre misure si cancellano a scaricamento riuscito, così un
    // guasto di rete non lascia l'opera senza niente.
    const replaced = existingSizes.filter((size) => size.sizeTag !== cap && size.pages > 0);
    if (replaced.length > 0) {
      const confirmed = await confirm({
        title: t('areas.library.downloadReplaceTitle', { size: resolutionLabel(cap, t) }),
        message: t('areas.library.downloadReplaceMessage', {
          sizes: replaced.map((size) => resolutionLabel(size.sizeTag, t)).join(' · '),
        }),
        confirmLabel: t('areas.library.downloadReplaceConfirm'),
      });
      if (!confirmed) return;
    }
    setDownloading(true);
    try {
      const providerKey = version.providerKey ?? (await versionProviderKey(version.id)) ?? 'generic';
      const job = await enqueueSourceDownload({
        providerKey,
        manifestUrl: version.sourceUrl,
        versionId: version.id,
        sizeTag: cap,
      });
      applyChange(job);
      onDownloaded();
      toast.success(t('areas.library.downloadQueued'));
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      // Il motore tiene un lavoro per digitalizzazione: chiedere una misura
      // diversa mentre ne sta scaricando un'altra va detto, non ignorato.
      const running = reason.match(/download_in_progress:(.*)$/);
      if (running) {
        toast.info(
          t('areas.library.downloadInProgress', { size: resolutionLabel(running[1].trim(), t) }),
        );
        return;
      }
      toast.error(t('areas.library.downloadFailed'), { description: reason });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 py-2">
      <Hint label={t(version.providerKey === 'gallica' ? 'areas.library.downloadResolutionHintGallica' : 'areas.library.downloadResolutionHint')} />
      <Select
        value={cap ?? ''}
        onChange={(value) => void changeCap(value)}
        ariaLabel={t('areas.library.sizeCap')}
        className="min-w-0 flex-1"
        options={SIZE_CAPS.map((value) => ({ value, label: resolutionLabel(value, t) }))}
      />
      <IconButton
        size="sm"
        onClick={() => void download()}
        disabled={disabled || !cap || downloading || isComplete}
        title={isComplete ? t('areas.library.resolutionComplete') : t('areas.library.downloadWholeBook')}
      >
        {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
      </IconButton>
    </div>
  );
}

/**
 * Ricomprime le pagine della copia **sul posto**: stessi pixel, meno byte.
 *
 * Non crea una seconda copia del libro — di copie se ne tiene una — e non è
 * reversibile: l'originale non resta da nessuna parte e per riavere la qualità
 * di prima si riscarica dalla biblioteca. Si sceglie solo la qualità.
 */
function CompressPopover({
  version,
  sourceTag,
  disabled,
  onRefresh,
}: {
  version: LibrarySourceVersion;
  /** La misura della copia: la riga che ospita il comando. */
  sourceTag: string;
  disabled: boolean;
  onRefresh: () => void;
}) {
  const { t } = useTranslation();
  const applyChange = useJobsStore((state) => state.applyChange);
  const jobs = useJobsStore((state) => state.jobs);
  const [open, setOpen] = useState(false);
  const [quality, setQuality] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const running = jobs.some((job) => job.id.startsWith(`optimize:${version.id}:`) && !isTerminal(job));

  useEffect(() => {
    if (!open || quality !== null) return;
    void getOptimizeQuality().then(setQuality);
  }, [open, quality]);

  const confirmCompress = async () => {
    if (quality === null) return;
    const confirmed = await confirm({
      title: t('areas.library.compressTitle'),
      message: t(isImportUrl(version.sourceUrl) ? 'areas.library.compressExtracted' : 'areas.library.compressMessage'),
      confirmLabel: t('areas.library.compressConfirm'),
      danger: true,
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      const job = await enqueueOptimization(version.id, sourceTag, quality);
      applyChange(job);
      toast.success(t('areas.library.optimizeQueued'));
      setOpen(false);
      onRefresh();
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      if (reason.includes('download_in_corso')) {
        toast.info(t('areas.library.optimizeWhileDownloading'));
      } else {
        toast.error(t('areas.library.optimizeFailed'), { description: reason });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <ClickPopover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <IconButton
          size="sm"
          disabled={running || disabled}
          title={disabled ? t('areas.library.compressUnavailable') : t('areas.library.compressAction')}
          ariaPressed={open}
        >
          <Minimize2 size={13} className={running ? 'animate-spin' : undefined} />
        </IconButton>
      }
    >
      <div className="flex min-w-48 flex-col gap-2 p-3">
        <label className="flex flex-col gap-1 text-xs text-editorial-muted">
          {t('settings.download.optimizeQuality')}
          <Select
            value={quality !== null ? String(quality) : ''}
            onChange={(value) => setQuality(Number(value))}
            ariaLabel={t('settings.download.optimizeQuality')}
            options={OPTIMIZE_QUALITIES.map((value) => ({ value: String(value), label: String(value) }))}
          />
        </label>
        <IconButton
          size="sm"
          onClick={() => void confirmCompress()}
          disabled={busy || quality === null}
          title={t('areas.library.compressConfirm')}
        >
          <Minimize2 size={13} />
        </IconButton>
      </div>
    </ClickPopover>
  );
}

function RestoreExcluded({ pages, disabled, onRestore }: {
  pages: number[];
  disabled: boolean;
  onRestore: (page: number) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<number>();
  const page = selected && pages.includes(selected) ? selected : pages[0];
  return <div className="flex items-center gap-2">
    <Select className="min-w-0 max-w-full" ariaLabel={t('areas.library.excludedPage')} disabled={!pages.length} value={page == null ? '' : String(page)}
      options={pages.length === 0 ? [{ value: '', label: t('areas.library.noExclusions') }] : pages.map((n) => ({ value: String(n), label: t('areas.library.excludedPageNumber', { page: n }) }))}
      onChange={(value) => setSelected(Number(value))} />
    <IconButton size="sm" disabled={disabled || page == null} title={t(page == null ? 'areas.library.noExclusions' : disabled ? 'areas.library.restoreUnavailable' : 'areas.library.restorePdfPage', { page })}
      onClick={() => { if (page != null) void onRestore(page); }}><Images size={13} /></IconButton>
  </div>;
}
