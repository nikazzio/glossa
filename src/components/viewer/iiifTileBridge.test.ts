import { describe, expect, it, vi } from 'vitest';

vi.unmock('openseadragon');

import { createControlledIiifTileSource } from './iiifTileBridge';

describe('createControlledIiifTileSource', () => {
  it.each([
    ['http://iiif.io/api/image/2/context.json', 2],
    ['http://iiif.io/api/image/3/context.json', 3],
    ['https://iiif.io/api/image/2/context.json', 2],
    ['https://iiif.io/api/image/3/context.json', 3],
  ])('normalizza i metadati Image API %s prima di creare la piramide', (context, version) => {
    const source = createControlledIiifTileSource(
      {
        '@context': context,
        id: 'https://images.example.test/iiif/page-1',
        width: 2400,
        height: 3600,
        tiles: [{ width: 512, scaleFactors: [1, 2, 4, 8] }],
        profile: version === 2 ? 'http://iiif.io/api/image/2/level2.json' : 'level2',
      },
      null,
    );

    expect((source as { version?: number }).version).toBe(version);
  });

  const info = (id: string, width: number, height: number) => ({
    '@context': 'http://iiif.io/api/image/3/context.json',
    id, width, height, profile: 'level2', type: 'ImageService3', protocol: 'http://iiif.io/api/image',
  });
  const everyTile = (source: ReturnType<typeof createControlledIiifTileSource>) => {
    const urls: string[] = [];
    for (let level = source.minLevel; level <= source.maxLevel; level += 1) {
      const { x, y } = source.getNumTiles(level);
      for (let column = 0; column < x; column += 1)
        for (let row = 0; row < y; row += 1) urls.push(String(source.getTileUrl(level, column, row)));
    }
    return urls;
  };
  const GALLICA = 'https://openapi.bnf.fr/image/iiif/gallica/1.0.0/image/v3/ark:/12148/bpt6k1/f1';

  it.each([[5078, 6711], [900, 900], [200, 200]])(
    'chiede a Gallica tasselli con misure esplicite, mai max (%s×%s)',
    (width, height) => {
      const urls = everyTile(createControlledIiifTileSource(info(GALLICA, width, height), 'gallica'));
      expect(urls.length).toBeGreaterThan(0);
      for (const url of urls) expect(url).toMatch(/\/\d+,\d+\/0\/default\./);
    },
  );

  it('a zoom pieno il tassello di Gallica ha tanti pixel quanti la regione', () => {
    const source = createControlledIiifTileSource(info(GALLICA, 5078, 6711), 'gallica');
    expect(source.getTileUrl(source.maxLevel, 0, 0)).toContain('/0,0,1024,1024/1024,1024/0/');
  });

  it('lascia max alle altre biblioteche', () => {
    const urls = everyTile(createControlledIiifTileSource(info('https://example.org/iiif/1', 200, 200), null));
    expect(urls.some((url) => url.includes('/max/'))).toBe(true);
  });
});
