import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ImportPdfDialog } from './PdfImport';
import {
  enqueuePdfExtraction,
  importPdfAsNewWork,
  inspectPdfFile,
  pickManifestFile,
  pickPdfFile,
  readManifestFile,
} from '../../services/pdfImportService';
import '../../test/i18n-mock';

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('../../hooks/useLanguageCatalog', () => ({ useLanguageCatalog: () => null }));
vi.mock('../../services/pdfImportService', () => ({
  fileStem: (path: string) => path.split('/').pop()?.replace(/\.pdf$/i, '') ?? path,
  enqueuePdfExtraction: vi.fn(),
  importPdfAsNewWork: vi.fn().mockResolvedValue({ sourceId: 'source-1', versionId: 'v-1' }),
  importSourceManifest: vi.fn(),
  inspectPdfFile: vi.fn(),
  pickManifestFile: vi.fn(),
  pickPdfFile: vi.fn(),
  readManifestFile: vi.fn(),
}));

function renderDialog(onImported = vi.fn()) {
  render(<ImportPdfDialog open onOpenChange={vi.fn()} workspaceId={null} onImported={onImported} />);
  return onImported;
}

const confirmButton = () => screen.getByRole('button', { name: 'areas.library.importPdfConfirm' });

describe('finestra di importazione di un PDF', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pickPdfFile).mockResolvedValue({ id: 1, name: 'Diarii XIX.pdf' });
    vi.mocked(inspectPdfFile).mockResolvedValue({ pages: 308, bytes: 32_000_000 });
  });

  it('senza PDF scelto non si può importare', () => {
    renderDialog();
    expect(confirmButton()).toBeDisabled();
  });

  it('scelto il PDF propone il nome del file come titolo e importa estraendo subito le pagine', async () => {
    const onImported = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'areas.library.importPdfPick' }));

    expect(await screen.findByDisplayValue('Diarii XIX')).toBeInTheDocument();
    await waitFor(() => expect(confirmButton()).toBeEnabled());
    await userEvent.click(confirmButton());

    await waitFor(() => expect(importPdfAsNewWork).toHaveBeenCalledWith(expect.objectContaining({
      pdfFile: { id: 1, name: 'Diarii XIX.pdf' },
      manifest: null,
    })));
    expect(enqueuePdfExtraction).toHaveBeenCalledWith('v-1');
    expect(onImported).toHaveBeenCalledWith('source-1');
  });

  it('apre comunque la nuova opera se la coda di estrazione fallisce', async () => {
    vi.mocked(enqueuePdfExtraction).mockRejectedValueOnce(new Error('queue unavailable'));
    const onImported = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'areas.library.importPdfPick' }));
    await waitFor(() => expect(confirmButton()).toBeEnabled());
    await userEvent.click(confirmButton());
    await waitFor(() => expect(onImported).toHaveBeenCalledWith('source-1'));
  });

  it('un file che non è un PDF leggibile lo dice e lascia spento il comando', async () => {
    vi.mocked(inspectPdfFile).mockRejectedValue(new Error('pdf_invalid'));
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'areas.library.importPdfPick' }));

    expect(await screen.findByText('areas.library.importPdfInvalid')).toBeInTheDocument();
    expect(confirmButton()).toBeDisabled();
  });

  it('un errore tardivo del primo PDF lascia importare quello selezionato dopo', async () => {
    let rejectFirst!: (error: Error) => void;
    vi.mocked(inspectPdfFile).mockReturnValueOnce(new Promise((_, reject) => { rejectFirst = reject; }));
    vi.mocked(pickPdfFile).mockResolvedValueOnce({ id: 1, name: 'prima.pdf' }).mockResolvedValueOnce({ id: 2, name: 'seconda.pdf' });
    renderDialog();
    const pick = screen.getByRole('button', { name: 'areas.library.importPdfPick' });
    await userEvent.click(pick);
    await userEvent.click(pick);
    await screen.findByDisplayValue('seconda');
    await act(async () => rejectFirst(new Error('pdf_invalid')));
    await userEvent.click(confirmButton());
    expect(importPdfAsNewWork).toHaveBeenCalledWith(expect.objectContaining({ pdfFile: { id: 2, name: 'seconda.pdf' } }));
  });

  it('togliere il manifesto durante la lettura impedisce che ricompaia', async () => {
    let finish!: (file: Awaited<ReturnType<typeof readManifestFile>>) => void;
    vi.mocked(pickManifestFile).mockResolvedValue({ id: 2, name: 'manifest.json' });
    vi.mocked(readManifestFile).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'areas.library.importManifestPick' }));
    await userEvent.click(screen.getByRole('button', { name: 'areas.library.importManifestClear' }));
    await act(async () => finish({ providerKey: 'generic', pages: 1,
      preview: { title: 'Manifesto rimosso' } as Awaited<ReturnType<typeof readManifestFile>>['preview'] }));
    expect(screen.queryByDisplayValue('Manifesto rimosso')).not.toBeInTheDocument();
    expect(screen.getByText('areas.library.importManifestNone')).toBeInTheDocument();
  });

  it('il manifesto riempie i campi e li segna come venuti dal manifesto', async () => {
    vi.mocked(pickManifestFile).mockResolvedValue({ id: 2, name: 'manifest.json' });
    vi.mocked(readManifestFile).mockResolvedValue({
      providerKey: 'gallica',
      pages: 308,
      preview: {
        manifestUrl: 'https://openapi.bnf.fr/presentation/iiif/gallica/1.0.0/presentation/v3/ark:/12148/x/manifest.json',
        title: 'Opera della biblioteca',
        creator: 'Sanuto, Marino',
        date: '1887',
        description: null,
        thumbnailUrl: null,
        language: null,
        volume: null,
        subjects: [],
        itemCount: null,
        materialType: null,
        contributors: [],
        publisher: null,
        rights: [],
        physicalDescription: null,
        holdingInstitution: null,
        pageUrl: null,
      },
    });
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'areas.library.importManifestPick' }));

    expect(await screen.findByDisplayValue('Opera della biblioteca')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Sanuto, Marino')).toBeInTheDocument();
    expect(screen.getAllByLabelText('areas.library.importFromManifest').length).toBeGreaterThan(0);
  });
});
