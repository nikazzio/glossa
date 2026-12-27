import { Cpu, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PromptPanel } from '../prompt/PromptPanel';
import { DEFAULT_OCR_PROMPT } from '../../constants';
import { getDefaultModelId } from '../../models/catalog';
import { withoutReasoningEffort } from '../../models/modelTuning';
import { ModelChoice } from '../models/ModelChoice';
import { useConfigStore } from '../../stores/configStore';
import type { ModelChoiceValue, ModelProvider, PromptTemplate } from '../../types';
import { FieldLabel, ToggleRow } from '../ui';

interface OcrSettingsSectionProps {
  /** '' = nessun default a questo livello — la select del provider resta vuota. */
  provider: ModelProvider | '';
  model: string;
  options: ModelChoiceValue['options'];
  prompt: string;
  onChoiceChange: (choice: ModelChoiceValue) => void;
  onPromptChange: (prompt: string) => void;
  /** Note separate dal testo: il modello le scrive a piè di pagina e Glossa
   *  le sposta nella scheda Note. */
  separateNotes: boolean;
  onSeparateNotesChange: (value: boolean) => void;
}

/** Impostazioni OCR/HTR a livello workspace (#220): fornitore, modello e
 *  prompt da cui parte ogni documento. Il prompt si può caricare dalla
 *  libreria; quello che si cambia poi nello Studio vale per quel documento e
 *  non torna mai indietro fin qui.
 *
 *  L'editor del prompt è lo stesso componente usato nello Studio e nel
 *  giudizio della traduzione — modelli salvati, riscrittura assistita e
 *  ripristino del testo predefinito sono già lì dentro. */
export function OcrSettingsSection({
  provider,
  model,
  options,
  prompt,
  onChoiceChange,
  onPromptChange,
  separateNotes,
  onSeparateNotesChange,
}: OcrSettingsSectionProps) {
  const { t } = useTranslation();
  const ollamaModels = useConfigStore((s) => s.ollamaModels);

  // Testo uguale al predefinito dell'applicazione = nessuna scelta salvata.
  const handlePromptChange = (next: string) => {
    onPromptChange(next.trim() === DEFAULT_OCR_PROMPT.trim() ? '' : next);
  };

  const handleTemplateUsed = (template: PromptTemplate) => {
    if (template.defaultProvider) {
      const nextProvider = template.defaultProvider as ModelProvider;
      onChoiceChange({
        provider: nextProvider,
        model: template.defaultModel ?? getDefaultModelId(nextProvider, ollamaModels, { visionOnly: true }),
      });
      return;
    }
    if (template.defaultModel && provider) {
      onChoiceChange({ provider, model: template.defaultModel, options: options && withoutReasoningEffort(provider, options) });
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <FieldLabel icon={<Cpu size={11} className="shrink-0 text-editorial-muted" />}>
          {t('workspace.settings.ocrDefaultModel')}
        </FieldLabel>
        <ModelChoice provider={provider} model={model} options={options} task="ocr" visionOnly
          label={t('workspace.settings.ocrDefaultModel')} onChange={onChoiceChange} />
      </div>

      <PromptPanel
        label={t('workspace.settings.ocrDefaultPrompt')}
        hint={t('workspace.settings.ocrDefaultPromptHint')}
        value={prompt}
        defaultValue={DEFAULT_OCR_PROMPT}
        onSave={(text, template) => {
          handlePromptChange(text);
          if (template) handleTemplateUsed(template);
        }}
        templateContext="ocr"
        templateWorkflow="transcription"
        templateProvider={provider || undefined}
        templateModel={model}
      />

      <div className="border-y border-rule py-2.5">
        <ToggleRow
          icon={<MessageSquare size={14} />}
          label={t('workspace.settings.ocrSeparateNotes')}
          hint={t('workspace.settings.ocrSeparateNotesHint')}
          checked={separateNotes}
          onChange={() => onSeparateNotesChange(!separateNotes)}
        />
      </div>
    </div>
  );
}
