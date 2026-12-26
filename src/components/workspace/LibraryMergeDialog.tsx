import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { BookOpen, ClipboardList, Files, GitMerge, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Dialog, DialogCancelButton, DialogConfirmButton, IconButton, Select, Spinner } from '../ui';
import { InspectorSection } from './InspectorSection';
import {
  confirmMerge,
  evidence,
  judgment,
  mergeFields,
  normalize,
  readWorkPair,
  recommendedBase,
  workFields,
  type Choices,
  type ComparedWork,
  type WorkPair,
} from '../../services/libraryComparison';
import { useJobsStore } from '../../stores/jobsStore';
import { errorMessage } from '../../utils/logger';

export function LibraryMergeDialog({
  ids,
  onClose,
  onMerged,
}: {
  ids: [string, string];
  onClose: () => void;
  onMerged: (id: string) => void;
}) {
  const { t } = useTranslation();
  const [pair, setPair] = useState<WorkPair | null>(null);
  const [base, setBase] = useState('');
  const [choices, setChoices] = useState<Choices>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const pending = useRef(false);
  const [requestId] = useState(() => crypto.randomUUID());
  const readError = useEffectEvent(() => setMessage(t('merge.readFailed')));
  useEffect(() => {
    let active = true;
    readWorkPair(ids)
      .then((next) => {
        if (!active) return;
        setPair(next);
        setBase(recommendedBase(next));
        setChoices({});
      })
      .catch(() => {
        if (active) readError();
      });
    return () => {
      active = false;
    };
  }, [ids, attempt]);
  const result = pair ? mergeFields(pair, base, choices) : null;
  const unresolved =
    pair?.some((w, i) =>
      w.corrections.some(
        (c) =>
          !choices[c.field] &&
          pair[1 - i].corrections.some((o) => o.field === c.field && o.value !== c.value),
      ),
    ) ?? false;
  const choose = (field: keyof Choices, id: string) => setChoices((current) => ({ ...current, [field]: id }));
  const stateLabel = (a: string | null, b: string | null) =>
    t('merge.' + (!a || !b ? 'missing' : normalize(a) === normalize(b) ? 'same' : 'diff'));
  const save = async () => {
    if (!pair || pending.current || unresolved) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      const id = await confirmMerge(pair, base, choices, requestId);
      onMerged(id);
    } catch (error) {
      const reason = errorMessage(error);
      if (reason.includes('merge_changed')) {
        setPair(null);
        setMessage(t('merge.changed'));
        setAttempt((n) => n + 1);
      } else if (reason.includes('merge_job:')) {
        const id = reason.split('merge_job:')[1];
        const job = useJobsStore.getState().jobs.find((item) => item.id === id);
        const description = job
          ? [t('jobs.type.' + job.jobType, { defaultValue: job.jobType }), job.message].filter(Boolean).join(' · ')
          : id;
        setMessage(t('merge.job', { job: description }));
      } else {
        setMessage(t('merge.failed'));
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const names = (w: ComparedWork) => workFields(w).effective;
  const caption = (w: ComparedWork) =>
    [
      w === pair?.[0] ? 'A' : 'B',
      names(w).creator,
      names(w).date,
      w.versions.find((v) => v.is_primary)?.version_kind === 'pdf' ? 'PDF' : t('areas.library.libraryImages'),
    ]
      .filter(Boolean)
      .join(' · ');
  return (
    <Dialog
      open
      title={t('merge.title')}
      closeLabel={t('common.close')}
      closeDisabled={busy}
      onOpenChange={(open) => {
        if (!open && !pending.current) onClose();
      }}
      widthClassName="max-w-6xl"
      footer={
        <div className="flex justify-end gap-3">
          <DialogCancelButton disabled={busy} onClick={onClose}>
            {t('merge.keep')}
          </DialogCancelButton>
          <DialogConfirmButton disabled={!pair || busy || unresolved} onClick={() => void save()}>
            {t('merge.confirm')}
          </DialogConfirmButton>
        </div>
      }
    >
      {unresolved && <p role="status">{t('merge.chooseConflicts')}</p>}
      {message && (
        <p role="alert" className="mb-3 text-editorial-warning">
          {message}
        </p>
      )}
      {!pair && (
        <div role="status">
          {message ? (
            <IconButton
              size="sm"
              title={t('common.retry')}
              onClick={() => {
                setMessage('');
                setAttempt((n) => n + 1);
              }}
            >
              <RefreshCw size={13} />
            </IconButton>
          ) : (
            <Spinner size={14} label={t('merge.loading')} className="flex items-center gap-2 text-sm text-editorial-muted" />
          )}
        </div>
      )}
      {pair && result && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            {pair.map((w) => (
              <div key={w.source.id}>
                <strong>{caption(w)}</strong>
                <p className="font-display text-lg italic">{names(w).title}</p>
              </div>
            ))}
          </div>
          <section className="border-l-2 border-editorial-accent pl-4">
            <h3 className="font-semibold">{t('merge.judgments.' + judgment(pair))}</h3>
            <p>{t('merge.reasons.' + judgment(pair))}</p>
          </section>
          <InspectorSection icon={ClipboardList} label={t('merge.evidence')}>
            {(['scan', 'edition', 'shelf', 'failed'] as const).map((kind) => {
              const [left, right] = pair.map((w) => evidence(w).filter((f) => f.kind === kind));
              if (!left.length && !right.length && kind === 'failed') return null;
              const overlap = left.some((x) => right.some((y) => y.key === x.key));
              return (
                <div key={kind} className="border-t border-rule py-2">
                  <strong>{t('merge.fact.' + kind)}</strong> ·{' '}
                  {t(
                    'merge.' +
                      (kind === 'failed'
                        ? 'readFailed'
                        : !left.length || !right.length
                          ? 'missing'
                          : overlap
                            ? 'same'
                            : 'diff'),
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    {[left, right].map((facts, index) => (
                      <div key={index} className="min-w-0">
                        {facts.length === 0
                          ? '—'
                          : facts.map((f, i) => (
                              <p key={i} className="break-all text-sm">
                                {f.value} <small>· {t('merge.origin.' + f.origin)}</small>
                              </p>
                            ))}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </InspectorSection>
          <InspectorSection icon={BookOpen} label={t('merge.fields')}>
            <table className="w-full table-fixed text-left text-sm">
              <thead>
                <tr>
                  <th>{t('merge.fields')}</th>
                  {pair.map((w) => (
                    <th key={w.source.id}>{caption(w)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.fields.map(({ field, selected, reason }) => {
                  const values = pair.map((w) => workFields(w));
                  const [a, b] = values.map((v) => v.effective[field]);
                  if (!a && !b) return null;
                  return (
                    <tr key={field} className="border-t border-rule align-top">
                      <th className="py-2 pr-3">
                        {t('areas.library.fieldLabels.' + field)}
                        <small className="block font-normal">
                          {stateLabel(a, b)} · {t('merge.pick.' + reason)}
                        </small>
                      </th>
                      {values.map((v, i) => (
                        <td key={i} className="break-words p-2">
                          <label>
                            {a && b && a !== b && (
                              <input
                                type="radio"
                                className="mr-1 accent-editorial-accent focus-visible:outline-2 focus-visible:outline-editorial-accent"
                                name={field}
                                checked={
                                  selected === pair[i].source.id &&
                                  !(
                                    values.every((val) => val.original[field] !== undefined) &&
                                    !choices[field]
                                  )
                                }
                                onChange={() => choose(field, pair[i].source.id)}
                              />
                            )}{' '}
                            {v.effective[field] ?? '—'}
                          </label>
                          {v.original[field] !== undefined && (
                            <small className="block">
                              {t('merge.original')} · {v.original[field] || '—'}
                            </small>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </InspectorSection>
          <InspectorSection icon={Files} label={t('merge.copies')}>
            <p className="text-sm">{t('merge.pagination')}</p>
            <div className="grid grid-cols-2 gap-4">
              {pair.map((w) => (
                <div key={w.source.id}>
                  {w.versions.map((v) => (
                    <div className="mb-2" key={v.id}>
                      <b>
                        {v.version_kind === 'pdf'
                          ? 'PDF'
                          : t(
                              v.source_url?.startsWith('glossa-import:')
                                ? 'areas.library.extractedImages'
                                : 'areas.library.libraryImages',
                            )}
                      </b>{' '}
                      · {v.label}
                      <div>
                        {t('merge.pages', {
                          pages:
                            v.inventory?.document?.pages ??
                            v.expected_asset_count ??
                            parseCount(v.metadata) ??
                            '—',
                        })}
                      </div>
                      {v.inventory?.sizes.map((s) => (
                        <div key={s.sizeTag + String(s.derived)}>
                          {s.sizeTag} · {t('areas.library.pageCountShort', { count: s.pages })}
                        </div>
                      ))}
                      {w.documents
                        .filter((d) => d.source_version_id === v.id)
                        .map((d) => (
                          <div key={d.id}>{d.title}</div>
                        ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </InspectorSection>
          <InspectorSection icon={GitMerge} label={t('merge.preview')}>
            <Select
              value={base}
              onChange={setBase}
              options={pair.map((w) => ({ value: w.source.id, label: caption(w) }))}
              ariaLabel={t('merge.base')}
            />
            <p className="text-sm">
              {t(base === recommendedBase(pair) ? 'merge.baseReason' : 'merge.pick.chosen')}
            </p>
            {pair[0].source.status !== pair[1].source.status && (
              <Select
                ariaLabel={t('merge.status')}
                value={choices.status ?? base}
                onChange={(id) => choose('status', id)}
                options={pair.map((w) => ({ value: w.source.id, label: t('merge.' + w.source.status) }))}
              />
            )}
            <p className="font-display text-xl italic">
              {result.fields.find((f) => f.field === 'title')?.value}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
              {result.fields
                .filter((f) => f.value && f.field !== 'title')
                .map((f) => (
                  <div key={f.field} className="contents">
                    <dt>{t('areas.library.fieldLabels.' + f.field)}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
            </dl>
            <p>
              {t('merge.summary', {
                copies: pair.flatMap((w) => w.versions).length,
                works: pair.flatMap((w) => w.documents).length,
              })}
            </p>
            <p>
              {[...new Set(pair.flatMap((w) => [...w.collections, ...w.workspaces].map((l) => l.name)))].join(
                ' · ',
              )}
            </p>
          </InspectorSection>
        </div>
      )}
    </Dialog>
  );
}

function parseCount(raw: string | null): number | null {
  try {
    const n: unknown = JSON.parse(raw ?? '{}')?.itemCount;
    return typeof n === 'number' ? n : null;
  } catch {
    return null;
  }
}
