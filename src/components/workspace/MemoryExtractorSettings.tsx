import { Cpu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_MEMORY_EXTRACTOR_PROMPT } from '../../constants';
import { getDefaultModelId } from '../../models/catalog';
import { withoutReasoningEffort } from '../../models/modelTuning';
import { useConfigStore } from '../../stores/configStore';
import type { ModelChoiceValue, ModelProvider, PromptTemplate } from '../../types';
import { ModelChoice } from '../models/ModelChoice';
import { PromptPanel } from '../prompt/PromptPanel';
import { FieldLabel } from '../ui';

interface MemoryExtractorSettingsProps {
  choice: ModelChoiceValue;
  prompt: string;
  onChoiceChange: (choice: ModelChoiceValue) => void;
  onPromptChange: (prompt: string) => void;
}

export function MemoryExtractorSettings({ choice, prompt, onChoiceChange, onPromptChange }: MemoryExtractorSettingsProps) {
  const { t } = useTranslation();
  const ollamaModels = useConfigStore((s) => s.ollamaModels);

  const handleApplyTemplate = (template: PromptTemplate) => {
    if (template.defaultProvider) {
      const provider = template.defaultProvider as ModelProvider;
      onChoiceChange({ provider, model: template.defaultModel ?? getDefaultModelId(provider, ollamaModels) });
      return;
    }
    if (template.defaultModel) {
      onChoiceChange({
        ...choice,
        model: template.defaultModel,
        options: choice.options && withoutReasoningEffort(choice.provider, choice.options),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <FieldLabel icon={<Cpu size={11} className="shrink-0 text-editorial-muted" />}>
          {t('workspace.memoryExtractorModel')}
        </FieldLabel>
        <ModelChoice {...choice} options={choice.options} task="memory" label={t('workspace.memoryExtractorModel')} onChange={onChoiceChange} />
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
        templateProvider={choice.provider}
        templateModel={choice.model}
      />
    </div>
  );
}
