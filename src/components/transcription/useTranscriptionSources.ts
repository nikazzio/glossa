import { useEffect, useState } from 'react';
import {
  getLibrarySourceDetail,
  getVersionForViewer,
  type ViewerVersionRef,
} from '../../services/libraryService';
import { listIIIFProviders } from '../../services/iiifProviderService';
import { versionInventory } from '../../services/inventoryService';
import { extractedVersionId, isImportUrl } from '../../services/importedCopies';
import { useJobsStore } from '../../stores/jobsStore';
import { logger } from '../../utils/logger';
import type { WorkIdentityData } from '../common/WorkIdentity';

export interface BookHeaderInfo {
  work: WorkIdentityData;
  pageUrl: string | null;
  providerLabel: string | undefined;
}

/** Risolve la copia principale, i dati dell'opera e l'eventuale copia
 * alternativa. Lo Studio riceve solo lo stato pronto per il visore. */
export function useTranscriptionSources(sourceVersionId: string | null) {
  const [viewerRef, setViewerRef] = useState<ViewerVersionRef | null>(null);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [bookInfo, setBookInfo] = useState<BookHeaderInfo | null>(null);
  const [siblingVersion, setSiblingVersion] = useState<ViewerVersionRef | null>(null);
  const [extractedRef, setExtractedRef] = useState<ViewerVersionRef | null>(null);
  const [siblingPageCount, setSiblingPageCount] = useState<number | null>(null);
  const [activeSource, setActiveSource] = useState<'main' | 'sibling'>('main');
  const [manualUnlinked, setManualUnlinked] = useState(false);

  const extractionStatus = useJobsStore((state) => state.jobs.find((job) => job.id === `extract:${sourceVersionId}`)?.status);

  // Un documento creato senza digitalizzazione non ha un visore. Negli altri
  // casi la copia si risolve dal deposito, fonte di verità per il provider.
  useEffect(() => {
    if (!sourceVersionId) {
      setViewerRef(null);
      setViewerLoading(false);
      return;
    }
    let cancelled = false;
    setViewerLoading(true);
    getVersionForViewer(sourceVersionId)
      .then((ref) => { if (!cancelled) setViewerRef(ref); })
      .catch((error: unknown) => {
        logger.error('transcription.viewer.loadFailed', { sourceVersionId, error });
        if (!cancelled) setViewerRef(null);
      })
      .finally(() => { if (!cancelled) setViewerLoading(false); });
    return () => { cancelled = true; };
  }, [sourceVersionId]);

  useEffect(() => {
    setActiveSource('main');
    setManualUnlinked(false);
  }, [sourceVersionId]);

  // Titolo e autore si leggono una volta per opera. Insieme si cerca una sola
  // copia dell'altro tipo, perché due manifesti avrebbero comandi indistinti.
  useEffect(() => {
    setExtractedRef(null);
    if (!viewerRef) {
      setBookInfo(null);
      setSiblingVersion(null);
      setSiblingPageCount(null);
      return;
    }
    let cancelled = false;
    setSiblingVersion(null);
    setSiblingPageCount(null);
    Promise.all([getLibrarySourceDetail(viewerRef.sourceId), listIIIFProviders()])
      .then(async ([sourceDetail, providers]) => {
        if (cancelled) return;
        setBookInfo({
          work: {
            title: sourceDetail.source.title,
            creator: sourceDetail.creator,
            date: sourceDetail.date,
            place: sourceDetail.originPlace,
            publisher: sourceDetail.publisher,
          },
          pageUrl: sourceDetail.pageUrl ?? sourceDetail.catalogUrl,
          providerLabel: providers.find((provider) => provider.key === viewerRef.providerKey)?.label,
        });

        const extracted = viewerRef.versionKind === 'pdf'
          ? sourceDetail.versions.find((version) => version.id === extractedVersionId(viewerRef.versionId)
            && version.versionKind === 'iiif_manifest' && isImportUrl(version.sourceUrl))
          : undefined;
        const inventory = extracted ? await versionInventory(extracted.id).catch((error: unknown) => {
          logger.warn('transcription.extractedInventory.failed', { error });
          return null;
        }) : null;
        if (cancelled) return;
        const readable = inventory?.hasManifest && inventory.sizes.some((size) => size.pages > 0);
        const resolvedExtracted = (readable && extracted) ? await getVersionForViewer(extracted.id) : null;
        if (cancelled) return;
        setExtractedRef(resolvedExtracted);
        const parentPdf = viewerRef.versionKind === 'iiif_manifest' && isImportUrl(viewerRef.sourceUrl)
          ? sourceDetail.versions.find((version) => version.versionKind === 'pdf'
            && extractedVersionId(version.id) === viewerRef.versionId)
          : undefined;
        const related = resolvedExtracted ? extracted : parentPdf;
        const sibling = related ?? sourceDetail.versions.find(
          (version) =>
            !isImportUrl(version.sourceUrl) && version.versionKind !== viewerRef.versionKind &&
            (version.versionKind === 'iiif_manifest' || version.versionKind === 'pdf') &&
            version.sourceUrl,
        );
        if (!sibling) return;

        if (resolvedExtracted?.versionId === sibling.id) setSiblingVersion(resolvedExtracted);
        else getVersionForViewer(sibling.id)
          .then((resolved) => { if (!cancelled) setSiblingVersion(resolved); })
          .catch((error: unknown) => {
            logger.error('transcription.siblingVersion.loadFailed', { versionId: sibling.id, error });
            if (!cancelled) setSiblingVersion(null);
          });
        if (!related) return;
        if (sibling.versionKind === 'iiif_manifest') {
          setSiblingPageCount(sibling.expectedPages);
        } else {
          versionInventory(sibling.id)
            .then((inventory) => {
              if (!cancelled) setSiblingPageCount(inventory?.document?.pages ?? null);
            })
            .catch(() => { if (!cancelled) setSiblingPageCount(null); });
        }
      })
      .catch((error: unknown) => {
        logger.error('transcription.bookInfo.loadFailed', { sourceId: viewerRef.sourceId, error });
        if (!cancelled) {
          setBookInfo(null);
          setSiblingVersion(null);
          setSiblingPageCount(null);
        }
      });
    return () => { cancelled = true; };
  }, [viewerRef, extractionStatus]);

  return {
    viewerRef,
    ocrRef: viewerRef?.versionId !== sourceVersionId ? null
      : viewerRef?.versionKind === 'pdf' && extractedRef?.versionId === extractedVersionId(viewerRef.versionId)
        ? extractedRef : viewerRef,
    viewerLoading,
    bookInfo,
    siblingVersion,
    siblingPageCount,
    activeSource,
    setActiveSource,
    manualUnlinked,
    setManualUnlinked,
  };
}
