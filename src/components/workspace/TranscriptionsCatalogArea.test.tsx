import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TranscriptionsCatalogArea } from './TranscriptionsCatalogArea';
import { listTranscriptionCatalog, type TranscriptionCatalogEntry } from '../../services/transcriptionCatalogService';
import { getDocument, getSegmentByPosition, listRevisions, renameDocument, setDocumentStatus } from '../../services/transcriptionService';
import { getLibrarySourceDetail, getVersionForViewer } from '../../services/libraryService';
import { useUiStore } from '../../stores/uiStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { EMPTY_SOURCE_FIELDS, type LibraryCatalogEntry, type LibrarySourceVersion, type Workspace } from '../../types';
import '../../test/i18n-mock';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }));
vi.mock('../../services/transcriptionCatalogService', () => ({ listTranscriptionCatalog: vi.fn() }));
vi.mock('../../services/transcriptionService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/transcriptionService')>(),
  getDocument: vi.fn(),
  getSegmentByPosition: vi.fn(),
  listRevisions: vi.fn(),
  renameDocument: vi.fn().mockResolvedValue(undefined),
  setDocumentStatus: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../services/libraryService', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../services/libraryService')>(),
  getLibrarySourceDetail: vi.fn(),
  getVersionForViewer: vi.fn(),
}));
vi.mock('../viewer/PageViewer', () => ({
  PageViewer: ({ versionId, onPageChange }: {
    versionId: string;
    onPageChange: (page: { index: number; label: string; total: number }) => void;
  }) => (
    <button onClick={() => onPageChange({ index: 6, label: '7', total: 14 })}>
      Pagina 7 · {versionId}
    </button>
  ),
}));
vi.mock('../../services/iiifProviderService', () => ({
  listIIIFProviders: vi.fn().mockResolvedValue([{ key: 'gallica', label: 'Gallica' }]),
}));
vi.mock('../../stores/confirmStore', () => ({ confirm: vi.fn().mockResolvedValue(true) }));
vi.mock('../transcription/CreateTranscriptionDialog', () => ({ CreateTranscriptionDialog: () => null }));
vi.mock('../common/CachedThumbnail', () => ({
  CachedThumbnail: ({ fallback }: { fallback: React.ReactNode }) => <>{fallback}</>,
}));

function work(): LibraryCatalogEntry {
  return {
    source: {
      id: 'src-1', title: 'Opera nova chiamata duello', kind: 'print', primaryLanguage: 'it',
      externalRef: null, status: 'active', archivedAt: null, createdAt: '2026-01-01 10:00:00',
    },
    versionId: 'v-1', manifestUrl: null, thumbnailUrl: null,
    fields: { ...EMPTY_SOURCE_FIELDS, creator: 'Marozzo, Achille', date: '1536' },
    expectedPages: 310, localPages: 0, localBytes: 0, sizes: [], principalSize: null,
    workspaces: [], providerKey: 'gallica', original: {}, collections: [], stage: 'transcribing',
  };
}

function entry(id: string, title: string, overrides: Partial<TranscriptionCatalogEntry> = {}): TranscriptionCatalogEntry {
  return {
    document: {
      id, source_version_id: 'v-1', workspace_id: 'ws-1', title, status: 'active',
      ocr_provider: null, ocr_model: null, ocr_prompt: null,
    },
    work: work(),
    pagesWithText: 42,
    verifiedPages: 12,
    createdAt: '2026-01-01 10:00:00',
    lastEditedAt: '2026-01-01 10:00:00',
    ...overrides,
  };
}

const catalog = [
  entry('td-1', 'Duello — trascrizione diplomatica'),
  entry('td-2', 'Appunti', { work: null, pagesWithText: 0, verifiedPages: 0 }),
];

describe('TranscriptionsCatalogArea', () => {
  beforeEach(() => {
    vi.mocked(listTranscriptionCatalog).mockResolvedValue(catalog);
    vi.mocked(renameDocument).mockClear();
    vi.mocked(setDocumentStatus).mockClear();
    useUiStore.setState({ transcriptionsView: 'list', transcriptionsGrouping: 'none', location: { area: 'transcriptions' } });
    useWorkspaceStore.setState({ workspaces: [{ id: 'ws-1', name: 'Scherma' } as Workspace] });
  });

  it('shows the transcription name above its work and progress', async () => {
    render(<TranscriptionsCatalogArea />);
    const name = await screen.findByText('Duello — trascrizione diplomatica');
    const row = name.closest('article');
    expect(row).not.toBeNull();
    const scoped = within(row as HTMLElement);
    expect(scoped.getByText('Marozzo, Achille')).toBeInTheDocument();
    expect(scoped.getByText('Opera nova chiamata duello')).toBeInTheDocument();
    expect(scoped.getByText(/Scherma · areas.transcriptions.catalog.pagesWritten/)).toBeInTheDocument();
  });

  it('narrows the list to the chosen shelf', async () => {
    const user = userEvent.setup();
    render(<TranscriptionsCatalogArea />);
    await screen.findByText('Appunti');
    await user.click(screen.getByRole('button', { name: /areas.transcriptions.catalog.shelves.unlinked/ }));
    expect(screen.getByText('Appunti')).toBeInTheDocument();
    expect(screen.queryByText('Duello — trascrizione diplomatica')).not.toBeInTheDocument();
  });

  it('renames a transcription in place', async () => {
    const user = userEvent.setup();
    render(<TranscriptionsCatalogArea />);
    const row = (await screen.findByText('Appunti')).closest('article') as HTMLElement;
    await user.click(within(row).getByRole('button', { name: 'areas.transcriptions.catalog.rename' }));
    const field = within(row).getByRole('textbox', { name: 'areas.transcriptions.catalog.renameLabel' });
    await user.clear(field);
    await user.type(field, 'Appunti di scherma{Enter}');
    await waitFor(() => expect(renameDocument).toHaveBeenCalledWith('td-2', 'Appunti di scherma'));
  });

  it('archives a transcription from its row', async () => {
    const user = userEvent.setup();
    render(<TranscriptionsCatalogArea />);
    const row = (await screen.findByText('Appunti')).closest('article') as HTMLElement;
    await user.click(within(row).getByRole('button', { name: 'areas.transcriptions.catalog.archive' }));
    await waitFor(() => expect(setDocumentStatus).toHaveBeenCalledWith('td-2', 'archived'));
  });

  it('riapre due trascrizioni della stessa opera a pagina 7 sulle rispettive copie originali', async () => {
    const copies = [
      { ...catalog[0], document: { ...catalog[0].document, source_version_id: 'p1-img' } },
      {
        ...catalog[0],
        document: { ...catalog[0].document, id: 'td-2', title: 'Duello — seconda copia', source_version_id: 'p2-img' },
      },
    ];
    const source = work().source;
    const versions: LibrarySourceVersion[] = copies.map(({ document }, index) => {
      const id = document.source_version_id;
      return {
        id, sourceId: source.id, label: document.title, versionKind: 'iiif_manifest',
        sourceUrl: `glossa-import:${id}`, providerKey: 'local_import', isPrimary: index === 0,
        createdAt: source.createdAt, expectedPages: 14,
      };
    });
    vi.mocked(listTranscriptionCatalog).mockResolvedValue(copies);
    vi.mocked(getDocument).mockImplementation(async (id) => copies.find(({ document }) => document.id === id)?.document ?? null);
    vi.mocked(getLibrarySourceDetail).mockResolvedValue({
      source, creator: 'Marozzo, Achille', versions, linkedWorkspaceIds: [],
      date: '1536', original: {}, collections: [], language: 'it', subjects: [], publisher: null,
      volume: null, contributors: [], rights: [], physicalDescription: null, holdingInstitution: null,
      catalogUrl: null, pageUrl: null, description: null, providerKey: null, originPlace: null,
      provenance: [], notes: null, series: null, genreForm: [], standardIdentifier: null,
      coverage: [], relatedWorks: [],
    });
    vi.mocked(getVersionForViewer).mockImplementation(async (id) => {
      const version = versions.find((candidate) => candidate.id === id);
      if (!version) return null;
      return { ...version, versionId: version.id };
    });
    vi.mocked(getSegmentByPosition).mockImplementation(async (id, position) => position === 6 ? {
      id: `segment-${id}`, document_id: id, position, label: '7',
      source_page_id: `page-${id}`, approved_revision_id: null,
    } : null);
    vi.mocked(listRevisions).mockImplementation(async (id) => [{
      id: `revision-${id}`, segment_id: id, revision_number: 1, text: `Testo di ${id}`,
      created_by: 'user', derived_from_revision_id: null, content_hash: id,
      consolidated_name: null, created_at: '2026-01-01 10:00:00',
    }]);

    function TranscriptionsRoute() {
      const location = useUiStore((state) => state.location);
      return <TranscriptionsCatalogArea documentId={location.area === 'transcriptions' ? location.documentId : undefined} />;
    }

    render(<TranscriptionsRoute />);
    for (const { document } of copies) {
      fireEvent.click(await screen.findByText(document.title));
      fireEvent.click(await screen.findByRole('button', { name: `Pagina 7 · ${document.source_version_id}` }));
      await waitFor(() => expect(screen.getByPlaceholderText('transcription.textPlaceholder')).toHaveValue(`Testo di segment-${document.id}`));
      expect(getSegmentByPosition).toHaveBeenCalledWith(document.id, 6);
      fireEvent.click(screen.getByRole('button', { name: 'transcription.backToCatalogue' }));
    }
  });
});
