import type { ModelEntry } from './entry';

/** La generazione scritta nel nome: «gpt-5.6-luna» → [5, 6], «claude-opus-4-8» → [4, 8]. */
export function modelGeneration(id: string): [number, number] {
  // La serie «o» di OpenAI conta per conto suo, prima di GPT-5.
  if (/^o\d/.test(id)) return [0, 0];
  const match = id.match(/(\d+)(?:[.-](\d{1,2})(?!\d))?/);
  // Un nome senza numero indica il modello corrente («deepseek-flash»).
  return match ? [Number(match[1]), Number(match[2] ?? 0)] : [Number.POSITIVE_INFINITY, 0];
}

function totalPrice(entry: ModelEntry): number {
  return entry.pricing ? entry.pricing.input + entry.pricing.output : Number.POSITIVE_INFINITY;
}

/** Dal meno caro; un prezzo ignoto va in fondo. */
export function byPrice(a: ModelEntry, b: ModelEntry): number {
  const [first, second] = [totalPrice(a), totalPrice(b)];
  return first === second ? a.id.localeCompare(b.id) : first - second;
}

/** Dalla generazione più recente e, a parità, dal meno caro. */
export function byGeneration(a: ModelEntry, b: ModelEntry): number {
  const [majorA, minorA] = modelGeneration(a.id);
  const [majorB, minorB] = modelGeneration(b.id);
  const newer = majorA === majorB ? minorB - minorA : majorB - majorA;
  return newer || byPrice(a, b);
}

/** Anthropic numera ogni famiglia per conto suo; altrove la generazione è una sola. */
function generationFamily(entry: ModelEntry): string {
  return entry.provider === 'anthropic' ? entry.id.match(/opus|sonnet|haiku/)?.[0] ?? '' : '';
}

function isUnnumbered(entry: ModelEntry): boolean {
  return modelGeneration(entry.id)[0] === Number.POSITIVE_INFINITY;
}

/** I modelli dell'ultima generazione di un provider (per esempio tutti i GPT-6.x). */
export function latestGeneration(entries: ModelEntry[]): ModelEntry[] {
  const latest = new Map<string, number>();
  for (const entry of entries) {
    const family = generationFamily(entry);
    if (isUnnumbered(entry)) continue;
    latest.set(family, Math.max(latest.get(family) ?? 0, modelGeneration(entry.id)[0]));
  }
  return entries.filter((entry) => isUnnumbered(entry)
    || modelGeneration(entry.id)[0] === latest.get(generationFamily(entry)));
}
