import { invoke } from '@tauri-apps/api/core';
import { execute, runInTransaction, select } from './dbService';
import { deleteVersionFiles } from './vaultService';
import { generateId } from '../utils';
import { errorMessage, logger } from '../utils/logger';
import type { IIIFManifestPreview, SourceField } from '../types';
import type { Job } from './jobsService';
import { IMPORT_SCHEME, LOCAL_IMPORT_PROVIDER } from './importedCopies';

export { IMPORT_SCHEME, LOCAL_IMPORT_PROVIDER, PAGE_NOT_EXTRACTED, isImportUrl } from './importedCopies';

/** Importazione di un PDF dal computer (con il manifesto facoltativo) ed
 *  estrazione delle sue pagine come immagini. */

/** Un file scelto dal computer: il percorso resta nel backend. */
export interface PickedFile {
  id: number;
  name: string;
}

export interface PdfFacts {
  pages: number;
  bytes: number;
}

export interface ManifestFile {
  preview: IIIFManifestPreview;
  providerKey: string;
  pages: number;
}

/** I campi della finestra di importazione, come li ha lasciati l'utente. */
export interface ImportFields {
  title: string;
  creator: string;
  date: string;
  /** Codice ISO 639-3, o null se non scelto. */
  language: string | null;
  pageUrl: string;
}

function isPdfFacts(value: unknown): value is PdfFacts {
  const facts = value as PdfFacts | null;
  return typeof facts?.pages === 'number' && typeof facts.bytes === 'number';
}

function isManifestFile(value: unknown): value is ManifestFile {
  const file = value as ManifestFile | null;
  return typeof file?.providerKey === 'string'
    && typeof file.pages === 'number'
    && typeof file.preview?.title === 'string';
}

function isPickedFile(value: unknown): value is PickedFile {
  const file = value as PickedFile | null;
  return typeof file?.id === 'number' && typeof file.name === 'string';
}

async function pickFile(command: string, title: string): Promise<PickedFile | null> {
  const picked = await invoke<unknown>(command, { title });
  return isPickedFile(picked) ? picked : null;
}

export function pickPdfFile(title: string): Promise<PickedFile | null> {
  return pickFile('pick_pdf_file', title);
}

export function pickManifestFile(title: string): Promise<PickedFile | null> {
  return pickFile('pick_manifest_file', title);
}

/** Pagine e dimensione del PDF scelto; rifiuta un file che non è un PDF leggibile. */
export async function inspectPdfFile(file: PickedFile): Promise<PdfFacts> {
  const facts = await invoke<unknown>('inspect_pdf_file', { fileId: file.id });
  if (!isPdfFacts(facts)) throw new Error('pdf_invalid');
  return facts;
}

export async function readManifestFile(file: PickedFile): Promise<ManifestFile> {
  const manifest = await invoke<unknown>('read_manifest_file', { fileId: file.id });
  if (!isManifestFile(manifest)) throw new Error('manifest_unreadable');
  return manifest;
}

/** Il nome del file senza estensione: il titolo di base di un PDF importato
 *  senza manifesto. */
export function fileStem(name: string): string {
  return name.replace(/\.pdf$/i, '') || name;
}

/** I dati della biblioteca scritti nel blob della copia, come per un'opera
 *  aggiunta dalla Ricerca. */
function manifestMetadata(manifest: ManifestFile | null, providerKey: string, pageUrlOverride: string | null) {
  const preview = manifest?.preview;
  return {
    creator: preview?.creator ?? null,
    date: preview?.date ?? null,
    thumbnailUrl: null,
    language: preview?.language ?? null,
    subjects: preview?.subjects ?? [],
    providerKey,
    externalId: null,
    mediaType: null,
    materialType: preview?.materialType ?? null,
    collection: null,
    volume: preview?.volume ?? null,
    itemCount: manifest?.pages ?? null,
    contributors: preview?.contributors ?? [],
    publisher: preview?.publisher ?? null,
    rights: preview?.rights ?? [],
    physicalDescription: preview?.physicalDescription ?? null,
    holdingInstitution: preview?.holdingInstitution ?? null,
    catalogUrl: null,
    pageUrl: pageUrlOverride ?? preview?.pageUrl ?? null,
    pageUrlOverride,
    manifestUrl: preview?.manifestUrl || null,
    raw: {},
  };
}

export async function enqueuePdfExtraction(pdfVersionId: string, restorePage?: number): Promise<Job> {
  return invoke<Job>('enqueue_pdf_extraction', { pdfVersionId, restorePage });
}

export interface ImportAsNewWorkInput {
  pdfFile: PickedFile;
  manifestFile: PickedFile | null;
  manifest: ManifestFile | null;
  fields: ImportFields;
  workspaceId: string | null;
}

async function discardUnregisteredCopy(providerKey: string, versionId: string): Promise<void> {
  await deleteVersionFiles(providerKey, versionId).catch((cleanupError: unknown) =>
    logger.warn('library.import.cleanupFailed', { reason: errorMessage(cleanupError) }));
}

/** Crea un'opera nuova dal PDF scelto. I file entrano nel deposito per primi:
 *  se il PDF non è valido non nasce nessuna riga. */
export async function importPdfAsNewWork(input: ImportAsNewWorkInput): Promise<{ sourceId: string; versionId: string }> {
  const sourceId = generateId('source');
  const versionId = generateId('sver');
  const providerKey = input.manifest?.providerKey ?? LOCAL_IMPORT_PROVIDER;
  await invoke('import_pdf_document', {
    versionId,
    providerKey,
    fileId: input.pdfFile.id,
    manifestId: input.manifestFile?.id ?? null,
  });

  const preview = input.manifest?.preview;
  const baseTitle = preview?.title || fileStem(input.pdfFile.name);
  const pageUrl = input.fields.pageUrl.trim() || null;
  const metadata = JSON.stringify(manifestMetadata(input.manifest, providerKey, pageUrl === preview?.pageUrl ? null : pageUrl));
  try {
    await runInTransaction(async (run) => {
      await run(
        'INSERT INTO sources (id, title, kind, primary_language, description, external_ref, status) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [sourceId, baseTitle, 'other', preview?.language ?? null, preview?.description ?? null, providerKey, 'active'],
      );
      await run(
        'INSERT INTO source_versions (id, source_id, label, version_kind, source_url, metadata, is_primary) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [versionId, sourceId, 'primary', 'pdf', `${IMPORT_SCHEME}${versionId}`, metadata, 1],
      );
      if (input.workspaceId) {
        await run(
          `INSERT INTO workspace_items (workspace_id, item_type, item_id) VALUES ($1, 'source', $2)`,
          [input.workspaceId, sourceId],
        );
      }
      const corrections: [SourceField, string | null, string | null][] = [
        ['title', input.fields.title, baseTitle],
        ['creator', input.fields.creator, preview?.creator ?? null],
        ['date', input.fields.date, preview?.date ?? null],
        ['primary_language', input.fields.language, preview?.language ?? null],
      ];
      for (const [field, value, original] of corrections) {
        const trimmed = value?.trim();
        if (trimmed && trimmed !== original) {
          await run('INSERT INTO source_field_overrides (source_id, field, value) VALUES ($1, $2, $3)', [sourceId, field, trimmed]);
        }
      }
    });
  } catch (error) {
    await discardUnregisteredCopy(providerKey, versionId);
    throw error;
  }
  logger.info('library.source.imported', { sourceId, providerKey, withManifest: Boolean(input.manifest) });
  return { sourceId, versionId };
}

interface VersionRow {
  id: string;
  metadata: string | null;
  is_primary: number;
}

function metadataText(metadata: string | null, key: string): string | null {
  if (!metadata) return null;
  try {
    const parsed: unknown = JSON.parse(metadata);
    const value = (parsed as Record<string, unknown> | null)?.[key];
    return typeof value === 'string' && value !== '' ? value : null;
  } catch {
    return null;
  }
}

function providerKeyOf(metadata: string | null): string | null {
  return metadataText(metadata, 'providerKey');
}

/** Importa il PDF scelto come copia PDF di un'opera già in Biblioteca che non
 *  ne ha una sul computer. La riga PDF dichiarata dalla biblioteca, se c'è, si
 *  riempie; altrimenti se ne crea una. */
export async function importPdfIntoWork(sourceId: string, pdfFile: PickedFile, targetId?: string): Promise<string> {
  const versions = await select<VersionRow & { version_kind: string }>(
    'SELECT id, metadata, is_primary, version_kind FROM source_versions WHERE source_id = $1',
    [sourceId],
  );
  const primary = versions.find((row) => row.is_primary === 1) ?? versions[0];
  const pdfs = versions.filter((row) => row.version_kind === 'pdf');
  const declared = targetId ? pdfs.find((row) => row.id === targetId) : pdfs[0];
  if ((targetId && !declared) || (!targetId && pdfs.length > 1)) throw new Error('pdf_choice_required');
  const providerKey = providerKeyOf(declared?.metadata ?? null) ?? providerKeyOf(primary?.metadata ?? null) ?? LOCAL_IMPORT_PROVIDER;
  const versionId = declared?.id ?? generateId('sver');
  if (declared && !providerKeyOf(declared.metadata)) {
    await execute(
      "UPDATE source_versions SET metadata = json_set(COALESCE(metadata, '{}'), '$.providerKey', ?2) WHERE id = ?1",
      [versionId, providerKey],
    );
  }
  await invoke('import_pdf_document', { versionId, providerKey, fileId: pdfFile.id, manifestId: null });
  if (!declared) {
    try {
      await execute(
        'INSERT INTO source_versions (id, source_id, label, version_kind, source_url, metadata, is_primary) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [versionId, sourceId, 'document', 'pdf', `${IMPORT_SCHEME}${versionId}`, JSON.stringify({ providerKey }), versions.length === 0 ? 1 : 0],
      );
    } catch (error) {
      await discardUnregisteredCopy(providerKey, versionId);
      throw error;
    }
  }
  logger.info('library.source.pdfImported', { sourceId, versionId });
  return versionId;
}

/** Carica in seguito il manifesto di un'opera importata: riempie i dati della
 *  biblioteca e lascia intatte le correzioni a mano. */
export async function importSourceManifest(sourceId: string, manifestFile: PickedFile, targetId?: string): Promise<void> {
  const pdfs = await select<VersionRow>(
    "SELECT id, metadata, is_primary FROM source_versions WHERE source_id = $1 AND version_kind = 'pdf'",
    [sourceId],
  );
  const pdf = targetId ? pdfs.find((row) => row.id === targetId) : pdfs.length === 1 ? pdfs[0] : null;
  if (!pdf) throw new Error('pdf_version_not_found');
  const providerKey = providerKeyOf(pdf.metadata) ?? LOCAL_IMPORT_PROVIDER;
  const file = await invoke<unknown>('import_source_manifest', {
    versionId: pdf.id,
    providerKey,
    fileId: manifestFile.id,
  });
  if (!isManifestFile(file)) throw new Error('manifest_unreadable');
  const previousOverride = metadataText(pdf.metadata, 'pageUrlOverride')
    ?? (metadataText(pdf.metadata, 'manifestUrl') ? null : metadataText(pdf.metadata, 'pageUrl'));
  const metadata = manifestMetadata(file, providerKey, previousOverride);
  await runInTransaction(async (run) => {
    if (pdf.is_primary) await run(
      `UPDATE sources SET title = COALESCE(NULLIF(?2, ''), title), primary_language = COALESCE(?3, primary_language),
         description = COALESCE(?4, description), updated_at = CURRENT_TIMESTAMP WHERE id = ?1`,
      [sourceId, file.preview.title, file.preview.language, file.preview.description],
    );
    await run('UPDATE source_versions SET metadata = ?2 WHERE id = ?1', [pdf.id, JSON.stringify(metadata)]);
  });
  logger.info('library.source.manifestImported', { sourceId });
}
