import { useEffect, useState, type ReactNode } from 'react';
import { FilePen, Files, Languages, LibraryBig } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { SectionLabel, Spinner } from '../ui';
import { imprint } from '../common/WorkIdentity';
import { useLanguageLabel } from '../../hooks/useLanguageLabel';
import { transcriptionsLocation } from '../../navigation/appLocation';
import { listTranscriptionsOfSource, type LinkedTranscription } from '../../services/transcriptionCatalogService';
import { listTranslationCatalog, type TranslationCatalogEntry } from '../../services/translationCatalogService';
import { isImportUrl } from '../../services/pdfImportService';
import { useProjectStore } from '../../stores/projectStore';
import { useUiStore } from '../../stores/uiStore';
import { humanSize } from '../../utils';
import { errorMessage, logger } from '../../utils/logger';
import type { CatalogCopy, LibraryCatalogEntry } from '../../types';

function copyKind(copy: CatalogCopy) {
  if (copy.versionKind !== 'iiif_manifest') return copy.versionKind;
  return isImportUrl(copy.sourceUrl) ? 'extracted' : 'iiif_manifest';
}

/** Un nome dato alla copia, non quello che Glossa scrive da sé. */
function givenName(copy: CatalogCopy): string | null {
  const name = copy.declaredLabel ?? copy.label;
  return name !== copy.id && !/^(?:primary|document|PDF)(?: \(\d+\))?$/i.test(name) ? name : null;
}

function Section({ icon, label, children }: { icon: typeof Files; label: string; children: ReactNode }) {
  return (
    <section aria-label={label} className="space-y-1.5">
      <SectionLabel icon={icon} label={label} />
      {children}
    </section>
  );
}

interface LinkedWork {
  transcriptions: LinkedTranscription[];
  translations: TranslationCatalogEntry[];
}

export function LinkedWorkRow({ icon: Icon, name, progress, onOpen }: {
  icon: typeof Files;
  name: string;
  progress: string;
  onOpen: () => void;
}) {
  return (
    <li>
      <button type="button" onClick={onOpen}
        className="flex w-full items-start gap-2 rounded px-1 py-0.5 text-left hover:bg-surface-hover/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent">
        <Icon size={13} aria-hidden="true" className="mt-1 shrink-0 text-editorial-muted" />
        <span className="min-w-0">
          <span className="line-clamp-2 font-display text-sm italic text-editorial-ink">{name}</span>
          <span className="block text-xs text-editorial-muted">{progress}</span>
        </span>
      </button>
    </li>
  );
}

/** Le trascrizioni e le traduzioni nate dall'opera: si leggono all'apertura, un clic le apre. */
function LinkedWorkSection({ sourceId }: { sourceId: string }) {
  const { t } = useTranslation();
  const navigate = useUiStore((state) => state.navigate);
  const openProjectInWorkspace = useProjectStore((state) => state.openProjectInWorkspace);
  const [work, setWork] = useState<LinkedWork | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([listTranscriptionsOfSource(sourceId), listTranslationCatalog()])
      .then(([transcriptions, translations]) => {
        if (active) setWork({ transcriptions, translations: translations.filter((entry) => entry.sourceId === sourceId) });
      })
      .catch((error: unknown) => {
        logger.warn('library.linkedWork.readFailed', { reason: errorMessage(error) });
        if (active) setFailed(true);
      });
    return () => { active = false; };
  }, [sourceId]);

  const openTranslation = (entry: TranslationCatalogEntry) => {
    openProjectInWorkspace(entry.id, entry.workspaceId).catch((error: unknown) =>
      toast.error(t('projects.loadFailed'), { description: errorMessage(error) }));
  };
  const pagesProgress = (entry: LinkedTranscription) => [
    t('areas.transcriptions.catalog.pagesWrittenCount', { count: entry.pagesWithText }),
    entry.verifiedPages > 0 && t('areas.transcriptions.catalog.verifiedCount', { count: entry.verifiedPages }),
  ].filter(Boolean).join(' · ');
  const chunksProgress = (entry: TranslationCatalogEntry) => entry.chunkCount === 0
    ? t('areas.translations.catalog.noText')
    : t('areas.translations.catalog.chunksTranslated', { done: entry.translatedChunks, total: entry.chunkCount });

  return (
    <Section icon={FilePen} label={t('areas.library.details.work')}>
      {failed ? (
        <p role="status" className="text-xs text-editorial-warning">{t('areas.library.details.workFailed')}</p>
      ) : !work ? (
        <Spinner size={12} label={t('common.loading')} className="flex items-center gap-2 text-xs text-editorial-muted" />
      ) : work.transcriptions.length + work.translations.length === 0 ? (
        <p className="text-xs text-editorial-muted">{t('areas.library.details.noWork')}</p>
      ) : (
        <ul className="space-y-1">
          {work.transcriptions.map((entry) => (
            <LinkedWorkRow key={entry.id} icon={FilePen} name={entry.title} progress={pagesProgress(entry)}
              onOpen={() => navigate(transcriptionsLocation({ documentId: entry.id }))} />
          ))}
          {work.translations.map((entry) => (
            <LinkedWorkRow key={entry.id} icon={Languages} name={entry.name} progress={chunksProgress(entry)}
              onOpen={() => openTranslation(entry)} />
          ))}
        </ul>
      )}
    </Section>
  );
}

/**
 * I dettagli di un libro nel catalogo: i dati che lo fanno riconoscere, il
 * lavoro che ne è nato e le sue copie, una riga ciascuna. Le risoluzioni e gli
 * indirizzi stanno nella scheda dell'opera.
 */
export function LibraryCatalogDetails({ entry, providerLabel }: {
  entry: LibraryCatalogEntry;
  providerLabel: (key: string) => string;
}) {
  const { t } = useTranslation();
  const languageLabel = useLanguageLabel();
  const { fields } = entry;
  const facts = [
    { key: 'language', label: t('areas.library.fieldLabels.primary_language'), value: fields.primary_language && languageLabel(fields.primary_language) },
    { key: 'imprint', label: t('areas.library.table.imprint'), value: imprint(fields.origin_place, fields.publisher) },
    { key: 'description', label: t('areas.library.fieldLabels.description'), value: fields.description },
    { key: 'notes', label: t('areas.library.fieldLabels.notes'), value: fields.notes },
  ].filter((fact) => Boolean(fact.value));
  const copies = entry.copies ?? [];

  const copyName = (copy: CatalogCopy) => {
    const kind = copyKind(copy);
    const type = kind === 'pdf' ? 'PDF' : t(kind === 'extracted'
      ? 'areas.library.extractedImages' : kind === 'iiif_manifest'
        ? 'areas.library.libraryImages' : `areas.library.versionKindLabels.${kind}`);
    const alike = copies.filter((other) => copyKind(other) === kind);
    return alike.length > 1
      ? [`${type} ${alike.indexOf(copy) + 1}`, givenName(copy), copy.providerKey && providerLabel(copy.providerKey)].filter(Boolean).join(' · ')
      : type;
  };
  const copyFacts = (copy: CatalogCopy) => {
    const isLocal = copy.hasDocument || copy.localPages > 0;
    const onComputer = copy.hasDocument || (copy.pages !== null && copy.localPages >= copy.pages)
      ? t('areas.library.details.onComputer')
      : t('areas.library.details.pagesOnComputer', { count: copy.localPages });
    return [
      copy.pages !== null && t('areas.library.pageCountShort', { count: copy.pages }),
      isLocal ? onComputer : t(isImportUrl(copy.sourceUrl) ? 'areas.library.details.notOnComputer' : 'areas.library.availabilityRemoteShort'),
      copy.bytes > 0 && humanSize(copy.bytes),
    ].filter(Boolean).join(' · ');
  };

  return (
    <div className="space-y-4 text-sm">
      <Section icon={LibraryBig} label={t('areas.library.details.book')}>
        {facts.length > 0 ? (
          <dl className="space-y-1.5">
            {facts.map((fact) => (
              <div key={fact.key}>
                <dt className="caption-label">{fact.label}</dt>
                <dd className="whitespace-pre-line text-editorial-ink [overflow-wrap:anywhere]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-xs text-editorial-muted">{t('areas.library.details.noFacts')}</p>
        )}
      </Section>
      <LinkedWorkSection sourceId={entry.source.id} />
      {copies.length > 0 && (
        <Section icon={Files} label={t('areas.library.details.copies')}>
          <ul className="space-y-1">
            {copies.map((copy) => (
              <li key={copy.id}>
                <span className="block text-editorial-ink [overflow-wrap:anywhere]">{copyName(copy)}</span>
                <span className="block text-xs text-editorial-muted">{copyFacts(copy)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
