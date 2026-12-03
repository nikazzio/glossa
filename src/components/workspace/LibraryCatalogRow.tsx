import type { DragEvent, MouseEvent } from 'react';
import { BookOpenText, Check, FilePen, Files, Link2, Tags } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CompletionBar, IconButton, LinkChip, Tooltip } from '../ui';
import { ROW_REVEAL_CLASSNAME } from '../ui/catalogStyles';
import { CachedThumbnail } from '../common/CachedThumbnail';
import { imprint } from '../common/WorkIdentity';
import { InspectorSection } from './InspectorSection';
import { SourceActionBar } from './SourceActionBar';
import { useSourceActions } from './useSourceActions';
import { ListPicker } from './ListPicker';
import { humanSize } from '../../utils';
import type { CatalogCopy, LibraryCatalogEntry, SourceCollection, Workspace } from '../../types';
import { isImportUrl } from '../../services/pdfImportService';

/** Come si sceglie una riga: da sola, aggiungendola o togliendola, oppure fino a lei. */
export type RowPick = 'only' | 'toggle' | 'range';

/** Quanti collegamenti si vedono su una copertina prima del «+N». */
const GRID_CHIPS = 2;

function copyKind(copy: CatalogCopy) {
  if (copy.versionKind !== 'iiif_manifest') return copy.versionKind;
  return isImportUrl(copy.sourceUrl) ? 'extracted' : 'iiif_manifest';
}

/** Il tipo dei dati trascinati da una riga: gli identificativi delle opere. */
export const DRAGGED_SOURCES = 'application/x-glossa-sources';

interface LibraryCatalogRowProps {
  entry: LibraryCatalogEntry;
  view: 'list' | 'grid';
  providerLabel: (key: string) => string;
  selected: boolean;
  /** Almeno una riga è scelta: la casella di scelta resta visibile su tutte. */
  selecting: boolean;
  onPick: (pick: RowPick) => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onOpen: () => void;
  onRemove: () => Promise<void>;
  onSetArchived: (archived: boolean) => Promise<void>;
  onRefresh: () => void;
  workspaces: Workspace[];
  onToggleLink: (workspaceId: string, linked: boolean) => void;
  collections: SourceCollection[];
  onSetCollection: (collectionId: string, member: boolean) => void;
  onCreateTranscription: () => void;
}

/**
 * Una riga del catalogo: l'opera, i suoi collegamenti e lo stato. In basso a
 * sinistra si collega a workspace e raccolte; in alto a destra, sulla prima
 * riga, i comandi dell'opera in tre gruppi (trascrizione | immagini |
 * archivio). Compaiono al passaggio del puntatore o quando la riga ha il
 * fuoco: su trenta righe, centinaia di icone sempre accese erano rumore.
 *
 * Un click apre l'opera; con Ctrl (⌘ sul Mac) la aggiunge alla scelta, con
 * Maiuscolo sceglie fino a lei. La riga si trascina su una raccolta.
 */
export function LibraryCatalogRow({
  entry,
  view,
  providerLabel,
  selected,
  selecting,
  onPick,
  onDragStart,
  onOpen,
  onRemove,
  onSetArchived,
  onRefresh,
  workspaces,
  onToggleLink,
  collections,
  onSetCollection,
  onCreateTranscription,
}: LibraryCatalogRowProps) {
  const { t } = useTranslation();
  const actions = useSourceActions(entry, { onRemove, onSetArchived, onRefresh });
  const { summary } = actions;

  const linkedWorkspaceIds = new Set(entry.workspaces.map((link) => link.workspaceId));
  const linkedCollectionIds = new Set(entry.collections.map((collection) => collection.id));

  // La barra c'è solo quando qualcosa è sul computer: su un libro tutto online
  // sarebbe una barra vuota su ogni riga, cioè rumore.
  const total = summary.expectedPages > 0 ? summary.expectedPages : entry.expectedPages ?? 0;
  const done = Math.min(summary.presentPages, total > 0 ? total : summary.presentPages);
  const progress = total > 0 ? Math.min(1, done / total) : null;
  const progressLabel = summary.availability === 'complete' ? '100%' : progress !== null ? `${done}/${total}` : String(done);

  const open = (event: MouseEvent) => {
    if (event.shiftKey) onPick('range');
    else if (event.ctrlKey || event.metaKey) onPick('toggle');
    else onOpen();
  };
  const isGrid = view === 'grid';
  const chips = [
    ...entry.workspaces.map((link) => ({
      key: `w:${link.workspaceId}`,
      label: link.workspaceName,
      hint: t('areas.library.unlinkFromWorkspace'),
      remove: () => onToggleLink(link.workspaceId, false),
    })),
    ...entry.collections.map((collection) => ({
      key: `c:${collection.id}`,
      label: collection.name,
      hint: t('areas.library.removeFromCollection', { name: collection.name }),
      remove: () => onSetCollection(collection.id, false),
    })),
  ];
  // Nelle copertine ne stanno pochi: gli altri si contano, e si leggono al
  // passaggio del puntatore. Tagliarli e basta lasciava comandi invisibili
  // raggiungibili col tabulatore.
  const visibleChips = isGrid ? chips.slice(0, GRID_CHIPS) : chips;
  const hiddenChips = isGrid ? chips.slice(GRID_CHIPS) : [];
  const shownChips = visibleChips.map((chip) => (
    <LinkChip key={chip.key} label={chip.label} hint={chip.hint} onClick={chip.remove} />
  ));
  const transcriptionButton = (
    <IconButton size="xs" title={t('transcription.createFromSource')} onClick={onCreateTranscription}>
      <FilePen size={12} />
    </IconButton>
  );
  const revealed = ROW_REVEAL_CLASSNAME;

  return (
    <article
      draggable
      onDragStart={onDragStart}
      className={`group/row ${
        view === 'grid'
          ? 'relative flex w-full max-w-[21rem] flex-col gap-3 rounded-lg border p-3'
          : 'grid grid-cols-1 items-start gap-3 rounded-md border px-3 py-4 @2xl:grid-cols-[minmax(0,1fr)_auto]'
      } ${selected ? 'border-editorial-accent bg-editorial-accent/5' : 'border-editorial-border'}${actions.archived ? ' opacity-60' : ''}`}
    >
      <div className={isGrid ? 'flex min-w-0 flex-col gap-2' : 'flex min-w-0 flex-1 items-start gap-2'}>
        <IconButton
          size="xs"
          tone={selected ? 'accent' : 'default'}
          ariaPressed={selected}
          title={selected ? t('areas.library.selection.deselect') : t('areas.library.selection.select')}
          onClick={() => onPick('toggle')}
          className={`${isGrid ? 'absolute left-4 top-4 z-[1] bg-surface-panel' : 'mt-4'} ${selected || selecting ? '' : revealed}`}
        >
          <Check size={12} />
        </IconButton>
        <div className="flex min-w-0 flex-1 flex-col">
          <button
            type="button"
            onClick={open}
            className={`flex w-full min-w-0 gap-3 rounded text-left focus-visible:ring-2 focus-visible:ring-editorial-accent ${isGrid ? 'flex-col' : 'items-start'}`}
          >
            <span className={`flex shrink-0 items-center justify-center rounded bg-editorial-textbox ${isGrid ? 'h-40 w-full p-3' : 'h-20 w-16'}`}>
              <CachedThumbnail
                url={entry.thumbnailUrl}
                versionId={entry.importedPdf?.imageVersionId ?? entry.versionId}
                providerKey={entry.providerKey}
                className="h-full w-full object-contain"
                fallback={<BookOpenText size={16} className="text-editorial-muted" aria-hidden="true" />}
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2 text-base text-editorial-ink">
                <strong className="min-w-0 truncate" title={entry.fields.creator ?? undefined}>{entry.fields.creator}</strong>
                <span className="shrink-0 tabular-nums">{entry.fields.date}</span>
              </span>
              <Tooltip label={entry.source.title} variant="panel">
                <span className="line-clamp-2 font-display text-lg italic leading-snug text-editorial-ink">{entry.source.title}</span>
              </Tooltip>
              <span className="block text-sm text-editorial-muted">{[imprint(entry.fields.origin_place, entry.fields.publisher), entry.providerKey && providerLabel(entry.providerKey)].filter(Boolean).join(' · ')}</span>
            </span>
          </button>

          {/* Nella griglia i collegamenti stanno su una riga sola: le schede
              devono essere tutte uguali, e a stringersi è il titolo. */}
          <div className={`${isGrid ? 'flex-nowrap' : 'ml-[3.75rem] flex-wrap'} mt-1.5 flex min-w-0 items-center gap-1`}>
            <span className={isGrid ? 'flex min-w-0 flex-1 items-center gap-1 overflow-hidden' : 'contents'}>
              {shownChips}
              {hiddenChips.length > 0 && (
                <Tooltip label={hiddenChips.map((chip) => chip.label).join(' · ')}>
                  <span className="shrink-0 text-xs tabular-nums text-editorial-muted">+{hiddenChips.length}</span>
                </Tooltip>
              )}
            </span>
            <span className={`flex shrink-0 items-center gap-1 ${revealed}`}>
              <ListPicker icon={<Link2 size={12} />} title={t('areas.library.linkToWorkspace')}
                items={workspaces.filter((workspace) => !linkedWorkspaceIds.has(workspace.id))
                  .map((workspace) => ({ id: workspace.id, label: workspace.name }))}
                onPick={(workspaceId) => onToggleLink(workspaceId, true)} />
              <ListPicker icon={<Tags size={12} />} title={t('areas.library.addToCollection')}
                items={collections.filter((collection) => !linkedCollectionIds.has(collection.id))
                  .map((collection) => ({ id: collection.id, label: collection.name }))}
                onPick={(collectionId) => onSetCollection(collectionId, true)} />
              {isGrid && transcriptionButton}
            </span>
          </div>
        </div>
      </div>

      <div className={isGrid
        ? 'absolute right-4 top-4 z-[1] rounded bg-surface-panel'
        : `min-w-0 @2xl:col-start-2 @2xl:row-start-1 ${actions.activityJob ? '' : revealed}`}>
        {isGrid
          ? <SourceActionBar entry={entry} actions={actions} />
          : <SourceActionBar entry={entry} actions={actions} variant="inline" leading={transcriptionButton} />}
      </div>
      {(Boolean(entry.copies?.length || entry.sizes.length || entry.localPages) ||
        entry.expectedPages != null || entry.stage !== 'none') && (
        <div className={isGrid ? 'min-w-0' : 'col-span-full min-w-0'}>
          <InspectorSection label={t('areas.library.catalogDetails')} icon={Files} initiallyOpen={false}>
            {entry.stage !== 'none' && <p className="text-sm">{t(`areas.library.stage.${entry.stage}`)}</p>}
            {entry.localPages > 0 && (
              <div className="flex items-center gap-2 text-sm text-editorial-muted">
                <span>{t('areas.library.filters.facet.availability')}</span>
                <CompletionBar ratio={progress ?? 1} label={progressLabel}
                  ariaLabel={t('areas.library.filters.facet.availability')} complete={summary.availability === 'complete'} />
              </div>
            )}
            {entry.copies?.length ? (
              <ul className={isGrid ? 'space-y-2' : 'grid gap-3 @2xl:grid-cols-2 @4xl:grid-cols-3'}>
                {entry.copies.map((copy) => {
                  const kind = copyKind(copy);
                  const importedPdf = kind === 'pdf' && isImportUrl(copy.sourceUrl);
                  const sameKind = entry.copies?.filter((other) => copyKind(other) === kind) ?? [];
                  const type = kind === 'pdf' ? 'PDF' : t(kind === 'extracted'
                    ? 'areas.library.extractedImages' : kind === 'iiif_manifest'
                      ? 'areas.library.libraryImages' : `areas.library.versionKindLabels.${kind}`);
                  const namedLabel = copy.declaredLabel ?? copy.label;
                  const label = namedLabel !== copy.id && !/^(?:primary|document|PDF)(?: \(\d+\))?$/i.test(namedLabel)
                    ? namedLabel : null;
                  const heading = sameKind.length > 1
                    ? [`${type} ${sameKind.indexOf(copy) + 1}`, label, copy.providerKey && providerLabel(copy.providerKey)].filter(Boolean).join(' · ')
                    : type;
                  return (
                    <li key={copy.id} className="min-w-0 border-l border-rule pl-3 text-sm">
                      <p className="font-medium text-editorial-ink [overflow-wrap:anywhere]">{heading}</p>
                      <p className="flex flex-wrap gap-x-3 text-editorial-muted">
                        {copy.pages !== null && <span>{t('areas.library.pageCountShort', { count: copy.pages })}</span>}
                        {importedPdf && <span>{t(copy.hasDocument ? 'areas.library.pdfOnComputer' : 'areas.library.pdfNotOnComputer')}</span>}
                        {copy.bytes > 0 && <span>{humanSize(copy.bytes)}</span>}
                        {!importedPdf && copy.bytes === 0 && <span>{t('areas.library.availabilityRemoteShort')}</span>}
                      </p>
                      {copy.sizes.length > 0 && (
                        <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 text-editorial-muted">
                          {copy.sizes.map((size) => (
                            <div key={size.sizeTag + size.derived} className="contents">
                              <dt className="break-words">{size.sizeTag}</dt>
                              <dd>{t('areas.library.pageCountShort', { count: size.pages })}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-wrap gap-x-4 text-sm text-editorial-muted">
                {entry.expectedPages != null && <span>{t('areas.library.pageCountShort', { count: entry.expectedPages })}</span>}
                {entry.sizes.length > 0 && <span>{t('areas.library.sizesShort', { sizes: entry.sizes.map(s => s.sizeTag).join('+') })}</span>}
              </div>
            )}
          </InspectorSection>
        </div>
      )}
    </article>
  );
}
