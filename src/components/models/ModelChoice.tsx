import { useTranslation } from 'react-i18next';
import { useProviderKeyStatus } from '../../hooks/useProviderKeyStatus';
import type { ModelTask } from '../../models/callOptions';
import {
  getDefaultModelId,
  getSelectableModelIds,
  getVisionCapableModelIds,
  LLM_PROVIDER_ORDER,
  providerSupportsVision,
} from '../../models/catalog';
import { withoutReasoningEffort } from '../../models/modelTuning';
import { useConfigStore } from '../../stores/configStore';
import type { ModelChoiceValue, ModelProvider } from '../../types';
import { FIELD_MONO_CLASSNAME, Select } from '../ui';
import { ModelCapabilityHint } from './ModelCapabilityHint';
import { modelSelectOptions } from './modelOptions';
import { ModelStatusBadge } from './ModelStatusBadge';
import { ModelTuningRow } from './ModelTuningRow';
import { UnavailableModelNote } from './UnavailableModelNote';

interface ModelChoiceProps {
  /** Servizio vuoto = nessuna scelta ancora. */
  provider: ModelProvider | '';
  model: string;
  options: ModelChoiceValue['options'];
  task: ModelTask;
  /** Nome accessibile della scelta del modello. */
  label: string;
  /** Solo i modelli che leggono immagini. */
  visionOnly?: boolean;
  disabled?: boolean;
  onChange: (next: ModelChoiceValue) => void;
}

/** Servizio, modello, ragionamento e temperatura di una chiamata fuori dalla
 *  pipeline: OCR, memoria delle frasi e rifinitura dei prompt. */
export function ModelChoice({ provider, model, options, task, label, visionOnly = false, disabled = false, onChange }: ModelChoiceProps) {
  const { t } = useTranslation();
  const ollamaModels = useConfigStore((s) => s.ollamaModels);
  const { statuses } = useProviderKeyStatus();
  const modelsOf = (entry: ModelProvider) => visionOnly
    ? getVisionCapableModelIds(entry, ollamaModels)
    : getSelectableModelIds(entry, ollamaModels);
  const models = provider ? modelsOf(provider) : [];

  const providerOptions = [
    // Segnaposto mai scelto a mano: senza, la prima voce vera sembrerebbe scelta.
    ...(provider === '' ? [{ value: '', label: t('transcription.assist.noProvider'), disabled: true }] : []),
    ...LLM_PROVIDER_ORDER.map((entry) => ({
      value: entry,
      label: entry,
      disabled: (entry !== 'ollama' && (statuses as Partial<Record<string, boolean>>)[entry] === false)
        || (visionOnly && !providerSupportsVision(entry, ollamaModels)),
    })),
  ];

  const changeProvider = (next: ModelProvider) =>
    onChange({ provider: next, model: getDefaultModelId(next, ollamaModels, { visionOnly }), options: undefined });
  const changeModel = (next: string) => {
    if (provider) onChange({ provider, model: next, options: options && withoutReasoningEffort(provider, options) });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Select
          value={provider}
          onChange={(value) => changeProvider(value as ModelProvider)}
          disabled={disabled}
          className="font-bold uppercase"
          ariaLabel={t('models.provider')}
          options={providerOptions}
        />
        {provider && models.length > 0 ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <Select
              value={model}
              onChange={changeModel}
              disabled={disabled}
              className="flex-1 font-mono"
              ariaLabel={label}
              options={modelSelectOptions(provider, models, model, t)}
            />
            <ModelCapabilityHint provider={provider} model={model} iconOnly />
            <ModelStatusBadge provider={provider} model={model} />
          </div>
        ) : (
          // Solo Ollama arriva qui: l'elenco dei modelli locali è dinamico.
          <input
            value={model}
            onChange={(event) => changeModel(event.target.value)}
            disabled={disabled}
            placeholder={t('ollama.modelPlaceholder')}
            className={`${FIELD_MONO_CLASSNAME} min-w-0 flex-1 py-1`}
            aria-label={label}
          />
        )}
      </div>
      {provider && model && (
        <>
          <UnavailableModelNote provider={provider} model={model} />
          <ModelTuningRow provider={provider} model={model} options={options} task={task} disabled={disabled}
            onChange={(next) => onChange({ provider, model, options: next })} />
        </>
      )}
    </div>
  );
}
