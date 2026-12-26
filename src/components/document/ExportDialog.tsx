import { AlertTriangle, Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogConfirmButton, DialogCancelButton, Select, SettingRow } from '../ui';
import type { TranslationChunk } from '../../types';

export type ExportFormat = 'txt' | 'md' | 'html' | 'docx' | 'bilingual';

const SEPARATOR_OPTIONS = [
  { key: 'blank', value: '\n\n' },
  { key: 'hr', value: '\n\n---\n\n' },
  { key: 'asterisk', value: '\n\n* * *\n\n' },
] as const;
type SeparatorKey = (typeof SEPARATOR_OPTIONS)[number]['key'];

const FORMAT_SUPPORTS_SEPARATOR: Record<ExportFormat, boolean> = {
  txt: true,
  md: true,
  html: false,
  docx: false,
  bilingual: false,
};

interface ExportDialogProps {
  chunks: TranslationChunk[];
  markdownAware: boolean;
  onConfirm: (format: ExportFormat, separator: string, markdownAware: boolean) => void;
  onCancel: () => void;
}

export function ExportDialog({ chunks, markdownAware, onConfirm, onCancel }: ExportDialogProps) {
  const { t } = useTranslation();
  const [format, setFormat] = useState<ExportFormat>('txt');
  const [separatorKey, setSeparatorKey] = useState<SeparatorKey>('blank');

  const missingCount = chunks.filter((c) => !c.translationDisplayText.trim()).length;
  const separatorValue = SEPARATOR_OPTIONS.find((s) => s.key === separatorKey)?.value ?? '\n\n';
  const showSeparator = FORMAT_SUPPORTS_SEPARATOR[format];

  const formats: { key: ExportFormat; label: string }[] = [
    { key: 'txt', label: t('files.exportTxt') },
    { key: 'md', label: t('files.exportMarkdown') },
    { key: 'html', label: t('files.exportHtml') },
    { key: 'docx', label: t('files.exportDocx') },
    { key: 'bilingual', label: t('files.exportBilingual') },
  ];

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onCancel();
      }}
      eyebrow={t('header.exportLabel')}
      title={t('files.exportDialogTitle')}
      icon={<Download size={20} />}
      closeLabel={t('common.close')}
      widthClassName="max-w-md"
      bodyClassName="px-6 py-5"
      footer={
        <div className="flex items-center justify-end gap-3">
          <DialogCancelButton onClick={onCancel}>{t('common.cancel')}</DialogCancelButton>
          <DialogConfirmButton onClick={() => onConfirm(format, separatorValue, markdownAware)}>
            {t('files.exportConfirm')}
          </DialogConfirmButton>
        </div>
      }
    >
      <div className="space-y-6">
          {/* Warning chunk mancanti */}
          {missingCount > 0 && (
            <div className="flex items-start gap-3 border-l-4 border-l-editorial-warning border-y border-editorial-warning/40 bg-editorial-warning/8 px-4 py-3">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-editorial-warning" />
              <p className="text-sm leading-relaxed text-editorial-ink">
                {format === 'bilingual'
                  ? t('files.exportMissingBilingual', { count: missingCount })
                  : t('files.exportMissingChunks', { count: missingCount })}
              </p>
            </div>
          )}

          <div className="divide-y divide-rule border-y border-rule">
            <SettingRow label={t('files.exportFormat')}>
              <Select size="md" value={format} onChange={(value) => setFormat(value as ExportFormat)}
                ariaLabel={t('files.exportFormat')}
                options={formats.map(({ key, label }) => ({ value: key, label }))} />
            </SettingRow>
            {showSeparator && (
              <SettingRow label={t('files.exportSeparator')}>
                <Select size="md" value={separatorKey} onChange={(value) => setSeparatorKey(value as SeparatorKey)}
                  ariaLabel={t('files.exportSeparator')}
                  options={SEPARATOR_OPTIONS.map((option) => ({ value: option.key, label: t(`files.exportSeparator_${option.key}`) }))} />
              </SettingRow>
            )}
          </div>
      </div>
    </Dialog>
  );
}
