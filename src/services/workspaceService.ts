import { execute, getSetting, runInTransaction, select, setSetting } from './dbService';
import {
  DEFAULT_MEMORY_EXTRACTOR_MODEL,
  DEFAULT_MEMORY_EXTRACTOR_PROMPT,
  DEFAULT_MEMORY_EXTRACTOR_PROVIDER,
  DEFAULT_OCR_MODEL,
  DEFAULT_OCR_PROVIDER,
} from '../constants';
import { parseProviderOptions, serializeProviderOptions } from '../utils/providerOptions';
import { logger } from '../utils/logger';
import { recordFact } from './provenanceService';
import type { EmbeddingModel, ModelProvider, Workspace } from '../types';
import { DEFAULT_WORKSPACE_ICON, isWorkspaceIconKey, type WorkspaceIconKey } from '../workspaceIdentity';

const generateId = () =>
  `ws_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

export async function createWorkspace(params: {
  name: string;
  description?: string;
  embeddingModel: EmbeddingModel;
  iconKey?: WorkspaceIconKey;
}): Promise<Workspace> {
  const workspace: Workspace = {
    id: generateId(),
    name: params.name,
    iconKey: isWorkspaceIconKey(params.iconKey) ? params.iconKey : DEFAULT_WORKSPACE_ICON,
    description: params.description,
    embeddingModel: params.embeddingModel,
    memoryExtractorProvider: DEFAULT_MEMORY_EXTRACTOR_PROVIDER,
    memoryExtractorModel: DEFAULT_MEMORY_EXTRACTOR_MODEL,
    memoryExtractorPrompt: DEFAULT_MEMORY_EXTRACTOR_PROMPT,
    // Provider/modello reali fin da subito, come l'estrattore di memoria: una
    // select bloccata che eredita dal workspace non serve a niente se il
    // workspace stesso parte vuoto (#220). Il prompt resta '': vuoto vuol dire
    // «usa la costante di codice», che si aggiorna da sola se cambia.
    ocrDefaultProvider: DEFAULT_OCR_PROVIDER,
    ocrDefaultModel: DEFAULT_OCR_MODEL,
    ocrDefaultPrompt: '',
    ocrSeparateNotes: true,
    memorySearchAllWorkspaces: false,
    createdAt: new Date().toISOString(),
  };
  await execute(
    `INSERT INTO workspaces (
       id, name, icon_key, description, embedding_model,
       memory_extractor_provider, memory_extractor_model, memory_extractor_prompt,
       ocr_default_provider, ocr_default_model,
       created_at
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [workspace.id, workspace.name, workspace.iconKey, workspace.description ?? null,
     workspace.embeddingModel, workspace.memoryExtractorProvider,
     workspace.memoryExtractorModel, workspace.memoryExtractorPrompt,
     workspace.ocrDefaultProvider, workspace.ocrDefaultModel,
     workspace.createdAt],
  );
  return workspace;
}

/**
 * I workspace. Gli **archiviati** restano fuori: sono quelli messi da parte, e
 * ricomparire da soli nel selettore vanificherebbe il gesto (#213).
 */
export async function listWorkspaces(includeArchived = false): Promise<Workspace[]> {
  const rows = await select<{
    id: string; name: string; description: string | null;
    icon_key: string | null;
    embedding_model: string;
    memory_extractor_provider: string | null;
    memory_extractor_model: string | null;
    memory_extractor_prompt: string | null;
    memory_extractor_options: string | null;
    ocr_default_provider: string | null;
    ocr_default_model: string | null;
    ocr_default_prompt: string | null;
    ocr_options: string | null;
    ocr_separate_notes: number | null;
    memory_search_all_workspaces: number | null;
    created_at: string;
    archived_at: string | null;
  }>(`SELECT id, name, icon_key, description, embedding_model,
             memory_extractor_provider, memory_extractor_model, memory_extractor_prompt, memory_extractor_options,
             ocr_default_provider, ocr_default_model, ocr_default_prompt, ocr_options, ocr_separate_notes,
             memory_search_all_workspaces, created_at, archived_at
      FROM workspaces
      WHERE archived_at IS NULL OR $1 = 1
      ORDER BY created_at ASC`, [includeArchived ? 1 : 0]);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    iconKey: isWorkspaceIconKey(r.icon_key) ? r.icon_key : DEFAULT_WORKSPACE_ICON,
    description: r.description ?? undefined,
    embeddingModel: r.embedding_model as EmbeddingModel,
    memoryExtractorProvider: (r.memory_extractor_provider || DEFAULT_MEMORY_EXTRACTOR_PROVIDER) as ModelProvider,
    memoryExtractorModel: r.memory_extractor_model || DEFAULT_MEMORY_EXTRACTOR_MODEL,
    memoryExtractorPrompt: r.memory_extractor_prompt || DEFAULT_MEMORY_EXTRACTOR_PROMPT,
    memoryExtractorOptions: parseProviderOptions(r.memory_extractor_options),
    // Stesso ripiego dell'estrattore di memoria: un workspace creato prima di
    // questo default (colonna ancora vuota) eredita comunque un valore vero,
    // non resta con una select bloccata su niente.
    ocrDefaultProvider: (r.ocr_default_provider || DEFAULT_OCR_PROVIDER) as ModelProvider,
    ocrDefaultModel: r.ocr_default_model || DEFAULT_OCR_MODEL,
    ocrDefaultPrompt: r.ocr_default_prompt || '',
    ocrOptions: parseProviderOptions(r.ocr_options),
    ocrSeparateNotes: r.ocr_separate_notes !== 0,
    memorySearchAllWorkspaces: r.memory_search_all_workspaces === 1,
    createdAt: r.created_at,
    archivedAt: r.archived_at ?? undefined,
  }));
}

export async function updateWorkspace(
  id: string,
  updates: Partial<Pick<Workspace,
    'name' | 'description' | 'embeddingModel' |
    'iconKey' |
    'memoryExtractorProvider' | 'memoryExtractorModel' | 'memoryExtractorPrompt' | 'memoryExtractorOptions' |
    'ocrDefaultProvider' | 'ocrDefaultModel' | 'ocrDefaultPrompt' | 'ocrOptions' | 'ocrSeparateNotes' |
    'memorySearchAllWorkspaces'
  >>,
): Promise<void> {
  const sets: string[] = [];
  const params: unknown[] = [];
  let index = 1;

  if (updates.name !== undefined) {
    sets.push(`name = $${index++}`);
    params.push(updates.name);
  }
  if (updates.iconKey !== undefined) {
    sets.push(`icon_key = $${index++}`);
    params.push(isWorkspaceIconKey(updates.iconKey) ? updates.iconKey : DEFAULT_WORKSPACE_ICON);
  }
  if (updates.description !== undefined) {
    sets.push(`description = $${index++}`);
    params.push(updates.description || null);
  }
  if (updates.embeddingModel !== undefined) {
    sets.push(`embedding_model = $${index++}`);
    params.push(updates.embeddingModel);
  }
  if (updates.memoryExtractorProvider !== undefined) {
    sets.push(`memory_extractor_provider = $${index++}`);
    params.push(updates.memoryExtractorProvider);
  }
  if (updates.memoryExtractorModel !== undefined) {
    sets.push(`memory_extractor_model = $${index++}`);
    params.push(updates.memoryExtractorModel);
  }
  if (updates.memoryExtractorPrompt !== undefined) {
    sets.push(`memory_extractor_prompt = $${index++}`);
    params.push(updates.memoryExtractorPrompt);
  }
  // Qui «assente» è un valore: riporta ai valori di partenza.
  if ('memoryExtractorOptions' in updates) {
    sets.push(`memory_extractor_options = $${index++}`);
    params.push(serializeProviderOptions(updates.memoryExtractorOptions));
  }
  if ('ocrOptions' in updates) {
    sets.push(`ocr_options = $${index++}`);
    params.push(serializeProviderOptions(updates.ocrOptions));
  }
  if (updates.ocrDefaultProvider !== undefined) {
    sets.push(`ocr_default_provider = $${index++}`);
    params.push(updates.ocrDefaultProvider);
  }
  if (updates.ocrDefaultModel !== undefined) {
    sets.push(`ocr_default_model = $${index++}`);
    params.push(updates.ocrDefaultModel);
  }
  if (updates.ocrDefaultPrompt !== undefined) {
    sets.push(`ocr_default_prompt = $${index++}`);
    params.push(updates.ocrDefaultPrompt);
  }
  if (updates.ocrSeparateNotes !== undefined) {
    sets.push(`ocr_separate_notes = $${index++}`);
    params.push(updates.ocrSeparateNotes ? 1 : 0);
  }
  if (updates.memorySearchAllWorkspaces !== undefined) {
    sets.push(`memory_search_all_workspaces = $${index++}`);
    params.push(updates.memorySearchAllWorkspaces ? 1 : 0);
  }
  if (sets.length === 0) return;

  params.push(id);
  await execute(`UPDATE workspaces SET ${sets.join(', ')} WHERE id = $${index}`, params);
}

/**
 * Mette da parte un workspace: sparisce da dove si sceglie, e tutto quello che
 * contiene resta dov'è (#213). Si riapre quando serve — è l'alternativa
 * all'eliminazione per chi ha finito un lavoro ma non vuole buttarlo.
 */
export async function archiveWorkspace(id: string, archived: boolean): Promise<void> {
  await execute(
    `UPDATE workspaces SET archived_at = ${archived ? 'CURRENT_TIMESTAMP' : 'NULL'} WHERE id = $1`,
    [id],
  );
  logger.info(archived ? 'workspace.archived' : 'workspace.restored', { workspaceId: id });
}

/** Cosa c'è dentro un workspace, prima di decidere che farne (#213). */
export interface WorkspaceContents {
  projects: number;
  glossaries: number;
  phrases: number;
  transcriptions: number;
  /** Opere collegate: non si eliminano mai, si scollegano soltanto. */
  linkedSources: number;
}

export async function workspaceContents(id: string): Promise<WorkspaceContents> {
  /** Gli item che **abitano** qui: la casa sta sulla loro riga. */
  const atHome = async (table: string) => {
    const rows = await select<{ count: number }>(
      `SELECT COUNT(*) AS count FROM ${table} WHERE workspace_id = $1`,
      [id],
    );
    return rows[0]?.count ?? 0;
  };
  /** Quelli **collegati**: stanno anche altrove, e restano dove sono. */
  const linked = async (itemType: string) => {
    const rows = await select<{ count: number }>(
      'SELECT COUNT(*) AS count FROM workspace_items WHERE workspace_id = $1 AND item_type = $2',
      [id, itemType],
    );
    return rows[0]?.count ?? 0;
  };
  const [projects, transcriptions, glossaries, phrases, linkedSources] = await Promise.all([
    atHome('projects'),
    atHome('transcription_documents'),
    linked('glossary'),
    linked('phrase'),
    linked('source'),
  ]);
  return { projects, glossaries, phrases, transcriptions, linkedSources };
}

/**
 * Cosa fare del contenuto quando il workspace se ne va (#213).
 *
 * Una scelta sola per tutto, non una per oggetto: su un workspace con venti
 * documenti la seconda strada diventa un interrogatorio.
 */
export type WorkspaceDisposal =
  | { kind: 'moveTo'; workspaceId: string }
  | { kind: 'deleteEverything' };

/**
 * Elimina un workspace insieme a ciò che si è deciso di farne.
 *
 * **Le opere della Biblioteca non si toccano mai**: il collegamento cade con il
 * workspace — se le porta via il database — e l'opera resta dov'è, perché può
 * essere di più workspace insieme e perché i suoi file valgono gigabyte.
 */
export async function deleteWorkspace(id: string, disposal: WorkspaceDisposal): Promise<void> {
  if (disposal.kind === 'moveTo' && disposal.workspaceId === id) {
    throw new Error('workspace_move_to_itself');
  }
  /** Gli item che abitano qui: traduzioni e trascrizioni. */
  const homes = ['projects', 'transcription_documents'];

  await runInTransaction(async (run) => {
    if (disposal.kind === 'moveTo') {
      for (const table of homes) {
        await run(`UPDATE ${table} SET workspace_id = $1 WHERE workspace_id = $2`, [
          disposal.workspaceId,
          id,
        ]);
      }
      // I collegamenti passano al workspace scelto. La risorsa può essere già
      // collegata anche là: in quel caso la provenienza si somma invece di
      // perdersi — se nasceva qui, adesso nasce là, altrimenti resterebbe una
      // risorsa senza nessun posto in cui è nata.
      await run(
        `INSERT INTO workspace_items (workspace_id, item_type, item_id, is_origin)
         SELECT $1, item_type, item_id, is_origin FROM workspace_items WHERE workspace_id = $2
         ON CONFLICT(workspace_id, item_type, item_id) DO UPDATE SET
           is_origin = MAX(workspace_items.is_origin, excluded.is_origin)`,
        [disposal.workspaceId, id],
      );
    } else {
      // Se ne vanno solo i lavori che abitavano qui. Libri, dizionari e frasi
      // **restano**: sono collegati, non posseduti, possono stare anche altrove
      // e servono alle analisi comunque.
      await run('DELETE FROM transcription_documents WHERE workspace_id = $1', [id]);
      await run('DELETE FROM projects WHERE workspace_id = $1', [id]);
    }
    // I collegamenti di questo workspace cadono con lui, per cascata.
    await run('DELETE FROM workspaces WHERE id = $1', [id]);
  });
  logger.info('workspace.deleted', { workspaceId: id, disposal: disposal.kind });
}

/** Un documento che può cambiare workspace: una traduzione o una trascrizione. */
export type MovableDocument = 'project' | 'transcription_document';

const MOVE_EVENT = 'workspace.moved';

const TABLE_OF: Record<MovableDocument, string> = {
  project: 'projects',
  transcription_document: 'transcription_documents',
};

/**
 * Sposta un documento in un altro workspace (#213).
 *
 * **Lo spostamento è esso stesso un fatto**, e i fatti di prima restano dov'erano:
 * il lavoro svolto ieri è stato svolto in quel workspace, e riscrivere il
 * passato farebbe cambiare da soli i conti già chiusi. Da adesso in poi il
 * documento vede le risorse del workspace nuovo.
 */
export async function moveDocumentToWorkspace(
  kind: MovableDocument,
  documentId: string,
  targetWorkspaceId: string,
): Promise<void> {
  const rows = await select<{ workspace_id: string | null }>(
    `SELECT workspace_id FROM ${TABLE_OF[kind]} WHERE id = $1`,
    [documentId],
  );
  if (rows.length === 0) throw new Error('document_not_found');
  const from = rows[0].workspace_id;
  if (from === targetWorkspaceId) return;

  // Lo spostamento e il suo fatto stanno o cadono insieme: se il fatto non si
  // scrivesse, resterebbe un documento spostato di cui la storia non sa niente.
  await runInTransaction(async (run) => {
    await run(`UPDATE ${TABLE_OF[kind]} SET workspace_id = $1 WHERE id = $2`, [
      targetWorkspaceId,
      documentId,
    ]);
    await recordFact(
      {
        eventType: MOVE_EVENT,
        entityType: kind === 'project' ? 'project' : 'transcription_document',
        entityId: documentId,
        // Due spostamenti diversi sono due fatti; rifare lo stesso non ne aggiunge.
        keyRef: targetWorkspaceId,
        actor: 'user',
        workspaceId: targetWorkspaceId,
        config: { from, to: targetWorkspaceId },
      },
      run,
    );
  });
  logger.info('workspace.document.moved', { kind, documentId, from, to: targetWorkspaceId });
}

export async function getActiveWorkspaceId(): Promise<string | null> {
  const value = await getSetting('active_workspace_id');
  return value || null;
}

export async function setActiveWorkspaceId(id: string): Promise<void> {
  await setSetting('active_workspace_id', id);
}
