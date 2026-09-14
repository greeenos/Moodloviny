import { globalData, inputsCheckbox, modes } from './data';
import {
  checkCanIncludeImages,
  populateDatalistWithGptVersions,
  syncBaseURLWithProvider
} from './gpt-version';
import { handleModeChange } from './mode-handler';
import { getProviderBaseURL, normalizeModelId, normalizeProvider } from 'shared/provider';
import { CLEAR_HISTORY_MESSAGE_TYPE, MAX_WORD_LIMIT_TOKENS } from 'shared/extension-messages';
import type Config from 'background/types/config';
import './settings';
import { showMessage } from './utils';

const CONFIG_KEY = 'moodloviny';
const DONATION_HIDDEN_KEY = 'moodlovinyDonationHidden';
const inputsText = ['apiKey', 'code', 'model', 'baseURL', 'maxTokens'];
const providerSelector = document.querySelector('#provider') as HTMLSelectElement;
const learningModeSelector = document.querySelector('#learningMode') as HTMLSelectElement;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

async function migrateAndLoadConfig(): Promise<Config | undefined> {
  const local = await chrome.storage.local.get(CONFIG_KEY);
  const synced = await chrome.storage.sync.get(CONFIG_KEY);
  const legacy = synced[CONFIG_KEY] as Config | undefined;
  await Promise.all([
    chrome.storage.sync.remove(CONFIG_KEY),
    chrome.storage.local.remove('moodlovinyModelCache')
  ]);
  if (local[CONFIG_KEY]) return local[CONFIG_KEY] as Config;
  if (legacy) {
    await chrome.storage.local.set({ [CONFIG_KEY]: legacy });
  }
  return legacy;
}

async function ensureEndpointPermission(endpoint?: string): Promise<boolean> {
  if (!endpoint) return true;
  try {
    const parsedEndpoint = new URL(endpoint);
    if (parsedEndpoint.protocol !== 'https:') throw new Error('HTTPS is required');
    const origin = `${parsedEndpoint.origin}/*`;
    if (await chrome.permissions.contains({ origins: [origin] })) return true;
    return chrome.permissions.request({ origins: [origin] });
  } catch {
    showMessage({ msg: 'Endpoint není platná HTTPS adresa.', isError: true });
    return false;
  }
}

async function saveConfig({ silent = false } = {}): Promise<void> {
  const provider = normalizeProvider(providerSelector.value);
  const [apiKey, code, model, baseURL, maxTokens] = inputsText.map(id =>
    (document.querySelector(`#${id}`) as HTMLInputElement).value.trim()
  );
  const parsedMaxTokens = Number.parseInt(maxTokens, 10);
  const minConfidenceInput = document.querySelector('#minConfidence') as HTMLInputElement;
  const minConfidence = Math.min(1, Math.max(0, Number(minConfidenceInput.value || 58) / 100));
  const resolvedBaseURL = getProviderBaseURL(provider, baseURL);

  if (!apiKey || !model) {
    if (!silent) showMessage({ msg: 'Vyplňte API klíč a model.', isError: true });
    return;
  }
  if (code.length === 1) {
    if (!silent) showMessage({ msg: 'Aktivační kód musí mít alespoň 2 znaky.', isError: true });
    return;
  }
  if (!silent && !(await ensureEndpointPermission(resolvedBaseURL))) return;

  const checkboxValues = inputsCheckbox.map(id => {
    const element = document.querySelector(`#${id}`) as HTMLInputElement;
    return element.checked && element.parentElement?.style.display !== 'none';
  });
  const [logs, title, cursor, typing, mouseover, infinite, timeout, history, includeImages] =
    checkboxValues;
  const config: Config = {
    provider,
    apiKey,
    code,
    model: normalizeModelId(model),
    baseURL: resolvedBaseURL,
    maxTokens: Number.isFinite(parsedMaxTokens)
      ? Math.max(1, Math.min(parsedMaxTokens, MAX_WORD_LIMIT_TOKENS))
      : undefined,
    minConfidence,
    learningMode: learningModeSelector.value as Config['learningMode'],
    logs,
    title,
    cursor,
    typing,
    mouseover,
    infinite,
    timeout,
    history,
    includeImages,
    mode: globalData.actualMode
  };
  await chrome.storage.local.set({ [CONFIG_KEY]: config });
  if (!silent) showMessage({ msg: 'Nastavení uloženo.' });
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void saveConfig({ silent: true }), 450);
}

document.querySelector('.save')!.addEventListener('click', () => void saveConfig());

document.querySelector('#close-donate')?.addEventListener('click', () => {
  const banner = document.querySelector('#donate-banner') as HTMLElement | null;
  if (banner) banner.hidden = true;
  void chrome.storage.local.set({ [DONATION_HIDDEN_KEY]: true });
});

document.querySelector('#clear-history')?.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: CLEAR_HISTORY_MESSAGE_TYPE });
    showMessage({ msg: 'Historie aktuálního testu byla vymazána.' });
  } catch {
    showMessage({ msg: 'Otevřete nejdřív stránku Moodle testu.', isError: true });
  }
});

void (async () => {
  const [{ [DONATION_HIDDEN_KEY]: donationHidden }, config] = await Promise.all([
    chrome.storage.local.get(DONATION_HIDDEN_KEY),
    migrateAndLoadConfig()
  ]);
  if (donationHidden) (document.querySelector('#donate-banner') as HTMLElement).hidden = true;

  if (config) {
    providerSelector.value = normalizeProvider(config.provider);
    globalData.actualMode = config.mode ?? 'autocomplete';
    for (const mode of modes)
      mode.classList.toggle('not-selected', mode.value !== globalData.actualMode);
    for (const key of inputsText) {
      const value = config[key as keyof Config];
      if (value !== undefined)
        (document.querySelector(`#${key}`) as HTMLInputElement).value = String(value);
    }
    for (const key of inputsCheckbox) {
      (document.querySelector(`#${key}`) as HTMLInputElement).checked = Boolean(
        config[key as keyof Config]
      );
    }
    learningModeSelector.value = config.learningMode ?? 'answer';
    (document.querySelector('#minConfidence') as HTMLInputElement).value = String(
      Math.round((config.minConfidence ?? 0.58) * 100)
    );
  } else {
    syncBaseURLWithProvider();
  }

  handleModeChange();
  checkCanIncludeImages();
  await populateDatalistWithGptVersions();

  for (const id of inputsText)
    document.querySelector(`#${id}`)!.addEventListener('input', scheduleSave);
  for (const id of inputsCheckbox)
    document.querySelector(`#${id}`)!.addEventListener('change', scheduleSave);
  document.querySelector('#minConfidence')!.addEventListener('input', scheduleSave);
  learningModeSelector.addEventListener('change', scheduleSave);
  providerSelector.addEventListener('change', scheduleSave);
  for (const mode of modes) mode.addEventListener('click', scheduleSave);
})();
