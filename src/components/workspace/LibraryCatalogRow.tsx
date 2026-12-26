import { useId, type DragEvent, type MouseEvent } from 'react';
import { BookOpenText, Check, ChevronRight, FilePen, Link2, Tags } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { EASE_EDITORIAL, MOTION_DURATION } from '../layout/motion';
import { CompletionBar, IconButton, LinkChip, Tooltip } from '../ui';
import { CATALOG_CARD_CLASSNAME, ROW_REVEAL_CLASSNAME } from '../ui/catalogStyles';
import { CachedThumbnail } from '../common/CachedThumbnail';
import { WorkIdentity } from '../common/WorkIdentity';
import { LibraryCatalogDetails } from './LibraryCatalogDetails';
import { SourceActionBar } from './SourceActionBar';
import { useSourceActions } from './useSourceActions';
import { ListPicker } from './ListPicker';
import type { LibraryCatalogEntry, SourceCollection, Workspace } from '../../types';

/** Come si sceglie una riga: da sola, aggiungendola o togliendola, oppure fino a lei. */
export type RowPick = 'only' | 'toggle' | 'range';

/** Quanti collegamenti si vedono su una copertina prima del «+N». */
const GRID_CHIPS = 2;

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
  detailsOpen: boolean;
  onToggleDetails: () => void;
  /** Da che parte della copertina si aprono i dettagli. */
  detailsSide?: 'left' | 'right';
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
 *
 * «Dettagli» si apre a destra: una copertina prende due posti e tiene la sua
 * altezza (sul bordo destro si apre a sinistra), una riga dell'elenco li mostra
 * nella metà destra.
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
  detailsOpen,
  onToggleDetails,
  detailsSide = 'right',
}: LibraryCatalogRowProps) {
  const { t } = useTranslation();
  const actions = useSourceActions(entry, { onRemove, onSetArchived, onRefresh });
  const { summary } = actions;
  const detailsId = useId();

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

  const identity = (
    <WorkIdentity
      work={{
        title: entry.source.title,
        creator: entry.fields.creator,
        date: entry.fields.date,
        place: entry.fields.origin_place,
        publisher: entry.fields.publisher,
      }}
      details={(
        <>
          <span className="min-w-0 truncate">
            {[
              entry.providerKey && providerLabel(entry.providerKey),
              entry.expectedPages !== null && t('areas.library.pageCountShort', { count: entry.expectedPages }),
              entry.stage !== 'none' && t(`areas.library.stage.${entry.stage}`),
            ].filter(Boolean).join(' · ')}
          </span>
          {entry.localPages > 0 && (
            <CompletionBar ratio={progress ?? 1} label={progressLabel}
              ariaLabel={t('areas.library.filters.facet.availability')} complete={summary.availability === 'complete'} />
          )}
        </>
      )}
    />
  );
  const detailsToggle = (
    <button
      type="button"
      aria-expanded={detailsOpen}
      aria-controls={detailsOpen ? detailsId : undefined}
      onClick={onToggleDetails}
      className="flex shrink-0 items-center gap-1 rounded-sm py-0.5 text-xs text-editorial-muted hover:text-editorial-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent"
    >
      {t('areas.library.catalogDetails')}
      <ChevronRight size={13} aria-hidden="true" className={`transition-transform motion-reduce:transition-none ${detailsOpen === (detailsSide === 'right') ? 'rotate-180' : ''}`} />
    </button>
  );
  const selectButton = (
    <IconButton
      size="xs"
      tone={selected ? 'accent' : 'default'}
      ariaPressed={selected}
      title={selected ? t('areas.library.selection.deselect') : t('areas.library.selection.select')}
      onClick={() => onPick('toggle')}
      className={`${isGrid ? 'bg-surface-panel' : 'mt-4'} ${selected || selecting ? '' : revealed}`}
    >
      <Check size={12} />
    </IconButton>
  );
  const links = (
    <div className={`${isGrid ? 'flex-nowrap' : 'flex-wrap'} flex min-w-0 items-center gap-1`}>
      {/* Nella griglia i collegamenti stanno su una riga sola: le schede
          devono essere tutte uguali, e a stringersi è il titolo. */}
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
  );
  const cover = (
    <span className={`flex shrink-0 items-center justify-center rounded bg-editorial-textbox ${isGrid ? 'h-40 w-full p-3' : 'h-20 w-16'}`}>
      <CachedThumbnail
        url={entry.thumbnailUrl}
        versionId={entry.importedPdf?.imageVersionId ?? entry.versionId}
        providerKey={entry.providerKey}
        className="h-full w-full object-contain"
        fallback={<BookOpenText size={16} className="text-editorial-muted" aria-hidden="true" />}
      />
    </span>
  );
  const tone = `${selected ? 'border-editorial-accent bg-editorial-accent/5' : 'border-editorial-border'}${actions.archived ? ' opacity-60' : ''}`;
  const openClassName = 'min-w-0 gap-3 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent';

  if (isGrid) {
    const onLeft = detailsSide === 'left';
    return (
      <article draggable onDragStart={onDragStart}
        className={`group/row relative flex min-w-0 flex-col gap-4 ${onLeft ? '@[33rem]:flex-row-reverse' : '@[33rem]:flex-row'} ${CATALOG_CARD_CLASSNAME} ${tone}`}>
        <div className={`relative flex min-w-0 flex-col gap-2 ${detailsOpen ? '@[33rem]:w-[calc(50%-1.3125rem)] @[33rem]:shrink-0' : 'w-full'}`}>
          <div className="absolute left-1 top-1 z-[1]">{selectButton}</div>
          <div className="absolute right-1 top-1 z-[1] rounded-full bg-surface-panel">
            <SourceActionBar entry={entry} actions={actions} />
          </div>
          <button type="button" onClick={open} className={`flex w-full flex-col ${openClassName}`}>
            {cover}
            {identity}
          </button>
          <div className="mt-auto flex items-center gap-2">
            <div className="min-w-0 flex-1">{links}</div>
            {detailsToggle}
          </div>
        </div>
        {/* Il riquadro prende l'altezza della scheda e scorre dentro di sé: le
            schede della fila restano tutte uguali. */}
        {detailsOpen && (
          <div id={detailsId} className={`relative min-w-0 border-t border-rule pt-3 @[33rem]:flex-1 @[33rem]:border-t-0 @[33rem]:pt-0 ${onLeft ? '@[33rem]:border-r' : '@[33rem]:border-l'}`}>
            <div className={`overflow-y-auto custom-scrollbar @[33rem]:absolute @[33rem]:inset-0 ${onLeft ? '@[33rem]:pl-1 @[33rem]:pr-4' : '@[33rem]:pl-4 @[33rem]:pr-1'}`}>
              <LibraryCatalogDetails entry={entry} providerLabel={providerLabel} />
            </div>
          </div>
        )}
      </article>
    );
  }

  return (
    <article draggable onDragStart={onDragStart}
      className={`group/row grid grid-cols-1 items-start gap-3 rounded-md border px-3 py-4 ${detailsOpen ? '@2xl:grid-cols-2' : '@2xl:grid-cols-[minmax(0,1fr)_auto]'} ${tone}`}>
      <div className="flex min-w-0 items-start gap-2">
        {selectButton}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <button type="button" onClick={open} className={`flex w-full items-start ${openClassName}`}>
            {cover}
            <span className="min-w-0 flex-1">{identity}</span>
          </button>
          <div className="ml-[4.75rem]">{links}</div>
        </div>
      </div>
      <div className="flex min-w-0 flex-col items-end gap-3">
        <div className={actions.activityJob ? '' : revealed}>
          <SourceActionBar entry={entry} actions={actions} variant="inline" leading={transcriptionButton} />
        </div>
        {detailsToggle}
        <AnimatePresence initial={false}>
          {detailsOpen && (
            <motion.div key="details" id={detailsId} className="w-full overflow-hidden"
              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ duration: MOTION_DURATION, ease: EASE_EDITORIAL }}>
              <div className="border-l border-rule pl-4">
                <LibraryCatalogDetails entry={entry} providerLabel={providerLabel} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </article>
  );
}
