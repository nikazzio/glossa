import { useState } from 'react';
import { DollarSign, Globe, Wand2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MODEL_PROVIDER_ORDER, PROVIDER_LABELS } from '../../models/catalog';
import { useProviderKeyStatus } from '../../hooks/useProviderKeyStatus';
import type { ModelProvider } from '../../types';
import { ProviderLogo } from '../common';
import type { TabStripItem } from '../ui';
import { CustomProviderSection } from './CustomProviderSection';
import { OllamaSettingsSection } from './OllamaSettingsSection';
import { PricingOverridesSection } from './PricingOverridesSection';
import { PromptRefinementSection } from './PromptRefinementSection';
import { ProviderModelsSection } from './ProviderModelsSection';
import { SettingsSubTabs } from './SettingsSubTabs';


type ModelsSubTab = ModelProvider | 'prompt-refinement' | 'pricing';

/** Modelli: una sotto-linguetta per provider, il provider personalizzato e il listino dei prezzi. */
export function ModelsSettingsTab() {
  const { t } = useTranslation();
  const [subTab, setSubTab] = useState<ModelsSubTab>(MODEL_PROVIDER_ORDER[0] ?? 'custom');
  const { statuses, refresh } = useProviderKeyStatus();
  const tabs: TabStripItem[] = [
    ...MODEL_PROVIDER_ORDER.map((provider) => ({
      id: provider,
      label: PROVIDER_LABELS[provider],
      icon: <ProviderLogo provider={provider} size={16} />,
    })),
    { id: 'custom', label: t('settings.models.custom'), icon: <Globe size={16} /> },
    { id: 'prompt-refinement', label: t('settings.models.promptRefinement'), icon: <Wand2 size={16} /> },
    { id: 'pricing', label: t('cost.pricingOverrides'), icon: <DollarSign size={16} /> },
  ];
  const hasKey = (provider: ModelProvider) => Boolean((statuses as Partial<Record<string, boolean>>)[provider]);

  return (
    <SettingsSubTabs tabId="models" ariaLabel={t('settings.modelsTab')} tabs={tabs} activeId={subTab}
      onChange={(id) => setSubTab(id as ModelsSubTab)}>
      {subTab === 'pricing' ? <PricingOverridesSection />
        : subTab === 'prompt-refinement' ? <PromptRefinementSection />
        : subTab === 'custom' ? <CustomProviderSection />
          : subTab === 'ollama' ? <OllamaSettingsSection />
            // `key`: una chiave scritta e non salvata non deve passare a un altro servizio.
            : <ProviderModelsSection key={subTab} provider={subTab} label={PROVIDER_LABELS[subTab]} hasKey={hasKey(subTab)} onKeyChange={refresh} />}
    </SettingsSubTabs>
  );
}
