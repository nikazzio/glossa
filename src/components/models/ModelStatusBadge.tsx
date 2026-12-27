import { AlertTriangle, CalendarClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModelProvider } from '../../types';
import { getModelEntry, isModelUnavailable } from '../../models/catalog';
import { formatShutdownDate } from '../../models/format';
import { Tooltip } from '../ui';

interface ModelStatusBadgeProps {
  provider: ModelProvider;
  model: string;
}

/** Segnala un modello non più disponibile o con una data di chiusura. */
export function ModelStatusBadge({ provider, model }: ModelStatusBadgeProps) {
  const { t, i18n } = useTranslation();
  const entry = getModelEntry(provider, model);
  const unavailable = isModelUnavailable(provider, model);
  if (!unavailable && !entry?.shutdownDate) return null;

  const Icon = unavailable ? AlertTriangle : CalendarClock;
  const label = unavailable
    ? t('models.unavailableHint')
    : t('models.closingHint', { date: formatShutdownDate(entry?.shutdownDate ?? '', i18n.language) });
  return (
    <Tooltip label={label}>
      <span role="img" aria-label={label} className="inline-flex items-center justify-center rounded-full border border-editorial-warning/30 bg-editorial-warning/10 p-1 text-editorial-warning">
        <Icon size={10} />
      </span>
    </Tooltip>
  );
}
