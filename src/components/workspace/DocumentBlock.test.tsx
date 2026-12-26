import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentBlock } from './DocumentBlock';
import { enqueuePdfDownload } from '../../services/jobsService';
import { registerDeclaredDocument } from '../../services/libraryService';
import { freeVersionDocument } from '../../services/vaultService';
import { versionInventory } from '../../services/inventoryService';
import { enqueuePdfExtraction, importPdfIntoWork } from '../../services/pdfImportService';
import type { LibrarySourceVersion } from '../../types';
import '../../test/i18n-mock';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() },
}));

vi.mock('../../services/libraryService', () => ({
  registerDeclaredDocument: vi.fn().mockResolvedValue(true),
}));

vi.mock('../../hooks/useManifestFacts', () => ({
  readManifestFacts: (...args: unknown[]) => mockFacts(...args),
}));

const { jobState } = vi.hoisted(() => ({ jobState: { jobs: [] as { id: string; status: string; detail: string }[] } }));
vi.mock('../../services/excludedPagesService', () => ({ excludedPages: vi.fn().mockResolvedValue(new Set()) }));
vi.mock('../../services/jobsService', () => ({
  enqueuePdfDownload: vi.fn().mockResolvedValue({ id: 'pdf:v-pdf', status: 'queued' }),
  isTerminal: (job: { status: string }) => ['completed', 'cancelled', 'error'].includes(job.status),
  parseJobDetail: (raw: string | null) => raw ? JSON.parse(raw) : {},
}));

vi.mock('../../services/pdfImportService', () => ({
  enqueuePdfExtraction: vi.fn().mockResolvedValue({ id: 'extract:v-pdf', status: 'queued' }),
  importPdfIntoWork: vi.fn().mockResolvedValue('v-pdf'),
  isImportUrl: (url: string | null) => Boolean(url?.startsWith('glossa-import:')),
  pickPdfFile: vi.fn().mockResolvedValue({ id: 1, name: 'opera.pdf' }),
}));

vi.mock('../../services/vaultService', () => ({
  freeVersionDocument: vi.fn().mockResolvedValue({ deletedFiles: 2, freedBytes: 4_000_000 }),
}));

vi.mock('../../services/documentService', () => ({
  openDocumentExternally: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../services/inventoryService', () => ({
  versionInventory: vi.fn().mockResolvedValue(null),
}));

vi.mock('../../stores/confirmStore', () => ({ confirm: vi.fn().mockResolvedValue(true) }));

vi.mock('../../stores/jobsStore', () => ({
  useJobsStore: (selector: (state: unknown) => unknown) =>
    selector({ jobs: jobState.jobs, applyChange: vi.fn() }),
}));

const mockFacts = vi.fn();

/** Quello che il motore risponde quando il manifesto non si è potuto leggere. */
const UNVERIFIED = {
  openable: null,
  pages: null,
  samplePixels: null,
  document: null,
  renderings: [],
};

const READ_WITHOUT_PDF = { ...UNVERIFIED, openable: true, pages: 120 };

const imagesVersion = {
  id: 'v-img',
  label: 'Gallica',
  versionKind: 'iiif_manifest',
  sourceUrl: 'https://openapi.bnf.fr/presentation/iiif/gallica/1.0.0/presentation/v3/ark:/12148/bpt6k1234/manifest.json',
  providerKey: 'gallica',
  isPrimary: true,
  expectedPages: 120,
} as LibrarySourceVersion;

const documentVersion = {
  ...imagesVersion,
  id: 'v-pdf',
  versionKind: 'pdf',
  sourceUrl: 'https://example.test/opera.pdf',
  isPrimary: false,
} as LibrarySourceVersion;

function renderBlock(props: Partial<Parameters<typeof DocumentBlock>[0]> = {}) {
  return render(
    <DocumentBlock
      sourceId="s1"
      manifests={props.documentVersion ? [] : [imagesVersion]}
      documentVersion={null}
      onChanged={vi.fn()}
      {...props}
    />,
  );
}

describe('DocumentBlock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    jobState.jobs = [];
    mockFacts.mockResolvedValue(UNVERIFIED);
    vi.mocked(versionInventory).mockResolvedValue(null);
  });

  it('dichiara che il PDF non è disponibile invece di tacere', async () => {
    mockFacts.mockResolvedValue(READ_WITHOUT_PDF);

    renderBlock();

    expect(await screen.findByText(/areas\.library\.documentUnavailable/)).toBeInTheDocument();
  });

  it('un manifesto non letto resta «non verificato», non «non disponibile»', async () => {
    mockFacts.mockResolvedValue(UNVERIFIED);

    renderBlock();

    expect(await screen.findByText(/areas\.library\.documentUnverified/)).toBeInTheDocument();
  });

  it('quando la biblioteca lo dichiara, la copia entra in Biblioteca', async () => {
    mockFacts.mockResolvedValue({
      ...READ_WITHOUT_PDF,
      document: { url: 'https://example.test/opera.pdf', format: 'application/pdf', label: 'PDF' },
    });
    const onChanged = vi.fn();

    renderBlock({ onChanged });

    await waitFor(() =>
      expect(registerDeclaredDocument).toHaveBeenCalledWith('s1', {
        manifestVersionId: imagesVersion.id, manifestUrl: imagesVersion.sourceUrl,
        url: 'https://example.test/opera.pdf',
        label: 'PDF',
        providerKey: 'gallica',
      }),
    );
    expect(onChanged).toHaveBeenCalled();
  });

  it('senza indirizzo della digitalizzazione non interroga nessuno', async () => {
    renderBlock({ manifests: [] });

    expect(await screen.findByText(/areas\.library\.documentNoManifest/)).toBeInTheDocument();
    expect(mockFacts).not.toHaveBeenCalled();
  });

  it('distingue il deposito illeggibile da un PDF assente e permette di rileggere i dati', async () => {
    vi.mocked(versionInventory).mockRejectedValueOnce(new Error('vault_unreachable'));
    renderBlock({ documentVersion });
    expect(await screen.findByText('areas.library.inventoryFailed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'areas.library.documentDownload' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    expect(await screen.findByRole('button', { name: 'areas.library.documentDownload' })).toBeInTheDocument();
  });

  it('copia registrata e non scaricata: il comando scarica il file', async () => {
    renderBlock({ documentVersion });

    await userEvent.click(
      await screen.findByRole('button', { name: 'areas.library.documentDownload' }),
    );

    await waitFor(() =>
      expect(enqueuePdfDownload).toHaveBeenCalledWith({
        providerKey: 'gallica',
        sourceUrl: 'https://example.test/opera.pdf',
        versionId: 'v-pdf',
      }),
    );
    // La verifica non si rifà: la copia c'è già.
    expect(mockFacts).not.toHaveBeenCalled();
  });

  it('copia scaricata: dice pagine e spazio, e il comando la elimina', async () => {
    vi.mocked(versionInventory).mockResolvedValue({
      versionId: 'v-pdf',
      providerKey: 'gallica',
      sizes: [],
      principal: null,
      hasManifest: false,
      document: { bytes: 4_000_000, pages: 128, sourceUrl: null, downloadedAt: null, extractionTooLarge: false },
    });
    const onChanged = vi.fn();

    renderBlock({ documentVersion, onChanged });

    expect(await screen.findByText('areas.library.pageCount')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'areas.library.documentFreeAction' }),
    );

    await waitFor(() => expect(freeVersionDocument).toHaveBeenCalledWith('gallica', 'v-pdf'));
    expect(onChanged).toHaveBeenCalled();
  });

  it('PDF sul computer: il comando estrae le pagine come immagini', async () => {
    vi.mocked(versionInventory).mockResolvedValue({
      versionId: 'v-pdf',
      providerKey: 'gallica',
      sizes: [],
      principal: null,
      hasManifest: false,
      document: { bytes: 4_000_000, pages: 3, sourceUrl: null, downloadedAt: null, extractionTooLarge: false },
    });

    renderBlock({ documentVersion });

    await userEvent.click(await screen.findByRole('button', { name: 'areas.library.extractAction' }));

    await waitFor(() => expect(enqueuePdfExtraction).toHaveBeenCalledWith('v-pdf'));
  });

  it('il PDF oltre il limite resta apribile esternamente e impedisce l’estrazione', async () => {
    vi.mocked(versionInventory).mockResolvedValue({ versionId: 'v-pdf', providerKey: 'gallica',
      sizes: [], principal: null, hasManifest: false,
      document: { bytes: 700_000_000, pages: null, sourceUrl: null, downloadedAt: null, extractionTooLarge: true } });
    renderBlock({ documentVersion });
    await waitFor(() => expect(screen.getByRole('button', { name: 'areas.library.documentOpenOutside' })).toBeEnabled());
    expect(screen.getByRole('button', { name: 'areas.library.extractAction' })).toBeDisabled();
  });

  it('con una sequenza estratta il PDF non propone un secondo avvio', async () => {
    vi.mocked(versionInventory).mockImplementation(async (versionId: string) => ({
      versionId,
      providerKey: 'gallica',
      sizes: versionId === 'v-pdf-img'
        ? [{ sizeTag: 'max', pages: 3, bytes: 10, missing: 0, derived: false }]
        : [],
      principal: null,
      hasManifest: versionId === 'v-pdf-img',
      document: versionId === 'v-pdf'
        ? { bytes: 4_000_000, pages: 3, sourceUrl: null, downloadedAt: null, extractionTooLarge: false }
        : null,
    }));

    renderBlock({ documentVersion, extractedVersionId: 'v-pdf-img' });

    await screen.findByRole('button', { name: 'areas.library.documentFreeAction' });
    expect(await screen.findByText(/areas.library.extractDone · 3\/3/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'areas.library.extractAction' })).toBeDisabled();
  });

  it.each(['running', 'paused'])('mantiene comando e avanzamento durante lo stato %s', async (status) => {
    jobState.jobs = [{ id: 'extract:v-pdf', status, detail: JSON.stringify({ units: { done: 42, total: 101 } }) }];
    renderBlock({ documentVersion });
    expect(await screen.findByText(`jobs.status.${status} · 42/101`)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42');
    const extract = screen.getByRole('button', { name: 'areas.library.extractAction' });
    expect(extract).toBeDisabled();
    await userEvent.click(extract);
    expect(enqueuePdfExtraction).not.toHaveBeenCalled();
    const toggle = screen.getByRole('button', { name: 'areas.library.extractedImages' });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('status')).toHaveTextContent(`jobs.status.${status} · 42/101`);
    await userEvent.click(toggle);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '42');
  });

  it('senza PDF sul computer il file si importa dal computer', async () => {
    const onChanged = vi.fn();
    renderBlock({ documentVersion, onChanged });

    await userEvent.click(await screen.findByRole('button', { name: 'areas.library.importPdfAction' }));

    await waitFor(() => expect(importPdfIntoWork).toHaveBeenCalledWith('s1', { id: 1, name: 'opera.pdf' }, 'v-pdf'));
    expect(onChanged).toHaveBeenCalled();
  });
});
