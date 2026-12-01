import type Config from './types/config';
import { codeListener, setUpMoodloviny } from './core/code-listener';
import { clearStoredHistory } from './core/get-content-with-history';
import { CLEAR_HISTORY_MESSAGE_TYPE } from 'shared/extension-messages';

async function loadConfig(): Promise<Config | undefined> {
  const local = await chrome.storage.local.get('moodloviny');
  const synced = await chrome.storage.sync.get('moodloviny');
  const legacy = synced.moodloviny as Config | undefined;
  await chrome.storage.sync.remove('moodloviny');
  if (local.moodloviny) return local.moodloviny as Config;
  if (legacy) {
    await chrome.storage.local.set({ moodloviny: legacy });
  }
  return legacy;
}

export function startContentScript(): void {
  chrome.runtime.onMessage.addListener(message => {
    if (message?.type !== CLEAR_HISTORY_MESSAGE_TYPE) return;
    clearStoredHistory();
    return Promise.resolve({ ok: true });
  });

  void loadConfig().then(config => {
    if (!config) return;
    if (config.code) codeListener(config);
    else setUpMoodloviny(config);
  });
}
