import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, FileText, HardDriveDownload, Loader2, Maximize2, Minimize2, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { IconButton, SectionLabel, Spinner, StatRow } from '../ui';
import { enqueuePdfExtraction } from '../../services/pdfImportService';
import { useJobsStore } from '../../stores/jobsStore';
import { keepViewerPage } from '../../services/cacheService';
import { excludePage, includePage } from '../../services/excludedPagesService';
import { MAX_SIZE, pageSourceUrl } from '../../services/iiifViewerService';
import { forgetPage, pageLocalCopies, type PageCopy } from '../../services/vaultService';
import { resolutionLabel } from '../../utils/resolutionLabel';
import { humanSize } from '../../utils';
import { isRefusal, LIBRARY_REFUSED_KEY } from '../../services/viewerErrorHint';
import { errorMessage, logger } from '../../utils/logger';
import type { PageStatus } from '../viewer/PageViewer';
import type { LibrarySourceVersion } from '../../types';

/** Quale comando sta girando: uno per volta, e si vede quale. */
type PageCommand = 'keep' | 'max' | 'book' | 'restore';

/** La pagina che il visore sta mostrando di questa copia. */
export interface ShownPage {
  index: number;
  imageUrl: string | null;
  imageService: string;
  presentation2: boolean;
  /** Larghezza della scansione dichiarata dalla biblioteca. */
  pageWidth: number | null;
}

/**
 * Cosa si può fare con la pagina aperta nel visore.
 *
 * Sta qui e non nella barra del visore perché è una manovra sul deposito, come
 * scaricare il libro o liberare una misura: la barra resta per la lettura. I
 * comandi sono icone con il nome al passaggio del mouse, e restano al loro
 * posto anche quando non c'è una pagina aperta — spenti, senza spiegazioni
 * scritte: una riga che dice «non stai leggendo questa copia» è rumore, perché
 * lo si vede.
 */
export function OpenPageSection({
  version,
  providerKey,
  extracted = false,
  pdfContext = false,
  restorePdfId,
  locked = false,
  shownPage,
  pageStatus = null,
  bookSize,
  sizeCap,
  onChanged,
}: {
  version: LibrarySourceVersion;
  providerKey: string;
  extracted?: boolean;
  pdfContext?: boolean;
  restorePdfId?: string;
  locked?: boolean;
  /** Nulla quando il visore mostra un'altra copia, o nessuna. */
  shownPage: ShownPage | null;
  /** La pagina che il visore sta aprendo o ha appena fallito, quando è
   *  diversa da `shownPage`: senza, questa scheda continuerebbe a mostrare i
   *  dati della pagina precedente come se fossero quelli di adesso. */
  pageStatus?: PageStatus | null;
  /** La risoluzione delle pagine già sul disco, quando ce ne sono. */
  bookSize: string | null;
  /** La risoluzione scelta per questa copia: vale anche prima di scaricare il
   *  libro, ed è la cartella in cui finisce una pagina presa da sola. */
  sizeCap: string;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const [copies, setCopies] = useState<PageCopy[]>([]);
  const [readFailed, setReadFailed] = useState(false);
  const [reading, setReading] = useState(false);
  const [running, setRunning] = useState<PageCommand | null>(null);
  /** Quale misura sta eliminando: comando per riga, non per l'intera pagina. */
  const [removingSizeTag, setRemovingSizeTag] = useState<string | null>(null);
  const displayIndex = pageStatus?.index ?? shownPage?.index ?? null;
  const pageIndex = displayIndex === null ? null : displayIndex + 1;

  // Una richiesta lenta per la pagina di prima non deve scrivere sopra quella
  // vera della pagina corrente: si cambia pagina rapidamente prima che la
  // prima richiesta torni, e le due possono rispondere fuori ordine.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    if (pageIndex === null) {
      setCopies([]);
      setReading(false);
      setReadFailed(false);
      return;
    }
    setReading(true);
    try {
      const result = await pageLocalCopies(providerKey, version.id, pageIndex);
      if (id !== requestId.current) return;
      setReadFailed(false);
      setCopies(result);
    } catch (error) {
      if (id !== requestId.current) return;
      setReadFailed(true);
      logger.warn('library.page.copiesFailed', { reason: errorMessage(error) });
      setCopies([]);
    } finally {
      if (id === requestId.current) setReading(false);
    }
  }, [providerKey, version, pageIndex]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Ogni comando gira con il suo segno di attività: sono richieste singole
   *  alla biblioteca, non lavori in coda, ma senza un ritorno visibile si
   *  preme due volte. */
  const act = async (command: PageCommand, work: () => Promise<void>) => {
    setRunning(command);
    try {
      await work();
      await load();
      onChanged();
    } catch (error) {
      logger.error('library.page.actionFailed', { reason: errorMessage(error) });
      toast.error(t('areas.library.pageActionFailed'), {
        description: isRefusal(errorMessage(error)) ? t(LIBRARY_REFUSED_KEY) : undefined,
      });
    } finally {
      setRunning(null);
    }
  };

  /** Elimina **una sola misura** della pagina, non tutte insieme: `forgetPage`
   *  senza misura le cancella tutte, ed è esattamente quello che una riga
   *  singola non deve fare. */
  const removeCopy = async (sizeTag: string) => {
    if (!shownPage || pageIndex === null) return;
    setRemovingSizeTag(sizeTag);
    try {
      await forgetPage(providerKey, version.id, pageIndex, sizeTag);
      // Esclusa solo quando non ne resta più nessuna: un libro con due misure
      // sulla stessa pagina non deve smettere di riscaricarla finché non se ne
      // va anche l'ultima.
      if (copies.length <= 1) await excludePage(version.id, pageIndex);
      await load();
      onChanged();
    } catch (error) {
      logger.error('library.page.actionFailed', { reason: errorMessage(error) });
      toast.error(t('areas.library.pageActionFailed'));
    } finally {
      setRemovingSizeTag(null);
    }
  };

  /**
   * Riprende la pagina alla misura chiesta e la **sostituisce** nella copia.
   *
   * La cartella resta quella del libro: di una pagina si tiene un file solo, e
   * la misura chiesta cambia solo cosa si domanda alla biblioteca. I pixel veri
   * restano scritti nella riga di lato, che è l'unica cosa che poi dice quanto
   * misura davvero quella pagina.
   */
  const keepAt = async (requested: string) => {
    if (!shownPage || pageIndex === null) return;
    await keepViewerPage({
      kind: 'page',
      versionId: version.id,
      index: pageIndex,
      size: targetSize,
      remoteUrl: pageSourceUrl(shownPage.imageService, requested, shownPage.presentation2, shownPage.pageWidth),
      providerKey,
    });
    // Riammessa solo a scaricamento riuscito: se la biblioteca non risponde, la
    // pagina non torna davvero e non deve nemmeno sembrare rientrata — uno
    // scaricamento del libro intero, nel frattempo, la salterebbe ancora.
    await includePage(version.id, pageIndex);
  };

  // "C'è una copia" per abilitare i comandi in alto: quale misura, quando ce
  // n'è più d'una — libri di prima del modello a copia unica — lo dice
  // l'elenco sotto, dove ognuna ha il suo comando di eliminazione.
  const page = copies[0] ?? null;
  // Dove finisce la pagina: nella cartella delle pagine già scaricate, o — se
  // il libro non è ancora sul disco — in quella della risoluzione scelta.
  // Scaricare una pagina sola mentre si legge online deve funzionare.
  const targetSize = bookSize ?? sizeCap;
  // Il libro è già alla risoluzione massima: chiedere «massima» e «quella del
  // libro» sarebbero la stessa richiesta, e uno dei due comandi mentirebbe.
  const bookAtMax = bookSize === MAX_SIZE;
  const above = bookPixels(bookSize);
  const pageAboveBook =
    page?.pixels != null && above !== null ? Math.max(...page.pixels) > above : false;
  // Il titolo segue la pagina che il visore sta davvero tentando, non quella
  // di prima: appena si sceglie una pagina nuova il numero cambia subito,
  // con l'icona che dice se è ancora in corso o appena fallita. Niente riga
  // in più: la stessa intestazione porta tutto.
  const idle = locked || readFailed || reading || displayIndex === null || pageStatus !== null || running !== null;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionLabel
          icon={pageStatus?.state === 'error' ? AlertTriangle : pageStatus?.state === 'loading' ? Loader2 : FileText}
          iconSpinning={pageStatus?.state === 'loading'}
          iconTone={pageStatus?.state === 'error' ? 'danger' : 'accent'}
          label={
            displayIndex !== null
              ? t(pdfContext ? 'areas.library.extractedPageNumber' : 'areas.library.openPageSection', { page: displayIndex + 1 })
              : t('areas.library.openPageSectionIdle')
          }
        />
        <span className="flex flex-wrap items-center gap-1">
          <IconButton size="sm"
            disabled={Boolean(page) || (extracted
              ? !restorePdfId || locked || reading || readFailed || running !== null || pageIndex === null || pageStatus?.state === 'loading'
              : idle)}
            title={extracted ? t(page ? 'areas.library.alreadyLocal' : restorePdfId ? 'areas.library.restorePdfPage' : 'areas.library.recoverNeedsPdf',
              { page: pageIndex ?? '—' }) : t('areas.library.pageKeep')}
            onClick={() => {
              if (extracted && restorePdfId && pageIndex !== null) {
                void act('restore', async () => {
                  useJobsStore.getState().applyChange(await enqueuePdfExtraction(restorePdfId, pageIndex));
                });
              } else if (!extracted) void act('keep', () => keepAt(targetSize));
            }}>
            {running === 'keep' || running === 'restore' ? <Loader2 className="animate-spin" size={13} /> : <HardDriveDownload size={13} />}
          </IconButton>
          <IconButton
            size="sm"
            disabled={extracted || idle || bookAtMax || pageAboveBook}
            title={t(extracted ? 'areas.library.pdfFixedResolution' : 'areas.library.pageTakeAtMax')}
            onClick={() => void act('max', () => keepAt(MAX_SIZE))}
          >
            {running === 'max' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Maximize2 size={13} />
            )}
          </IconButton>
          <IconButton
            size="sm"
            disabled={extracted || idle || bookAtMax || !pageAboveBook}
            title={t(extracted ? 'areas.library.pdfFixedResolution' : 'areas.library.pageBackToBookSize')}
            onClick={() => void act('book', () => keepAt(targetSize))}
          >
            {running === 'book' ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Minimize2 size={13} />
            )}
          </IconButton>
        </span>
        </div>

        {readFailed && <div className="flex flex-wrap items-center justify-between gap-2">
          <span role="status" className="text-xs text-editorial-warning">{t('areas.library.inventoryFailed')}</span>
          <IconButton title={t('common.retry')} size="sm" onClick={() => void load()}><RefreshCw size={13} /></IconButton>
        </div>}
        {copies.length === 0 && <div className="flex flex-wrap items-center justify-between gap-2">
          <dl className="min-w-0 flex-1 space-y-1">
            <StatRow label={t('areas.library.pageSizeField')} value="—" />
            <StatRow label={t('areas.library.localVersionSpace')} value="—" />
          </dl>
          <IconButton size="sm" disabled title={t('areas.library.noLocalImages')}><Trash2 size={13} /></IconButton>
        </div>}
        {reading ? (
          <Spinner size={12} className="flex items-center gap-2 text-xs text-editorial-muted" />
        ) : (
          copies.length > 0 && (
            // Una copia normale ha una misura sola; un libro di prima del
            // modello a copia unica può averne ancora più d'una sul disco. Ogni
            // riga ha il suo comando di eliminazione, mirato a quella misura: un
            // solo comando che le cancellasse tutte insieme confonderebbe le due
            // situazioni.
            <div className="space-y-2">
              {copies.map((copy) => (
                <div key={`${copy.sizeTag}-${copy.derived ? 'derived' : 'native'}`} className="flex flex-wrap items-center justify-between gap-2">
                  <dl className="min-w-0 flex-1 space-y-1 pl-0.5">
                    <StatRow
                      label={t('areas.library.pageSizeField')}
                      value={
                        copy.pixels
                          ? t('areas.library.pagePixels', {
                              width: copy.pixels[0],
                              height: copy.pixels[1],
                            })
                          : resolutionLabel(copy.sizeTag, t)
                      }
                    />
                    <StatRow label={t('areas.library.localVersionSpace')} value={humanSize(copy.bytes)} />
                  </dl>
                  <IconButton
                    size="sm"
                    tone="danger"
                    disabled={locked || running !== null || removingSizeTag !== null || pageStatus !== null}
                    title={t(extracted ? 'areas.library.excludePdfPage' : 'areas.library.pageRemove')}
                    onClick={() => void removeCopy(copy.sizeTag)}
                  >
                    {removingSizeTag === copy.sizeTag ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Trash2 size={13} />
                    )}
                  </IconButton>
                </div>
              ))}
            </div>
          )
        )}
    </section>
  );
}

/** Il lato lungo che il libro dichiara, quando è un numero: «max» non lo è, e
 *  allora non c'è niente da confrontare. */
function bookPixels(bookSize: string | null): number | null {
  if (!bookSize || bookSize === MAX_SIZE) return null;
  const value = Number(bookSize);
  return Number.isFinite(value) ? value : null;
}
