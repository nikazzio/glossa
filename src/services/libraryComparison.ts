import { invoke } from '@tauri-apps/api/core';
import { z } from 'zod';
import { select } from './dbService';
import { SOURCE_FIELDS, type SourceFieldValues } from '../types';
import { effectiveFieldValues, parseMetadata } from './libraryService';

const version = z
  .object({
    id: z.string(),
    label: z.string(),
    source_url: z.string().nullable(),
    version_kind: z.string(),
    metadata: z.string().nullable(),
    is_primary: z.number(),
    expected_asset_count: z.number().nullable(),
    manifest: z.unknown(),
    inventory: z
      .object({
        document: z.object({ pages: z.number().nullable() }).passthrough().nullable(),
        sizes: z.array(z.object({ pages: z.number(), sizeTag: z.string() }).passthrough()),
      })
      .passthrough()
      .nullable(),
  })
  .passthrough();

const work = z
  .object({
    source: z
      .object({
        id: z.string(),
        title: z.string(),
        kind: z.string(),
        primary_language: z.string().nullable(),
        external_ref: z.string().nullable(),
        description: z.string().nullable(),
        status: z.enum(['active', 'archived']),
      })
      .passthrough(),
    corrections: z.array(z.object({ field: z.enum(SOURCE_FIELDS), value: z.string() }).passthrough()),
    versions: z.array(version),
    collections: z.array(z.object({ name: z.string(), collection_id: z.string() }).passthrough()),
    workspaces: z.array(z.object({ name: z.string(), workspace_id: z.string() }).passthrough()),
    documents: z.array(
      z.object({ title: z.string(), id: z.string(), source_version_id: z.string() }).passthrough(),
    ),
  })
  .passthrough();

export type ComparedWork = z.infer<typeof work>;
export type WorkPair = [ComparedWork, ComparedWork];
export type ComparedVersion = ComparedWork['versions'][number];
export type Choices = Partial<Record<(typeof SOURCE_FIELDS)[number] | 'status', string>>;

export async function readWorkPair(ids: [string, string]): Promise<WorkPair> {
  return z.tuple([work, work]).parse(await invoke('library_merge_preview', { ids }));
}

export function workFields(item: ComparedWork) {
  const primary = item.versions.find((v) => v.is_primary) ?? item.versions[0];
  return effectiveFieldValues(
    item.source,
    parseMetadata(primary?.metadata ?? null),
    Object.fromEntries(item.corrections.map((c) => [c.field, c.value])),
  );
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  return Object.values(record(value)).flatMap(strings);
}
export function normalize(value: string) {
  return value.normalize('NFKC').replaceAll('&amp;', '&').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Il sito e il servizio per i programmi: lo stesso ARK è la stessa opera. */
const GALLICA_HOSTS: ReadonlySet<string> = new Set(['gallica.bnf.fr', 'openapi.bnf.fr']);

export function evidence(item: ComparedWork) {
  const facts: {
    kind: 'scan' | 'shelf' | 'edition' | 'failed';
    value: string;
    origin: string;
    key: string;
  }[] = [];
  function add(kind: (typeof facts)[number]['kind'], value: unknown, origin: string, key?: string) {
    if (typeof value === 'string' && value.trim())
      facts.push({ kind, value, origin, key: key ?? value.trim() });
  }
  function scan(value: unknown, origin: string, provider?: unknown) {
    if (typeof value !== 'string' || value.startsWith('glossa-import:')) return;
    if (/^https?:\/\//i.test(value)) {
      let url: URL;
      try {
        url = new URL(value);
      } catch {
        return;
      }
      const ark =
        GALLICA_HOSTS.has(url.hostname) && url.pathname.match(/\/ark:\/12148\/(b[a-z0-9]+)(?:\/|$)/i);
      add('scan', value, origin, ark ? 'gallica:' + ark[1] : url.href);
    } else if (provider) add('scan', value, origin, provider + ':' + value);
  }
  const ref = item.source.external_ref;
  if (ref?.includes(':')) {
    const split = ref.indexOf(':');
    scan(ref.slice(split + 1), 'catalog', ref.slice(0, split));
  }
  for (const copy of item.versions) {
    let meta: Record<string, unknown> = {};
    try {
      meta = record(JSON.parse(copy.metadata ?? '{}'));
    } catch {
      add('failed', copy.label, 'metadata');
    }
    if (copy.version_kind === 'iiif_manifest') scan(copy.source_url, 'sequence');
    scan(meta.manifestUrl, 'metadata');
    scan(meta.externalId, 'metadata', meta.providerKey);
    add('edition', meta.catalogUrl, 'metadata');
    if (typeof meta.holdingInstitution === 'string' && /[,;].*\d/.test(meta.holdingInstitution))
      add('shelf', meta.holdingInstitution, 'metadata');
    const manifest = record(copy.manifest);
    if (manifest.failed || copy.inventoryFailed) add('failed', copy.label, 'manifest');
    scan(manifest.id, 'manifest');
    for (const field of Array.isArray(manifest.metadata) ? manifest.metadata : []) {
      const row = record(field);
      const label = strings(row.label).join(' ');
      if (/shelfmark|segnatura|cote/i.test(label))
        for (const value of strings(row.value)) add('shelf', value, 'manifest');
    }
  }
  return facts;
}
export function judgment(pair: WorkPair) {
  const [a, b] = pair.map(evidence);
  const agrees = (kind: (typeof a)[number]['kind']) =>
    a.some((x) => x.kind === kind && b.some((y) => y.kind === kind && x.key === y.key));
  if (agrees('scan')) return 'scan';
  const [left, right] = pair.map((w) => workFields(w).effective);
  const relation = (field: keyof typeof left) => {
    const x = left[field],
      y = right[field];
    return !x || !y ? 'missing' : normalize(x) === normalize(y) ? 'same' : 'different';
  };
  if (relation('volume') === 'different' || relation('date') === 'different') return 'different';
  if (
    agrees('edition') ||
    ['title', 'creator', 'date'].every((k) => relation(k as keyof typeof left) === 'same')
  )
    return 'probable';
  return 'insufficient';
}
export function recommendedBase(pair: WorkPair) {
  const rank = (w: ComparedWork) =>
    Number(w.versions.some((v) => v.version_kind === 'iiif_manifest' && /^https?:/.test(v.source_url ?? '')));
  return [...pair].sort(
    (a, b) =>
      rank(b) - rank(a) ||
      b.workspaces.length + b.collections.length - (a.workspaces.length + a.collections.length),
  )[0].source.id;
}
export function mergeFields(pair: WorkPair, baseId: string, choices: Choices) {
  const base = pair.find((w) => w.source.id === baseId)!,
    other = pair.find((w) => w !== base)!;
  const left = workFields(base),
    right = workFields(other);
  const overrides: SourceFieldValues = {};
  const fields = SOURCE_FIELDS.map((field) => {
    const a = left.effective[field],
      b = right.effective[field];
    const automatic =
      (!a && b) || (right.original[field] !== undefined && left.original[field] === undefined) ? other : base;
    const selected = choices[field] ?? automatic.source.id;
    const value = selected === baseId ? a : b;
    const original = left.original[field] !== undefined ? left.original[field] || null : a;
    if (value && value !== original) overrides[field] = value;
    return {
      field,
      selected,
      value,
      reason: choices[field]
        ? 'chosen'
        : !a || !b
          ? 'available'
          : left.original[field] !== undefined || right.original[field] !== undefined
            ? 'corrected'
            : 'base',
    };
  });
  const status = pair.find((w) => w.source.id === (choices.status ?? baseId))!.source.status;
  return { fields, overrides, status };
}
export function confirmMerge(pair: WorkPair, baseId: string, choices: Choices, requestId: string) {
  const expected = [pair.find((w) => w.source.id === baseId)!, pair.find((w) => w.source.id !== baseId)!];
  const { overrides, status } = mergeFields(pair, baseId, choices);
  return invoke<string>('merge_library_sources', {
    request: { requestId, baseId, retiredId: expected[1].source.id, expected, overrides, status },
  });
}

export async function relatedWork(sourceId: string) {
  const [documents, history] = await Promise.all([
    select<{ id: string; title: string; version: string }>(
      `SELECT d.id,d.title,v.label AS version FROM transcription_documents d
      JOIN source_versions v ON v.id=d.source_version_id WHERE v.source_id=$1 AND d.status!='trashed' ORDER BY d.title,d.id`,
      [sourceId],
    ),
    select<{ original_data: string }>(
      'SELECT original_data FROM source_merges WHERE result_id=$1 ORDER BY created_at,retired_id',
      [sourceId],
    ),
  ]);
  const originals = history.flatMap((h) => z.array(work).parse(JSON.parse(h.original_data).works));
  return { documents, originals };
}
