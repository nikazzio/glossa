import { Cpu, FilePen, ImageIcon, HardDrive, Shrink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChoiceDots, IconButton, PANEL_BODY_CLASSNAME, PanelSection, Spinner } from '../ui';
import { ModelChoice } from '../models/ModelChoice';
import { DEFAULT_OCR_PROMPT } from '../../constants';
import { resolveOcrSettings, type TranscriptionDocument } from '../../services/transcriptionService';
import type { OcrImageMode, OcrImagePreferences } from '../../services/ocrImageSettingsService';
import type { ModelChoiceValue, Workspace } from '../../types';
import { PromptPanel } from '../prompt/PromptPanel';

interface TranscriptionAssistTabProps {
  document: TranscriptionDocument | null;
  workspace: Pick<Workspace, 'ocrDefaultProvider' | 'ocrDefaultModel' | 'ocrDefaultPrompt' | 'ocrOptions'> | null;
  /** `null`: il documento torna a seguire il workspace. */
  onDocumentChoiceChange: (choice: ModelChoiceValue | null) => void;
  /** `null` torna al prompt di partenza del workspace. */
  onDocumentPromptChange: (prompt: string | null) => void;
  /** Bozza del prompt tenuta dallo Studio: resta cambiando scheda. */
  promptDraft: string | null;
  onPromptDraftChange: (draft: string | null) => void;
  image: OcrImagePreferences;
  onImageModeChange: (mode: OcrImageMode) => void;
}

/** Scheda OCR dello Studio di trascrizione (#220): servizio, modello e prompt
 *  del documento, e l'immagine inviata. Il comando di lettura sta sopra le
 *  schede. */
export function TranscriptionAssistTab({
  document,
  workspace,
  onDocumentChoiceChange,
  onDocumentPromptChange,
  promptDraft,
  onPromptDraftChange,
  image,
  onImageModeChange,
}: TranscriptionAssistTabProps) {
  const { t } = useTranslation();

  if (!document || !workspace) {
    return (
      <div className={PANEL_BODY_CLASSNAME}>
        <Spinner label={t('transcription.assist.loading')} />
      </div>
    );
  }

  const resolved = resolveOcrSettings(document, workspace);
  // Spento: le scelte mostrano i valori del workspace. Acceso, il documento ne
  // parte e li cambia per sé; spento di nuovo, la sua scelta si cancella.
  const overridden = Boolean(document.ocr_provider);
  const defaultPrompt = workspace.ocrDefaultPrompt || DEFAULT_OCR_PROMPT;
  // Testo uguale al prompt di partenza = nessuna scelta del documento: il
  // documento torna a seguire il workspace invece di congelarne una copia.
  const handlePromptSave = (prompt: string) => {
    onDocumentPromptChange(prompt.trim() === defaultPrompt.trim() ? null : prompt);
  };

  const toggleOverride = () => {
    if (overridden) onDocumentChoiceChange(null);
    else if (resolved.provider) onDocumentChoiceChange({ provider: resolved.provider, model: resolved.model, options: resolved.options });
  };

  const imageOptions = [
    { value: 'optimized' as const, label: t('transcription.assist.imageOptimized', { edge: image.edge }), content: <Shrink size={11} /> },
    { value: 'local' as const, label: t('transcription.assist.imageLocal'), content: <HardDrive size={11} /> },
  ];

  return (
    <div className={PANEL_BODY_CLASSNAME}>
      <PanelSection
        icon={Cpu}
        label={t('transcription.assist.documentModel')}
        actions={
          <IconButton
            size="sm"
            tone={overridden ? 'accent' : 'default'}
            onClick={toggleOverride}
            title={overridden ? t('transcription.assist.inheritWorkspace') : t('transcription.assist.customizeForDocument')}
            ariaPressed={overridden}
          >
            <FilePen size={13} />
          </IconButton>
        }
      >
        <div className="space-y-1">
          <ModelChoice provider={resolved.provider} model={resolved.model} options={resolved.options} task="ocr" visionOnly
            disabled={!overridden} label={t('transcription.assist.documentModel')} onChange={onDocumentChoiceChange} />
          <p className="text-xs text-editorial-muted">
            {t(overridden ? 'transcription.assist.modelFromDocument' : 'transcription.assist.modelFromWorkspace')}
          </p>
        </div>
      </PanelSection>

      {/* Il prompt del documento: salvato da una pagina qualsiasi vale per
          tutte le sue pagine, e per nessun altro documento. */}
      <PromptPanel
        label={t('transcription.assist.documentPrompt')}
        value={resolved.prompt}
        defaultValue={defaultPrompt}
        onSave={handlePromptSave}
        templateContext="ocr"
        templateWorkflow="transcription"
        templateProvider={resolved.provider || undefined}
        templateModel={resolved.model}
        draft={promptDraft}
        onDraftChange={onPromptDraftChange}
      />

      <PanelSection
        icon={ImageIcon}
        label={t('transcription.assist.image')}
        hint={t('transcription.assist.imageModeHint')}
        actions={
          <ChoiceDots
            options={imageOptions}
            value={image.mode}
            onChange={onImageModeChange}
            ariaLabel={t('transcription.assist.image')}
            tooltipSide="left"
          />
        }
      >
        {null}
      </PanelSection>
    </div>
  );
}
