import { useState } from 'react';
import { Boxes, CircleCheck, KeyRound, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ApiKeyInput } from './ApiKeyInput';
import { getEnabledModelIds, getKnownModelIds, getModelEntry } from '../../models/catalog';
import { syncOpenAiModels } from '../../services/modelCatalogService';
import { useModelCatalogStore } from '../../stores/modelCatalogStore';
import { useModelSelectionStore } from '../../stores/modelSelectionStore';
import { errorMessage, logger } from '../../utils/logger';
import { FieldLabel, IconButton, PanelSection, SECTION_SETTING_LIST_CLASSNAME, SettingRow } from '../ui';
import { ModelCapabilityHint } from '../models/ModelCapabilityHint';
import { ModelStatusBadge } from '../models/ModelStatusBadge';
import type { ModelProvider } from '../../types';

function getModelGroupLabel(provider: ModelProvider, modelId: string): string {
  switch (provider) {
    case 'openai':
      // La generazione sta nel nome: una nuova fa gruppo da sola.
      if (/^gpt-\d/.test(modelId)) return modelId.split('-').slice(0, 2).join('-').replace('gpt', 'GPT');
      if (/^o\d/.test(modelId)) return 'o-series';
      return 'Other';
    case 'anthropic':
      // Grouped by model family (Anthropic keeps Opus on "4.x" numbering while Sonnet
      // jumped to "5" — grouping by generation number mixes old/new models together).
      if (modelId.includes('opus')) return 'Claude Opus';
      if (modelId.includes('sonnet')) return 'Claude Sonnet';
      if (modelId.includes('haiku')) return 'Claude Haiku';
      if (modelId.includes('fable') || modelId.includes('mythos')) return 'Claude Fable';
      return 'Other';
    case 'gemini':
      if (modelId.startsWith('gemini-3.1')) return 'Gemini 3.1';
      if (modelId.startsWith('gemini-3')) return 'Gemini 3';
      if (modelId.startsWith('gemini-2.5')) return 'Gemini 2.5';
      if (modelId.startsWith('gemini-2.0')) return 'Gemini 2.0';
      return 'Gemini';
    case 'deepseek':
      if (modelId.startsWith('deepseek-v4')) return 'DeepSeek V4';
      return 'DeepSeek';
    default:
      return '';
  }
}

function groupModelIds(provider: ModelProvider, modelIds: string[]): Array<{ label: string; ids: string[] }> {
  const map = new Map<string, string[]>();
  for (const id of modelIds) {
    const label = getModelGroupLabel(provider, id);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(id);
  }
  return [...map.entries()].map(([label, ids]) => ({ label, ids }));
}

/** Un provider in cloud: la sua chiave e i modelli che offre, spenti finché la chiave manca. */
export function ProviderModelsSection({ provider, label, hasKey, onKeyChange }: {
  provider: ModelProvider;
  label: string;
  hasKey: boolean;
  onKeyChange: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [syncing, setSyncing] = useState(false);
  const syncedAt = useModelCatalogStore((state) => state.syncedAt[provider]);
  // L'iscrizione serve al disegno; quali sono attivi lo dice il catalogo.
  useModelSelectionStore((state) => state.enabled[provider]);
  const setEnabled = useModelSelectionStore((state) => state.setEnabled);
  const enabledIds = getEnabledModelIds(provider);
  const groups = groupModelIds(provider, getKnownModelIds(provider));

  const toggleModel = (modelId: string) => setEnabled(provider, enabledIds.includes(modelId)
    ? enabledIds.filter((id) => id !== modelId)
    : [...enabledIds, modelId]);

  const sync = async () => {
    setSyncing(true);
    try {
      const { added, removed, undescribed } = await syncOpenAiModels();
      logger.info('models.synced', { provider, added, removed, undescribed });
      toast.success(t('settings.models.synced', { added: added.length, removed: removed.length }), {
        description: [
          added.length > 0 ? t('settings.models.newModels', { models: added.join(', ') }) : '',
          undescribed.length > 0 ? t('settings.models.undescribed', { models: undescribed.join(', ') }) : '',
        ].filter(Boolean).join(' · ') || undefined,
      });
    } catch (error: unknown) {
      const message = errorMessage(error);
      logger.warn('models.sync_failed', { provider, message });
      toast.error(t(/^openai: HTTP 40[13]$/.test(message) ? 'settings.models.syncKeyRejected' : 'settings.models.syncFailed'));
    } finally {
      setSyncing(false);
    }
  };
  return (
    <>
      <PanelSection icon={KeyRound} label={t('settings.models.apiKey')} hint={t('settings.securityMessage')}>
        <ApiKeyInput label={label} provider={provider} onKeyChange={onKeyChange} />
        {!hasKey && <p className="text-sm text-editorial-muted">{t('settings.configureKeyToUse')}</p>}
      </PanelSection>
      <PanelSection icon={Boxes} label={t('settings.models.list')}
        hint={[t('settings.models.enableHint'), provider === 'openai' ? t('settings.models.syncHint') : ''].filter(Boolean).join(' ')}
        actions={provider === 'openai' && (
          <IconButton size="sm" onClick={() => void sync()} disabled={syncing || !hasKey}
            title={t(hasKey ? 'settings.models.sync' : 'settings.models.syncNeedsKey')}>
            <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
          </IconButton>
        )}>
        {provider === 'openai' && (
          <div className={SECTION_SETTING_LIST_CLASSNAME}>
            <SettingRow label={t('settings.models.lastSync')}>
              <span className="font-display text-sm tabular-nums text-editorial-ink">
                {syncedAt
                  ? new Date(syncedAt).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
                  : t('settings.models.neverSynced')}
              </span>
            </SettingRow>
          </div>
        )}
        {groups.map(({ label, ids }) => (
          <div key={label || '_all'} className="space-y-1.5 pt-2">
            {label && <FieldLabel>{label}</FieldLabel>}
            <div className={SECTION_SETTING_LIST_CLASSNAME}>
              {ids.map((modelId) => {
                const entry = getModelEntry(provider, modelId);
                // I dati del modello sono metadati, non pastiglie: erano
                // fino a quattro contenitori arrotondati per riga, e le
                // pastiglie in questa applicazione non si usano.
                const meta = [
                  entry?.contextWindow
                    ? entry.contextWindow >= 1_000_000
                      ? `${(entry.contextWindow / 1_000_000).toFixed(0)}M`
                      : `${Math.round(entry.contextWindow / 1_000)}K`
                    : null,
                  entry?.pricing
                    ? `$${entry.pricing.input}/$${entry.pricing.output}`
                    : t('settings.models.priceUnknown'),
                ].filter(Boolean);
                const state = entry?.status === 'preview' ? 'preview' : null;
                const enabled = enabledIds.includes(modelId);
                const lastEnabled = enabled && enabledIds.length === 1;
                const command = t(enabled ? 'settings.models.disable' : 'settings.models.enable', { model: modelId });
                return (
                  <div
                    key={modelId}
                    className={`py-2.5 transition-opacity ${!hasKey ? 'opacity-40' : ''}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <IconButton size="sm" tone={enabled ? 'accent' : 'default'} ariaPressed={enabled}
                        disabled={lastEnabled} onClick={() => toggleModel(modelId)}
                        title={lastEnabled ? t('transcription.commandBlocked', { command, reason: t('settings.models.lastEnabled') }) : command}>
                        <CircleCheck size={14} />
                      </IconButton>
                      <span className={`font-mono text-sm ${enabled ? 'text-editorial-ink' : 'text-editorial-muted'}`}>
                        {modelId}
                      </span>
                      <ModelCapabilityHint
                        provider={provider}
                        model={modelId}
                        iconOnly
                      />
                      <ModelStatusBadge provider={provider} model={modelId} />
                      {meta.length > 0 && (
                        <span className="font-mono text-xs text-editorial-muted">
                          {meta.join(' · ')}
                        </span>
                      )}
                      {state && (
                        <span className="text-caption font-sans uppercase tracking-caption text-editorial-warning">
                          {state}
                        </span>
                      )}
                    </div>
                    {entry?.description && (
                      <p className="mt-0.5 text-xs text-editorial-muted">
                        {entry.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </PanelSection>
    </>
  );
}
