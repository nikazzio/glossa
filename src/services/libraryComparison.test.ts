import { describe, expect, it } from 'vitest';
import {
  judgment,
  mergeFields,
  recommendedBase,
  type ComparedWork,
  type WorkPair,
} from './libraryComparison';

function strozzi(pdf: boolean, year = '1610'): ComparedWork {
  const id = pdf ? 'pdf' : 'online';
  const ref = year === '1610' ? 'bpt6k3282120' : 'bpt6k8704173s';
  const url = 'https://gallica.bnf.fr/iiif/ark:/12148/' + ref + '/manifest.json';
  return {
    source: {
      id,
      title: 'Le guidon des capitaines',
      kind: 'other',
      description: null,
      primary_language: null,
      status: 'active',
      external_ref: pdf ? 'gallica' : 'gallica:' + ref,
    },
    versions: [
      {
        id,
        label: 'primary',
        version_kind: pdf ? 'pdf' : 'iiif_manifest',
        is_primary: 1,
        source_url: pdf ? 'glossa-import:' + id : url,
        metadata: JSON.stringify({
          creator: year === '1610' ? 'Strozzi' : 'Cavalcabo',
          date: year,
          manifestUrl: pdf ? url : null,
        }),
        expected_asset_count: pdf ? null : 128,
        manifest: null,
        inventory: pdf ? { document: { pages: 130 }, sizes: [] } : null,
      },
    ],
    collections: [],
    workspaces: [],
    documents: [],
    corrections: [],
  };
}
describe('confronto delle due schede', () => {
  it('trova la stessa provenienza in campi diversi anche con numerazioni diverse', () => {
    const pair: WorkPair = [strozzi(true), strozzi(false)];
    expect(judgment(pair)).toBe('scan');
    expect(recommendedBase(pair)).toBe('online');
  });
  it('riconosce lo stesso ARK dal sito di Gallica e dal servizio per i programmi', () => {
    const pair: WorkPair = [strozzi(false), strozzi(false)];
    pair[1].source.external_ref = null;
    pair[1].versions[0].source_url =
      'https://openapi.bnf.fr/presentation/iiif/gallica/1.0.0/presentation/v3/ark:/12148/bpt6k3282120/manifest.json';
    expect(judgment(pair)).toBe('scan');
  });
  it('espone le differenze del 1609 e lascia scegliere una correzione per campo', () => {
    const pair: WorkPair = [strozzi(false), strozzi(true, '1609')];
    pair[1].corrections.push({ field: 'notes', value: 'Ex libris' });
    expect(judgment(pair)).toBe('different');
    expect(mergeFields(pair, 'online', { date: 'pdf' }).overrides).toMatchObject({
      date: '1609',
      notes: 'Ex libris',
    });
  });
  it('distingue una probabile edizione da un titolo senza altri dati', () => {
    const pair: WorkPair = [strozzi(false), strozzi(true)];
    pair[1].versions[0].metadata = JSON.stringify({ creator: 'Strozzi', date: '1610' });
    expect(judgment(pair)).toBe('probable');
    pair[1].versions[0].metadata = null;
    expect(judgment(pair)).toBe('insufficient');
  });
});
