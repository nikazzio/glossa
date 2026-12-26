import { LIBRARY_REFUSED, LIBRARY_REFUSED_KEY } from './viewerErrorHint';

/**
 * Le copie importate dal computer hanno indirizzi con lo schema
 * `glossa-import:`: non sono indirizzi di rete, e nessuno li chiede a una
 * biblioteca.
 */
export const IMPORT_SCHEME = 'glossa-import:';
/** Cartella del deposito delle opere importate senza manifesto. */
export const LOCAL_IMPORT_PROVIDER = 'local_import';
/** Errore di una lettura automatica su una pagina non ancora estratta. */
export const PAGE_NOT_EXTRACTED = 'pageNotExtracted';

export function isImportUrl(url: string | null | undefined): boolean {
  return typeof url === 'string' && url.startsWith(IMPORT_SCHEME);
}

export function extractedVersionId(pdfVersionId: string): string {
  return `${pdfVersionId}-img`;
}

export function copyErrorHint(error: string): string | null {
  switch (error) {
    case 'pdf_source_mismatch': return 'areas.library.pdfSourceMismatch';
    case 'pdf_source_unknown': return 'areas.library.pdfSourceUnknown';
    case 'pdf_extraction_too_large': return 'areas.library.extractTooLarge';
    case LIBRARY_REFUSED: return LIBRARY_REFUSED_KEY;
    default: return null;
  }
}
