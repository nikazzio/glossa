import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Ban, Minus, Zap, BrainCircuit, Gauge, Wand2 } from 'lucide-react';
import { ChoiceDots } from '../ui';
import type { ReasoningEffortLevel } from '../../types';

const EFFORT_I18N_KEY: Record<ReasoningEffortLevel, string> = {
  none: 'pipeline.reasoningEffortNone',
  minimal: 'pipeline.reasoningEffortMinimal',
  low: 'pipeline.reasoningEffortLow',
  medium: 'pipeline.reasoningEffortMedium',
  high: 'pipeline.reasoningEffortHigh',
  xhigh: 'pipeline.reasoningEffortXhigh',
  max: 'pipeline.reasoningEffortMax',
};

const EFFORT_CONTENT: Record<ReasoningEffortLevel, ReactNode> = {
  none: <Ban size={11} />,
  minimal: <Minus size={11} />,
  low: 'L',
  medium: 'M',
  high: <Zap size={11} />,
  xhigh: <BrainCircuit size={11} />,
  max: <Gauge size={11} />,
};

interface ReasoningPickerProps {
  value: ReasoningEffortLevel;
  efforts: ReasoningEffortLevel[];
  disabled?: boolean;
  onChange: (effort: ReasoningEffortLevel) => void;
}

export function ReasoningPicker({ value, efforts, disabled, onChange }: ReasoningPickerProps) {
  const { t } = useTranslation();

  return (
    <ChoiceDots
      options={efforts.map((effort) => ({
        value: effort,
        label: t(EFFORT_I18N_KEY[effort]),
        content: EFFORT_CONTENT[effort],
      }))}
      value={value}
      onChange={onChange}
      disabled={disabled}
      ariaLabel={t('pipeline.reasoningEffort')}
      categoryIcon={Wand2}
    />
  );
}
