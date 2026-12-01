export type Provider = 'openai' | 'gemini' | 'claude' | 'openrouter';

const OPENAI_BASE_URL = 'https://api.openai.com/v1';
const GEMINI_OPENAI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
const ANTHROPIC_BASE_URL = 'https://api.anthropic.com/v1';
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_BASE_URLS: Record<Provider, string> = {
  openai: OPENAI_BASE_URL,
  gemini: GEMINI_OPENAI_BASE_URL,
  claude: ANTHROPIC_BASE_URL,
  openrouter: OPENROUTER_BASE_URL
};

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.1-pro-preview',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.5-flash'
];

const OPENAI_FALLBACK_MODELS = ['gpt-6-astra', 'gpt-5.6-sol', 'gpt-5.6-terra', 'gpt-5.6-luna'];

const CLAUDE_FALLBACK_MODELS = [
  'claude-fable-5-1',
  'claude-opus-5',
  'claude-sonnet-5',
  'claude-haiku-4-5'
];

export const OPENROUTER_RECOMMENDED_FREE_MODELS = [
  'openrouter/free',
  'thinkingmachines/inkling:free',
  'inclusionai/ling-3.0-flash-vl:free',
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'google/gemma-4-31b-it:free'
];

export const OPENROUTER_RECOMMENDED_PAID_MODELS = [
  'anthropic/claude-fable-5.1',
  'openai/gpt-6-astra',
  'anthropic/claude-opus-5',
  'openai/gpt-5.6-sol',
  'anthropic/claude-sonnet-5',
  'google/gemini-3.8-flash'
];

export function getRecommendedModelsForProvider(provider?: string): string[] {
  const normalized = normalizeProvider(provider);
  if (normalized === 'openrouter') {
    return [...OPENROUTER_RECOMMENDED_FREE_MODELS, ...OPENROUTER_RECOMMENDED_PAID_MODELS];
  }

  return getFallbackModelsForProvider(normalized);
}

/**
 * Guess the provider from the shape of an API key, so a pasted key works whichever
 * provider is selected. Unknown shapes (custom endpoints, new formats) return undefined.
 */
export function detectProviderFromKey(apiKey: string): Provider | undefined {
  const key = apiKey.trim();
  if (key.startsWith('sk-ant-')) return 'claude';
  if (key.startsWith('sk-or-')) return 'openrouter';
  if (/^AIza[\w-]{30,}$/.test(key)) return 'gemini';
  if (key.startsWith('sk-')) return 'openai';
  return undefined;
}

/** True when the base URL is empty or one of the built-in provider endpoints (not a custom proxy). */
export function isDefaultBaseURL(baseURL?: string): boolean {
  const url = baseURL?.trim().replace(/\/+$/, '');
  return !url || Object.values(DEFAULT_BASE_URLS).includes(url);
}

/**
 * Models that think before they answer count those hidden tokens against the output limit,
 * so a small limit (the popup's 8-token check, a 200-token answer) comes back empty.
 */
export function isReasoningModel(model: string): boolean {
  const name = normalizeModelId(model)
    .toLowerCase()
    .replace(/^[\w.-]+\//, '');
  if (/^o\d/.test(name)) return true;
  const gpt = name.match(/^gpt-(\d+)/);
  if (gpt) return Number(gpt[1]) >= 5;
  const gemini = name.match(/^gemini-(\d+(?:\.\d+)?)/);
  if (gemini) return Number(gemini[1]) >= 2.5;
  return /(^openrouter\/free$|free$|thinking|reason|deepseek-r|qwq|nemotron|inkling|ling-)/.test(
    normalizeModelId(model).toLowerCase()
  );
}

/** Extra output tokens given to reasoning models on top of the answer budget. */
export const REASONING_HEADROOM_TOKENS = 4096;

export function normalizeModelId(model: string): string {
  return model.trim().replace(/^models\//i, '');
}

export function normalizeProvider(provider?: string): Provider {
  if (provider === 'gemini') return 'gemini';
  if (provider === 'claude') return 'claude';
  if (provider === 'openrouter') return 'openrouter';
  return 'openai';
}

export function getProviderBaseURL(provider?: string, baseURL?: string): string | undefined {
  const customBaseURL = baseURL?.trim();

  if (customBaseURL) return customBaseURL.replace(/\/+$/, '');

  return DEFAULT_BASE_URLS[normalizeProvider(provider)];
}

export function supportsImageInput(model: string): boolean {
  const modelName = normalizeModelId(model).toLowerCase();

  if (modelName === 'openrouter/free') return true;
  if (modelName.includes('gemini') || modelName.includes('claude')) return true;
  if (/(vision|pixtral|inkling|gemma-4|(?:^|[/_-])vl(?:$|[/_.:-]))/.test(modelName)) return true;

  const openAIVersion = modelName.match(/gpt-(\d+)/);
  return Number(openAIVersion?.[1] ?? 0) >= 4;
}

export function isModelSupportedForProvider(model: string, provider?: string): boolean {
  const modelName = normalizeModelId(model).toLowerCase();
  const normalized = normalizeProvider(provider);

  if (normalized === 'gemini') return modelName.startsWith('gemini');
  if (normalized === 'claude') return modelName.startsWith('claude');
  if (normalized === 'openrouter') return true; // OpenRouter supports many models
  return modelName.startsWith('gpt') || modelName.startsWith('chatgpt') || /^o\d+/.test(modelName);
}

export function getFallbackModelsForProvider(provider?: string): string[] {
  const normalized = normalizeProvider(provider);
  if (normalized === 'gemini') return [...GEMINI_FALLBACK_MODELS];
  if (normalized === 'claude') return [...CLAUDE_FALLBACK_MODELS];
  if (normalized === 'openrouter') {
    return [...OPENROUTER_RECOMMENDED_FREE_MODELS, ...OPENROUTER_RECOMMENDED_PAID_MODELS];
  }
  return [...OPENAI_FALLBACK_MODELS];
}

export function getDefaultModelForProvider(provider?: string): string {
  return getFallbackModelsForProvider(provider)[0];
}
