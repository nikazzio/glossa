import type { PipelineStageConfig } from './types';
import type { ModelChoiceValue, ModelProvider } from './types';

/** Modello iniziale di ogni fase nuova. */
export const DEFAULT_TRANSLATION_MODEL = 'gpt-6-luna';

export const DEFAULT_STAGES: PipelineStageConfig[] = [
  {
    id: 'stg-translation',
    name: 'Translation',
    role: 'translation',
    prompt: 'Translate the text accurately.',
    model: DEFAULT_TRANSLATION_MODEL,
    provider: 'openai',
    enabled: true,
  },
];

/** Modello iniziale di controllo qualità e coerenza. */
export const DEFAULT_JUDGE_MODEL = 'gpt-5.6-terra';

export const DEFAULT_JUDGE_PROMPT =
  'Audit the translation exhaustively: verify accuracy against the source sentence by sentence, glossary adherence for every glossary term, grammar, and fluency. Report every concrete issue you find, however small. For recurring issues, report each occurrence separately.';

export const DEFAULT_COHERENCE_PROMPT =
  'Check for terminology consistency, narrative continuity, and glossary adherence across segment boundaries.';

export const DEFAULT_MEMORY_EXTRACTOR_PROVIDER: ModelProvider = 'openai';
export const DEFAULT_MEMORY_EXTRACTOR_MODEL = 'gpt-6-luna';
export const DEFAULT_MEMORY_EXTRACTOR_PROMPT = `Extract phrase-memory pairs from an original source chunk and its final translation.

Return only JSON in this shape:
{"pairs":[{"sourcePhrase":"exact source text","targetPhrase":"exact target text","confidence":0.0}]}

Rules:
- sourcePhrase must be copied verbatim from the original source chunk.
- targetPhrase must be copied verbatim from the translation.
- Pair only meaningful reusable phrases, terms, idioms, names, or short clauses.
- Keep the pairs in source-text order.
- Do not invent, normalize, paraphrase, translate, or repair text.
- Use confidence from 0 to 1. Return {"pairs":[]} if no reliable pairs exist.`;

/** Il modello che riscrive i prompt finché non se ne sceglie un altro. */
export const DEFAULT_PROMPT_REFINEMENT: ModelChoiceValue = { provider: 'openai', model: 'gpt-6-luna' };

// OCR/HTR (#220). Same default as the memory extractor: a workspace is
// never left with an empty picker, so the locked select in the Studio has a
// real value to show and inherit from day one. Mid-tier on purpose: reading a
// hand-written page is the hardest thing we ask a model to do, and the bottom
// of the price list gets it wrong often enough to look broken.
export const DEFAULT_OCR_PROVIDER: ModelProvider = 'openai';
export const DEFAULT_OCR_MODEL = 'gpt-5.6-terra';
export const DEFAULT_OCR_PROMPT = `Transcribe the text visible in the image. Preserve the original spelling, punctuation and line breaks. Do not correct errors, do not modernise spelling, do not add text that is not in the image. Mark an illegible word with [?] instead of guessing. Return the text only, with no comments and no description of the image.`;

// Longest side, in pixels, of the optimised OCR image. Chosen in Settings →
// Transcriptions among these values; 2000 keeps the request small without
// losing legibility for most printed/handwritten sources.
export const OCR_IMAGE_EDGES = [1500, 2000, 2500, 3000] as const;
export const DEFAULT_OCR_IMAGE_EDGE = 2000;

/** Contesto di traduzione di partenza: sostituisce la vecchia coppia predefinita
 *  inglese → italiano, così il campo non è mai vuoto. */
export const DEFAULT_WORK_BRIEF = 'Translate the text from English into Italian, faithfully and fluently, preserving meaning, tone and register.';


export const DEFAULT_DEEPL_STAGE_OPTIONS = {
  sourceLang: '',
  targetLang: '',
  modelType: 'prefer_quality_optimized' as const,
  preserveFormatting: true,
  showBilledCharacters: true,
} satisfies import('./types').DeeplConfig;

/** Lingue di un'opera nuova: partenza non indicata, arrivo italiano (codici ISO 639-3). */
export const DEFAULT_WORK_LANGUAGES: import('./types').WorkLanguages = {
  source: { code: null, variety: null, note: '' },
  target: { code: 'ita', variety: null, note: '' },
};

