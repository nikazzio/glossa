import type { TFunction } from 'i18next';
import { ensureModelInList, getModelStatus, isModelUnavailable } from '../../models/catalog';
import type { ModelProvider } from '../../types';

/** Le voci di una scelta del modello. Il modello configurato c'è sempre, anche
 *  se non è più disponibile: senza, la scelta mostrerebbe il primo dell'elenco. */
export function modelSelectOptions(provider: ModelProvider, models: string[], current: string, t: TFunction) {
  return ensureModelInList(models, current).map((model) => ({
    value: model,
    label: modelLabel(provider, model, t),
  }));
}

function modelLabel(provider: ModelProvider, model: string, t: TFunction): string {
  if (isModelUnavailable(provider, model)) return `${model} (${t('models.unavailableShort')})`;
  return getModelStatus(provider, model) === 'preview' ? `${model} (preview)` : model;
}
