import type { Provider } from './provider';

export const CHAT_COMPLETION_MESSAGE_TYPE = 'moodloviny:chat-completion';
export const MODEL_LIST_MESSAGE_TYPE = 'moodloviny:model-list';
export const CLEAR_HISTORY_MESSAGE_TYPE = 'moodloviny:clear-history';
export const MAX_WORD_LIMIT_TOKENS = 350;

export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
};

export type ChatCompletionRequestPayload = {
  provider: Provider;
  apiKey: string;
  baseURL?: string;
  timeoutMs?: number | null;
  body: {
    model: string;
    messages: ChatMessage[];
    maxTokens: number;
  };
};

export type ChatCompletionRequestMessage = {
  type: typeof CHAT_COMPLETION_MESSAGE_TYPE;
  payload: ChatCompletionRequestPayload;
};

export type ChatCompletionResponse =
  | {
      ok: true;
      data: { text: string; model?: string };
    }
  | {
      ok: false;
      error: string;
      status?: number;
    };

export type ModelListRequestMessage = {
  type: typeof MODEL_LIST_MESSAGE_TYPE;
  payload: Pick<ChatCompletionRequestPayload, 'provider' | 'apiKey' | 'baseURL' | 'timeoutMs'>;
};

export type ModelListResponse =
  | { ok: true; data: { models: string[] } }
  | { ok: false; error: string; status?: number };

export function sendRuntimeMessage<TResponse>(
  message: ChatCompletionRequestMessage | ModelListRequestMessage
): Promise<TResponse> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, response => {
      const lastError = chrome.runtime.lastError;
      if (lastError) {
        reject(new Error(lastError.message));
        return;
      }
      resolve(response as TResponse);
    });
  });
}
