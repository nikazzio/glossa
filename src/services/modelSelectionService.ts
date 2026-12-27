import { DEFAULT_JUDGE_MODEL, DEFAULT_MEMORY_EXTRACTOR_MODEL, DEFAULT_OCR_MODEL, DEFAULT_TRANSLATION_MODEL } from '../constants';
import { getOfferedEntries, LLM_PROVIDER_ORDER } from '../models/catalog';
import { latestGeneration } from '../models/order';
import { useConfigStore } from '../stores/configStore';
import { useModelSelectionStore } from '../stores/modelSelectionStore';
import type { ModelProvider, PipelineStageConfig } from '../types';
import { errorMessage, logger } from '../utils/logger';
import { select } from './dbService';

const modelKey = (provider: string, model: string) => `${provider}/${model}`;

/** I modelli di partenza dell'app e quelli scelti in pipeline, workspace, trascrizioni e template. */
async function modelsInUse(): Promise<Set<string>> {
  const [chosen, pipelines] = await Promise.all([
    select<{ provider: string | null; model: string | null }>(
      `SELECT judge_provider AS provider, judge_model AS model FROM pipelines
       UNION SELECT memory_extractor_provider, memory_extractor_model FROM workspaces
       UNION SELECT ocr_default_provider, ocr_default_model FROM workspaces
       UNION SELECT ocr_provider, ocr_model FROM transcription_documents
       UNION SELECT default_provider, default_model FROM prompt_templates`,
    ),
    select<{ stages: string }>('SELECT stages FROM pipelines'),
  ]);
  const stages = pipelines.flatMap((row) => JSON.parse(row.stages) as PipelineStageConfig[]);
  const { promptRefinement } = useConfigStore.getState();
  return new Set([
    ...[DEFAULT_TRANSLATION_MODEL, DEFAULT_JUDGE_MODEL, DEFAULT_MEMORY_EXTRACTOR_MODEL, DEFAULT_OCR_MODEL]
      .map((model) => modelKey('openai', model)),
    modelKey(promptRefinement.provider, promptRefinement.model),
    ...chosen.flatMap((row) => row.provider && row.model ? [modelKey(row.provider, row.model)] : []),
    ...stages.filter((stage) => stage.enabled).map((stage) => modelKey(stage.provider, stage.model)),
  ]);
}

/** La prima volta attiva l'ultima generazione di ogni servizio e i modelli già
 *  in uso. Se non riesce, i modelli restano tutti proponibili. */
export async function initialiseModelSelection(): Promise<void> {
  const { enabled, setEnabled } = useModelSelectionStore.getState();
  const missing = LLM_PROVIDER_ORDER.filter((provider: ModelProvider) => provider !== 'ollama' && !enabled[provider]);
  if (missing.length === 0) return;
  try {
    const used = await modelsInUse();
    for (const provider of missing) {
      const offered = getOfferedEntries(provider);
      const latest = new Set(latestGeneration(offered));
      setEnabled(provider, offered
        .filter((entry) => latest.has(entry) || used.has(modelKey(provider, entry.id)))
        .map((entry) => entry.id));
    }
  } catch (error: unknown) {
    logger.warn('models.selection_init_failed', { message: errorMessage(error) });
  }
}
