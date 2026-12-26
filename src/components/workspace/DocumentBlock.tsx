import { copyErrorHint } from '../../services/importedCopies';
import { useCallback, useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { Download, Eraser, ExternalLink, FileUp, HardDrive, Images, Loader2, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ImportManifestButton } from './PdfImport';
import { InspectorSection } from './InspectorSection';
import { CompletionBar, IconButton, StatBlock, StatRow } from '../ui';
import { useJobsStore } from '../../stores/jobsStore';
import { enqueuePdfDownload, isTerminal, parseJobDetail } from '../../services/jobsService';
import { registerDeclaredDocument } from '../../services/libraryService';
import { openDocumentExternally } from '../../services/documentService';
import { freeVersionDocument } from '../../services/vaultService';
import { versionInventory, type DocumentCopy } from '../../services/inventoryService';
import { excludedPages } from '../../services/excludedPagesService';
import { readManifestFacts } from '../../hooks/useManifestFacts';
import { enqueuePdfExtraction, importPdfIntoWork, isImportUrl, pickPdfFile } from '../../services/pdfImportService';
import { errorMessage, logger } from '../../utils/logger';
import { confirm } from '../../stores/confirmStore';
import { humanSize } from '../../utils';
import type { LibrarySourceVersion } from '../../types';

/** Esito della verifica presso la biblioteca. */
type Availability = 'unverified' | 'checking' | 'available' | 'unavailable';

/** Disponibilità delle dichiarazioni e operazioni sulla singola copia PDF. */
export function DocumentBlock({
  children,
  name = 'PDF',
  sourceId,
  manifests,
  manifestProviderKey,
  documentVersion,
  extractedVersionId = null,
  onChanged,
  onManifestImported = onChanged,
  reloadToken = 0,
}: {
  children?: ReactNode;
  name?: string;
  sourceId: string;
  /** Le copie online per cui manca ancora un PDF dichiarato. */
  manifests: LibrarySourceVersion[];
  manifestProviderKey?: string | null;
  /** La copia PDF registrata, quando la biblioteca l'ha dichiarata. */
  documentVersion: LibrarySourceVersion | null;
  /** La copia a immagini nata dall'estrazione delle pagine del PDF, se c'è. */
  extractedVersionId?: string | null;
  onChanged: () => void;
  onManifestImported?: () => void;
  reloadToken?: number;
}) {
  const { t } = useTranslation();
  const jobs = useJobsStore((state) => state.jobs);
  const applyChange = useJobsStore((state) => state.applyChange);
  const [busy, setBusy] = useState(false);
  const [availability, setAvailability] = useState<Availability>('unverified');
  const [readFailed, setReadFailed] = useState(false);
  const [local, setLocal] = useState<DocumentCopy | null>(null);
  const [inspected, setInspected] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const providerKey = documentVersion?.providerKey ?? manifestProviderKey ?? 'generic';
  const documentVersionId = documentVersion?.id ?? null;
  const hasManifests = manifests.length > 0;

  // Quanto c'è sul disco di questa copia lo dice il deposito, non il catalogo.
  useEffect(() => {
    if (!documentVersionId) {
      setLocal(null);
      setReadFailed(false);
      return;
    }
    let cancelled = false;
    void versionInventory(documentVersionId)
      .then((inventory) => {
        if (!cancelled) {
          setLocal(inventory?.document ?? null);
          setInspected(documentVersionId);
          setReadFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setReadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [documentVersionId, reloadTick, reloadToken]);

  const verify = useCallback(
    async (fresh: boolean) => {
      if (!hasManifests) return;
      setAvailability('checking');
      const results = await Promise.all(manifests.map(async (version) => {
        if (!version.sourceUrl) return { checked: false, added: false };
        try {
          const facts = await readManifestFacts(version.providerKey ?? 'generic', version.sourceUrl, { fresh });
          if (!facts.document) {
            return { checked: facts.openable !== null, added: false };
          }
          const added = await registerDeclaredDocument(sourceId, {
            manifestVersionId: version.id, manifestUrl: version.sourceUrl, url: facts.document.url, label: facts.document.label, providerKey: version.providerKey ?? null,
          });
          return { checked: true, added };
        } catch (error: unknown) {
          logger.debug('library.document.checkFailed', { reason: errorMessage(error) });
          return { checked: false, added: false };
        }
      }));
      const added = results.some((result) => result.added);
      setAvailability(!results.every((result) => result.checked) ? 'unverified' : added ? 'available' : 'unavailable');
      if (added) onChanged();
    },
    [hasManifests, manifests, sourceId, onChanged],
  );

  // All'apertura vale quello che si sa già: se la verifica è stata fatta in
  // questa sessione non si richiede niente alla biblioteca.
  const verifyOnOpen = useEffectEvent(() => { void verify(false); });
  const manifestAddresses = JSON.stringify(manifests.map((v) => [v.id, v.sourceUrl, v.providerKey]));
  useEffect(() => {
    verifyOnOpen();
  }, [sourceId, manifestAddresses]);

  const extractJob = jobs.find((entry) => entry.id === `extract:${documentVersionId}`);
  const extracting = Boolean(extractJob && !isTerminal(extractJob));
  const [imageCounts, setImageCounts] = useState<{ pages: number; excluded: number; hasManifest: boolean } | null>(null);
  const [countsFailed, setCountsFailed] = useState(false);
  useEffect(() => {
    if (!extractedVersionId) { setImageCounts(null); setCountsFailed(false); return; }
    let current = true;
    void Promise.all([versionInventory(extractedVersionId), excludedPages(extractedVersionId)])
      .then(([inventory, excluded]) => {
        if (!current) return;
        const pages = Math.max(0, ...(inventory?.sizes.map((size) => size.pages) ?? []));
        setImageCounts({ pages, excluded: excluded.size, hasManifest: Boolean(inventory?.hasManifest) });
        setCountsFailed(false);
      }).catch(() => { if (current) setCountsFailed(true); });
    return () => { current = false; };
  }, [extractedVersionId, documentVersion, extractJob?.status, reloadTick, reloadToken]);

  const units = parseJobDetail(extractJob?.detail ?? null).units;
  const total = local?.pages ?? units?.total;
  const complete = Boolean(imageCounts?.hasManifest && total && imageCounts.pages + imageCounts.excluded >= total);
  const extractionStatus = () => {
    if (extracting && extractJob) {
      const state = t(`jobs.status.${extractJob.status}`);
      if (units) return `${state} · ${units.done}/${units.total}`;
      return state;
    }
    if (countsFailed) return t('areas.library.inventoryFailed');
    if (complete && imageCounts) return `${t('areas.library.extractDone')} · ${imageCounts.pages}/${total}`;
    if (extractJob?.status === 'error' || extractJob?.status === 'cancelled') return t(`jobs.status.${extractJob.status}`);
    if (extractedVersionId && !imageCounts) return t('areas.library.inventoryLoading');
    if (imageCounts) return t('areas.library.extractPartialCount', { count: imageCounts.pages, total: total ?? '—' });
    return t(local ? 'areas.library.extractNotStarted' : 'areas.library.recoverNeedsPdf');
  };
  const extract = async () => {
    if (!documentVersion) return;
    setBusy(true);
    try {
      applyChange(await enqueuePdfExtraction(documentVersion.id));
      onChanged();
    } catch (error: unknown) {
      logger.warn('library.document.extractFailed', { reason: errorMessage(error) });
      toast.error(t(copyErrorHint(errorMessage(error)) ?? 'areas.library.extractFailed'));
    } finally {
      setBusy(false);
    }
  };

  const importLocal = async () => {
    const file = await pickPdfFile(t('areas.library.importPdfPick'));
    if (!file) return;
    setBusy(true);
    try {
      await importPdfIntoWork(sourceId, file, documentVersion?.id);
      toast.success(t('areas.library.importPdfDone'));
      setReloadTick((tick) => tick + 1);
      onChanged();
    } catch (error: unknown) {
      const reason = errorMessage(error);
      logger.warn('library.document.importFailed', { reason });
      toast.error(t(copyErrorHint(reason) ?? (reason.includes('pdf_invalid') || reason.includes('pdf_pages_unreadable')
        ? 'areas.library.importPdfInvalid'
        : 'areas.library.importPdfFailed')));
    } finally {
      setBusy(false);
    }
  };

  const job = documentVersionId ? jobs.find((entry) => entry.id === `pdf:${documentVersionId}`) : null;
  const downloading = Boolean(job && !isTerminal(job));
  // Uno scaricamento finito ha cambiato il disco: senza rileggerlo la riga
  // resterebbe su «non scaricato», con il comando di scaricamento ancora
  // acceso, finché non si riapre l'opera.
  const finished = job && isTerminal(job) ? job.id + job.status : null;
  useEffect(() => {
    if (!finished) return;
    setReloadTick((tick) => tick + 1);
  }, [finished]);

  const download = async () => {
    if (!documentVersion?.sourceUrl) return;
    setBusy(true);
    try {
      const queued = await enqueuePdfDownload({
        providerKey,
        sourceUrl: documentVersion.sourceUrl,
        versionId: documentVersion.id,
      });
      applyChange(queued);
      toast.success(t('areas.library.documentQueued'));
    } catch (error: unknown) {
      // Il motivo tecnico va nel registro, non a schermo: può contenere
      // percorsi del disco o dettagli di rete, e a chi legge non dice niente.
      logger.warn('library.document.downloadFailed', { reason: errorMessage(error) });
      toast.error(t('areas.library.documentDownloadFailed'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!documentVersion) return;
    const confirmed = await confirm({
      title: t('areas.library.documentFreeTitle', { size: humanSize(local?.bytes ?? 0) }),
      message: t(isImportUrl(documentVersion.sourceUrl) ? 'areas.library.removeImportedPdf' : 'areas.library.documentFreeMessage'),
      confirmLabel: t('areas.library.freeSpaceConfirm'),
      danger: true,
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      const freed = await freeVersionDocument(providerKey, documentVersion.id);
      toast.success(t('areas.library.freeSpaceDone', { size: humanSize(freed.freedBytes) }));
      setReloadTick((tick) => tick + 1);
      onChanged();
    } catch (error: unknown) {
      const reason = errorMessage(error);
      if (reason.includes('version_work_in_progress')) {
        toast.info(t('areas.library.filesBusy'));
        return;
      }
      logger.warn('library.document.freeFailed', { reason });
      toast.error(t('areas.library.documentFreeFailed'));
    } finally {
      setBusy(false);
    }
  };

  const openOutside = async () => {
    if (!documentVersion) return;
    try {
      await openDocumentExternally(providerKey, documentVersion.id);
    } catch (error: unknown) {
      logger.warn('library.document.openFailed', { reason: errorMessage(error) });
      toast.error(t('areas.library.documentOpenFailed'));
    }
  };

  // Uno stato solo, con le parole che descrivono la situazione vera.
  const verificationStatus = t(availability === 'checking'
    ? 'areas.library.documentChecking'
    : availability === 'available'
      ? 'areas.library.documentDeclared'
      : availability === 'unavailable'
        ? documentVersion ? 'areas.library.noOtherDeclaredPdf' : 'areas.library.documentUnavailable'
        : hasManifests ? 'areas.library.documentUnverified' : 'areas.library.documentNoManifest');
  const status = documentVersion
    ? local
      ? t(local.importedFrom === 'local_file' || isImportUrl(documentVersion.sourceUrl) ? 'areas.library.documentImported' : 'areas.library.documentDownloaded')
      : downloading
        ? t('areas.library.documentDownloading')
        : t(isImportUrl(documentVersion.sourceUrl) ? 'areas.library.pdfNotOnComputer' : 'areas.library.documentNotDownloaded')
    : verificationStatus;

  const checkingDisk = Boolean(documentVersionId && inspected !== documentVersionId && !readFailed);
  const blocked = busy || downloading || readFailed || checkingDisk;
  const remotePdf = Boolean(documentVersion?.sourceUrl && !isImportUrl(documentVersion.sourceUrl));
  const oversized = local?.extractionTooLarge;
  const progress = extractionStatus();
  const fraction = extracting && extractJob
    ? units?.total ? units.done / units.total : extractJob.progress
    : complete ? 1 : imageCounts && total ? imageCounts.pages / total : 0;
  const percent = Math.round(Math.min(1, Math.max(0, fraction || 0)) * 100);
  const canExtract = Boolean(local && !oversized && !blocked && !extracting && !complete && !countsFailed
    && (!extractedVersionId || imageCounts));
  const reason = (action: string, unavailable: string) => [t(action), unavailable].filter(Boolean).join(' · ');
  const diskStatus = readFailed ? t('areas.library.inventoryFailed') : checkingDisk ? t('areas.library.inventoryLoading') : status;
  const needsPdf = local ? '' : t('areas.library.pdfNotOnComputer');
  const alreadyLocal = local ? t('areas.library.alreadyLocal') : '';
  return (
    <>
      <InspectorSection label={name} icon={HardDrive}>
        <div className="flex flex-wrap items-center gap-1">
          <IconButton size="sm" disabled={!readFailed && !countsFailed && (!hasManifests || availability === 'checking')}
            ariaLabel={t(readFailed || countsFailed ? 'common.retry' : 'areas.library.documentVerify')}
            title={readFailed || countsFailed ? t('common.retry') : reason('areas.library.documentVerify', hasManifests ? verificationStatus : diskStatus)}
            onClick={() => {
              if (readFailed || countsFailed) { setReloadTick((tick) => tick + 1); onChanged(); }
              else void verify(true);
            }}><RefreshCw size={13} /></IconButton>
          {documentVersion?.providerKey === 'local_import' && isImportUrl(documentVersion.sourceUrl) &&
            <ImportManifestButton sourceId={sourceId} targetId={documentVersion.id} onDone={onManifestImported}/>}
          <IconButton size="sm" disabled={blocked || Boolean(local)} ariaLabel={t('areas.library.importPdfAction')}
            title={reason('areas.library.importPdfAction', alreadyLocal)} onClick={() => void importLocal()}><FileUp size={13} /></IconButton>
          <IconButton size="sm" disabled={blocked || Boolean(local) || !remotePdf} ariaLabel={t('areas.library.documentDownload')}
            title={reason('areas.library.documentDownload', alreadyLocal || (!remotePdf ? diskStatus : ''))} onClick={() => void download()}>
            {downloading ? <Loader2 className="animate-spin" size={13} /> : <Download size={13} />}
          </IconButton>
          <IconButton size="sm" disabled={!local || readFailed} ariaLabel={t('areas.library.documentOpenOutside')}
            title={reason('areas.library.documentOpenOutside', needsPdf)} onClick={() => void openOutside()}><ExternalLink size={13} /></IconButton>
          <IconButton size="sm" disabled={!local || blocked || extracting} tone="danger" ariaLabel={t('areas.library.documentFreeAction')}
            title={reason('areas.library.documentFreeAction', extracting ? progress : needsPdf)} onClick={() => void remove()}><Eraser size={13} /></IconButton>
        </div>
        <div className="space-y-1">
          <StatBlock label={t('areas.library.statusField')} value={diskStatus} />
          {documentVersion && hasManifests && <StatBlock label={t('areas.library.documentVerify')} value={verificationStatus} />}
          <StatRow label={t('areas.library.pagesField')} value={local?.pages != null ? t('areas.library.pageCount', { count: local.pages }) : '—'} />
          <StatRow label={t('areas.library.localVersionSpace')} value={local ? humanSize(local.bytes) : '—'} />
        </div>
      </InspectorSection>
      <InspectorSection label={t('areas.library.extractedImages')} icon={Images} collapsedStatus={extracting ? progress : undefined}>
        <IconButton size="sm" disabled={!canExtract} tone={extracting ? 'running' : complete ? 'success' : 'default'}
          ariaLabel={t('areas.library.extractAction')} title={reason(extractedVersionId && canExtract ? 'areas.library.recoverImages' : 'areas.library.extractAction', oversized ? t('areas.library.extractTooLarge') : progress)}
          onClick={() => void extract()}>
          {extractJob?.status === 'running' ? <Loader2 className="animate-spin" size={13} /> : <Images size={13} />}
        </IconButton>
        <StatBlock label={t('areas.library.extractionLabel')} value={progress} />
        <div className="flex items-center gap-2 text-xs text-editorial-muted">
          <CompletionBar ratio={percent / 100} complete={complete && !extracting} label={local || extracting ? `${percent}%` : '—'}
            ariaLabel={t('areas.library.extractionLabel')} />
        </div>
        {children}
      </InspectorSection>
    </>
  );
}
