import { useTranslation } from 'react-i18next';
import { llmService } from '../services/llmService';
import { useConfigStore } from '../stores/configStore';
import type { PromptTemplateContext } from '../types';
import { canRefineWithProvider, formatProviderModelLabel, useProviderKeyStatus } from './useProviderKeyStatus';

export interface PromptRefinement {
  /** Nome del comando, col modello scelto nelle Impostazioni e l'eventuale blocco. */
  title: string;
  /** Perché la rifinitura non si può usare; `null` se si può. */
  blockedReason: string | null;
  refine: (prompt: string, context: PromptTemplateContext) => Promise<string>;
}

/** «Migliora prompt»: un solo modello per tutta l'app, scelto nelle Impostazioni. */
export function usePromptRefinement(): PromptRefinement {
  const { t } = useTranslation();
  const { provider, model } = useConfigStore((state) => state.promptRefinement);
  const { statuses } = useProviderKeyStatus();
  const command = t('pipeline.refinePromptWithModel', { model: formatProviderModelLabel(provider, model) });
  const blockedReason = !model.trim()
    ? t('pipeline.refineModelMissing')
    : canRefineWithProvider(provider, statuses) ? null : t('pipeline.reasonMissingKey', { provider });
  return {
    title: blockedReason ? t('transcription.commandBlocked', { command, reason: blockedReason }) : command,
    blockedReason,
    refine: llmService.refinePrompt,
  };
}
