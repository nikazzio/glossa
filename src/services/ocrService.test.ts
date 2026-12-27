import { hasLocalPage } from './cacheService';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ocrUnavailableReason, startOcrForPage } from './ocrService';
import { fetchViewerManifestWithRetry } from './iiifViewerService';
import { enqueueOcrPages } from './jobsService';
import type { ViewerPage } from './iiifViewerService';
import type { TranscriptionDocument, TranscriptionSegment } from './transcriptionService';
import { useConfigStore } from '../stores/configStore';

vi.mock('./iiifViewerService', async (importOriginal) => ({
  pageSourceUrl: (await importOriginal<typeof import('./iiifViewerService')>()).pageSourceUrl,
  fetchViewerManifestWithRetry: vi.fn(),
  buildsImagesOnDemand: () => false,
  wholePageAttempts: () => ['1250'],
}));
vi.mock('./inventoryService', () => ({ versionInventory: vi.fn(), readableLocalSize: vi.fn() }));
vi.mock('./jobsService', () => ({ enqueueOcrPages: vi.fn() }));
vi.mock('./cacheService', () => ({ hasLocalPage: vi.fn().mockResolvedValue(false) }));

const manifestMock = vi.mocked(fetchViewerManifestWithRetry);
const enqueueMock = vi.mocked(enqueueOcrPages);

/** Un libro come lo legge il visore: indice da 1, come nel manifesto. */
function page(index: number, label: string): ViewerPage {
  return {
    index, label, imageService: `https://biblioteca.example/f${index}`,
    width: 2000, height: 3000, canvasId: null, thumbnail: null,
  };
}

const document: TranscriptionDocument = {
  id: 'td1', source_version_id: 'v1', workspace_id: 'ws1', title: 'Libro', status: 'active',
  ocr_provider: 'openai', ocr_model: 'gpt-5.6-terra', ocr_prompt: null,
};

function segmentAt(position: number): TranscriptionSegment {
  return {
    id: `ts${position}`, document_id: 'td1', position, label: null,
    source_page_id: null, approved_revision_id: null,
  };
}

describe('pagina inviata al modello', () => {
  beforeEach(() => {
    manifestMock.mockReset().mockResolvedValue({
      // Le prime carte senza numero stampato, poi la numerazione della
      // biblioteca che riparte da 3: la stessa forma del libro di prova.
      pages: [
        page(1, 'plat sup.'), page(2, 'contreplat sup.'), page(3, 'garde recto'),
        page(4, 'garde verso'), page(5, 'NP'), page(6, 'NP'), page(7, 'NP'),
        page(8, 'NP'), page(9, '3'), page(10, '4'),
      ],
      homepage: null, rights: null, attribution: null, presentation2: false,
    });
    enqueueMock.mockReset().mockResolvedValue({} as Awaited<ReturnType<typeof enqueueOcrPages>>);
  });

  async function sentFor(position: number) {
    await startOcrForPage({
      document,
      segment: segmentAt(position),
      workspace: { ocrDefaultPrompt: '', ocrDefaultProvider: 'openai', ocrDefaultModel: 'gpt-5.6-terra', ocrSeparateNotes: true },
      viewerRef: {
        sourceId: 's1', versionId: 'v1', versionKind: 'iiif_manifest',
        sourceUrl: 'https://biblioteca.example/manifest.json', providerKey: 'gallica',
      },
      pageLabel: String(position + 1),
      image: { edge: 2000, mode: 'optimized' },
    });
    return enqueueMock.mock.calls[0][0][0];
  }

  it('la nona pagina aperta nello Studio invia la nona pagina del libro, non l ottava', async () => {
    const sent = await sentFor(8);

    expect(sent.cacheRequest).toMatchObject({ kind: 'page', index: 9 });
    expect(sent.cacheRequest.kind === 'page' && sent.cacheRequest.remoteUrl).toContain('/f9/');
  });

  it('la copertina invia la prima pagina del libro', async () => {
    const sent = await sentFor(0);

    expect(sent.cacheRequest).toMatchObject({ kind: 'page', index: 1 });
  });

  it('il numero di pagina nel lavoro è la posizione nel libro, non quello stampato', async () => {
    const sent = await sentFor(8);

    expect(sent.pageLabel).toBe('9');
  });

  it('fissa nel lavoro le note separate del workspace al momento dell avvio', async () => {
    const sent = await sentFor(0);

    expect(sent.separateNotes).toBe(true);
  });

  it('fissa nel lavoro parametri e prezzo in vigore all avvio', async () => {
    const sent = await sentFor(0);

    expect(sent.providerOptions?.openai).toMatchObject({ reasoningEffort: 'low' });
    expect(sent.providerOptions?.openai?.temperature).toBeUndefined();
    expect(sent.pricing).toEqual({ input: 2, output: 12, cachedInputRatio: 0.1 });
  });

  it('una pagina oltre la fine del libro non parte', async () => {
    await expect(sentFor(10)).rejects.toThrow('noDigitization');
    expect(enqueueMock).not.toHaveBeenCalled();
  });

  it('su una scansione di Gallica più stretta della misura chiede la larghezza vera', async () => {
    const imageService = 'https://openapi.bnf.fr/image/iiif/gallica/1.0.0/image/v3/ark:/12148/bpt6k1/f1';
    manifestMock.mockResolvedValueOnce({
      pages: [{ ...page(1, '1'), imageService, width: 1237, height: 2251 }], presentation2: false,
    } as Awaited<ReturnType<typeof fetchViewerManifestWithRetry>>);
    await startOcrForPage({
      document, segment: segmentAt(0),
      workspace: { ocrDefaultPrompt: '', ocrDefaultProvider: 'openai', ocrDefaultModel: 'gpt-5.6-terra', ocrSeparateNotes: true },
      viewerRef: { sourceId: 's1', versionId: 'v1', versionKind: 'iiif_manifest', sourceUrl: 'https://openapi.bnf.fr/m.json', providerKey: 'gallica' },
      pageLabel: '1', image: { edge: 2000, mode: 'optimized' },
    });
    expect(enqueueMock.mock.calls[0][0][0].cacheRequest).toMatchObject({ remoteUrl: `${imageService}/full/1237,/0/default.jpg` });
  });

  it('legge dalla sequenza estratta conservando il documento e la posizione PDF', async () => {
    const images = { sourceId: 's1', versionId: 'v1-img', versionKind: 'iiif_manifest' as const,
      sourceUrl: 'glossa-import:v1-img', providerKey: 'local_import' };
    vi.mocked(hasLocalPage).mockResolvedValueOnce(true);
    await startOcrForPage({
      document, segment: segmentAt(8), viewerRef: images,
      workspace: { ocrDefaultPrompt: '', ocrDefaultProvider: 'openai', ocrDefaultModel: 'gpt-5.6-terra', ocrSeparateNotes: true },
      pageLabel: '9', image: { edge: 2000, mode: 'optimized' },
    });
    expect(manifestMock).toHaveBeenCalledWith(images.sourceUrl, images.providerKey, images.versionId);
    expect(enqueueMock.mock.calls[0][0][0]).toMatchObject({
      documentId: 'td1', segmentId: 'ts8', cacheRequest: { versionId: 'v1-img', index: 9 },
    });
  });

  it('una pagina non estratta di un PDF importato si ferma prima di mettere in coda', async () => {
    await expect(startOcrForPage({
      document,
      segment: segmentAt(0),
      workspace: { ocrDefaultPrompt: '', ocrDefaultProvider: 'openai', ocrDefaultModel: 'gpt-5.6-terra', ocrSeparateNotes: true },
      viewerRef: {
        sourceId: 's1', versionId: 'v1-img', versionKind: 'iiif_manifest',
        sourceUrl: 'glossa-import:v1-img', providerKey: 'local_import',
      },
      pageLabel: '1',
      image: { edge: 2000, mode: 'optimized' },
    })).rejects.toThrow('pageNotExtracted');
    expect(hasLocalPage).toHaveBeenCalledWith(expect.objectContaining({ size: '2000' }));
    expect(enqueueMock).not.toHaveBeenCalled();
  });

  it('congela nel lavoro l indirizzo Ollama configurato', async () => {
    const previousUrl = useConfigStore.getState().ollamaBaseUrl;
    useConfigStore.setState({ ollamaBaseUrl: 'http://127.0.0.1:11435' });
    try {
      await startOcrForPage({
        document: { ...document, ocr_provider: 'ollama', ocr_model: 'llava' },
        segment: segmentAt(0),
        workspace: { ocrDefaultPrompt: '', ocrDefaultProvider: '', ocrDefaultModel: '', ocrSeparateNotes: false },
        viewerRef: {
          sourceId: 's1', versionId: 'v1', versionKind: 'iiif_manifest',
          sourceUrl: 'https://biblioteca.example/manifest.json', providerKey: 'gallica',
        },
        pageLabel: '1', image: { edge: 2000, mode: 'optimized' },
      });
      expect(enqueueMock.mock.calls[0][0][0].ollamaBaseUrl).toBe('http://127.0.0.1:11435');
    } finally {
      useConfigStore.setState({ ollamaBaseUrl: previousUrl });
    }
  });
});

describe('motivo per cui la lettura automatica è spenta', () => {
  const ref = (versionKind: 'iiif_manifest' | 'pdf', sourceUrl: string | null) => ({
    sourceId: 'source-1',
    versionId: 'sver-1',
    versionKind,
    sourceUrl,
    providerKey: 'local_import',
  });

  it('su un documento aperto sul solo PDF chiede le pagine estratte', () => {
    expect(ocrUnavailableReason(ref('pdf', 'glossa-import:sver-1'), 'anthropic', 'modello')).toBe('needsExtractedPages');
  });

  it('accetta le pagine estratte da un PDF importato come una copia a immagini', () => {
    expect(ocrUnavailableReason(ref('iiif_manifest', 'glossa-import:sver-1-img'), 'anthropic', 'modello')).toBeNull();
  });
});
