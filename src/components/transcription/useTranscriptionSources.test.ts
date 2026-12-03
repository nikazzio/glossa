import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getVersionForViewer, type ViewerVersionRef } from '../../services/libraryService';
import { versionInventory } from '../../services/inventoryService';
import { useTranscriptionSources } from './useTranscriptionSources';

const { sourceDetail } = vi.hoisted(() => ({ sourceDetail: vi.fn() }));
vi.mock('../../services/libraryService', () => ({ getLibrarySourceDetail: sourceDetail, getVersionForViewer: vi.fn() }));
vi.mock('../../services/iiifProviderService', () => ({ listIIIFProviders: vi.fn().mockResolvedValue([]) }));
vi.mock('../../services/inventoryService', () => ({ versionInventory: vi.fn() }));

describe('OCR di una trascrizione collegata al PDF', () => {
  it.each([true, false])('risolve la sequenza estratta secondo la disponibilità del manifesto (%s)', async (hasManifest) => {
    const pdf: ViewerVersionRef = { versionId: 'v1', sourceId: 's', versionKind: 'pdf',
      providerKey: 'generic', sourceUrl: 'glossa-import:v1' };
    const images: ViewerVersionRef = { ...pdf, versionKind: 'iiif_manifest',
      versionId: 'v1-img', sourceUrl: 'glossa-import:v1-img' };
    const otherImages: ViewerVersionRef = { ...images, versionId: 'v2-img', sourceUrl: 'glossa-import:v2-img' };
    const remote: ViewerVersionRef = { ...images, versionId: 'remote', sourceUrl: 'https://example.org/manifest' };
    const versions = [pdf, otherImages, remote, images];
    sourceDetail.mockResolvedValue({ source: { title: 'Opera' },
      versions: versions.map((ref) => ({ ...ref, id: ref.versionId, expectedPages: 2 })),
    });
    vi.mocked(getVersionForViewer).mockImplementation(async (id) => versions.find((ref) => ref.versionId === id) ?? null);
    vi.mocked(versionInventory).mockResolvedValue({ versionId: images.versionId, providerKey: 'generic',
      document: null, principal: 'max', hasManifest,
      sizes: [{ sizeTag: 'max', pages: 1, missing: 0, bytes: 10, derived: false }] });
    const { result } = renderHook(() => useTranscriptionSources(pdf.versionId));
    await waitFor(() => expect(result.current.siblingVersion).toEqual(hasManifest ? images : remote));
    expect(result.current.viewerRef).toEqual(pdf);
    expect(result.current.ocrRef).toEqual(hasManifest ? images : pdf);
  });
});
