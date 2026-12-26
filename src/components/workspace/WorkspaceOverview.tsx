import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  FilePen,
  LibraryBig,
  Link2,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useProjectStore } from '../../stores/projectStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import { useLibraryStore } from '../../stores/libraryStore';
import { useUiStore } from '../../stores/uiStore';
import { IconButton, SectionLabel } from '../ui';
import { CreateProjectDialog } from '../projects/CreateProjectDialog';
import { CreateTranscriptionDialog } from '../transcription/CreateTranscriptionDialog';
import { WorkspaceSettingsModal } from './WorkspaceSettingsModal';
import { WorkspaceDisposalDialog } from './WorkspaceDisposalDialog';
import { WorkspaceIcon } from './WorkspaceIdentity';
import { WorkspaceOverviewRow } from './WorkspaceOverviewRow';
import {
  archiveWorkspace,
  moveDocumentToWorkspace,
  type WorkspaceDisposal,
} from '../../services/workspaceService';
import {
  DOCUMENT_TITLE_MAX,
  listDocuments,
  renameDocument,
  setDocumentStatus,
  type TranscriptionDocument,
} from '../../services/transcriptionService';
import { renameProject, type Project } from '../../services/projectService';
import { confirm } from '../../stores/confirmStore';
import { errorMessage } from '../../utils/logger';
import { transcriptionsLocation } from '../../navigation/appLocation';
import {
  linkedGlossaries,
  linkedSources,
  unlinkItem,
  type LinkedItem,
} from '../../services/workspaceItemsService';

/**
 * Pagina del workspace attivo: identità, azioni e contenuto (oggi i progetti
 * di traduzione; con la 2.0 anche testi e trascrizioni). Raggiunta cliccando
 * il workspace nel rail o nella Dashboard.
 */
export function WorkspaceOverview() {
  const { t, i18n } = useTranslation();
  // `t` cambia identità a ogni render: dentro le dipendenze rilancerebbe la
  // lettura all'infinito.
  const tRef = useRef(t);
  tRef.current = t;
  const { activeWorkspace, workspaces, removeWorkspace, loadWorkspaces } = useWorkspaceStore();
  const { projects, loadProjects, openProject, removeProject } = useProjectStore();
  const setShowLibraryPanel = useLibraryStore((s) => s.setShowLibraryPanel);
  const navigate = useUiStore((s) => s.navigate);

  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateTranscription, setShowCreateTranscription] = useState(false);
  const [showWorkspaceSettings, setShowWorkspaceSettings] = useState(false);
  const [showDisposal, setShowDisposal] = useState(false);
  const [transcriptionDocs, setTranscriptionDocs] = useState<TranscriptionDocument[]>([]);

  /** Quello che è **collegato** qui: sta anche altrove, e si toglie da qui. */
  const [books, setBooks] = useState<LinkedItem[]>([]);
  const [dictionaries, setDictionaries] = useState<LinkedItem[]>([]);

  const loadLinked = useCallback(async () => {
    if (!activeWorkspace) {
      setBooks([]);
      setDictionaries([]);
      return;
    }
    try {
      const [sources, glossaries] = await Promise.all([
        linkedSources(activeWorkspace.id),
        linkedGlossaries(activeWorkspace.id),
      ]);
      setBooks(sources);
      setDictionaries(glossaries);
    } catch (error: unknown) {
      // Senza questo, un errore di lettura lasciava la pagina a mostrare
      // l'elenco di prima, che è la bugia peggiore: sembra tutto a posto.
      setBooks([]);
      setDictionaries([]);
      toast.error(tRef.current('workspace.linked.loadFailed'), {
        description: error instanceof Error ? error.message : String(error),
      });
    }
  }, [activeWorkspace]);

  useEffect(() => {
    void loadLinked();
  }, [loadLinked]);

  const unlink = async (type: 'source' | 'glossary', id: string) => {
    if (!activeWorkspace) return;
    try {
      await unlinkItem(activeWorkspace.id, type, id);
      await loadLinked();
    } catch (err: unknown) {
      toast.error(t('workspace.linked.unlinkFailed'), {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const otherWorkspaces = useMemo(
    () => workspaces.filter((candidate) => candidate.id !== activeWorkspace?.id),
    [workspaces, activeWorkspace?.id],
  );

  useEffect(() => { void loadProjects(); }, [activeWorkspace?.id, loadProjects]);

  const loadTranscriptions = useCallback(async () => {
    if (!activeWorkspace) {
      setTranscriptionDocs([]);
      return;
    }
    try {
      setTranscriptionDocs(await listDocuments(activeWorkspace.id));
    } catch (error: unknown) {
      setTranscriptionDocs([]);
      toast.error(tRef.current('transcription.loadFailed'), {
        description: error instanceof Error ? error.message : String(error),
      });
    }
  }, [activeWorkspace]);

  useEffect(() => { void loadTranscriptions(); }, [loadTranscriptions]);

  const sortedTranscriptions = useMemo(
    () => [...transcriptionDocs].sort((a, b) => a.title.localeCompare(b.title)),
    [transcriptionDocs],
  );

  /** Un comando su una riga: se non riesce lo si dice, con il motivo. */
  const run = async (work: () => Promise<void>, failure: string) => {
    try {
      await work();
    } catch (err: unknown) {
      toast.error(t(failure), { description: errorMessage(err) });
    }
  };

  const renameTranslation = async (projectId: string, name: string) => {
    await renameProject(projectId, name);
    await loadProjects();
  };

  const renameTranscription = async (documentId: string, title: string) => {
    await renameDocument(documentId, title);
    await loadTranscriptions();
  };

  const moveTranscription = async (documentId: string, targetWorkspaceId: string) => {
    await moveDocumentToWorkspace('transcription_document', documentId, targetWorkspaceId);
    await loadTranscriptions();
    toast.success(t('workspace.moveDocument.done'));
  };

  const deleteTranscription = async (document: TranscriptionDocument) => {
    const ok = await confirm({
      title: t('transcription.confirmDeleteTitle'),
      message: t('transcription.confirmDeleteMessage', { name: document.title }),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (!ok) return;
    await run(async () => {
      await setDocumentStatus(document.id, 'trashed');
      await loadTranscriptions();
      toast.success(t('transcription.deleted'));
    }, 'transcription.deleteFailed');
  };

  const sortedProjects = useMemo(
    () => [...projects].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()),
    [projects],
  );

  const formatSavedAt = (updatedAt: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    }).format(new Date(updatedAt));

  const handleOpenProject = (projectId: string) => {
    openProject(projectId).catch((err: unknown) => {
      toast.error(t('projects.openFailed'), {
        description: err instanceof Error ? err.message : String(err),
      });
    });
  };

  /**
   * Eliminare un workspace non si rifiuta più: si dice cosa c'è dentro e si
   * lascia scegliere una volta sola — sposta tutto altrove, oppure elimina
   * tutto (#213).
   */
  const handleDisposal = async (disposal: WorkspaceDisposal) => {
    if (!activeWorkspace) return;
    try {
      await removeWorkspace(activeWorkspace.id, disposal);
      setShowDisposal(false);
      toast.success(
        disposal.kind === 'moveTo'
          ? t('workspace.disposal.moved')
          : t('workspace.disposal.deleted'),
      );
    } catch (err: unknown) {
      toast.error(t('workspace.deleteFailed'), {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  /** Mette da parte il workspace: niente si perde, sparisce dall'elenco. */
  const handleArchive = async () => {
    if (!activeWorkspace) return;
    try {
      await archiveWorkspace(activeWorkspace.id, true);
      setShowDisposal(false);
      toast.success(t('workspace.disposal.archived'));
      await loadWorkspaces();
    } catch (err: unknown) {
      toast.error(t('workspace.deleteFailed'), {
        description: err instanceof Error ? err.message : String(err),
      });
    }
  };

  // Spostata in un altro workspace, da adesso vede le risorse di quello; il
  // lavoro già svolto resta contato dove è stato svolto (#213).
  const moveProject = async (projectId: string, targetWorkspaceId: string) => {
    await moveDocumentToWorkspace('project', projectId, targetWorkspaceId);
    await loadProjects();
    toast.success(t('workspace.moveDocument.done'));
  };

  const deleteProject = async (project: Project) => {
    const ok = await confirm({
      title: t('projects.confirmDeleteTitle'),
      message: t('projects.confirmDeleteMessage', { name: project.name }),
      confirmLabel: t('common.delete'),
      danger: true,
    });
    if (!ok) return;
    await run(async () => {
      await removeProject(project.id);
      toast.success(t('projects.deleted'));
    }, 'projects.deleteFailed');
  };

  return (
    <main className="flex flex-1 h-full min-h-0 flex-col overflow-y-auto bg-surface-panel custom-scrollbar">
      <div className="min-w-0 max-w-5xl px-5 py-5 md:px-6">
        {/* Identità e azioni del workspace */}
        <section>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                {activeWorkspace && <WorkspaceIcon iconKey={activeWorkspace.iconKey} size={32} className="shrink-0 text-editorial-accent" />}
                <h1 className="font-display text-4xl italic text-editorial-ink md:text-5xl">
                  {activeWorkspace?.name ?? t('workspace.noActive')}
                </h1>
              </div>
              {activeWorkspace?.description ? (
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-editorial-muted [text-wrap:pretty]">
                  {activeWorkspace.description}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1 pt-1">
              <IconButton
                size="md"
                tone="muted"
                onClick={() => setShowLibraryPanel(true)}
                title={t('library.openLibrary')}
                tooltipSide="bottom"
                disabled={!activeWorkspace}
              >
                <LibraryBig size={15} />
              </IconButton>
              <IconButton
                size="md"
                tone="muted"
                onClick={() => setShowWorkspaceSettings(true)}
                title={t('workspace.configure')}
                tooltipSide="bottom"
                disabled={!activeWorkspace}
              >
                <Settings2 size={15} />
              </IconButton>
              <IconButton
                size="md"
                tone="muted"
                onClick={() => setShowDisposal(true)}
                title={t('workspace.delete')}
                tooltipSide="bottom"
                disabled={!activeWorkspace}
              >
                <Trash2 size={15} />
              </IconButton>
            </div>
          </div>
        </section>

        {/* Progetti di traduzione del workspace */}
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between px-1">
            <SectionLabel icon={BookOpenText} label={t('areas.translations.title')} />
            <IconButton
              size="sm"
              tone="muted"
              onClick={() => setShowCreateProject(true)}
              title={t('areas.translations.catalog.newTranslation')}
              disabled={!activeWorkspace}
            >
              <Plus size={12} />
            </IconButton>
          </div>
          {sortedProjects.length > 0 ? (
            <div className="space-y-1.5">
              {sortedProjects.map((project) => (
                <WorkspaceOverviewRow
                  key={project.id}
                  icon={<WorkspaceIcon iconKey={activeWorkspace?.iconKey} size={17} className="shrink-0 text-editorial-muted" />}
                  name={project.name}
                  badge={t('workspace.pipelineBadge', { count: project.pipeline_count })}
                  detail={formatSavedAt(project.updated_at)}
                  renameLabel={t('areas.translations.catalog.rename')}
                  deleteLabel={t('projects.delete')}
                  otherWorkspaces={otherWorkspaces}
                  onOpen={() => handleOpenProject(project.id)}
                  onRename={(name) => void run(() => renameTranslation(project.id, name), 'areas.translations.catalog.renameFailed')}
                  onMove={(workspaceId) => void run(() => moveProject(project.id, workspaceId), 'workspace.moveDocument.failed')}
                  onDelete={() => void deleteProject(project)}
                />
              ))}
            </div>
          ) : (
            <p className="px-1 text-sm text-editorial-muted">{t('dashboard.resumeEmpty')}</p>
          )}
        </section>

        {/* Documenti di trascrizione del workspace */}
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between px-1">
            <SectionLabel icon={FilePen} label={t('areas.transcriptions.title')} />
            <IconButton
              size="sm"
              tone="muted"
              onClick={() => setShowCreateTranscription(true)}
              title={t('areas.transcriptions.catalog.newTranscription')}
              disabled={!activeWorkspace}
            >
              <Plus size={12} />
            </IconButton>
          </div>
          {sortedTranscriptions.length > 0 ? (
            <div className="space-y-1.5">
              {sortedTranscriptions.map((document) => (
                <WorkspaceOverviewRow
                  key={document.id}
                  icon={<FilePen size={15} className="shrink-0 text-editorial-muted" aria-hidden="true" />}
                  name={document.title}
                  renameLabel={t('areas.transcriptions.catalog.rename')}
                  deleteLabel={t('transcription.delete')}
                  nameMaxLength={DOCUMENT_TITLE_MAX}
                  otherWorkspaces={otherWorkspaces}
                  onOpen={() => navigate(transcriptionsLocation({ documentId: document.id }))}
                  onRename={(title) => void run(() => renameTranscription(document.id, title), 'areas.transcriptions.catalog.renameFailed')}
                  onMove={(workspaceId) => void run(() => moveTranscription(document.id, workspaceId), 'workspace.moveDocument.failed')}
                  onDelete={() => void deleteTranscription(document)}
                />
              ))}
            </div>
          ) : (
            <p className="px-1 text-sm text-editorial-muted">{t('areas.transcriptions.emptyMessage')}</p>
          )}
        </section>

        {/* Quello che è collegato qui: sta anche altrove, e da qui si toglie
            soltanto il collegamento (#213). */}
        {[
          { type: 'source' as const, icon: LibraryBig, items: books, label: t('areas.library.title') },
          { type: 'glossary' as const, icon: Link2, items: dictionaries, label: t('library.tabDictionaries') },
        ]
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <section className="mt-6" key={group.type}>
              <div className="mb-2 px-1">
                <SectionLabel icon={group.icon} label={group.label} />
              </div>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-md border border-editorial-border bg-surface-elevated px-3 py-2.5"
                  >
                    <span className="min-w-0 truncate text-sm text-editorial-ink">{item.label}</span>
                    <IconButton
                      size="sm"
                      tone="muted"
                      onClick={() => void unlink(group.type, item.id)}
                      title={t('workspace.linked.unlink')}
                    >
                      <X size={12} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>

      {activeWorkspace && (
        <CreateProjectDialog open={showCreateProject} onClose={() => setShowCreateProject(false)} workspaceId={activeWorkspace.id} />
      )}
      {activeWorkspace && (
        <CreateTranscriptionDialog
          open={showCreateTranscription}
          onClose={() => setShowCreateTranscription(false)}
          workspaceId={activeWorkspace.id}
          onCreated={(documentId) => {
            void loadTranscriptions();
            navigate(transcriptionsLocation({ documentId }));
          }}
        />
      )}
      <WorkspaceSettingsModal open={showWorkspaceSettings} onClose={() => setShowWorkspaceSettings(false)} />
      {activeWorkspace && (
        <WorkspaceDisposalDialog
          open={showDisposal}
          workspace={activeWorkspace}
          others={otherWorkspaces}
          onClose={() => setShowDisposal(false)}
          onConfirm={handleDisposal}
          onArchive={handleArchive}
        />
      )}
    </main>
  );
}
