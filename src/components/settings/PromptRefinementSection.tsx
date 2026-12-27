import { Wand2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useConfigStore } from '../../stores/configStore';
import { ModelChoice } from '../models/ModelChoice';
import { PanelSection } from '../ui';

/** Il modello che riscrive i prompt, uno per tutta l'app. */
export function PromptRefinementSection() {
  const { t } = useTranslation();
  const { provider, model, options } = useConfigStore((state) => state.promptRefinement);
  const setPromptRefinement = useConfigStore((state) => state.setPromptRefinement);
  return (
    <PanelSection icon={Wand2} label={t('settings.models.promptRefinement')} hint={t('settings.models.promptRefinementHint')}>
      <ModelChoice provider={provider} model={model} options={options} task="prompt-refinement"
        label={t('settings.models.promptRefinement')} onChange={setPromptRefinement} />
    </PanelSection>
  );
}
