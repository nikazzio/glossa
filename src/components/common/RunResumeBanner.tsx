import { useTranslation } from 'react-i18next';
import { AlertTriangle, Play, RotateCcw, X } from 'lucide-react';
import { useProjectStore } from '../../stores/projectStore';
import { useChunksStore } from '../../stores/chunksStore';
import { usePipeline } from '../../hooks/usePipeline';
import { buildPipelineFingerprint } from '../../utils/pipelineFingerprint';
import { usePipelineStore } from '../../stores/pipelineStore';
import { setPipelineRunState } from '../../services/pipelineService';
import { logger } from '../../utils/logger';
import { IconButton } from '../ui';

export function RunResumeBanner() {
  const { t } = useTranslation();
  const runInterrupted = useProjectStore((s) => s.runInterrupted);
  const lastRunConfig = useProjectStore((s) => s.lastRunConfig);
  const clearResumeState = useProjectStore((s) => s.clearResumeState);
  const activePipelineId = useProjectStore((s) => s.activePipelineId);
  const chunks = useChunksStore((s) => s.chunks);
  const config = usePipelineStore((s) => s.config);
  const { runPipeline } = usePipeline();
  const resetAllChunks = useChunksStore((s) => s.resetAllChunks);

  if (!runInterrupted) return null;

  const completedCount = chunks.filter((c) => c.status === 'completed').length;
  const totalCount = chunks.length;

  const currentFingerprint = buildPipelineFingerprint(config);
  const configChanged = lastRunConfig !== null && lastRunConfig !== currentFingerprint;

  const handleResume = () => {
    clearResumeState();
    void runPipeline();
  };

  const handleRestart = () => {
    clearResumeState();
    resetAllChunks();
    void runPipeline();
  };

  const handleDismiss = () => {
    clearResumeState();
    usePipelineStore.setState({ runStatus: 'idle' });
    if (activePipelineId) {
      void setPipelineRunState(activePipelineId, 'idle').catch((error: unknown) => {
        logger.warn('resume.dismiss.persist_failed', {
          pipelineId: activePipelineId,
          error: error instanceof Error ? error.message : String(error),
        });
      });
    }
  };

  return (
    <div
      role="alert"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4"
    >
      <div className="rounded-lg border border-editorial-border bg-surface-elevated p-4 shadow-modal">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-editorial-warning shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-editorial-ink">
              {t('resume.title')}
            </p>
            <p className="text-xs text-editorial-muted mt-0.5">
              {t('resume.progress', { completed: completedCount, total: totalCount })}
            </p>
            {configChanged && (
              <p className="text-xs text-editorial-muted mt-1">
                {t('resume.configChanged')}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <IconButton size="sm" onClick={handleResume} title={t('resume.resumeButton')}><Play size={13} /></IconButton>
            <IconButton size="sm" onClick={handleRestart} title={t('resume.restartButton')}><RotateCcw size={13} /></IconButton>
            <IconButton size="sm" onClick={handleDismiss} title={t('resume.dismiss')}><X size={13} /></IconButton>
          </div>
        </div>
      </div>
    </div>
  );
}
