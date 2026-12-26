import { useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FileJson,
  Image,
  Landmark,
  Link as LinkIcon,
  Library,
  Loader2,
  ScrollText,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { InspectorSection } from './InspectorSection';
import { CopyButton, IconLink, Tooltip } from '../ui';
import { isImportUrl } from '../../services/importedCopies';
import { fetchViewerManifest } from '../../services/iiifViewerService';
import { readManifestText } from '../../services/iiifProviderService';
import { libraryItemUrl, libraryPageUrl } from '../../services/libraryLinks';
import { summarizeManifest, type ManifestSummary } from '../../services/manifestSummary';
import { providerSiteUrl } from '../library/ProviderSiteLink';
import { isRefusal, LIBRARY_REFUSED_KEY } from '../../services/viewerErrorHint';
import { errorMessage, logger } from '../../utils/logger';
import type { IIIFProvider, LibrarySourceDetail, LibrarySourceVersion } from '../../types';
import type { ShownPage } from './OpenPageSection';

/** Ogni indirizzo ha il suo segno: il nome per esteso sta nel tooltip, perché
 *  sei righe di etichette accanto a sei indirizzi sono una colonna di parole
 *  che nessuno rilegge. */
const LINK_ICONS: Record<string, LucideIcon> = {
  manifest: FileJson,
  item: BookOpen,
  catalog: Landmark,
  shownPage: ScrollText,
  shownImage: Image,
  librarySite: Library,
};

type TechnicalLink = { key: string; url: string };

function webLinks(links: { key: string; url?: string | null }[]): TechnicalLink[] {
  return links.filter((link): link is TechnicalLink => Boolean(link.url && /^https?:\/\//i.test(link.url)));
}

export function WorkLinks({ detail, provider }: { detail: LibrarySourceDetail; provider?: IIIFProvider }) {
  const { t } = useTranslation();
  const items = detail.pageUrl ? [detail.pageUrl] : detail.versions.map((version) =>
    libraryItemUrl(version.providerKey, version.sourceUrl ?? ''));
  const links = webLinks([
    ...items.map((url) => ({ key: 'item', url })),
    { key: 'catalog', url: detail.catalogUrl },
    { key: 'librarySite', url: providerSiteUrl(provider?.siteSearch) },
  ]);
  const unique = links.filter((link, index) => links.findIndex((other) => other.url === link.url && other.key === link.key) === index);
  return (
    <InspectorSection label={t('areas.library.workLinks')} icon={LinkIcon} initiallyOpen={false}>
      {unique.length ? <LinkList links={unique} /> : <p className="text-xs text-editorial-muted">{t('areas.library.noWorkLinks')}</p>}
    </InspectorSection>
  );
}

export function VersionTechnicalData({ version, shownPage }: {
  version: LibrarySourceVersion;
  shownPage?: ShownPage | null;
}) {
  const { t } = useTranslation();
  const [manifest, setManifest] = useState<ManifestSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const manifestUrl = version.sourceUrl ?? '';
  const providerKey = version.providerKey;
  const local = isImportUrl(manifestUrl);
  const shown = [
    { key: 'manifest', url: version.sourceUrl },
    { key: 'shownPage', url: shownPage && !local ? libraryPageUrl(providerKey, manifestUrl, shownPage.index) : null },
    { key: 'shownImage', url: shownPage?.imageUrl },
  ].filter((link): link is TechnicalLink => Boolean(link.url));

  async function loadManifest(): Promise<void> {
    if (manifest || loading || !version.sourceUrl || !providerKey) return;
    setLoading(true);
    try {
      if (local) {
        const data = await fetchViewerManifest(version.sourceUrl, providerKey, version.id);
        const rights = [data.rights, data.attribution].filter((value): value is string => Boolean(value));
        setManifest({ title: null, summary: null, pages: data.pages.length, fields: [], rights });
      } else {
        setManifest(summarizeManifest(await readManifestText(providerKey, version.sourceUrl)));
      }
      setFailure(null);
    } catch (error) {
      logger.warn('library.manifestText.failed', { reason: errorMessage(error) });
      setFailure(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  if (shown.length === 0 && !local) return null;

  return (
    <InspectorSection label={t('areas.library.technicalData')} icon={FileJson} initiallyOpen={false} nested>

      <LinkList links={shown} />

      {version.sourceUrl && providerKey && (
        <div className="space-y-2 pt-1 text-xs text-editorial-muted">
          {/* Si preme la riga intera, segno e parole: un bersaglio da tredici
              pixel accanto a un testo inerte si sbaglia tutte le volte. */}
          <button
            type="button"
            onClick={() => void loadManifest()}
            disabled={loading || Boolean(manifest)}
            className="flex w-full items-center gap-1.5 text-left text-editorial-muted transition-colors hover:text-editorial-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent disabled:cursor-default disabled:hover:text-editorial-muted"
          >
            {loading ? (
              <Loader2 size={13} className="shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <ScrollText size={13} className="shrink-0" aria-hidden="true" />
            )}
            <Tooltip label={manifest?.title ?? t(local ? 'areas.library.localManifestContent' : 'areas.library.manifestContent')} side="top">
              <span className="min-w-0 flex-1 truncate">
                {manifest?.title ?? t(local ? 'areas.library.localManifestContent' : 'areas.library.manifestContent')}
              </span>
            </Tooltip>
          </button>

          {failure !== null && (
            <p role="alert" className="mt-1 text-editorial-danger">
              {t(local
                ? 'areas.library.localManifestFailed'
                : isRefusal(failure) ? LIBRARY_REFUSED_KEY : 'areas.library.manifestContentFailed')}
            </p>
          )}

          {manifest && (
            <dl className="mt-2 space-y-1">
              {manifest.pages !== null && (
                <ManifestRow label={t('areas.library.manifestPages')} value={String(manifest.pages)} />
              )}
              {manifest.summary && (
                <ManifestRow label={t('areas.library.manifestSummary')} value={manifest.summary} />
              )}
              {manifest.fields.map((field) => (
                <ManifestRow key={`${field.label}-${field.value}`} label={field.label} value={field.value} />
              ))}
              {manifest.rights.map((value) => (
                <ManifestRow key={value} label={t('areas.library.manifestRights')} value={value} />
              ))}
            </dl>
          )}
        </div>
      )}
    </InspectorSection>
  );
}

function LinkList({ links }: { links: TechnicalLink[] }) {
  const { t } = useTranslation();
  return (
    <ul className="mt-2 space-y-1 text-xs">
      {links.map((link) => {
        const Icon = LINK_ICONS[link.key] ?? ExternalLink;
        const name = t(`areas.library.technicalLinks.${link.key}`);
        return (
          <li key={link.key + link.url} className="flex items-center gap-1.5">
            <Tooltip label={name} side="left">
              <span className="shrink-0 text-editorial-muted" role="img" aria-label={name}>
                <Icon size={13} aria-hidden="true" />
              </span>
            </Tooltip>
            {/* Gli indirizzi sono lunghi e la colonna è stretta: per esteso
                si leggono al passaggio del mouse, senza aprire niente. */}
            <Tooltip label={link.url} side="top">
              <span className="min-w-0 flex-1 truncate text-editorial-ink">{link.url}</span>
            </Tooltip>
            <CopyButton text={link.url} size="xs" />
            {/^https?:\/\//i.test(link.url) && <IconLink size="xs" href={link.url} title={name} tooltipSide="left">
              <ExternalLink size={12} />
            </IconLink>}
          </li>
        );
      })}
    </ul>
  );
}

/** Una voce del manifesto: nome a sinistra, valore che va a capo a destra.
 *  Il nome si tronca quando è lungo, e allora si legge al passaggio del mouse. */
function ManifestRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <Tooltip label={label} side="left">
        <dt className="w-24 shrink-0 truncate font-semibold text-editorial-muted">{label}</dt>
      </Tooltip>
      <dd className="min-w-0 flex-1 break-words text-editorial-ink">{value}</dd>
    </div>
  );
}
