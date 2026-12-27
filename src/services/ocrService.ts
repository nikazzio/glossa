import {
  buildsImagesOnDemand,
  fetchViewerManifestWithRetry,
  pageSourceUrl,
  wholePageAttempts,
  type ViewerPage,
} from './iiifViewerService';
import { readableLocalSize, versionInventory } from './inventoryService';
import type { OcrImagePreferences } from './ocrImageSettingsService';
import { enqueueOcrPages, type Job, type OcrPageJobInput } from './jobsService';
import {
  manifestIndexOf,
  resolveOcrSettings,
  type TranscriptionDocument,
  type TranscriptionSegment,
} from './transcriptionService';
import type { ViewerVersionRef } from './libraryService';
import { hasLocalPage, type CacheRequest } from './cacheService';
import { isImportUrl, PAGE_NOT_EXTRACTED } from './importedCopies';
import type { Workspace } from '../types';
import { resolveCallOptions } from '../models/callOptions';
import { usePricingStore } from '../stores/pricingStore';
import { currentPricing } from '../utils/operationLogStats';
import { useConfigStore } from '../stores/configStore';

/**
 * Lettura assistita di una pagina (#220): il visore risolve già una
 * `CacheRequest::Page` per mostrare l'immagine — qui se ne costruisce una
 * equivalente per il lavoro OCR, così Rust non deve mai costruire un
 * indirizzo di biblioteca da solo (lo conosce solo chi ha aperto il visore).
 * Stessa catena del visore, sempre: deposito → cache di rete → deposito a
 * misura più grande → biblioteca remota. Una copia in cache (mai scaricata
 * formalmente, solo vista) vale quanto una nel deposito — bytes_of non fa
 * differenza, e nemmeno questo servizio: **non** si richiede più un
 * collegamento a `source_pages` (quello esiste solo dopo un lavoro di
 * scaricamento vero e proprio, che non è un prerequisito dell'OCR).
 *
 * **Limite v1**: solo le copie IIIF (`versionKind === 'iiif_manifest'`) sono
 * risolvibili qui — un documento unico (PDF) non ha pagine logiche separate
 * nello stesso modo e resta fuori da questo primo giro.
 */

type OcrWorkspace = Pick<Workspace, 'ocrDefaultPrompt' | 'ocrDefaultProvider' | 'ocrDefaultModel' | 'ocrOptions' | 'ocrSeparateNotes'>;

export type OcrUnavailableReason = 'noDigitization' | 'needsExtractedPages' | 'noModelConfigured';

/** Perché il comando OCR è disattivato, se lo è — il motivo va nel
 *  suggerimento del comando, non in un testo a parte. Non dipende dal
 *  segmento: una pagina mai toccata è comunque leggibile, il segmento nasce
 *  al bisogno (`ensureSegment`), come già fa il salvataggio manuale. */
export function ocrUnavailableReason(
  viewerRef: ViewerVersionRef | null,
  provider: string,
  model: string,
): OcrUnavailableReason | null {
  // Un PDF importato si legge dalle pagine estratte, non dal documento.
  if (viewerRef?.versionKind === 'pdf') return 'needsExtractedPages';
  if (!viewerRef || viewerRef.versionKind !== 'iiif_manifest' || !viewerRef.sourceUrl) {
    return 'noDigitization';
  }
  if (!provider || !model) {
    return 'noModelConfigured';
  }
  return null;
}

interface ManifestPage {
  page: ViewerPage;
  presentation2: boolean;
}

async function manifestPageOf(viewerRef: ViewerVersionRef, pageIndex: number): Promise<ManifestPage> {
  if (!viewerRef.sourceUrl) throw new Error('noDigitization');
  const manifest = await fetchViewerManifestWithRetry(
    viewerRef.sourceUrl,
    viewerRef.providerKey,
    viewerRef.versionId,
  );
  const page = manifest.pages.find((candidate) => candidate.index === manifestIndexOf(pageIndex));
  if (!page) throw new Error('noDigitization');
  return { page, presentation2: manifest.presentation2 };
}

function pageRequest(
  viewerRef: ViewerVersionRef,
  page: ViewerPage,
  size: string,
  remoteUrl: string | null,
): CacheRequest {
  return {
    kind: 'page',
    versionId: viewerRef.versionId,
    index: page.index,
    size,
    remoteUrl,
    providerKey: viewerRef.providerKey,
  };
}

/** Le copie della pagina che il visore può avere già salvato, in ordine: la
 *  misura del libro scaricato, poi quelle che il visore chiede navigando
 *  online. Senza indirizzo remoto: una copia che manca non si scarica. */
async function localRequestsFor(viewerRef: ViewerVersionRef, page: ViewerPage): Promise<CacheRequest[]> {
  const inventory = await versionInventory(viewerRef.versionId);
  const downloaded = inventory ? readableLocalSize(inventory, null) : null;
  const online = wholePageAttempts(page, null, buildsImagesOnDemand(viewerRef.providerKey));
  const sizes = [...new Set([...(downloaded ? [downloaded] : []), ...online])];
  return sizes.map((size) => pageRequest(viewerRef, page, size, null));
}

interface BuildPageInputParams {
  document: TranscriptionDocument;
  /** Il segmento della pagina, già garantito da `ensureSegment` se serviva
   *  crearlo: l'OCR può partire su una pagina mai toccata prima. */
  segment: TranscriptionSegment;
  workspace: OcrWorkspace;
  viewerRef: ViewerVersionRef;
  pageLabel: string;
  image: OcrImagePreferences;
}

async function buildPageInput(params: BuildPageInputParams): Promise<OcrPageJobInput> {
  const { document, segment, workspace, viewerRef, pageLabel, image } = params;
  const settings = resolveOcrSettings(document, workspace);
  if (!settings.provider || !settings.model) throw new Error('noModelConfigured');
  const { page, presentation2 } = await manifestPageOf(viewerRef, segment.position);
  const size = String(image.edge);
  const cacheRequest = pageRequest(viewerRef, page, size, pageSourceUrl(page.imageService, size, presentation2, page.width));
  const localRequests = image.mode === 'local' ? await localRequestsFor(viewerRef, page) : [];
  if (isImportUrl(viewerRef.sourceUrl)) {
    const candidates = [...localRequests, cacheRequest];
    let available = false;
    for (const request of candidates) {
      if (await hasLocalPage(request)) {
        available = true;
        break;
      }
    }
    if (!available) throw new Error(PAGE_NOT_EXTRACTED);
  }
  return {
    segmentId: segment.id,
    documentId: document.id,
    cacheRequest,
    prompt: settings.prompt,
    provider: settings.provider,
    model: settings.model,
    providerOptions: resolveCallOptions(settings.provider, settings.model, settings.options, 'ocr') ?? null,
    pricing: currentPricing(settings.provider, settings.model, usePricingStore.getState().overrides) ?? null,
    ollamaBaseUrl: settings.provider === 'ollama' ? useConfigStore.getState().ollamaBaseUrl : null,
    imageEdge: image.edge,
    localRequests,
    pageLabel,
    separateNotes: workspace.ocrSeparateNotes,
  };
}

/** Avvia la lettura della pagina aperta nello Studio. La configurazione del
 *  lavoro resta un elenco di pagine anche con una sola dentro: il giorno che
 *  arriva la lettura di un intervallo è la stessa forma con più elementi, non
 *  un gestore nuovo. */
export async function startOcrForPage(params: BuildPageInputParams): Promise<Job> {
  const page = await buildPageInput(params);
  return enqueueOcrPages([page]);
}
