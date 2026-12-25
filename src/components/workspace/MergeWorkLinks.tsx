import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { History, NotebookText } from 'lucide-react';
import { relatedWork, workFields } from '../../services/libraryComparison';
import { useUiStore } from '../../stores/uiStore';
import { transcriptionsLocation } from '../../navigation/appLocation';
import { SOURCE_FIELDS } from '../../types';
import { InspectorSection } from './InspectorSection';

export function MergeWorkLinks({ sourceId }: { sourceId: string }) {
  const { t } = useTranslation();
  const navigate = useUiStore((s) => s.navigate);
  const [links, setLinks] = useState<Awaited<ReturnType<typeof relatedWork>>>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    relatedWork(sourceId)
      .then((data) => {
        if (active) setLinks(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [sourceId]);
  if (failed) return <p role="status">{t('merge.readFailed')}</p>;
  if (!links) return null;
  return (
    <>
      {links.documents.length > 0 && (
        <InspectorSection label={t('merge.transcriptions')} icon={NotebookText}>
          {links.documents.map((d) => (
            <button
              key={d.id}
              type="button"
              className="block text-left underline"
              onClick={() => navigate(transcriptionsLocation({ documentId: d.id }))}
            >
              {d.title} · {d.version}
            </button>
          ))}
        </InspectorSection>
      )}
      {links.originals.length > 0 && (
        <InspectorSection label={t('merge.history')} icon={History} initiallyOpen={false}>
          {links.originals.map((w, i) => (
            <details key={i}>
              <summary>
                {w.source.title} · {w.source.external_ref}
              </summary>
              <dl>
                {SOURCE_FIELDS.filter((field) => workFields(w).effective[field]).map((field) => (
                  <div key={field}>
                    <dt className="font-semibold">{t('areas.library.fieldLabels.' + field)}</dt>
                    <dd>
                      {workFields(w).effective[field]}
                      {w.corrections.some((c) => c.field === field) && (
                        <small>
                          {' '}
                          · {t('merge.original')} · {workFields(w).original[field] || '—'}
                        </small>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
        </InspectorSection>
      )}
    </>
  );
}
