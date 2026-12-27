/** Data di chiusura (AAAA-MM-GG) come la legge l'utente. */
export function formatShutdownDate(date: string, language: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString(language, { day: 'numeric', month: 'short', year: 'numeric' });
}
