import { Thermometer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Hint } from '../ui';

interface TemperatureControlProps {
  value: number | undefined;
  max: number;
  disabled?: boolean;
  block?: 'reasoning' | 'model' | 'unknownLevels';
  onChange: (value: number) => void;
}

const MIN = 0;
const STEP = 0.1;

/**
 * Temperatura di una chiamata. Mostra solo ciò che parte davvero: senza un
 * valore scrive «auto» e non invia nulla, dove il modello non la accetta è
 * spenta e il suggerimento dice perché.
 */
export function TemperatureControl({ value, max, disabled, block, onChange }: TemperatureControlProps) {
  const { t } = useTranslation();
  const hint = block ? t(`pipeline.temperatureBlock.${block}`) : t('pipeline.temperature');

  return (
    <div className="flex flex-1 items-center gap-1.5">
      {/* Icona di categoria neutra con la spiegazione, come quella dei
          cerchietti del ragionamento accanto. */}
      <Hint label={hint}>
        <Thermometer size={11} className="shrink-0 text-editorial-muted" aria-hidden="true" />
      </Hint>
      <input
        type="range"
        min={MIN}
        max={max}
        step={STEP}
        value={value ?? MIN}
        disabled={disabled || block !== undefined}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-editorial-accent"
        aria-label={t('pipeline.temperature')}
      />
      <span className="w-7 shrink-0 text-right font-mono text-xs font-bold text-editorial-accent">
        {block ? '—' : value?.toFixed(1) ?? t('pipeline.temperatureAuto')}
      </span>
    </div>
  );
}
