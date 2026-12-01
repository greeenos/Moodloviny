import {
  CHAT_COMPLETION_MESSAGE_TYPE,
  MODEL_LIST_MESSAGE_TYPE,
  type ChatCompletionResponse,
  type ModelListResponse,
  sendRuntimeMessage
} from 'shared/extension-messages';
import {
  OPENROUTER_RECOMMENDED_FREE_MODELS,
  detectProviderFromKey,
  isDefaultBaseURL,
  OPENROUTER_RECOMMENDED_PAID_MODELS,
  getFallbackModelsForProvider,
  getProviderBaseURL,
  getRecommendedModelsForProvider,
  isModelSupportedForProvider,
  normalizeModelId,
  normalizeProvider,
  supportsImageInput
} from 'shared/provider';
import { showMessage } from './utils';

const providerSelector: HTMLSelectElement = document.querySelector('#provider')!;
const apiKeySelector: HTMLInputElement = document.querySelector('#apiKey')!;
const inputModel: HTMLSelectElement = document.querySelector('#model')!;
const imagesIntegrationLine: HTMLElement = document.querySelector('#includeImages-line')!;
const baseURLSelector: HTMLInputElement = document.querySelector('#baseURL')!;
const modelTipsElement: HTMLElement = document.querySelector('#model-recommendations')!;
const modelLoadingElement: HTMLElement = document.querySelector('#model-loading')!;

const MODEL_CACHE_STORAGE_KEY = 'moodlovinyModelCacheV2';
const MODEL_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
type ModelCacheMap = Record<string, { models: string[]; updatedAt: number }>;

let refreshRequestId = 0;
let lastValidationKey = '';

function getCurrentProvider() {
  return normalizeProvider(providerSelector.value);
}

function getSelectedModel() {
  return normalizeModelId(inputModel.value || '');
}

async function getValidationKey(provider: string, apiKey: string): Promise<string> {
  const bytes = new TextEncoder().encode(apiKey);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const fingerprint = Array.from(new Uint8Array(hash).slice(0, 8))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
  return `${provider}|${fingerprint}|${getProviderBaseURL(provider, baseURLSelector.value)}`;
}

async function getCache(): Promise<ModelCacheMap> {
  const stored = await chrome.storage.local.get(MODEL_CACHE_STORAGE_KEY);
  return (stored[MODEL_CACHE_STORAGE_KEY] as ModelCacheMap | undefined) || {};
}

async function getCachedModels(key: string): Promise<string[] | null> {
  const cache = await getCache();
  const entry = cache[key];
  if (!entry) return null;
  if (Date.now() - entry.updatedAt <= MODEL_CACHE_TTL_MS) return entry.models;
  delete cache[key];
  await chrome.storage.local.set({ [MODEL_CACHE_STORAGE_KEY]: cache });
  return null;
}

async function setCachedModels(key: string, models: string[]): Promise<void> {
  const cache = await getCache();
  cache[key] = { models, updatedAt: Date.now() };
  await chrome.storage.local.set({ [MODEL_CACHE_STORAGE_KEY]: cache });
}

function prioritizeModels(models: string[], provider: string): string[] {
  const unique = Array.from(new Set(models.map(normalizeModelId))).filter(Boolean);
  if (provider !== 'openrouter') {
    const recommended = getRecommendedModelsForProvider(provider).map(normalizeModelId);
    return [
      ...recommended.filter(model => unique.includes(model)),
      ...unique.filter(model => !recommended.includes(model))
    ];
  }
  const free = unique.filter(
    model => model.toLowerCase().endsWith(':free') || model === 'openrouter/free'
  );
  const paid = unique.filter(model => !free.includes(model));
  const recommendedFree = OPENROUTER_RECOMMENDED_FREE_MODELS.map(normalizeModelId);
  const recommendedPaid = OPENROUTER_RECOMMENDED_PAID_MODELS.map(normalizeModelId);
  return [
    ...recommendedFree.filter(model => free.includes(model)),
    ...free.filter(model => !recommendedFree.includes(model)).sort(),
    ...recommendedPaid.filter(model => paid.includes(model)),
    ...paid.filter(model => !recommendedPaid.includes(model)).sort()
  ];
}

function setModelsList(models: string[], preferredModel?: string) {
  inputModel.replaceChildren();
  const unique = Array.from(new Set(models.map(normalizeModelId))).filter(Boolean);
  if (unique.length === 0) {
    inputModel.append(new Option('Žádný dostupný model', ''));
    inputModel.disabled = true;
    return;
  }
  for (const model of unique) inputModel.append(new Option(model, model));
  inputModel.disabled = false;
  inputModel.value = preferredModel && unique.includes(preferredModel) ? preferredModel : unique[0];
}

function setModelLoading(isLoading: boolean) {
  modelLoadingElement.textContent = isLoading ? 'Načítám seznam modelů…' : '';
  inputModel.disabled = isLoading;
}

function updateModelTips(count?: number) {
  modelTipsElement.textContent = count === undefined ? '' : `Dostupné modely: ${count}`;
}

export function syncBaseURLWithProvider() {
  baseURLSelector.value = getProviderBaseURL(getCurrentProvider()) || '';
}

export function checkCanIncludeImages() {
  imagesIntegrationLine.style.display = supportsImageInput(inputModel.value) ? 'flex' : 'none';
}

async function fetchModels(
  provider: ReturnType<typeof getCurrentProvider>,
  apiKey: string
): Promise<string[]> {
  const response = await sendRuntimeMessage<ModelListResponse>({
    type: MODEL_LIST_MESSAGE_TYPE,
    payload: {
      provider,
      apiKey,
      baseURL: getProviderBaseURL(provider, baseURLSelector.value),
      timeoutMs: 15_000
    }
  });
  if (!response.ok) throw new Error(response.error);
  return response.data.models.filter(model => isModelSupportedForProvider(model, provider));
}

export async function populateDatalistWithGptVersions() {
  const requestId = ++refreshRequestId;
  const provider = getCurrentProvider();
  const apiKey = apiKeySelector.value.trim();
  const preferredModel = getSelectedModel();
  const fallback = prioritizeModels(getFallbackModelsForProvider(provider), provider);

  if (!apiKey) {
    lastValidationKey = '';
    setModelsList(fallback, preferredModel);
    updateModelTips();
    checkCanIncludeImages();
    return;
  }

  const validationKey = await getValidationKey(provider, apiKey);
  if (validationKey === lastValidationKey && inputModel.options.length > 0) return;
  const cached = await getCachedModels(validationKey);
  if (cached?.length) {
    const ordered = prioritizeModels(cached, provider);
    setModelsList(ordered, preferredModel);
    lastValidationKey = validationKey;
    updateModelTips(ordered.length);
    checkCanIncludeImages();
    return;
  }

  setModelLoading(true);
  try {
    const models = await fetchModels(provider, apiKey);
    if (requestId !== refreshRequestId) return;
    const ordered = prioritizeModels(models.length ? models : fallback, provider);
    setModelsList(ordered, preferredModel);
    await setCachedModels(validationKey, ordered);
    lastValidationKey = validationKey;
    updateModelTips(ordered.length);
  } catch (error: unknown) {
    if (requestId !== refreshRequestId) return;
    setModelsList(fallback, preferredModel);
    showMessage({ msg: error instanceof Error ? error.message : String(error), isError: true });
  } finally {
    if (requestId === refreshRequestId) {
      setModelLoading(false);
      checkCanIncludeImages();
    }
  }
}

export async function checkModel() {
  const provider = getCurrentProvider();
  const model = getSelectedModel();
  const apiKey = apiKeySelector.value.trim();
  if (!model || !apiKey) {
    showMessage({ msg: 'Vyplňte API klíč a model.', isError: true });
    return;
  }
  showMessage({ msg: 'Ověřuji vybraný model…', isInfinite: true });
  try {
    const response = await sendRuntimeMessage<ChatCompletionResponse>({
      type: CHAT_COMPLETION_MESSAGE_TYPE,
      payload: {
        provider,
        apiKey,
        baseURL: getProviderBaseURL(provider, baseURLSelector.value),
        timeoutMs: 10_000,
        body: {
          model,
          messages: [{ role: 'user', content: 'Odpověz pouze slovem pong.' }],
          maxTokens: 8
        }
      }
    });
    if (!response.ok) throw new Error(response.error);
    showMessage({ msg: 'Model funguje.' });
  } catch (error: unknown) {
    showMessage({ msg: error instanceof Error ? error.message : String(error), isError: true });
  }
}

inputModel.addEventListener('change', checkCanIncludeImages);
providerSelector.addEventListener('change', () => {
  lastValidationKey = '';
  syncBaseURLWithProvider();
  void populateDatalistWithGptVersions();
});
// A pasted key picks its own provider (unless a custom endpoint is set), so any key just works.
function switchProviderToKey(): boolean {
  const detected = detectProviderFromKey(apiKeySelector.value);
  if (!detected || detected === getCurrentProvider() || !isDefaultBaseURL(baseURLSelector.value))
    return false;
  providerSelector.value = detected;
  providerSelector.dispatchEvent(new Event('change'));
  showMessage({
    msg: `Rozpoznán klíč pro ${providerSelector.selectedOptions[0]?.text ?? detected}, poskytovatel přepnut.`
  });
  return true;
}
apiKeySelector.addEventListener('input', switchProviderToKey);
apiKeySelector.addEventListener('change', () => {
  if (!switchProviderToKey()) void populateDatalistWithGptVersions();
});
baseURLSelector.addEventListener('change', () => {
  lastValidationKey = '';
  void populateDatalistWithGptVersions();
});
document.querySelector('#check-model')!.addEventListener('click', () => void checkModel());
