import { Cpu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_MEMORY_EXTRACTOR_PROMPT } from '../../constants';
import { useProviderKeyStatus, canRefineWithProvider } from '../../hooks/useProviderKeyStatus';
import { getModelStatus, getSelectableModelIds, LLM_PROVIDER_ORDER } from '../../models/catalog';
import { ModelCapabilityHint } from '../models/ModelCapabilityHint';
import { PromptPanel } from '../prompt/PromptPanel';
import { useConfigStore } from '../../stores/configStore';
import type { ModelProvider, PromptTemplate } from '../../types';
import { FieldLabel, Select } from '../ui';
import { FIELD_MONO_CLASSNAME } from '../ui/fieldStyles';

interface MemoryExtractorSettingsProps {
  provider: ModelProvider;
  model: string;
  prompt: string;
  onProviderChange: (provider: ModelProvider, model: string) => void;
  onModelChange: (model: string) => void;
  onPromptChange: (prompt: string) => void;
}

export function MemoryExtractorSettings({
  provider,
  model,
  prompt,
  onProviderChange,
  onModelChange,
  onPromptChange,
}: MemoryExtractorSettingsProps) {
  const { t } = useTranslation();
  const ollamaModels = useConfigStore((s) => s.ollamaModels);
  const { statuses: keyStatuses } = useProviderKeyStatus();
  const modelOptions = getSelectableModelIds(provider, ollamaModels);
  const canRefine = canRefineWithProvider(provider, keyStatuses);

  const handleProviderChange = (nextProvider: ModelProvider) => {
    const nextModels = getSelectableModelIds(nextProvider, ollamaModels);
    onProviderChange(nextProvider, nextModels[0] ?? '');
  };

  const handleApplyTemplate = (template: PromptTemplate) => {
    if (template.defaultProvider) {
      const nextProvider = template.defaultProvider as ModelProvider;
      onProviderChange(nextProvider, template.defaultModel ?? getSelectableModelIds(nextProvider, ollamaModels)[0] ?? '');
      return;
    }
    if (template.defaultModel) onModelChange(template.defaultModel);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <FieldLabel icon={<Cpu size={11} className="shrink-0 text-editorial-muted" />}>
          {t('workspace.memoryExtractorModel')}
        </FieldLabel>
        <div className="flex gap-2">
          <Select
            value={provider}
            onChange={(value) => handleProviderChange(value as ModelProvider)}
            className="font-bold uppercase"
            ariaLabel={t('models.provider')}
            options={LLM_PROVIDER_ORDER.map((entry) => ({
              value: entry,
              label: entry,
              disabled: entry !== 'ollama' && (keyStatuses as Partial<Record<string, boolean>>)[entry] === false,
            }))}
          />
          {modelOptions.length > 0 ? (
            <div className="flex flex-1 items-center gap-1.5">
              <Select
                value={model}
                onChange={onModelChange}
                className="flex-1 font-mono"
                ariaLabel={t('workspace.memoryExtractorModel')}
                options={modelOptions.map((entry) => ({
                  value: entry,
                  label: `${entry}${getModelStatus(provider, entry) === 'preview' ? ' (preview)' : ''}`,
                }))}
              />
              <ModelCapabilityHint provider={provider} model={model} iconOnly />
            </div>
          ) : (
            <input
              value={model}
              onChange={(e) => onModelChange(e.target.value)}
              placeholder={t('ollama.modelPlaceholder')}
              className={`${FIELD_MONO_CLASSNAME} flex-1`}
              aria-label={t('workspace.memoryExtractorModel')}
            />
          )}
        </div>
      </div>

      <PromptPanel
        label={t('workspace.memoryExtractorPrompt')}
        value={prompt}
        defaultValue={DEFAULT_MEMORY_EXTRACTOR_PROMPT}
        onSave={(text, template) => {
          onPromptChange(text);
          if (template) handleApplyTemplate(template);
        }}
        templateContext="memory"
        templateWorkflow="translation"
        refine={{ provider, model, blockedReason: canRefine ? null : t('transcription.assist.refineNeedsKey') }}
      />
    </div>
  );
}
