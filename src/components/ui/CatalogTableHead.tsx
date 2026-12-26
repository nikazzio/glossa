import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

interface CatalogColumn<Sort extends string> {
  key: string;
  label: string;
  /** L'ordine che la colonna sceglie; senza, l'intestazione non è un comando. */
  sort?: Sort;
}

/**
 * L'intestazione di un catalogo a tabella: ferma in cima mentre si scorre, con
 * la freccia sulla colonna che ordina. Un secondo clic inverte l'ordine.
 */
export function CatalogTableHead<Sort extends string>({
  columns, sort, reversed, descending = [], grouped, onSort, leadingLabel, commandsLabel,
}: {
  columns: CatalogColumn<Sort>[];
  sort: Sort;
  reversed: boolean;
  /** Gli ordini che partono dal valore più alto. */
  descending?: readonly Sort[];
  /** Con i gruppi l'intestazione si ferma sotto il titolo del gruppo. */
  grouped: boolean;
  onSort: (sort: Sort) => void;
  /** Nome della prima colonna senza titolo (la casella di scelta), se c'è. */
  leadingLabel?: string;
  commandsLabel: string;
}) {
  return (
    <thead className={`sticky z-[1] bg-surface-elevated ${grouped ? 'top-10' : 'top-0'}`}>
      <tr className="border-b border-editorial-border text-left">
        {leadingLabel && <th className="w-8" aria-label={leadingLabel} />}
        {columns.map(({ key, label, sort: sortKey }) => {
          const active = sortKey !== undefined && sortKey === sort;
          const falling = active && descending.includes(sortKey) !== reversed;
          const Icon = !active ? ArrowUpDown : falling ? ArrowDown : ArrowUp;
          return (
            <th key={key} scope="col" aria-sort={active ? (falling ? 'descending' : 'ascending') : undefined}
              className="py-2 pr-3 text-xs font-semibold uppercase tracking-caption text-editorial-muted">
              {sortKey ? (
                <button type="button" onClick={() => onSort(sortKey)}
                  className={`uppercase tracking-caption focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent ${active ? 'text-editorial-accent' : 'hover:text-editorial-ink'}`}>
                  {label} <Icon aria-hidden="true" size={12} className="inline" />
                </button>
              ) : label}
            </th>
          );
        })}
        <th className="w-10" aria-label={commandsLabel} />
      </tr>
    </thead>
  );
}
