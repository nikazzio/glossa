import { invoke } from '@tauri-apps/api/core';

/**
 * L'inventario del deposito: quante pagine ci sono di una digitalizzazione, a
 * che misure, e quanto occupano.
 *
 * Sostituisce il conteggio sulle righe `assets`, che non esistono più per le
 * pagine: la cartella è la sola verità, e queste funzioni la
 * leggono attraverso il motore, che è l'unico a conoscere la radice del
 * deposito.
 */

export interface SizeFolder {
  /** Il nome della cartella, cioè il **tetto** con cui si è scaricato. */
  sizeTag: string;
  pages: number;
  bytes: number;
  /** Pagine che la biblioteca ha dichiarato di non servire. */
  missing: number;
  /** Vero per una copia ricavata in locale (compressione), falso per una scaricata davvero. */
  derived: boolean;
  /** I pixel della pagina più grande fra quelle ricevute: il nome della
   *  cartella dice cosa si è chiesto, questo cosa è arrivato. */
  largestPage?: [width: number, height: number] | null;
}

/** Il documento unico presente sul computer: un file, non una cartella di
 *  pagine. Sta accanto alle misure perché è un'altra copia dell'opera, non una
 *  misura della stessa. */
export interface DocumentCopy {
  extractionTooLarge: boolean;
  importedFrom?: string | null;
  bytes: number;
  /** Le pagine contate dal file all'arrivo; assenti se non si è potuto aprire. */
  pages: number | null;
  sourceUrl: string | null;
  /** Quando è arrivato, in secondi. */
  downloadedAt: number | null;
}

export interface VersionInventory {
  versionId: string;
  providerKey: string;
  sizes: SizeFolder[];
  /** La misura con cui il libro è stato scaricato: quella con più pagine. */
  principal: string | null;
  hasManifest: boolean;
  /** Il documento unico scaricato dalla biblioteca, quando c'è. */
  document: DocumentCopy | null;
}

/**
 * Quale cartella di misura leggere sul computer: quella chiesta, se ha pagine,
 * altrimenti la più fornita. Nessuna scelta implicita fra due misure: una
 * versione ridotta si legge solo se qualcuno l'ha chiesta. La stessa scelta
 * del visore, usata anche dalla lettura OCR.
 */
export function readableLocalSize(inventory: VersionInventory, preferred: string | null): string | null {
  const wanted = preferred
    ? inventory.sizes.find((size) => size.sizeTag === preferred && size.pages > 0)
    : undefined;
  if (wanted) return wanted.sizeTag;
  const principal = inventory.sizes.find((size) => size.sizeTag === inventory.principal);
  return principal && principal.pages > 0 ? principal.sizeTag : null;
}

export async function versionInventory(versionId: string): Promise<VersionInventory | null> {
  return invoke<VersionInventory | null>('version_inventory', { versionId });
}

export async function libraryInventory(): Promise<VersionInventory[]> {
  return invoke<VersionInventory[]>('library_inventory');
}

/** Le pagine della misura principale: il conteggio che la scheda mostra. */
export function principalPages(inventory: VersionInventory): number {
  const principal = inventory.sizes.find((size) => size.sizeTag === inventory.principal);
  return principal?.pages ?? 0;
}

/** Quanto occupa in tutto: tutte le misure, più il documento se c'è. */
export function inventoryBytes(inventory: VersionInventory): number {
  const sizes = inventory.sizes.reduce((total, size) => total + size.bytes, 0);
  return sizes + (inventory.document?.bytes ?? 0);
}
