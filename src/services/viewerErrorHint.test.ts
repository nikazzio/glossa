import { describe, expect, it } from 'vitest';
import { isRefusal, LIBRARY_REFUSED_KEY, networkErrorHintKey } from './viewerErrorHint';

describe('spiegazione degli errori di rete', () => {
  it('distingue il rifiuto della biblioteca dalla richiesta di rallentare', () => {
    expect(networkErrorHintKey('{"kind":"refused","message":"library_refused"}')).toBe(LIBRARY_REFUSED_KEY);
    expect(networkErrorHintKey('{"kind":"throttled","message":"403"}')).toBe('areas.library.viewerErrorHintThrottled');
  });

  it('riconosce il rifiuto anche come semplice codice', () => {
    expect(isRefusal('library_refused')).toBe(true);
    expect(isRefusal('manifest_unreachable')).toBe(false);
  });
});
