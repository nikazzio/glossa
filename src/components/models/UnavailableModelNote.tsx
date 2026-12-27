import { useTranslation } from 'react-i18next';
import { isModelUnavailable } from '../../models/catalog';
import type { ModelProvider } from '../../types';

/** L'avviso sotto un modello configurato che il servizio non offre più. */
export function UnavailableModelNote({ provider, model }: { provider: ModelProvider; model: string }) {
  const { t } = useTranslation();
  if (!isModelUnavailable(provider, model)) return null;
  return <p role="alert" className="text-xs text-editorial-warning">{t('models.unavailableHint')}</p>;
}
