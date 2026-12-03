import { select, execute, runInTransaction } from './dbService';
import { workspacesOfMany } from './workspaceItemsService';
import { collectionsOfMany } from './libraryCollectionsService';
import { workStagesOfMany } from './workStageService';
import {
  inventoryBytes,
  libraryInventory,
  principalPages,
  versionInventory,
} from './inventoryService';
import { generateId } from '../utils';
import { isImportUrl } from './importedCopies';
import { logger } from '../utils/logger';
import {
  SOURCE_FIELDS,
  type AddSourceToLibraryInput,
  type LibraryCatalogEntry,
  type CatalogCopy,
  type LibrarySource,
  type LibrarySourceDetail,
  type LibrarySourceVersion,
  type SourceField,
  type SourceFieldValues,
  type SourceStatus,
  MULTI_VALUE_SEPARATOR,
} from '../types';

// Lo stesso separatore che la scheda mostra e accetta quando si scrive a mano:
// due definizioni dello stesso segno finirebbero per divergere.
const FIELD_SEPARATOR = MULTI_VALUE_SEPARATOR;

function joinValues(values: string[]): string | null {
  return values.length ? values.join(FIELD_SEPARATOR) : null;
}

function splitValues(value: string | null): string[] {
  return value
    ? value.split(FIELD_SEPARATOR).map((entry) => entry.trim()).filter(Boolean)
    : [];
}

interface SourceDetailRow {
  title: string;
  kind: string;
  primary_language: string | null;
  description: string | null;
}

/**
 * Il valore che l'opera avrebbe senza nessuna correzione a mano: dalla
 * tabella `sources` per i campi che ci vivono, dai metadati del manifesto per
 * il resto. Gli 8 campi non ancora raccolti da nessuna biblioteca (note,
 * provenienza, serie...) non hanno un originale: `null` finché Niki non li
 * scrive lui.
 */
function baseFieldValue(
  row: Pick<SourceDetailRow, 'title' | 'kind' | 'primary_language' | 'description'>,
  metadata: SourceMetadata,
  field: SourceField,
): string | null {
  switch (field) {
    case 'title': return row.title;
    case 'kind': return row.kind;
    case 'primary_language': return row.primary_language;
    case 'creator': return metadata.creator;
    case 'date': return metadata.date;
    case 'publisher': return metadata.publisher;
    case 'contributors': return joinValues(metadata.contributors);
    case 'rights': return joinValues(metadata.rights);
    case 'physical_description': return metadata.physicalDescription;
    case 'subjects': return joinValues(metadata.subjects);
    case 'volume': return metadata.volume;
    case 'description': return row.description;
    default: return null;
  }
}

/**
 * Applica le correzioni a mano a tutti i campi anagrafici di un'opera: dove
 * Niki ha corretto, il valore mostrato è il suo e l'originale della
 * biblioteca resta in `original`; altrove resta il valore di base.
 */
export function effectiveFieldValues(
  row: SourceDetailRow,
  metadata: SourceMetadata,
  overrides: SourceFieldValues,
): { effective: Record<SourceField, string | null>; original: SourceFieldValues } {
  const original: SourceFieldValues = {};
  const effective = {} as Record<SourceField, string | null>;
  for (const field of SOURCE_FIELDS) {
    const base = baseFieldValue(row, metadata, field);
    const override = overrides[field];
    if (override !== undefined) {
      original[field] = base ?? '';
      effective[field] = override;
    } else {
      effective[field] = base;
    }
  }
  return { effective, original };
}

interface SourceRow {
  id: string;
  title: string;
  kind: LibrarySource['kind'];
  primary_language: string | null;
  external_ref: string | null;
  status: SourceStatus;
  archived_at: string | null;
  created_at: string;
}

interface SourceVersionRow {
  id: string;
  source_id: string;
  label: string;
  version_kind: LibrarySourceVersion['versionKind'];
  source_url: string | null;
  is_primary: number;
  created_at: string;
  expected_asset_count: number | null;
  declaration_origin: string | null;
}

function rowToSource(row: SourceRow): LibrarySource {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    primaryLanguage: row.primary_language,
    externalRef: row.external_ref,
    status: row.status,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  };
}

/** La fonte con titolo, tipo e lingua corretti a mano, dove lo sono. */
function correctedSource(row: SourceRow, effective: Record<SourceField, string | null>): LibrarySource {
  return {
    ...rowToSource(row),
    title: effective.title ?? row.title,
    kind: effective.kind ?? row.kind,
    primaryLanguage: effective.primary_language,
  };
}

function rowToVersion(row: SourceVersionRow, metadata: SourceMetadata): LibrarySourceVersion {
  return {
    id: row.id,
    sourceId: row.source_id,
    label: row.label,
    versionKind: row.version_kind,
    sourceUrl: row.source_url,
    isPrimary: Boolean(row.is_primary),
    createdAt: row.created_at,
    expectedPages: row.expected_asset_count ?? metadata.itemCount,
    providerKey: metadata.providerKey,
    declarationOrigin: row.declaration_origin ?? null,
    declaredLabel: metadata.declaredLabel,
  };
}

function isValidUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

interface OverrideRow {
  source_id: string;
  field: SourceField;
  value: string;
}

/**
 * Le correzioni a mano di tutte le opere in **una lettura sola**: una query per
 * scheda sarebbe una query per riga del catalogo.
 */
async function overridesOfMany(sourceIds: string[]): Promise<Map<string, SourceFieldValues>> {
  const bySource = new Map<string, SourceFieldValues>();
  if (sourceIds.length === 0) return bySource;
  const placeholders = sourceIds.map((_, index) => `$${index + 1}`).join(', ');
  const rows = await select<OverrideRow>(
    `SELECT source_id, field, value FROM source_field_overrides
      WHERE source_id IN (${placeholders})`,
    sourceIds,
  );
  for (const row of rows) {
    bySource.set(row.source_id, { ...bySource.get(row.source_id), [row.field]: row.value });
  }
  return bySource;
}

interface CatalogRow extends SourceRow {
  version_kind: string | null;
  image_id: string | null;
  image_pages: number | null;
  description: string | null;
  version_id: string | null;
  manifest_url: string | null;
  metadata: string | null;
  expected_asset_count: number | null;
}

/**
 * Il catalogo come lo vede la Biblioteca: la fonte con la sua digitalizzazione
 * principale, la copertina, e **quante pagine sono davvero sul computer**.
 *
 * Le pagine presenti si contano guardando il deposito, non uno stato scritto a
 * parte: la disponibilità è un fatto che si osserva, non una bandierina da
 * tenere aggiornata.
 *
 * Il catalogo mostra **sempre tutti i libri** (#213): la Biblioteca è un
 * catalogo, non la vista di un workspace. A quali workspace appartiene un libro
 * si **vede** sulla sua scheda, e da lì si collega o si scollega.
 *
 * Le opere archiviate rientrano in questa lettura: nasconderle è una scelta
 * della vista, fatta dai filtri sul catalogo già in mano, non una seconda
 * query al database.
 */
export async function listLibraryCatalog(): Promise<LibraryCatalogEntry[]> {
  const rows = await select<CatalogRow>(
    `SELECT s.id, s.title, s.kind, s.primary_language, s.external_ref,
            s.status, s.archived_at, s.created_at, s.description,
            v.id AS version_id, v.source_url AS manifest_url, v.metadata,
            v.version_kind, v.expected_asset_count, img.id AS image_id, img.expected_asset_count AS image_pages
       FROM sources s
       LEFT JOIN source_versions v
         ON v.source_id = s.id AND v.is_primary = 1
       LEFT JOIN source_versions img ON v.version_kind = 'pdf' AND img.source_id = s.id
         AND img.id = v.id || '-img' AND img.version_kind = 'iiif_manifest'
      ORDER BY s.title ASC`,
  );

  // Quante pagine ci sono e quanto occupano lo dice il **deposito**, non il
  // database: le pagine non hanno più una riga a testa. Una lettura
  // sola per tutta la Biblioteca.
  const inventory = await libraryInventory();
  const byVersion = new Map(inventory.map((entry) => [entry.versionId, entry]));

  // I workspace di tutte le opere in **una lettura sola**: una per riga
  // significherebbe una query per scheda.
  const workspacesBySource = await workspacesOfMany(
    'source',
    rows.map((row) => row.id),
  );
  const overridesBySource = await overridesOfMany(rows.map((row) => row.id));
  const collectionsBySource = await collectionsOfMany(rows.map((row) => row.id));
  const stages = await workStagesOfMany();

  const versions = await select<SourceVersionRow & { metadata: string | null }>(
    'SELECT * FROM source_versions ORDER BY source_id, is_primary DESC, created_at, id',
  );
  const copiesBySource = new Map<string, CatalogCopy[]>();
  for (const row of versions) {
    const version = rowToVersion(row, parseMetadata(row.metadata));
    const local = byVersion.get(row.id);
    const copies = copiesBySource.get(row.source_id) ?? [];
    copies.push({
      ...version, pages: local?.document?.pages ?? version.expectedPages,
      localPages: local ? principalPages(local) : 0, bytes: local ? inventoryBytes(local) : 0,
      principalSize: local?.principal ?? null, sizes: local?.sizes ?? [], hasDocument: Boolean(local?.document),
    });
    copiesBySource.set(row.source_id, copies);
  }

  return rows.map((row) => {
    const metadata = parseMetadata(row.metadata);
    const primary = row.version_id ? byVersion.get(row.version_id) : undefined;
    const imported = row.version_kind === 'pdf' && isImportUrl(row.manifest_url);
    const found = imported ? byVersion.get(row.image_id ?? '') : primary;
    const document = imported ? primary?.document : null;
    const { effective, original } = effectiveFieldValues(row, metadata, overridesBySource.get(row.id) ?? {});
    return {
      source: correctedSource(row, effective),
      copies: copiesBySource.get(row.id) ?? [],
      versionId: row.version_id,
      manifestUrl: imported ? null : row.manifest_url,
      importedPdf: imported ? { bytes: document?.bytes ?? null, imageVersionId: row.image_id } : undefined,
      thumbnailUrl: metadata.thumbnailUrl,
      fields: effective,
      original,
      // Quante pagine ha l'opera. Lo scaricamento lo scrive leggendo il
      // manifesto; prima di allora vale quello che la biblioteca aveva
      // dichiarato all'aggiunta, che è già salvato nei metadati.
      expectedPages: primary?.document?.pages ?? row.image_pages ?? row.expected_asset_count ?? metadata.itemCount,
      localPages: found ? principalPages(found) : 0,
      localBytes: (document?.bytes ?? 0) + (found ? inventoryBytes(found) : 0),
      // Le misure presenti: servono a distinguere «completo a 2000, più tre a
      // piena risoluzione» da «libro incompleto».
      sizes: found?.sizes ?? [],
      // Quale è la principale lo dice il deposito: la finestra non la indovina.
      principalSize: found?.principal ?? null,
      // La chiave scritta nel deposito vince su quella nei metadati: le fonti
      // aggiunte prima che la provenienza venisse salvata hanno i file sotto
      // una chiave e i metadati vuoti.
      providerKey: found?.providerKey ?? primary?.providerKey ?? metadata.providerKey,
      workspaces: workspacesBySource.get(row.id) ?? [],
      collections: collectionsBySource.get(row.id) ?? [],
      stage: stages.get(row.id) ?? 'none',
    };
  });
}

interface SourceMetadata {
  thumbnailUrl: string | null;
  creator: string | null;
  date: string | null;
  /**
   * Chiave della biblioteca nel registro dei provider: porta con sé il profilo
   * di rete e nomina la cartella nel deposito. **Non** è
   * `external_ref`, che è chiave *e* identificativo insieme e come componente di
   * percorso verrebbe rifiutata.
   */
  providerKey: string | null;
  declaredLabel: string | null;
  /** Quante pagine dichiarava la biblioteca quando l'opera è stata aggiunta. */
  itemCount: number | null;
  language: string | null;
  subjects: string[];
  mediaType: string | null;
  materialType: string | null;
  collection: string | null;
  volume: string | null;
  /** Autori, curatori o traduttori oltre al primo (`creator`). */
  contributors: string[];
  publisher: string | null;
  /** Licenza o stato del diritto d'autore, spesso più di una dichiarazione. */
  rights: string[];
  /** Descrizione fisica del documento (supporto, misure): non è `mediaType`. */
  physicalDescription: string | null;
  /** Fondo e segnatura presso l'istituto che conserva l'originale. */
  holdingInstitution: string | null;
  /** Collegamento alla scheda del catalogo cartaceo/archivistico. */
  catalogUrl: string | null;
  /** La pagina web dell'opera sul sito della biblioteca, per un lettore umano. */
  pageUrl: string | null;
  /** Tutto il resto dichiarato dalla biblioteca quando l'opera è stata
   *  aggiunta, com'era arrivato. */
  raw: Record<string, string[]>;
}

/**
 * Il deposito dei dati di catalogo, riletto senza fidarsi della forma: le
 * chiavi le ha scelte la biblioteca, quindi qui può esserci qualunque cosa. Si
 * tengono solo le voci che sono davvero elenchi di testo, e si scartano le
 * altre invece di far cadere l'intera scheda.
 */
function rawFields(value: unknown): Record<string, string[]> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  return Object.entries(value as Record<string, unknown>).reduce<Record<string, string[]>>(
    (fields, [key, entry]) => {
      if (!Array.isArray(entry)) return fields;
      const texts = entry.filter((item): item is string => typeof item === 'string');
      return texts.length > 0 ? { ...fields, [key]: texts } : fields;
    },
    {},
  );
}

/** I metadati arrivano da cataloghi esterni: si legge quello che c'è e si
 *  ignora il resto, invece di fidarsi della forma. */
export function parseMetadata(raw: string | null): SourceMetadata {
  const nothing: SourceMetadata = {
    thumbnailUrl: null,
    creator: null,
    date: null,
    providerKey: null,
    declaredLabel: null,
    itemCount: null,
    language: null,
    subjects: [],
    mediaType: null,
    materialType: null,
    collection: null,
    volume: null,
    contributors: [],
    publisher: null,
    rights: [],
    physicalDescription: null,
    holdingInstitution: null,
    catalogUrl: null,
    pageUrl: null,
    raw: {},
  };
  if (!raw) return nothing;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return nothing;
    const record = parsed as Record<string, unknown>;
    const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);
    const texts = (value: unknown) =>
      Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
    return {
      thumbnailUrl: text(record.thumbnailUrl),
      creator: text(record.creator),
      date: text(record.date),
      providerKey: text(record.providerKey),
      declaredLabel: text(record.declaredLabel),
      itemCount:
        typeof record.itemCount === 'number' && Number.isFinite(record.itemCount)
          ? record.itemCount
          : null,
      language: text(record.language),
      subjects: texts(record.subjects),
      mediaType: text(record.mediaType),
      materialType: text(record.materialType),
      collection: text(record.collection),
      volume: text(record.volume),
      contributors: texts(record.contributors),
      publisher: text(record.publisher),
      rights: texts(record.rights),
      physicalDescription: text(record.physicalDescription),
      holdingInstitution: text(record.holdingInstitution),
      catalogUrl: text(record.catalogUrl),
      pageUrl: text(record.pageUrl),
      raw: rawFields(record.raw),
    };
  } catch {
    return nothing;
  }
}

/**
 * Toglie una fonte dalla Biblioteca. Le versioni, gli asset e i collegamenti ai
 * workspace se ne vanno con lei (il database li lega in cascata).
 *
 * **I file sul disco non li tocca**: cancellarli è "libera spazio", che è
 * un'azione diversa e va chiesta a parte, perché qui si sta rinunciando alla
 * scheda, non ai gigabyte.
 */
/**
 * La chiave della biblioteca **come è scritta nel deposito**
 * (`providers/<chiave>/<versione>/…`).
 *
 * Serve perché metadati e disco possono non concordare: chiedere lo
 * scaricamento con la chiave sbagliata riscaricherebbe tutto in una cartella
 * nuova, e cancellare con quella sbagliata lascerebbe i file sul disco.
 */
export async function versionProviderKey(versionId: string): Promise<string | null> {
  return (await versionInventory(versionId))?.providerKey ?? null;
}

/** Quanto serve per montare il visore altrove nell'app (Studio di
 *  trascrizione), senza rileggere l'intera scheda dell'opera. */
export interface ViewerVersionRef {
  sourceId: string;
  versionId: string;
  versionKind: 'iiif_manifest' | 'pdf' | 'edition' | 'copy' | 'other';
  sourceUrl: string | null;
  providerKey: string | null;
}

export async function getVersionForViewer(versionId: string): Promise<ViewerVersionRef | null> {
  const rows = await select<{ id: string; source_id: string; version_kind: ViewerVersionRef['versionKind']; source_url: string | null }>(
    'SELECT id, source_id, version_kind, source_url FROM source_versions WHERE id = $1',
    [versionId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    sourceId: row.source_id,
    versionId: row.id,
    versionKind: row.version_kind,
    sourceUrl: row.source_url,
    providerKey: await versionProviderKey(row.id),
  };
}

/**
 * Mette da parte un'opera senza perderla, o la rimette in circolo.
 *
 * L'archiviazione riguarda **solo il catalogo**: le pagine già scaricate
 * restano dove sono, liberare lo spazio resta un'azione distinta e volontaria.
 */
export async function setSourceArchived(sourceId: string, archived: boolean): Promise<void> {
  // Una query sola, sempre uguale: la data segue lo stato invece di comporre
  // due testi diversi, così la forma della richiesta non dipende dal caso.
  await execute(
    `UPDATE sources
        SET status = $1,
            archived_at = CASE WHEN $2 = 1 THEN CURRENT_TIMESTAMP ELSE NULL END,
            updated_at = CURRENT_TIMESTAMP
      WHERE id = $3`,
    [archived ? 'archived' : 'active', archived ? 1 : 0, sourceId],
  );
  logger.info(archived ? 'library.source.archived' : 'library.source.restored', { sourceId });
}

export async function removeSourceFromLibrary(sourceId: string): Promise<void> {
  await execute('DELETE FROM sources WHERE id = $1', [sourceId]);
  // Immediato e definitivo, nessun cestino: vale la pena poterlo rintracciare.
  logger.info('library.source.removed', { sourceId });
}

/** URL manifest già presenti in biblioteca (qualunque fonte, in qualunque versione),
 * con l'id della loro opera: usato per segnare come "già aggiunto" un risultato di
 * ricerca prima ancora che l'utente provi ad aggiungerlo, e per sapere a quali
 * workspace è già collegato senza rileggere tutto il catalogo. */
export async function listLibrarySourceUrls(): Promise<{ sourceUrl: string; sourceId: string }[]> {
  // Un `source_url` non ha un vincolo di unicità: `GROUP BY` con `MIN` sceglie
  // sempre lo stesso `source_id` per lo stesso indirizzo, invece di un
  // risultato che cambia a seconda dell'ordine con cui le righe arrivano.
  const rows = await select<{ source_url: string; source_id: string }>(
    `SELECT source_url, MIN(source_id) AS source_id FROM source_versions
      WHERE source_url IS NOT NULL GROUP BY source_url ORDER BY source_url`,
  );
  return rows.map((row) => ({ sourceUrl: row.source_url, sourceId: row.source_id }));
}

/** Il manifesto che dichiara il PDF ne mantiene l’identità anche dopo un’unione. */
export async function registerDeclaredDocument(
  sourceId: string,
  document: { url: string; label: string | null; providerKey?: string | null; manifestUrl?: string; manifestVersionId?: string },
): Promise<boolean> {
  if (!isValidUrl(document.url)) return false;
  // La biblioteca si scrive nei metadati della copia: è lei a decidere sotto
  // quale cartella finisce il file, e leggerla dalla copia a immagini
  // presupporrebbe che le due restino sempre accoppiate. L'etichetta dichiarata
  // dalla biblioteca si conserva qui perché è informativa, non identificativa.
  const metadata = JSON.stringify({
    providerKey: document.providerKey ?? null,
    declaredLabel: document.label,
  });
  const originQuery = `SELECT id FROM source_versions WHERE source_id = $1 AND version_kind = 'iiif_manifest'
    AND source_url NOT LIKE 'glossa-import:%' AND ($2 IS NULL OR source_url = $2) AND ($3 IS NULL OR id = $3)
    ORDER BY is_primary DESC, id LIMIT 1`;
  const [existing] = await select<{ id: string; source_url: string | null }>(
    `SELECT id, source_url FROM source_versions WHERE declaration_origin = (${originQuery})`,
    [sourceId, document.manifestUrl ?? null, document.manifestVersionId ?? null],
  );
  if (existing) {
    if (existing.source_url === document.url) return false;
    await execute('UPDATE source_versions SET source_url = $1, metadata = $2 WHERE id = $3',
      [document.url, metadata, existing.id]);
    return true;
  }
  const id = generateId('sver');
  await execute(
    `INSERT INTO source_versions (id, source_id, label, version_kind, source_url, metadata, declaration_origin)
       SELECT $4, source_id, CASE WHEN EXISTS(SELECT 1 FROM source_versions WHERE source_id=$1 AND label=$5)
         THEN $4 ELSE $5 END, $6, $7, $8, id FROM source_versions WHERE id = (${originQuery})
       ON CONFLICT(declaration_origin) WHERE declaration_origin IS NOT NULL
       DO UPDATE SET source_url = excluded.source_url, metadata = excluded.metadata`,
    [sourceId, document.manifestUrl ?? null, document.manifestVersionId ?? null, id, 'PDF', 'pdf', document.url, metadata],
  );
  logger.info('library.document.registered', { sourceId });
  return true;
}

export async function addSourceToLibrary(
  input: AddSourceToLibraryInput,
): Promise<{ sourceId: string; wasCreated: boolean }> {
  const title = input.title.trim();
  if (!title) throw new Error('library_source_title_required');
  if (!isValidUrl(input.manifestUrl)) throw new Error('library_source_invalid_manifest_url');

  const [existing] = await select<{ source_id: string }>(
    'SELECT source_id FROM source_versions WHERE source_url = $1',
    [input.manifestUrl],
  );

  if (existing) {
    if (input.workspaceId) {
      await execute(
        `INSERT INTO workspace_items (workspace_id, item_type, item_id) VALUES ($1, 'source', $2)
         ON CONFLICT(workspace_id, item_type, item_id) DO NOTHING`,
        [input.workspaceId, existing.source_id],
      );
    }
    return { sourceId: existing.source_id, wasCreated: false };
  }

  const sourceId = generateId('source');
  const versionId = generateId('sver');
  // Si salva tutto quello che il catalogo ha detto, anche ciò che oggi nessuna
  // schermata mostra: rifare la ricerca per recuperare un dato che avevamo già
  // in mano è lavoro sprecato, e alcune di queste informazioni la biblioteca
  // potrebbe non ridarle uguali domani.
  const metadata = JSON.stringify({
    creator: input.creator,
    date: input.date,
    thumbnailUrl: input.thumbnailUrl,
    language: input.language,
    subjects: input.subjects,
    providerKey: input.providerKey,
    externalId: input.externalId,
    mediaType: input.mediaType,
    materialType: input.materialType,
    collection: input.collection,
    volume: input.volume,
    itemCount: input.itemCount,
    contributors: input.contributors,
    publisher: input.publisher,
    rights: input.rights,
    physicalDescription: input.physicalDescription,
    holdingInstitution: input.holdingInstitution,
    catalogUrl: input.catalogUrl,
    pageUrl: input.pageUrl,
    raw: input.raw,
  });

  await runInTransaction(async (run) => {
    await run(
      'INSERT INTO sources (id, title, kind, primary_language, description, external_ref, status) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      // `external_ref` è la provenienza: chiave della biblioteca e suo
      // identificativo, che insieme dicono da dove viene questa copia.
      [
        sourceId,
        title,
        input.kind,
        input.language,
        input.description,
        input.providerKey && input.externalId
          ? `${input.providerKey}:${input.externalId}`
          : input.providerKey,
        'active',
      ],
    );
    await run(
      'INSERT INTO source_versions (id, source_id, label, version_kind, source_url, metadata, is_primary) VALUES ($1, $2, $3, $4, $5, $6, $7)',
      [versionId, sourceId, 'primary', 'iiif_manifest', input.manifestUrl, metadata, 1],
    );
    if (input.workspaceId) {
      await run(
        `INSERT INTO workspace_items (workspace_id, item_type, item_id) VALUES ($1, 'source', $2)`,
        [input.workspaceId, sourceId],
      );
    }
  });

  logger.info('library.source.added', { sourceId, providerKey: input.providerKey });
  return { sourceId, wasCreated: true };
}

/**
 * Riscrive i dati anagrafici di un'opera già in Biblioteca con quello che la
 * biblioteca dichiara **ora**: un campo che oggi non dichiara più torna
 * vuoto, non tiene il vecchio valore. Cancella anche ogni correzione a mano
 * fatta finora — eccetto le Note, che non sono mai state un dato della
 * biblioteca e risincronizzare non le riguarda.
 */
export async function resyncSourceFromManifest(
  sourceId: string,
  input: Omit<AddSourceToLibraryInput, 'manifestUrl' | 'workspaceId'>,
): Promise<void> {
  // Risincronizzare rilegge il manifesto, che non è una risposta di catalogo:
  // il deposito dei dati della ricerca non si può ricostruire da qui, e
  // riscriverlo vuoto butterebbe quello che avevamo già in mano.
  const [existing] = await select<{ metadata: string | null }>(
    'SELECT metadata FROM source_versions WHERE source_id = $1 AND is_primary = 1',
    [sourceId],
  );
  const keptRaw = parseMetadata(existing?.metadata ?? null).raw;
  const metadata = JSON.stringify({
    creator: input.creator,
    date: input.date,
    thumbnailUrl: input.thumbnailUrl,
    language: input.language,
    subjects: input.subjects,
    providerKey: input.providerKey,
    externalId: input.externalId,
    mediaType: input.mediaType,
    materialType: input.materialType,
    collection: input.collection,
    volume: input.volume,
    itemCount: input.itemCount,
    contributors: input.contributors,
    publisher: input.publisher,
    rights: input.rights,
    physicalDescription: input.physicalDescription,
    holdingInstitution: input.holdingInstitution,
    catalogUrl: input.catalogUrl,
    pageUrl: input.pageUrl,
    raw: Object.keys(input.raw).length > 0 ? input.raw : keptRaw,
  });

  await runInTransaction(async (run) => {
    await run(
      `UPDATE sources SET title = $2, kind = $3, primary_language = $4, description = $5,
         updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [sourceId, input.title, input.kind, input.language, input.description],
    );
    await run(
      'UPDATE source_versions SET metadata = $2 WHERE source_id = $1 AND is_primary = 1',
      [sourceId, metadata],
    );
    // Si cancellano le correzioni **solo dei campi che la biblioteca dichiara**
    // in questa lettura: se hai scritto a mano un dato che la biblioteca non dà
    // — il luogo di origine, una nota di provenienza — riallineare non ha
    // motivo di buttarlo. Le note non arrivano mai dalla biblioteca e restano
    // sempre.
    const provided = SOURCE_FIELDS.filter((field) => {
      const value = baseFieldValue(
        {
          title: input.title,
          kind: input.kind,
          primary_language: input.language,
          description: input.description,
        },
        parseMetadata(metadata),
        field,
      );
      return value !== null && value.trim() !== '';
    });
    if (provided.length > 0) {
      const placeholders = provided.map((_, index) => `$${index + 2}`).join(', ');
      await run(
        `DELETE FROM source_field_overrides WHERE source_id = $1 AND field IN (${placeholders})`,
        [sourceId, ...provided],
      );
    }
  });

  logger.info('library.source.resynced', { sourceId });
}

export async function getLibrarySourceDetail(sourceId: string): Promise<LibrarySourceDetail> {
  const [source] = await select<SourceRow & { description: string | null }>(
    `SELECT id, title, kind, primary_language, external_ref, status, archived_at, created_at, description
       FROM sources WHERE id = $1`,
    [sourceId],
  );
  if (!source) {
    const [redirect] = await select<{ result_id: string }>('SELECT result_id FROM source_merges WHERE retired_id=$1',[sourceId]);
    if (redirect) return getLibrarySourceDetail(redirect.result_id);
    throw new Error('library_source_not_found');
  }

  const versionRows = await select<SourceVersionRow & { metadata: string | null }>(
    `SELECT id, source_id, label, version_kind, source_url, metadata, is_primary, created_at, expected_asset_count, declaration_origin
       FROM source_versions WHERE source_id = $1`,
    [sourceId],
  );
  const linkRows = await select<{ workspace_id: string }>(
    `SELECT workspace_id FROM workspace_items WHERE item_type = 'source' AND item_id = $1`,
    [sourceId],
  );

  const primary = versionRows.find((row) => row.is_primary === 1) ?? versionRows[0];
  const metadata = parseMetadata(primary?.metadata ?? null);
  if (!metadata.providerKey) {
    // Aggiunta prima che la provenienza venisse registrata: senza biblioteca
    // non si risolve né il nome né il collegamento all'opera sul suo sito.
    logger.warn('library.source.provenanceMissing', { sourceId });
  }
  const overrides = (await overridesOfMany([sourceId])).get(sourceId) ?? {};
  const { effective, original } = effectiveFieldValues(source, metadata, overrides);

  return {
    source: correctedSource(source, effective),
    versions: versionRows.map((row) => rowToVersion(row, parseMetadata(row.metadata))),
    linkedWorkspaceIds: linkRows.map((row) => row.workspace_id),
    creator: effective.creator,
    date: effective.date,
    original,
    collections: (await collectionsOfMany([sourceId])).get(sourceId) ?? [],
    language: metadata.language,
    subjects: splitValues(effective.subjects),
    publisher: effective.publisher,
    volume: effective.volume,
    contributors: splitValues(effective.contributors),
    rights: splitValues(effective.rights),
    physicalDescription: effective.physical_description,
    holdingInstitution: metadata.holdingInstitution,
    catalogUrl: metadata.catalogUrl,
    pageUrl: metadata.pageUrl,
    description: effective.description,
    providerKey: metadata.providerKey,
    originPlace: effective.origin_place,
    provenance: splitValues(effective.provenance),
    notes: effective.notes,
    series: effective.series,
    genreForm: splitValues(effective.genre_form),
    standardIdentifier: effective.standard_identifier,
    coverage: splitValues(effective.coverage),
    relatedWorks: splitValues(effective.related_works),
  };
}

/**
 * Corregge a mano un campo dell'opera, o toglie la correzione (`null`)
 * riportando il valore della biblioteca.
 *
 * Correggere con lo stesso valore che aveva la biblioteca **non** lascia una
 * correzione: un segno «corretto a mano» su un dato identico all'originale
 * direbbe una cosa falsa.
 */
export async function setSourceFieldOverride(
  sourceId: string,
  field: SourceField,
  value: string | null,
): Promise<void> {
  const trimmed = value?.trim() ?? null;
  if (trimmed === null || trimmed === '') {
    await execute('DELETE FROM source_field_overrides WHERE source_id = $1 AND field = $2', [
      sourceId,
      field,
    ]);
    logger.info('library.source.fieldRestored', { sourceId, field });
    return;
  }
  if (trimmed === (await originalFieldValue(sourceId, field))) {
    await execute('DELETE FROM source_field_overrides WHERE source_id = $1 AND field = $2', [
      sourceId,
      field,
    ]);
    return;
  }
  await execute(
    `INSERT INTO source_field_overrides (source_id, field, value, updated_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT(source_id, field)
     DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`,
    [sourceId, field, trimmed],
  );
  logger.info('library.source.fieldCorrected', { sourceId, field });
}

/** Il valore che la biblioteca aveva dato per quel campo, mai sovrascritto. */
async function originalFieldValue(sourceId: string, field: SourceField): Promise<string | null> {
  const [row] = await select<SourceDetailRow>(
    'SELECT title, kind, primary_language, description FROM sources WHERE id = $1',
    [sourceId],
  );
  if (!row) return null;

  const [version] = await select<{ metadata: string | null }>(
    'SELECT metadata FROM source_versions WHERE source_id = $1 ORDER BY is_primary DESC LIMIT 1',
    [sourceId],
  );
  const metadata = parseMetadata(version?.metadata ?? null);
  return baseFieldValue(row, metadata, field);
}

export async function setWorkspaceSourceLink(
  workspaceId: string,
  sourceId: string,
  linked: boolean,
): Promise<void> {
  if (linked) {
    await execute(
      `INSERT INTO workspace_items (workspace_id, item_type, item_id) VALUES ($1, 'source', $2)
       ON CONFLICT(workspace_id, item_type, item_id) DO NOTHING`,
      [workspaceId, sourceId],
    );
  } else {
    await execute(
      `DELETE FROM workspace_items WHERE workspace_id = $1 AND item_type = 'source' AND item_id = $2`,
      [workspaceId, sourceId],
    );
  }
  logger.info(linked ? 'library.source.workspaceLinked' : 'library.source.workspaceUnlinked', {
    sourceId,
    workspaceId,
  });
}
