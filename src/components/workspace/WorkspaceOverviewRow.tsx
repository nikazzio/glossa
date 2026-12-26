import { useState, type ReactNode } from 'react';
import { FolderInput, Pencil, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CommandBar, IconButton, RenameField, Select, type RowCommand } from '../ui';
import { ROW_REVEAL_CLASSNAME } from '../ui/catalogStyles';
import type { Workspace } from '../../types';

interface WorkspaceOverviewRowProps {
  icon: ReactNode;
  name: string;
  /** Un dato accanto al nome, dentro il comando che apre. */
  badge?: string;
  /** Un dato in fondo alla riga, prima dei comandi. */
  detail?: string;
  renameLabel: string;
  deleteLabel: string;
  nameMaxLength?: number;
  otherWorkspaces: Workspace[];
  onOpen: () => void;
  onRename: (name: string) => void;
  onMove: (workspaceId: string) => void;
  onDelete: () => void;
}

/**
 * Una traduzione o una trascrizione nella panoramica del workspace: un clic la
 * apre, i comandi sono quelli dei cataloghi (nome, spostamento | eliminazione).
 */
export function WorkspaceOverviewRow({
  icon, name, badge, detail, renameLabel, deleteLabel, nameMaxLength, otherWorkspaces, onOpen, onRename, onMove, onDelete,
}: WorkspaceOverviewRowProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState<'name' | 'workspace' | null>(null);
  const close = () => setEditing(null);

  const commands: RowCommand[][] = [
    [
      { key: 'rename', icon: <Pencil size={14} />, label: renameLabel, onClick: () => setEditing('name') },
      ...(otherWorkspaces.length > 0
        ? [{ key: 'move', icon: <FolderInput size={14} />, label: t('workspace.moveDocument.command'), onClick: () => setEditing('workspace') }]
        : []),
    ],
    [{ key: 'remove', icon: <Trash2 size={14} />, label: deleteLabel, tone: 'danger', onClick: onDelete }],
  ];

  return (
    <div className="group/row flex w-full items-center justify-between gap-4 rounded-md border border-editorial-border bg-surface-elevated px-3 py-2.5 transition-colors hover:bg-surface-hover/50">
      {editing === 'name' ? (
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {icon}
          <RenameField initial={name} label={renameLabel} maxLength={nameMaxLength} onCancel={close}
            onSave={(next) => { close(); onRename(next); }} />
        </div>
      ) : (
        <button type="button" onClick={onOpen}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent">
          {icon}
          <span className="truncate font-display text-base italic text-editorial-ink">{name}</span>
          {badge && <span className="shrink-0 text-caption font-bold uppercase tracking-caption text-editorial-muted">{badge}</span>}
        </button>
      )}
      {editing === 'workspace' ? (
        <span className="flex shrink-0 items-center gap-2">
          <Select
            value=""
            onChange={(workspaceId) => { if (workspaceId) { close(); onMove(workspaceId); } }}
            className="min-w-40"
            ariaLabel={t('workspace.moveDocument.command')}
            options={[
              { value: '', label: t('workspace.moveDocument.pick') },
              ...otherWorkspaces.map((candidate) => ({ value: candidate.id, label: candidate.name })),
            ]}
          />
          <IconButton size="sm" onClick={close} title={t('common.cancel')}><X size={13} /></IconButton>
        </span>
      ) : (
        <span className="flex shrink-0 items-center gap-3">
          {detail && <span className="text-xs text-editorial-muted">{detail}</span>}
          <span className={ROW_REVEAL_CLASSNAME}><CommandBar groups={commands} /></span>
        </span>
      )}
    </div>
  );
}
