import openaiCatalog from './data/openai.json';
import { parseModelCatalog } from './sync';
import type { ModelEntry } from './entry';

/** Elenco OpenAI incluso nell'app: vale finché non se ne sincronizza uno. */
export const OPENAI_CATALOG = parseModelCatalog('openai', openaiCatalog);

// Last reviewed: 2026-07-13 (cachedInputRatio: 2026-11-22 — OpenAI, Anthropic, DeepSeek official pricing; Gemini not verified)
// Source: official provider model/pricing pages.
export const BUNDLED_MODELS: ModelEntry[] = [
  // Gemini
  { id: 'gemini-2.5-flash-lite', provider: 'gemini', status: 'stable', reasoning: 'optional', contextWindow: 1_048_576, pricing: { input: 0.10, output: 0.40 }, preferredFor: ['translation', 'format'], supportsVision: true, description: 'Fast and cost-efficient for high-volume translation tasks' },
  { id: 'gemini-2.5-flash',      provider: 'gemini', status: 'stable', reasoning: 'optional', contextWindow: 1_048_576, pricing: { input: 0.30, output: 2.50 }, preferredFor: ['translation', 'refine', 'judge'], supportsVision: true, description: 'Balanced speed and quality for translation and review' },
  { id: 'gemini-2.5-pro',        provider: 'gemini', status: 'stable', reasoning: 'optional', contextWindow: 1_048_576, pricing: { input: 1.25, output: 10.00 }, preferredFor: ['refine', 'judge', 'coherence'], discouragedFor: ['format'], supportsVision: true, description: 'Deep optional-reasoning for complex review and coherence' },
  // Gemini 3.x line
  { id: 'gemini-3-flash-preview',   provider: 'gemini', status: 'preview', reasoning: 'optional', contextWindow: 1_048_576, pricing: { input: 0.50, output: 3.00 }, preferredFor: ['translation', 'refine'], supportsVision: true, description: 'Preview next-gen flash model with optional thinking' },
  { id: 'gemini-3.1-flash-lite',    provider: 'gemini', status: 'stable',  reasoning: 'optional', contextWindow: 1_048_576, pricing: { input: 0.25, output: 1.50 }, preferredFor: ['translation', 'format'], supportsVision: true, description: 'Cost-efficient stable 3.1 flash model' },
  { id: 'gemini-3.1-pro-preview',   provider: 'gemini', status: 'preview', reasoning: 'optional', contextWindow: 2_097_152, pricing: { input: 2.00, output: 12.00 }, preferredFor: ['judge', 'coherence', 'refine'], discouragedFor: ['format'], supportsVision: true, description: 'Preview pro model with 2M context for deep analysis' },
  // OpenAI: stesso formato e stessa costruzione dell'elenco sincronizzato.
  ...OPENAI_CATALOG.models,
  // Anthropic (Claude 4 line — all support optional extended/adaptive thinking)
  { id: 'claude-haiku-4-5-20251001', provider: 'anthropic', status: 'stable', reasoning: 'optional', contextWindow: 200_000, pricing: { input: 1.00, output: 5.00, cachedInputRatio: 0.1 }, preferredFor: ['translation', 'format'], supportsVision: true, description: 'Fast and cost-efficient for high-volume translation' },
  { id: 'claude-sonnet-4-6',         provider: 'anthropic', status: 'stable', reasoning: 'optional', contextWindow: 1_000_000, pricing: { input: 3.00, output: 15.00, cachedInputRatio: 0.1 }, preferredFor: ['translation', 'refine'], supportsVision: true, description: 'Balanced quality and speed for translation and review' },
  { id: 'claude-opus-4-7',           provider: 'anthropic', status: 'stable', reasoning: 'optional', contextWindow: 1_000_000, pricing: { input: 5.00, output: 25.00, cachedInputRatio: 0.1 }, preferredFor: ['refine'], discouragedFor: ['format'], supportsVision: true, description: 'Previous-generation Opus for deep analysis' },
  // Anthropic — Claude 5 line (2026-07; Sonnet 5 reaches near-Opus quality at Sonnet cost)
  { id: 'claude-sonnet-5', provider: 'anthropic', status: 'stable', reasoning: 'optional', contextWindow: 1_000_000, pricing: { input: 3.00, output: 15.00, cachedInputRatio: 0.1 }, preferredFor: ['translation', 'refine', 'judge', 'coherence'], supportsVision: true, description: 'Near-Opus quality coding/agentic performance at Sonnet cost' },
  { id: 'claude-opus-4-8', provider: 'anthropic', status: 'stable', reasoning: 'optional', contextWindow: 1_000_000, pricing: { input: 5.00, output: 25.00, cachedInputRatio: 0.1 }, preferredFor: ['judge', 'coherence', 'refine'], discouragedFor: ['format'], supportsVision: true, description: 'Most capable Anthropic model for deep analysis and long-horizon review' },
  // DeepSeek (v4 line — 1M context, optional reasoning effort)
  // deepseek-chat / deepseek-reasoner retired 2026-07-24
  { id: 'deepseek-v4-flash', provider: 'deepseek', status: 'stable', reasoning: 'optional', contextWindow: 1_000_000, pricing: { input: 0.14, output: 0.28, cachedInputRatio: 0.02 }, preferredFor: ['translation', 'format'], description: 'Extremely cost-effective with optional reasoning effort' },
  { id: 'deepseek-v4-pro',   provider: 'deepseek', status: 'stable', reasoning: 'optional', contextWindow: 1_000_000, pricing: { input: 1.74, output: 3.48, cachedInputRatio: 0.033 }, preferredFor: ['refine', 'judge', 'coherence'], discouragedFor: ['format'], description: 'High-quality reasoning for review and coherence' },
];
