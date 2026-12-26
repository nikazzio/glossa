import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryCatalogArea } from './LibraryCatalogArea';
import { deleteSourceFiles } from '../../services/vaultService';
import { listTranslationNamesOfSource } from '../../services/projectService';
import { listTranscriptionsOfSource } from '../../services/transcriptionCatalogService';
import { listTranslationCatalog, type TranslationCatalogEntry } from '../../services/translationCatalogService';
import { toast } from 'sonner';
import { useSourceLibraryStore } from '../../stores/sourceLibraryStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useUiStore } from '../../stores/uiStore';
import { useJobsStore } from '../../stores/jobsStore';
import { confirm } from '../../stores/confirmStore';
import { EMPTY_LIBRARY_FILTERS } from '../../utils/libraryCatalogFilters';
import { EMPTY_SOURCE_FIELDS } from '../../types';
import { enqueueOptimization } from '../../services/optimizeService';
import { versionInventory } from '../../services/inventoryService';
import { invoke } from '@tauri-apps/api/core';
import { readManifestFacts } from '../../hooks/useManifestFacts';
import { registerDeclaredDocument } from '../../services/libraryService';
import type { CatalogCopy, LibrarySourceDetail, LibrarySourceVersion } from '../../types';
import '../../test/i18n-mock';

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('../../hooks/useManifestFacts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../hooks/useManifestFacts')>(),
  readManifestFacts: vi.fn(),
}));

vi.mock('../../services/libraryService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/libraryService')>(),
  listLibraryCatalog: vi.fn().mockResolvedValue([]),
  removeSourceFromLibrary: vi.fn().mockResolvedValue(undefined),
  setSourceArchived: vi.fn().mockResolvedValue(undefined),
  setSourceFieldOverride: vi.fn().mockResolvedValue(undefined),
  listLibrarySourceUrls: vi.fn().mockResolvedValue([]),
  // Nessun file registrato: la chiave viene dai metadati, come per una fonte
  // appena aggiunta.
  versionProviderKey: vi.fn().mockResolvedValue(null),
  addSourceToLibrary: vi.fn(),
  getLibrarySourceDetail: vi.fn(),
  setWorkspaceSourceLink: vi.fn(),
  registerDeclaredDocument: vi.fn(),
}));

// L'inventario del deposito passa dal motore: nelle prove non c'è, e la scheda
// deve reggere la risposta «niente sul disco».
vi.mock('../../services/inventoryService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/inventoryService')>(),
  versionInventory: vi.fn().mockResolvedValue(null),
  libraryInventory: vi.fn().mockResolvedValue([]),
}));

// La conferma vive in un componente montato altrove: qui si dà per data,
// perché la prova riguarda cosa succede dopo il sì.
vi.mock('../../stores/confirmStore', () => ({ confirm: vi.fn().mockResolvedValue(true) }));

vi.mock('../../services/vaultService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/vaultService')>();
  return {
    ...actual,
    deleteSourceFiles: vi.fn().mockResolvedValue({ deletedFiles: 3, freedBytes: 8_200_000 }),
    freeVersionPages: vi.fn().mockResolvedValue({ deletedFiles: 0, freedBytes: 0 }),
  };
});

vi.mock('../../services/transcriptionCatalogService', () => ({ listTranscriptionsOfSource: vi.fn().mockResolvedValue([]) }));
vi.mock('../../services/translationCatalogService', () => ({ listTranslationCatalog: vi.fn().mockResolvedValue([]) }));

vi.mock('../../services/projectService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/projectService')>(),
  listTranslationNamesOfSource: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../services/jobsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/jobsService')>();
  return { ...actual, enqueueSourceDownload: vi.fn() };
});

vi.mock('../../services/optimizeService', () => ({
  enqueueOptimization: vi.fn(),
  getOptimizeLongEdge: vi.fn().mockResolvedValue(2000),
  getOptimizeQuality: vi.fn().mockResolvedValue(82),
  OPTIMIZE_LONG_EDGES: [1000, 1500, 2000, 3000, 4000],
  OPTIMIZE_QUALITIES: [60, 70, 82, 90],
}));

vi.mock('../../services/libraryCollectionsService', () => ({
  listCollections: vi.fn().mockResolvedValue([{ id: 'coll-1', name: 'Codici', createdAt: '2026-08-01' }]),
  createCollection: vi.fn().mockResolvedValue({ id: 'coll-2', name: 'Nuova', createdAt: '2026-08-30' }),
  deleteCollection: vi.fn().mockResolvedValue(undefined),
  setSourceCollection: vi.fn().mockResolvedValue(undefined),
  collectionsOfMany: vi.fn().mockResolvedValue(new Map()),
}));

vi.mock('../../services/librarySavedViewsService', () => ({
  listSavedViews: vi.fn().mockResolvedValue([]),
  saveView: vi.fn().mockResolvedValue(undefined),
  deleteSavedView: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../services/iiifProviderService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/iiifProviderService')>(),
  listIIIFProviders: vi.fn().mockResolvedValue([]),
}));

// Aprendo una scheda, il pannello azzera i dati dell'opera precedente prima di
// chiedere quelli nuovi: senza, si guardava la scheda di un'altra opera mentre
// arrivava questa. Il finto servizio deve quindi restituire la scheda che il
// caso ha preparato, non quella che lo store ha in mano quando viene chiamato —
// che a quel punto è già vuota.
let schedaPreparata: unknown = null;
useSourceLibraryStore.subscribe((state) => {
  if (state.detail) schedaPreparata = state.detail;
});

const EMPTY_DETAIL_METADATA = {
  language: null,
  subjects: [],
  publisher: null,
  volume: null,
  contributors: [],
  rights: [],
  physicalDescription: null,
  holdingInstitution: null,
  catalogUrl: null,
  pageUrl: null,
  description: null,
  providerKey: null,
  originPlace: null,
  provenance: [],
  notes: null,
  series: null,
  genreForm: [],
  standardIdentifier: null,
  coverage: [],
  relatedWorks: [],
};

const entry = (
  overrides: Partial<import('../../types').LibraryCatalogEntry> = {},
): import('../../types').LibraryCatalogEntry => ({
  source: {
    id: 's1',
    title: 'Book of Hours',
    kind: 'iiif' as const,
    primaryLanguage: null,
    // Provenienza completa: chiave della biblioteca **e** identificativo. Non è
    // un nome di cartella, e passarla come tale faceva fallire lo scaricamento.
    externalRef: 'gallica:btv1b8426',
    status: 'active' as const,
    archivedAt: null,
    createdAt: '2026-01-01',
  },
  versionId: 'v1',
  manifestUrl: 'https://x.test/m.json',
  thumbnailUrl: null,
  fields: EMPTY_SOURCE_FIELDS,
  expectedPages: 210,
  localPages: 0,
  localBytes: 0,
  sizes: [],
  principalSize: null,
  workspaces: [],
  original: {},
  collections: [],
  stage: 'none',
  providerKey: 'gallica',
  ...overrides,
});

/** Le archiviate stanno nel loro scaffale, nella colonna degli scaffali. */
const showArchived = () =>
  fireEvent.click(screen.getByRole('button', { name: /areas\.library\.shelves\.archived/ }));

describe('LibraryCatalogArea', () => {
  beforeEach(async () => {
    // Le chiamate registrate si azzerano fra un caso e l'altro: senza, una
    // chiamata identica fatta dal caso precedente farebbe passare
    // un'asserzione anche se in questo caso non è successo niente.
    vi.clearAllMocks();
    vi.mocked(invoke).mockReset();
    vi.mocked(confirm).mockResolvedValue(true);
    vi.mocked(deleteSourceFiles).mockResolvedValue({ deletedFiles: 3, freedBytes: 8_200_000 });
    vi.mocked(enqueueOptimization).mockReset();
    // Le versioni locali si leggono sempre dal motore: ogni caso dichiara cosa
    // c'è nel deposito, e chi non lo dichiara parte da «niente sul disco».
    vi.mocked(versionInventory).mockResolvedValue(null);
    vi.mocked(readManifestFacts).mockResolvedValue({
      openable: null, document: null, pages: null, samplePixels: null, renderings: [],
    });
    useSourceLibraryStore.setState({
      catalog: [], detail: null, addingUrls: new Set(), addedManifestUrls: new Set(), error: null,
      catalogLoading: false, catalogError: null, detailLoading: false, detailError: null,
    });
    useWorkspaceStore.setState({ activeWorkspace: null, workspaces: [] });
    // La coda è globale: un lavoro lasciato da un altro test farebbe comparire
    // la percentuale al posto del pulsante.
    useJobsStore.setState({ jobs: [] });
    // Anche la posizione è globale: senza riportarla al catalogo, un test
    // erediterebbe la scheda aperta da quello prima.
    useUiStore.setState({ location: { area: 'library' } });
    // Anche la vista: nelle copertine i comandi di riga stanno in un menu.
    useUiStore.setState({ libraryView: 'list', libraryGrouping: 'none' });
    const service = await import('../../services/libraryService');
    // Evita che l'effetto di mount (che ricarica dettaglio e catalogo)
    // sovrascriva il fixture impostato dal test — mantiene la stessa forma.
    schedaPreparata = null;
    vi.mocked(service.getLibrarySourceDetail).mockImplementation(
      async () =>
        (useSourceLibraryStore.getState().detail ?? schedaPreparata) as never,
    );
    vi.mocked(service.listLibraryCatalog).mockImplementation(
      async () => useSourceLibraryStore.getState().catalog,
    );
  });

  it('senza fonti spiega cosa comparirà lì', async () => {
    render(<LibraryCatalogArea />);

    expect(await screen.findByText('areas.library.empty')).toBeInTheDocument();
  });

  it('elenca le fonti con quante pagine sono davvero sul computer', () => {
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 34 })] });

    render(<LibraryCatalogArea />);

    expect(screen.getByText('Book of Hours')).toBeInTheDocument();
    expect(screen.getByText('34/210')).toBeInTheDocument();
  });

  it('un libro completo per quanto la biblioteca serve non è chiamato incompleto', () => {
    // 308 sul disco su 328 dichiarate, venti che il server non ha mai servito:
    // non è un lavoro a metà, e riscaricarle non le farebbe comparire.
    useSourceLibraryStore.setState({
      catalog: [
        entry({
          localPages: 308,
          expectedPages: 328,
          principalSize: '2000',
          sizes: [{ sizeTag: '2000', pages: 308, bytes: 1_000, missing: 20, derived: false }],
        }),
      ],
    });

    render(<LibraryCatalogArea />);

    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('accoda subito l’ottimizzazione e mostra il lavoro', async () => {
    vi.mocked(enqueueOptimization).mockResolvedValue({
      id: 'optimize:v1:2000',
      jobType: 'image_optimization',
      status: 'queued',
      priority: 5,
    } as never);
    useSourceLibraryStore.setState({
      catalog: [entry({
        localPages: 34,
        localBytes: 48_234_496,
        principalSize: '2000',
        sizes: [{ sizeTag: '2000', pages: 34, bytes: 48_234_496, missing: 0, derived: false }],
      })],
    });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.optimizeAction' }));

    await waitFor(() => expect(enqueueOptimization).toHaveBeenCalledWith('v1', '2000'));
    expect(useJobsStore.getState().jobs).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'optimize:v1:2000' })]),
    );
  });

  it('le pagine rifiutate di un altra misura non fanno sembrare completo un libro che non lo è', () => {
    // Capita a chi ha scaricato lo stesso libro due volte con tetti diversi: le
    // venti rifiutate stanno nella cartella `max`, e il conteggio a cui vengono
    // confrontate è quello della misura principale.
    useSourceLibraryStore.setState({
      catalog: [
        entry({
          localPages: 308,
          expectedPages: 328,
          principalSize: '2000',
          sizes: [
            { sizeTag: '2000', pages: 308, bytes: 1_000, missing: 0, derived: false },
            { sizeTag: 'max', pages: 3, bytes: 900, missing: 20, derived: false },
          ],
        }),
      ],
    });

    render(<LibraryCatalogArea />);

    expect(screen.getByText('308/328')).toBeInTheDocument();
  });

  it('nei dettagli una copia sta in una riga: pagine, posto e peso, senza le risoluzioni', () => {
    const copy: CatalogCopy = {
      id: 'v1', sourceId: 's1', label: 'primary', versionKind: 'iiif_manifest', sourceUrl: 'https://x.test/m.json',
      isPrimary: true, createdAt: '2026-01-01', expectedPages: 328, providerKey: 'gallica', pages: 328,
      localPages: 328, bytes: 1_900, hasDocument: false, principalSize: '2000',
      sizes: [
        { sizeTag: '2000', pages: 328, bytes: 1_000, missing: 0, derived: false },
        { sizeTag: 'max', pages: 3, bytes: 900, missing: 0, derived: false },
      ],
    };
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 328, expectedPages: 328, copies: [copy] })] });
    render(<LibraryCatalogArea />);
    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'areas.library.catalogDetails' }));

    const copies = screen.getByRole('region', { name: 'areas.library.details.copies' });
    expect(copies).toHaveTextContent('areas.library.details.onComputer');
    expect(copies).not.toHaveTextContent('max');
  });

  it('dai dettagli si aprono le trascrizioni e le traduzioni nate dal libro', async () => {
    vi.mocked(listTranscriptionsOfSource).mockResolvedValueOnce([{ id: 'doc-1', title: 'Minuta', pagesWithText: 3, verifiedPages: 1 }]);
    vi.mocked(listTranslationCatalog).mockResolvedValueOnce([
      { id: 'p1', name: 'Versione italiana', sourceId: 's1' }, { id: 'p2', name: 'Di un altro libro', sourceId: 's9' },
    ] as TranslationCatalogEntry[]);
    useSourceLibraryStore.setState({ catalog: [entry()] });
    render(<LibraryCatalogArea />);

    fireEvent.click(screen.getByRole('button', { name: 'areas.library.catalogDetails' }));

    expect(await screen.findByRole('button', { name: /Versione italiana/ })).toBeInTheDocument();
    expect(screen.queryByText('Di un altro libro')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Minuta/ }));
    expect(useUiStore.getState().location).toMatchObject({ area: 'transcriptions', documentId: 'doc-1' });
  });

  it('dice quante pagine ha l opera senza doverla aprire', () => {
    // È il dato con cui si decide se scaricarla o no.
    useSourceLibraryStore.setState({ catalog: [entry({ expectedPages: 210 })] });

    render(<LibraryCatalogArea />);

    expect(screen.getByText(/areas\.library\.pageCount/)).toBeInTheDocument();
  });

  it('senza un numero di pagine dichiarato non se ne inventa uno', () => {
    useSourceLibraryStore.setState({ catalog: [entry({ expectedPages: null })] });

    render(<LibraryCatalogArea />);

    expect(screen.queryByText(/areas\.library\.pageCount/)).not.toBeInTheDocument();
  });

  it('togliendo un opera si eliminano i file di tutte le sue copie', async () => {
    // Lasciarli dietro produceva cartelle che nessuna schermata sa mostrare, e
    // che riaggiungendo la stessa opera non tornerebbero comunque utili. Vale
    // per tutte le copie: anche il documento, che è una copia a sé.
    const user = userEvent.setup();
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 34, localBytes: 8_200_000 })] });
    render(<LibraryCatalogArea />);

    await user.click(await screen.findByRole('button', { name: 'areas.library.remove' }));

    await waitFor(() =>
      expect(vi.mocked(deleteSourceFiles)).toHaveBeenCalledWith('gallica', 's1'),
    );
  });

  it('non toglie un opera collegata a una traduzione e ne lascia intatti i file', async () => {
    const user = userEvent.setup();
    const service = await import('../../services/libraryService');
    vi.mocked(deleteSourceFiles).mockClear();
    vi.mocked(service.removeSourceFromLibrary).mockClear();
    vi.mocked(listTranslationNamesOfSource).mockResolvedValueOnce(['Commedia']);
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 34 })] });
    render(<LibraryCatalogArea />);

    await user.click(await screen.findByRole('button', { name: 'areas.library.remove' }));

    await waitFor(() => expect(toast.info).toHaveBeenCalledWith(
      'areas.library.removeBlockedTitle',
      { description: 'areas.library.removeBlockedByTranslations' },
    ));
    expect(deleteSourceFiles).not.toHaveBeenCalled();
    expect(service.removeSourceFromLibrary).not.toHaveBeenCalled();
  });

  it('non rimuove i file mentre un lavoro li sta modificando', async () => {
    const user = userEvent.setup();
    vi.mocked(deleteSourceFiles).mockRejectedValue(new Error('version_work_in_progress'));
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 34 })] });
    render(<LibraryCatalogArea />);

    await user.click(await screen.findByRole('button', { name: 'areas.library.remove' }));

    await waitFor(() => expect(toast.info).toHaveBeenCalledWith('areas.library.filesBusy'));
  });

  it('archivia l opera senza toccare i file quando non ce ne sono sul computer', async () => {
    const service = await import('../../services/libraryService');
    const { freeVersionPages } = await import('../../services/vaultService');
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 0, localBytes: 0 })] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.archive' }));

    await waitFor(() => expect(service.setSourceArchived).toHaveBeenCalledWith('s1', true));
    expect(freeVersionPages).not.toHaveBeenCalled();
  });

  const conPagineSulComputer = () =>
    entry({
      localPages: 34,
      localBytes: 48_234_496,
      principalSize: '2000',
      sizes: [{ sizeTag: '2000', pages: 34, bytes: 48_234_496, missing: 0, derived: false }],
    });

  it('dopo aver archiviato propone di liberare lo spazio, e accettando lo libera', async () => {
    const service = await import('../../services/libraryService');
    const { freeVersionPages } = await import('../../services/vaultService');
    useSourceLibraryStore.setState({ catalog: [conPagineSulComputer()] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.archive' }));

    await waitFor(() => expect(service.setSourceArchived).toHaveBeenCalledWith('s1', true));
    await waitFor(() => expect(freeVersionPages).toHaveBeenCalled());
  });

  it('rifiutando la proposta, l opera resta archiviata e le pagine restano dove sono', async () => {
    const service = await import('../../services/libraryService');
    const { freeVersionPages } = await import('../../services/vaultService');
    vi.mocked(confirm).mockResolvedValue(false);
    useSourceLibraryStore.setState({ catalog: [conPagineSulComputer()] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.archive' }));

    await waitFor(() => expect(service.setSourceArchived).toHaveBeenCalledWith('s1', true));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(freeVersionPages).not.toHaveBeenCalled();
  });

  it('un opera archiviata offre di riportarla in catalogo, non di archiviarla di nuovo', async () => {
    const service = await import('../../services/libraryService');
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, status: 'archived', archivedAt: '2026-08-30' } }),
      ],
    });

    render(<LibraryCatalogArea />);
    // Di default le archiviate non si vedono: stanno nel loro scaffale.
    showArchived();
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.restore' }));

    await waitFor(() => expect(service.setSourceArchived).toHaveBeenCalledWith('s1', false));
  });

  it('le opere archiviate stanno fuori dall elenco, nel loro scaffale', () => {
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, status: 'archived', archivedAt: '2026-08-30' } }),
      ],
    });

    render(<LibraryCatalogArea />);

    expect(screen.queryByText('Book of Hours')).not.toBeInTheDocument();
    showArchived();
    expect(screen.getByText('Book of Hours')).toBeInTheDocument();
  });

  it('offre lo scaricamento e la rimozione per ogni fonte', () => {
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);

    expect(screen.getByRole('button', { name: 'areas.library.download' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'areas.library.remove' })).toBeInTheDocument();
  });

  it('cliccando scarica mette in coda un lavoro con la chiave della biblioteca', async () => {
    // La chiave deve essere quella del registro (`gallica`), non la provenienza
    // completa `gallica:btv1b8426`: come nome di cartella verrebbe rifiutata e
    // il lavoro fallirebbe subito, senza scaricare niente.
    const { enqueueSourceDownload } = await import('../../services/jobsService');
    vi.mocked(enqueueSourceDownload).mockResolvedValue({ id: 'download:v1' } as never);
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);
    // I comandi icona vivono dentro un tooltip: con userEvent il clic non
    // arriva al bottone in jsdom, come già visto nella testata.
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.download' }));

    await waitFor(() =>
      expect(enqueueSourceDownload).toHaveBeenCalledWith({
        providerKey: 'gallica',
        manifestUrl: 'https://x.test/m.json',
        versionId: 'v1',
      }),
    );
  });

  it('una fonte senza chiave della biblioteca usa il profilo prudente', async () => {
    // Nessuna fonte resta senza politica di rete: `generic` è nel
    // registro e porta il profilo prudente.
    const { enqueueSourceDownload } = await import('../../services/jobsService');
    vi.mocked(enqueueSourceDownload).mockResolvedValue({ id: 'download:v1' } as never);
    useSourceLibraryStore.setState({ catalog: [entry({ providerKey: null })] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.download' }));

    await waitFor(() =>
      expect(enqueueSourceDownload).toHaveBeenCalledWith(
        expect.objectContaining({ providerKey: 'generic' }),
      ),
    );
  });

  it('una fonte tutta sul computer non offre di riscaricarla', async () => {
    // Riscaricare quello che c'è già è un quarto d'ora di rete per niente. Il
    // comando però non sparisce: resta al suo posto, disattivato, con accanto
    // il segno che è a posto.
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 210 })] });

    render(<LibraryCatalogArea />);

    expect(screen.getByRole('button', { name: 'areas.library.download' })).toBeDisabled();
    expect(screen.getByText('100%')).toBeInTheDocument();
  });

  it('verifica e libera spazio ci sono sempre, spenti quando non c\u2019è niente in locale', () => {
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 0 })] });

    render(<LibraryCatalogArea />);

    expect(screen.getByRole('button', { name: 'areas.library.verify' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'areas.library.freeSpace' })).toBeDisabled();
  });

  it('con pagine sul computer verifica e libera spazio si accendono', () => {
    useSourceLibraryStore.setState({ catalog: [entry({ localPages: 34, localBytes: 48_234_496 })] });

    render(<LibraryCatalogArea />);

    expect(screen.getByRole('button', { name: 'areas.library.verify' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'areas.library.freeSpace' })).toBeEnabled();
  });

  it('mostra tutte le opere, con i workspace a cui appartengono', async () => {
    // La Biblioteca è un catalogo: filtrarla su un workspace nascondeva libri
    // che ci sono (#213).
    useWorkspaceStore.setState({
      workspaces: [
        {
          id: 'ws1', name: 'Scherma', iconKey: 'book', embeddingModel: 'text-embedding-3-small',
          memoryExtractorProvider: 'openai', memoryExtractorModel: 'm', memoryExtractorPrompt: 'p', ocrDefaultProvider: '', ocrDefaultModel: '', ocrDefaultPrompt: '', ocrSeparateNotes: true, memorySearchAllWorkspaces: false,
          createdAt: '2026-08-01',
        },
      ],
      activeWorkspace: null,
    });
    useSourceLibraryStore.setState({
      catalog: [
        entry({ workspaces: [{ workspaceId: 'ws1', workspaceName: 'Scherma', isOrigin: false }] }),
      ],
    });

    render(<LibraryCatalogArea />);

    // Il nome compare anche fra le scelte del filtro workspace, che ora è
    // sempre in vista nella sua colonna: qui interessa l'etichetta sulla riga
    // dell'opera.
    const riga = screen.getByRole('button', { name: /Book of Hours/ }).closest('article');
    expect(within(riga as HTMLElement).getByText('Scherma')).toBeInTheDocument();
  });

  it('scollega un opera premendo la X sul workspace su cui sta', async () => {
    const user = userEvent.setup();
    const service = await import('../../services/libraryService');
    useWorkspaceStore.setState({ workspaces: [], activeWorkspace: null });
    useSourceLibraryStore.setState({
      catalog: [
        entry({ workspaces: [{ workspaceId: 'ws1', workspaceName: 'Scherma', isOrigin: false }] }),
      ],
    });

    render(<LibraryCatalogArea />);
    await user.click(screen.getByRole('button', { name: 'areas.library.unlinkFromWorkspace' }));

    await waitFor(() =>
      expect(vi.mocked(service.setWorkspaceSourceLink)).toHaveBeenCalledWith('ws1', 's1', false),
    );
  });

  it('si può passare dall’elenco alla griglia', () => {
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.viewGrid' }));

    expect(useUiStore.getState().libraryView).toBe('grid');
  });

  it('cliccando il titolo si apre la scheda dell opera, non un pannello a lato', async () => {
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: /Book of Hours/ }));

    await waitFor(() =>
      expect(useUiStore.getState().location).toEqual({ area: 'library', itemId: 's1' }),
    );
  });

  it('la scheda mostra dati, comandi e il posto del futuro visore, e si torna al catalogo', async () => {
    useSourceLibraryStore.setState({
      catalog: [entry({ localPages: 34, localBytes: 48_234_496 })],
      detail: {
        source: entry().source,
        versions: [
          {
            id: 'v1',
            sourceId: 's1',
            label: 'primary',
            versionKind: 'iiif_manifest',
            sourceUrl: 'https://x.test/m.json',
            isPrimary: true,
            createdAt: '2026-01-01',
            expectedPages: null,
            providerKey: null,
          },
        ],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    vi.mocked(versionInventory).mockResolvedValue({
      versionId: 'v1',
      providerKey: 'gallica',
      sizes: [{ sizeTag: '2000', pages: 34, bytes: 48_234_496, missing: 0, derived: false }],
      principal: '2000',
      hasManifest: true,
      document: null,
    });

    const user = userEvent.setup();
    render(<LibraryCatalogArea itemId="s1" />);

    // Il titolo compare due volte apposta: nell'intestazione della colonna
    // (resta in vista cambiando tab) e nel campo titolo correggibile.
    expect(screen.getAllByText('Book of Hours').length).toBeGreaterThan(0);
    // Un manifesto IIIF è dichiarato: il visore prova ad aprirlo davvero
    // (non più il segnaposto), e qui — dove `invoke` è un mock senza
    // risposta — arriva legittimamente all'errore controllato.
    expect(await screen.findByText('areas.library.viewerLoadError')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'areas.library.copiesTab' }));
    // I comandi sulle pagine stanno sulla riga della risoluzione, non
    // nell'intestazione: qui basta che la scheda delle copie si apra.
    expect(screen.getByRole('button', { name: 'areas.library.downloadWholeBook' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'areas.library.moreActions' }));
    expect(await screen.findByRole('button', { name: 'areas.library.archive' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'areas.library.backToCatalogue' }));
    await waitFor(() => expect(useUiStore.getState().location).toEqual({ area: 'library' }));
  });

  it.each([true, false])('una sola riga PDF insieme a immagini online ed estratte, PDF locale: %s', async (pdfLocal) => {
    const base = { sourceId: 's1', label: 'primary', createdAt: '2026-01-01', expectedPages: 101, providerKey: 'gallica' };
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        ...EMPTY_DETAIL_METADATA, source: entry().source, linkedWorkspaceIds: [], creator: null,
        date: null, original: {}, collections: [],
        catalogUrl: 'https://x.test/catalog',
        versions: [
          { ...base, id: 'v1', isPrimary: false, versionKind: 'iiif_manifest', sourceUrl: 'https://x.test/manifest' },
          { ...base, id: 'doc', isPrimary: true, versionKind: 'pdf', sourceUrl: 'https://x.test/document.pdf' },
          { ...base, id: 'doc-img', isPrimary: false, versionKind: 'iiif_manifest', sourceUrl: 'glossa-import:doc-img' },
        ],
      },
    });
    vi.mocked(versionInventory).mockImplementation(async (id) => ({
      versionId: id, providerKey: 'gallica', principal: id === 'doc-img' ? 'max' : null,
      hasManifest: id === 'doc-img',
      sizes: id === 'doc-img' ? [{ sizeTag: 'max', pages: 101, bytes: 100, missing: 0, derived: false }] : [],
      document: pdfLocal && id === 'doc' ? { pages: 101, bytes: 27, importedFrom: 'local_file', sourceUrl: null, downloadedAt: null, extractionTooLarge: false } : null,
    }));
    render(<LibraryCatalogArea itemId="s1" />);
    expect(await screen.findByRole('group', { name: 'areas.library.viewCopy' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'areas.library.copiesTab' }));
    const view = await screen.findByRole('group', { name: 'areas.library.viewCopy' });
    expect(within(view).getAllByRole('button')).toHaveLength(3);
    expect(within(view).getByRole('button', { name: 'areas.library.libraryImages' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(view).getByRole('button', { name: 'areas.library.libraryImages' })).toHaveAccessibleDescription('areas.library.viewLibraryImagesReady');
    const pdfButton = within(view).getByRole('button', { name: 'PDF' });
    if (pdfLocal) {
      await userEvent.click(pdfButton);
      expect(pdfButton).toHaveAttribute('aria-pressed', 'true');
    } else {
      expect(pdfButton).toBeDisabled();
    }
    expect(screen.getAllByRole('button', { name: 'areas.library.downloadWholeBook' })).toHaveLength(1);
    const pdf = screen.getByRole('region', { name: 'PDF' });
    const extracted = screen.getByRole('region', { name: 'areas.library.extractedImages' });
    const library = screen.getByRole('region', { name: 'areas.library.libraryImages' });
    const links = screen.getByRole('region', { name: 'areas.library.workLinks' });
    expect(pdf.nextElementSibling).toBe(extracted);
    expect(extracted.nextElementSibling).toBe(library);
    expect(library.nextElementSibling).toBe(links);
    expect(within(extracted).getByRole('button', { name: 'areas.library.extractAction' })).toBeDisabled();
    for (const section of [extracted, library]) {
      await userEvent.click(within(section).getByText('areas.library.technicalData'));
      expect(within(section).getByText(section === extracted ? 'areas.library.localManifestContent' : 'areas.library.manifestContent')).toBeVisible();
      expect(within(section).queryByText('https://x.test/catalog')).toBeNull();
    }
    expect(within(extracted).getByText('glossa-import:doc-img')).toBeVisible();
    expect(extracted.querySelector('a[href^="glossa-import:"]')).toBeNull();
    expect(within(library).getByText('https://x.test/manifest')).toBeVisible();
    await userEvent.click(within(links).getByRole('button'));
    expect(within(links).getByText('https://x.test/catalog')).toBeVisible();
    expect(screen.getByRole('button', { name: 'areas.library.verify' })).toBeInTheDocument();
    expect(await screen.findByText('areas.library.localVersionComplete')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'areas.library.extractAction' })).toBeDisabled();
    expect(screen.getAllByRole('button', { name: pdfLocal ? 'areas.library.documentFreeAction' : 'areas.library.documentDownload' })).toHaveLength(1);
  });

  it('la scheda mostra la fonte con identificativo pulito e link veri', async () => {
    const iiifService = await import('../../services/iiifProviderService');
    vi.mocked(iiifService.listIIIFProviders).mockResolvedValueOnce([
      { key: 'gallica', label: 'Gallica', aliases: [], placeholder: '', isEnabled: true, resolver: 'gallica', searchHandler: 'gallica', searchMode: 'search_first', supportsDirectResolution: true, supportsSearch: true, searchFields: [] },
    ] as never);
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: { ...entry().source, externalRef: 'gallica:btv1b8426' },
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
        holdingInstitution: 'Bibliothèque nationale de France',
        pageUrl: 'https://gallica.bnf.fr/ark:/12148/btv1b8426',
        catalogUrl: 'http://catalogue.bnf.fr/ark:/12148/cb1234',
        providerKey: 'gallica',
        description: 'Manoscritto miniato.',
      },
    });

    render(<LibraryCatalogArea itemId="s1" />);

    expect(screen.getByText('areas.library.sourceSection')).toBeInTheDocument();
    expect(await screen.findByText('Gallica')).toBeInTheDocument();
    expect(screen.getByText('btv1b8426')).toBeInTheDocument();
    expect(screen.getByText('Bibliothèque nationale de France')).toBeInTheDocument();
    expect(screen.getByText('Manoscritto miniato.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'https://gallica.bnf.fr/ark:/12148/btv1b8426' })).toHaveAttribute(
      'href',
      'https://gallica.bnf.fr/ark:/12148/btv1b8426',
    );
    expect(screen.getByRole('link', { name: 'http://catalogue.bnf.fr/ark:/12148/cb1234' })).toHaveAttribute(
      'href',
      'http://catalogue.bnf.fr/ark:/12148/cb1234',
    );
  });

  it('la scheda elenca le risoluzioni scaricate per ogni copia', async () => {
    vi.mocked(versionInventory).mockResolvedValue({
      versionId: 'v1',
      providerKey: 'gallica',
      sizes: [
        { sizeTag: '1500', pages: 40, bytes: 40_000_000, missing: 0, derived: false },
        { sizeTag: 'full', pages: 10, bytes: 60_000_000, missing: 2, derived: false },
      ],
      principal: '1500',
      hasManifest: true,
      document: null,
    });
    useSourceLibraryStore.setState({
      catalog: [
        entry({
          localPages: 40,
          sizes: [
            { sizeTag: '1500', pages: 40, bytes: 40_000_000, missing: 0, derived: false },
            { sizeTag: 'full', pages: 10, bytes: 60_000_000, missing: 2, derived: false },
          ],
          principalSize: '1500',
        }),
      ],
      detail: {
        source: entry().source,
        versions: [
          {
            id: 'v1',
            sourceId: 's1',
            label: 'primary',
            versionKind: 'iiif_manifest',
            sourceUrl: 'https://x.test/m.json',
            isPrimary: true,
            createdAt: '2026-01-01',
            expectedPages: null,
            providerKey: null,
          },
        ],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    const user = userEvent.setup();
    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(screen.getByRole('tab', { name: 'areas.library.copiesTab' }));

    const resolutionsList = screen.getByRole('region', { name: 'areas.library.libraryImages' });
    // "1500" è numerica: l'etichetta aggiunge l'unità di misura tramite una
    // chiave tradotta (il mock i18n dei test non interpola i placeholder,
    // quindi qui si legge la chiave, non "1500 pixel"). "full" non è
    // numerica: resta il valore così com'è, senza inventarsi un'unità.
    expect(resolutionsList).toHaveTextContent('settings.download.pixels');
    expect(resolutionsList).toHaveTextContent('full');
    // «Principale» è uscito dall'interfaccia: descriveva una cartella scelta
    // dal motore, non una preferenza. Ogni riga dichiara invece da dove viene
    // e se è completa.
    expect(resolutionsList).not.toHaveTextContent('areas.library.resolutionPrincipal');
    expect(resolutionsList).toHaveTextContent('areas.library.localVersionDownloaded');
    expect(resolutionsList).toHaveTextContent('areas.library.localVersionPartial');
  });

  it('dalla scheda, rimuovere riporta al catalogo solo dopo che l opera è sparita', async () => {
    const service = await import('../../services/libraryService');
    let posizioneDuranteLaRimozione: unknown = null;
    vi.mocked(service.removeSourceFromLibrary).mockImplementationOnce(async () => {
      posizioneDuranteLaRimozione = useUiStore.getState().location;
    });
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    useUiStore.setState({ location: { area: 'library', itemId: 's1' } });

    const user = userEvent.setup();
    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(screen.getByRole('button', { name: 'areas.library.moreActions' }));
    await user.click(await screen.findByRole('button', { name: 'areas.library.remove' }));

    await waitFor(() => expect(useUiStore.getState().location).toEqual({ area: 'library' }));
    // Mentre l'opera veniva tolta si era ancora sulla sua scheda: il ritorno
    // al catalogo arriva dopo, non insieme.
    expect(posizioneDuranteLaRimozione).toEqual({ area: 'library', itemId: 's1' });
  });

  it('riportare in catalogo tiene i comandi spenti finché non è finito', async () => {
    const service = await import('../../services/libraryService');
    // Il ripristino resta appeso finché non lo si lascia finire: è l'unico modo
    // di guardare com'è la riga *mentre* la richiesta è in corso.
    const sblocca: Array<() => void> = [];
    vi.mocked(service.setSourceArchived).mockImplementationOnce(
      () => new Promise<void>((resolve) => sblocca.push(resolve)),
    );
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, status: 'archived', archivedAt: '2026-08-30' } }),
      ],
    });

    render(<LibraryCatalogArea />);
    showArchived();
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.restore' }));

    // Scegliendo una voce il menu si chiude: si riapre per guardare com'è il
    // comando *mentre* la richiesta è ancora in volo.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'areas.library.restore' })).toBeDisabled(),
    );
    sblocca.forEach((resolve) => resolve());
  });

  it('corregge a mano un dato dell opera e lo segna come corretto', async () => {
    const service = await import('../../services/libraryService');
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: 'Anonimo',
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea itemId="s1" />);
    const creatorRow = screen
      .getByText('areas.library.fieldLabels.creator')
      .closest('div') as HTMLElement;
    await user.click(within(creatorRow).getByRole('button', { name: 'areas.library.fieldEdit' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'areas.library.fieldLabels.creator' }), {
      target: { value: 'Jean Pucelle' },
    });
    await user.click(screen.getByRole('button', { name: 'areas.library.fieldSave' }));

    await waitFor(() =>
      expect(service.setSourceFieldOverride).toHaveBeenCalledWith('s1', 'creator', 'Jean Pucelle'),
    );
  });

  it('nella tab Note, scrivere salva da solo dopo una breve pausa', async () => {
    const service = await import('../../services/libraryService');
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    render(<LibraryCatalogArea itemId="s1" />);
    fireEvent.click(screen.getByRole('tab', { name: 'areas.library.notesTab' }));
    // La tab apre in anteprima: si scrive passando prima alla scrittura.
    fireEvent.click(screen.getByRole('button', { name: 'editor.write' }));
    fireEvent.change(screen.getByPlaceholderText('areas.library.notesPlaceholder'), {
      target: { value: 'Legatura settecentesca rifatta.' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'areas.library.notesTab' }));
    expect(screen.queryByRole('textbox')).toBeNull();
    await waitFor(
      () =>
        expect(service.setSourceFieldOverride).toHaveBeenCalledWith(
          's1',
          'notes',
          'Legatura settecentesca rifatta.',
        ),
      { timeout: 2000 },
    );
  });

  it('la tab Note mostra le note già salvate dell\'opera', async () => {
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
        notes: 'Legatura settecentesca rifatta.',
      },
    });

    render(<LibraryCatalogArea itemId="s1" />);
    fireEvent.click(screen.getByRole('tab', { name: 'areas.library.notesTab' }));

    // Apre in anteprima: il testo si legge subito, senza passare a scrittura.
    expect(screen.getByText('Legatura settecentesca rifatta.')).toBeInTheDocument();
  });

  it('la natura dell\'opera si corregge scegliendo fra i valori previsti, non a testo libero', async () => {
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    const user = userEvent.setup();
    render(<LibraryCatalogArea itemId="s1" />);
    const kindRow = screen
      .getByText('areas.library.fieldLabels.kind')
      .closest('div') as HTMLElement;
    await user.click(within(kindRow).getByRole('button', { name: 'areas.library.fieldEdit' }));

    // I filtri del catalogo si appoggiano a questi valori: scriverne uno
    // qualsiasi li renderebbe inaffidabili.
    const choice = within(kindRow).getByRole('combobox');
    expect(Array.from(choice.querySelectorAll('option')).map((option) => option.textContent)).toEqual([
      'areas.library.kindLabels.manuscript',
      'areas.library.kindLabels.print',
      'areas.library.kindLabels.other',
    ]);
  });

  it('se la correzione non si salva, il campo resta aperto e lo dice', async () => {
    const service = await import('../../services/libraryService');
    vi.mocked(service.setSourceFieldOverride).mockRejectedValueOnce(new Error('database occupato'));
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: 'Anonimo',
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea itemId="s1" />);
    const creatorRow = screen
      .getByText('areas.library.fieldLabels.creator')
      .closest('div') as HTMLElement;
    await user.click(within(creatorRow).getByRole('button', { name: 'areas.library.fieldEdit' }));
    await user.click(screen.getByRole('button', { name: 'areas.library.fieldSave' }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('areas.library.fieldSaveFailed'),
    );
    // Il campo è ancora lì: chiuderlo direbbe che la correzione è passata.
    expect(
      screen.getByRole('textbox', { name: 'areas.library.fieldLabels.creator' }),
    ).toBeInTheDocument();
  });

  it('da un dato corretto si torna a quello della biblioteca', async () => {
    const service = await import('../../services/libraryService');
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: 'Jean Pucelle',
        date: null,
        original: { creator: 'Anonimo' },
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    render(<LibraryCatalogArea itemId="s1" />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.fieldRestoreOriginal' }));

    await waitFor(() =>
      expect(service.setSourceFieldOverride).toHaveBeenCalledWith('s1', 'creator', null),
    );
  });

  it('riordina il catalogo dal comando di ordinamento', async () => {
    useSourceLibraryStore.setState({
      catalog: [
        entry({
          source: { ...entry().source, id: 's1', title: 'Vita nuova', createdAt: '2026-08-20' },
        }),
        entry({
          source: { ...entry().source, id: 's2', title: 'Convivio', createdAt: '2026-08-01' },
        }),
      ],
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea />);
    const titoli = () =>
      screen
        .getAllByRole('button', { name: /Vita nuova|Convivio/ })
        .map((node) => node.textContent);

    // Di partenza il catalogo è in ordine di titolo.
    expect(titoli()[0]).toContain('Convivio');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'areas.library.filters.sortLabel' }),
      'added',
    );

    // Per data di aggiunta viene prima l'ultima arrivata.
    expect(titoli()[0]).toContain('Vita nuova');
  });

  it('i filtri rapidi dicono quante opere ha ogni valore, e il secolo viene dalla data', async () => {
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Pantagruel' }, fields: { ...EMPTY_SOURCE_FIELDS, date: '1542' } }),
        entry({ source: { ...entry().source, id: 's2', title: 'Convivio' }, fields: { ...EMPTY_SOURCE_FIELDS, date: '1490' } }),
      ],
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea />);
    const century = screen.getByRole('combobox', { name: 'areas.library.filters.facet.century' });
    expect(within(century).getAllByRole('option', { hidden: true }).map((option) => option.textContent))
      .toEqual(['areas.library.filters.all.century', 'areas.library.filters.centuryValue (1)', 'areas.library.filters.centuryValue (1)']);
    await user.selectOptions(century, '16');

    expect(screen.getByText('Pantagruel')).toBeInTheDocument();
    expect(screen.queryByText('Convivio')).not.toBeInTheDocument();
  });

  it('lo scaffale «da scaricare» tiene solo le opere non ancora sul computer', () => {
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Solo online' }, localPages: 0 }),
        entry({ source: { ...entry().source, id: 's2', title: 'Scaricata' }, localPages: 210, expectedPages: 210,
          sizes: [{ sizeTag: '2000', pages: 210, bytes: 1, missing: 0, derived: false }], principalSize: '2000' }),
      ],
    });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: /areas\.library\.shelves\.toDownload/ }));

    expect(screen.getByText('Solo online')).toBeInTheDocument();
    expect(screen.queryByText('Scaricata')).not.toBeInTheDocument();
  });

  it('con Ctrl si scelgono più opere, e la barra dei comandi vale per tutte', async () => {
    const service = await import('../../services/libraryService');
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Pantagruel' } }),
        entry({ source: { ...entry().source, id: 's2', title: 'Convivio' } }),
      ],
    });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByText('Pantagruel'), { ctrlKey: true });
    fireEvent.click(screen.getByText('Convivio'), { ctrlKey: true });

    expect(screen.getByRole('toolbar', { name: 'areas.library.selection.label' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.selection.archive' }));

    await waitFor(() => expect(service.setSourceArchived).toHaveBeenCalledTimes(2));
    expect(service.setSourceArchived).toHaveBeenCalledWith('s1', true);
    expect(service.setSourceArchived).toHaveBeenCalledWith('s2', true);
  });

  it('un click senza tasti apre l opera, non la sceglie', () => {
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByText('Book of Hours'));

    expect(screen.queryByRole('toolbar', { name: 'areas.library.selection.label' })).not.toBeInTheDocument();
    expect(useUiStore.getState().location).toMatchObject({ area: 'library', itemId: 's1' });
  });

  it('la vista a tabella ordina cliccando l intestazione', () => {
    useUiStore.setState({ libraryView: 'table' });
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Vita nuova' }, fields: { ...EMPTY_SOURCE_FIELDS, date: '1576' } }),
        entry({ source: { ...entry().source, id: 's2', title: 'Convivio' }, fields: { ...EMPTY_SOURCE_FIELDS, date: '1490' } }),
      ],
    });

    render(<LibraryCatalogArea />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.table.year' }));

    const titles = screen.getAllByRole('row').slice(1).map((row) => within(row).getByRole('button', { name: /Convivio|Vita nuova/ }).textContent);
    expect(titles).toEqual(['Convivio', 'Vita nuova']);
    useUiStore.setState({ libraryView: 'list' });
  });

  it('raggruppa per biblioteca con il nome della biblioteca', async () => {
    const iiifService = await import('../../services/iiifProviderService');
    vi.mocked(iiifService.listIIIFProviders).mockResolvedValueOnce([
      { key: 'gallica', label: 'Gallica' }, { key: 'mdz', label: 'BSB' },
    ] as never);
    useUiStore.setState({ libraryGrouping: 'provider' });
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Uno' }, providerKey: 'gallica' }),
        entry({ source: { ...entry().source, id: 's2', title: 'Due' }, providerKey: 'mdz' }),
      ],
    });

    render(<LibraryCatalogArea />);
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['BSB1', 'Gallica1']));
    useUiStore.setState({ libraryGrouping: 'none' });
  });

  it('raggruppa per secolo, con le opere senza data in fondo', () => {
    useUiStore.setState({ libraryGrouping: 'century' });
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Pantagruel' }, fields: { ...EMPTY_SOURCE_FIELDS, date: '1542' } }),
        entry({ source: { ...entry().source, id: 's2', title: 'Senza data' } }),
      ],
    });

    render(<LibraryCatalogArea />);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(['areas.library.filters.centuryValue1', 'areas.library.grouping.missing.century1']);
    useUiStore.setState({ libraryGrouping: 'none' });
  });

  it('mostra solo le opere collegate al workspace scelto', async () => {
    useWorkspaceStore.setState({
      workspaces: [{ id: 'ws-1', name: 'Scherma' } as never],
      activeWorkspace: null,
    });
    useSourceLibraryStore.setState({
      catalog: [
        entry({ source: { ...entry().source, id: 's1', title: 'Vita nuova' } }),
        entry({
          source: { ...entry().source, id: 's2', title: 'Convivio' },
          workspaces: [{ workspaceId: 'ws-1', workspaceName: 'Scherma', isOrigin: false }],
        }),
      ],
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea />);
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'areas.library.filters.facet.workspaceId' }),
      'ws-1',
    );

    expect(screen.getByText('Convivio')).toBeInTheDocument();
    expect(screen.queryByText('Vita nuova')).not.toBeInTheDocument();
  });

  it('se una collezione non si aggiorna, lo dice invece di lasciar cadere l errore', async () => {
    const collectionsService = await import('../../services/libraryCollectionsService');
    // Solo per questo caso: un'implementazione che resta guasterebbe i casi
    // successivi, che si aspettano una creazione riuscita.
    vi.mocked(collectionsService.createCollection).mockRejectedValueOnce(
      new Error('database occupato'),
    );
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(screen.getByRole('tab', { name: 'areas.library.linksTab' }));
    await user.click(screen.getByRole('button', { name: 'areas.library.addToCollection' }));
    await user.type(
      screen.getByRole('textbox', { name: 'areas.library.newCollectionLabel' }),
      'Codici miniati{Enter}',
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('areas.library.collectionFailed'),
    );
  });

  it('una raccolta nuova si crea dal «+» della sezione, e Esc annulla', async () => {
    const collectionsService = await import('../../services/libraryCollectionsService');
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);
    expect(screen.queryByRole('textbox', { name: 'areas.library.shelves.newCollection' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'areas.library.shelves.createCollection' }));
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'areas.library.shelves.newCollection' }), { key: 'Escape' });
    expect(screen.queryByRole('textbox', { name: 'areas.library.shelves.newCollection' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'areas.library.shelves.createCollection' }));
    const name = screen.getByRole('textbox', { name: 'areas.library.shelves.newCollection' });
    fireEvent.change(name, { target: { value: 'Trattati di scherma' } });
    fireEvent.keyDown(name, { key: 'Enter' });

    await waitFor(() => expect(collectionsService.createCollection).toHaveBeenCalledWith('Trattati di scherma'));
    expect(screen.queryByRole('textbox', { name: 'areas.library.shelves.newCollection' })).not.toBeInTheDocument();
  });

  it('salva la vista corrente con un nome, coi filtri di quel momento', async () => {
    const views = await import('../../services/librarySavedViewsService');
    useSourceLibraryStore.setState({ catalog: [entry()] });

    render(<LibraryCatalogArea />);
    // Senza filtri il «+» delle viste c'è ma non si usa, e dice perché.
    expect(screen.getByRole('button', { name: 'areas.library.filters.saveViewNeedsFilters' })).toBeDisabled();
    fireEvent.change(
      screen.getByRole('searchbox', { name: 'areas.library.filters.searchLabel' }),
      { target: { value: 'hours' } },
    );
    // Il campo per il nome compare solo dopo il «+», mai da solo.
    expect(screen.queryByRole('textbox', { name: 'areas.library.filters.newViewPlaceholder' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.filters.saveView' }));
    const name = screen.getByRole('textbox', { name: 'areas.library.filters.newViewPlaceholder' });
    fireEvent.change(name, { target: { value: 'Miniati' } });
    fireEvent.keyDown(name, { key: 'Enter' });

    await waitFor(() =>
      expect(views.saveView).toHaveBeenCalledWith(
        'Miniati',
        expect.objectContaining({ query: 'hours' }),
      ),
    );
  });

  it('richiamando una vista salvata i filtri tornano quelli di allora', async () => {
    const views = await import('../../services/librarySavedViewsService');
    vi.mocked(views.listSavedViews).mockResolvedValue([
      {
        id: 'view-1',
        name: 'Solo stampati',
        filters: { ...EMPTY_LIBRARY_FILTERS, kind: 'print' },
        createdAt: '2026-08-30',
      },
    ]);
    useSourceLibraryStore.setState({ catalog: [entry()] });
    const user = userEvent.setup();

    render(<LibraryCatalogArea />);
    await user.click(await screen.findByRole('button', { name: 'Solo stampati' }));

    // L'opera è un manoscritto: con la vista dei soli stampati sparisce.
    await waitFor(() =>
      expect(screen.getByText('areas.library.filters.noMatches')).toBeInTheDocument(),
    );
  });

  it('aggiunge l opera a una collezione nuova dalla sua scheda', async () => {
    const collectionsService = await import('../../services/libraryCollectionsService');
    useSourceLibraryStore.setState({
      catalog: [entry()],
      detail: {
        source: entry().source,
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(screen.getByRole('tab', { name: 'areas.library.linksTab' }));
    await user.click(screen.getByRole('button', { name: 'areas.library.addToCollection' }));
    await user.type(
      screen.getByRole('textbox', { name: 'areas.library.newCollectionLabel' }),
      'Codici miniati{Enter}',
    );

    await waitFor(() =>
      expect(collectionsService.createCollection).toHaveBeenCalledWith('Codici miniati'),
    );
    expect(collectionsService.setSourceCollection).toHaveBeenCalledWith('coll-2', 's1', true);
  });

  it('shows the detail panel when itemId is provided and detail is loaded', async () => {
    useSourceLibraryStore.setState({
      detail: {
        source: { id: 's1', title: 'Book of Hours', kind: 'iiif', primaryLanguage: null, externalRef: null, status: 'active', archivedAt: null, createdAt: '2026-01-01' },
        versions: [{ id: 'v1', sourceId: 's1', label: 'primary', versionKind: 'iiif_manifest', sourceUrl: 'https://x.test/m.json', isPrimary: true, createdAt: '2026-01-01', expectedPages: null, providerKey: null }],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });

    const user = userEvent.setup();
    render(<LibraryCatalogArea itemId="s1" />);

    expect(screen.getAllByText('Book of Hours').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('tab', { name: 'areas.library.copiesTab' }));
    expect(screen.getByText('https://x.test/m.json')).toBeInTheDocument();
  });

  it('shows linked workspaces as chips, and the rest in the picker to link one', async () => {
    useWorkspaceStore.setState({
      activeWorkspace: { id: 'ws-stale', name: 'Stale' } as never,
      workspaces: [
        { id: 'ws-1', name: 'Archivio' } as never,
        { id: 'ws-2', name: 'Ricerca' } as never,
      ],
    });
    useSourceLibraryStore.setState({
      detail: {
        source: { id: 's1', title: 'Book of Hours', kind: 'iiif', primaryLanguage: null, externalRef: null, status: 'active', archivedAt: null, createdAt: '2026-01-01' },
        versions: [],
        linkedWorkspaceIds: ['ws-2'],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(screen.getByRole('tab', { name: 'areas.library.linksTab' }));

    // Il nome del workspace è solo testo: solo la X (con l'aria-label del
    // comando) scioglie il legame, non tutto il riquadro.
    expect(screen.getByText('Ricerca')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'areas.library.unlinkWorkspace' })).toBeInTheDocument();
    expect(screen.queryByText('Archivio')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'areas.library.linkToWorkspace' }));
    expect(screen.getByText('Archivio')).toBeInTheDocument();
  });

  it('toggles the link for the clicked workspace only, using that workspace id, never activeWorkspace', async () => {
    const service = await import('../../services/libraryService');
    useWorkspaceStore.setState({
      activeWorkspace: { id: 'ws-stale', name: 'Stale' } as never,
      workspaces: [{ id: 'ws-1', name: 'Archivio' } as never],
    });
    useSourceLibraryStore.setState({
      detail: {
        source: { id: 's1', title: 'Book of Hours', kind: 'iiif', primaryLanguage: null, externalRef: null, status: 'active', archivedAt: null, createdAt: '2026-01-01' },
        versions: [],
        linkedWorkspaceIds: [],
        creator: null,
        date: null,
        original: {},
        collections: [],
        ...EMPTY_DETAIL_METADATA,
      },
    });
    const user = userEvent.setup();

    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(screen.getByRole('tab', { name: 'areas.library.linksTab' }));
    await user.click(screen.getByRole('button', { name: 'areas.library.linkToWorkspace' }));
    await user.click(screen.getByRole('button', { name: 'Archivio' }));

    expect(service.setWorkspaceSourceLink).toHaveBeenCalledWith('ws-1', 's1', true);
  });


  it('la chiave della biblioteca viene da dove i file stanno davvero', async () => {
    // I metadati e il disco possono non concordare: le fonti aggiunte prima che
    // la provenienza venisse salvata hanno i file sotto una chiave e i metadati
    // vuoti. Chiedere lo scaricamento con la chiave dei metadati farebbe
    // riscaricare tutto in una cartella nuova.
    const service = await import('../../services/libraryService');
    vi.mocked(service.versionProviderKey).mockResolvedValue('unknown');
    const { enqueueSourceDownload } = await import('../../services/jobsService');
    vi.mocked(enqueueSourceDownload).mockResolvedValue({ id: 'download:v1' } as never);
    useSourceLibraryStore.setState({ catalog: [entry({ providerKey: 'archive_org' })] });

    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.download' }));

    await waitFor(() =>
      expect(enqueueSourceDownload).toHaveBeenCalledWith(
        expect.objectContaining({ providerKey: 'unknown' }),
      ),
    );
  });

  it('apre e richiude solo i dettagli del libro scelto in griglia e in elenco', async () => {
    const books = [entry(), entry({ source: { ...entry().source, id: 's2', title: 'Secondo libro' } })];
    useSourceLibraryStore.setState({ catalog: books });
    render(<LibraryCatalogArea />);

    for (const view of ['Grid', 'List']) {
      fireEvent.click(screen.getByRole('button', { name: 'areas.library.view' + view }));
      const [first, second] = screen.getAllByRole('button', { name: 'areas.library.catalogDetails' });
      expect(first).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(first);
      expect(first).toHaveAttribute('aria-expanded', 'true');
      expect(document.getElementById(first.getAttribute('aria-controls')!)).toBeInTheDocument();
      expect(second).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(first);
      expect(first).toHaveAttribute('aria-expanded', 'false');
      await waitFor(() => expect(screen.queryByRole('region', { name: 'areas.library.details.book' })).not.toBeInTheDocument());
    }
  });

  it('distingue due PDF con lo stesso numero di pagine nei dettagli del catalogo', async () => {
    const pdf: CatalogCopy = {
      id: 'pdf-a', sourceId: 's1', label: 'PDF', versionKind: 'pdf', sourceUrl: 'https://x.test/a.pdf',
      isPrimary: true, createdAt: '2026-01-01', expectedPages: 210, providerKey: 'gallica',
      declaredLabel: 'Facsimile', pages: 210, localPages: 0, bytes: 0, sizes: [],
      hasDocument: false, principalSize: null,
    };
    const { listIIIFProviders } = await import('../../services/iiifProviderService');
    vi.mocked(listIIIFProviders).mockResolvedValueOnce([{
      key: 'gallica', label: 'Gallica', aliases: [], placeholder: '', isEnabled: true,
      resolver: '', searchHandler: null, supportsDirectResolution: false, supportsSearch: false,
      kind: 'library', availability: 'directOnly', siteSearch: '', searchFields: [],
    }]);
    useSourceLibraryStore.setState({ catalog: [entry({ copies: [
      pdf,
      { ...pdf, id: 'pdf-b', label: 'PDF (2)', sourceUrl: 'https://x.test/b.pdf', declaredLabel: 'Edizione di servizio' },
    ] })] });
    render(<LibraryCatalogArea />);
    fireEvent.click(screen.getByRole('button', { name: 'areas.library.catalogDetails' }));
    expect(await screen.findByText('PDF 1 · Facsimile · Gallica')).toBeInTheDocument();
    expect(screen.getByText('PDF 2 · Edizione di servizio · Gallica')).toBeInTheDocument();
  });

  it('verifica tutti i manifesti senza PDF anche quando la scheda ha già un PDF registrato', async () => {
    const manifest: LibrarySourceVersion = {
      id: 'm1', sourceId: 's1', label: 'Gallica', versionKind: 'iiif_manifest',
      sourceUrl: 'https://x.test/m1.json', isPrimary: true, createdAt: '2026-01-01',
      expectedPages: 210, providerKey: 'gallica',
    };
    const pending = ['m2', 'm3', 'm4'].map((id) => ({
      ...manifest, id, label: id, isPrimary: false, sourceUrl: `https://x.test/${id}.json`,
    }));
    const detail: LibrarySourceDetail = {
      ...EMPTY_DETAIL_METADATA, source: entry().source, linkedWorkspaceIds: [], creator: null,
      date: null, original: {}, collections: [], versions: [
        manifest, ...pending,
        { ...manifest, id: 'pdf-a', versionKind: 'pdf', sourceUrl: 'https://x.test/a.pdf', declarationOrigin: 'm1' },
      ],
    };
    const registered: LibrarySourceVersion[] = [];
    const service = await import('../../services/libraryService');
    vi.mocked(service.getLibrarySourceDetail).mockImplementation(async () => ({
      ...detail, versions: [...detail.versions, ...registered],
    }));
    vi.mocked(readManifestFacts).mockImplementation(async (_provider, url) => ({
      openable: url.includes('m3') ? null : true, pages: 210, samplePixels: null, renderings: [],
      document: url.includes('m3') ? null : {
        url: url.replace('.json', '.pdf'), label: 'Facsimile', format: 'application/pdf',
      },
    }));
    vi.mocked(registerDeclaredDocument).mockImplementation(async (_sourceId, declaration) => {
      registered.push({
        ...manifest, id: `pdf-${declaration.manifestVersionId}`, versionKind: 'pdf',
        sourceUrl: declaration.url, declarationOrigin: declaration.manifestVersionId,
      });
      return true;
    });
    const user = userEvent.setup();
    render(<LibraryCatalogArea itemId="s1" />);
    await user.click(await screen.findByRole('tab', { name: 'areas.library.copiesTab' }));

    await waitFor(() => {
      expect(registerDeclaredDocument).toHaveBeenCalledTimes(2);
      for (const id of ['m2', 'm4']) {
        expect(registerDeclaredDocument).toHaveBeenCalledWith('s1', {
          manifestVersionId: id, manifestUrl: `https://x.test/${id}.json`, url: `https://x.test/${id}.pdf`,
          label: 'Facsimile', providerKey: 'gallica',
        });
      }
    });
    expect(await screen.findByText('PDF 3')).toBeInTheDocument();
    expect(readManifestFacts).not.toHaveBeenCalledWith('gallica', manifest.sourceUrl, expect.anything());
    const [retry] = screen.getAllByRole('button', { name: 'areas.library.documentVerify' });
    await waitFor(() => expect(retry).toBeEnabled());
    await user.click(retry);
    expect(readManifestFacts).toHaveBeenCalledWith('gallica', 'https://x.test/m3.json', { fresh: true });
    expect(registerDeclaredDocument).toHaveBeenCalledTimes(2);
  });

  it('conferma l’unione e apre la scheda restituita dal motore', async () => {
    const service = await import('../../services/libraryService');
    const first = entry();
    const second = entry({ source: { ...first.source, id: 's2', title: 'Seconda edizione' } });
    const preview = [first, second].map(({ source }) => ({
      source: { ...source, primary_language: null, external_ref: null, description: null },
      corrections: [], versions: [], collections: [], workspaces: [], documents: [],
    }));
    vi.mocked(invoke).mockImplementation(async (command) => {
      if (command === 'library_merge_preview') return preview;
      if (command === 'merge_library_sources') return 's1';
      throw new Error(command);
    });
    vi.mocked(service.getLibrarySourceDetail).mockResolvedValueOnce({
      ...EMPTY_DETAIL_METADATA, source: { ...first.source, title: 'Scheda risultante' },
      versions: [], linkedWorkspaceIds: [], creator: null, date: null, original: {}, collections: [],
    } satisfies LibrarySourceDetail);
    useSourceLibraryStore.setState({ catalog: [first, second] });
    useUiStore.setState({ libraryView: 'grid' });

    function LibraryRoute() {
      const location = useUiStore((state) => state.location);
      return <LibraryCatalogArea itemId={location.area === 'library' ? location.itemId : undefined} />;
    }

    const user = userEvent.setup();
    render(<LibraryRoute />);
    fireEvent.click(screen.getByText(first.source.title), { ctrlKey: true });
    fireEvent.click(screen.getByText(second.source.title), { ctrlKey: true });
    await user.click(screen.getByRole('button', { name: 'merge.title' }));
    const confirmMerge = await screen.findByRole('button', { name: 'merge.confirm' });
    await waitFor(() => expect(confirmMerge).toBeEnabled());
    await user.click(confirmMerge);

    expect(invoke).toHaveBeenCalledWith('merge_library_sources', {
      request: expect.objectContaining({ baseId: 's1', retiredId: 's2', expected: preview }),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Scheda risultante' })).toBeInTheDocument();
    expect(service.getLibrarySourceDetail).toHaveBeenCalledWith('s1');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mantiene due opere scelte passando da griglia a tabella e chiude il confronto senza unire', async () => {
    const { act } = await import('@testing-library/react');
    const books = [entry(), entry({ source: { ...entry().source, id: 's2', title: 'Seconda edizione' } })];
    useSourceLibraryStore.setState({ catalog: books });
    useUiStore.setState({ libraryView: 'grid' });
    render(<LibraryCatalogArea />);

    fireEvent.click(screen.getByText('Book of Hours'), { ctrlKey: true });
    fireEvent.click(screen.getByText('Seconda edizione'), { ctrlKey: true });
    act(() => useUiStore.setState({ libraryView: 'table' }));

    const command = screen.getByRole('button', { name: 'merge.title' });
    expect(command).toHaveAttribute('aria-disabled', 'false');
    fireEvent.click(command);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'merge.keep' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'merge.title' })).toBeInTheDocument();
  });
});
