import type { ModelProvider, ProviderRuntimeConfig } from '../../types';
import type { ModelTask } from '../../models/callOptions';
import { getModelTuning, withReasoningEffort, withTemperature } from '../../models/modelTuning';
import { ReasoningPicker } from './ReasoningPicker';
import { TemperatureControl } from './TemperatureControl';

interface ModelTuningRowProps {
  provider: ModelProvider;
  model: string;
  options: ProviderRuntimeConfig | undefined;
  task: ModelTask;
  disabled?: boolean;
  onChange: (options: ProviderRuntimeConfig) => void;
}

/** Ragionamento e temperatura di una chiamata, uguali ovunque si scelga un modello. */
export function ModelTuningRow({ provider, model, options, task, disabled, onChange }: ModelTuningRowProps) {
  const tuning = getModelTuning(provider, model, options, task);
  if (tuning.efforts.length === 0 && !tuning.supportsTemperature) return null;
  return (
    <div className="flex items-center gap-3">
      {tuning.efforts.length > 0 && (
        <ReasoningPicker
          value={tuning.reasoningEffort}
          efforts={tuning.efforts}
          disabled={disabled}
          onChange={(effort) => onChange(withReasoningEffort(provider, options, effort))}
        />
      )}
      {tuning.supportsTemperature && (
        <TemperatureControl
          value={tuning.temperature}
          max={tuning.temperatureMax}
          disabled={disabled}
          block={tuning.temperatureBlock}
          onChange={(temperature) => onChange(withTemperature(provider, options, temperature))}
        />
      )}
    </div>
  );
}
