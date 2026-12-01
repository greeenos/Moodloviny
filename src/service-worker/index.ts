import {
  CHAT_COMPLETION_MESSAGE_TYPE,
  MODEL_LIST_MESSAGE_TYPE,
  type ChatCompletionRequestMessage,
  type ChatCompletionResponse,
  type ModelListRequestMessage,
  type ModelListResponse
} from 'shared/extension-messages';
import { createChatCompletion, HTTPError, listModels } from './provider-client';

function isAllowedSender(sender: chrome.runtime.MessageSender): boolean {
  return sender.id === chrome.runtime.id;
}

function isChatCompletionMessage(message: unknown): message is ChatCompletionRequestMessage {
  if (!message || typeof message !== 'object') return false;
  const typed = message as Partial<ChatCompletionRequestMessage>;
  return (
    typed.type === CHAT_COMPLETION_MESSAGE_TYPE &&
    typeof typed.payload?.apiKey === 'string' &&
    typed.payload.apiKey.length > 0 &&
    typeof typed.payload.body?.model === 'string' &&
    Array.isArray(typed.payload.body.messages)
  );
}

function isModelListMessage(message: unknown): message is ModelListRequestMessage {
  if (!message || typeof message !== 'object') return false;
  const typed = message as Partial<ModelListRequestMessage>;
  return (
    typed.type === MODEL_LIST_MESSAGE_TYPE &&
    typeof typed.payload?.apiKey === 'string' &&
    typed.payload.apiKey.length > 0
  );
}

function errorResponse(error: unknown): { ok: false; error: string; status?: number } {
  return {
    ok: false,
    error: error instanceof Error ? error.message : String(error),
    status: error instanceof HTTPError ? error.status : undefined
  };
}

export function startServiceWorker(): void {
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (!isAllowedSender(sender)) return;

    if (isChatCompletionMessage(message)) {
      createChatCompletion(message.payload)
        .then(data => sendResponse({ ok: true, data } satisfies ChatCompletionResponse))
        .catch(error => sendResponse(errorResponse(error) satisfies ChatCompletionResponse));
      return true;
    }

    if (isModelListMessage(message)) {
      listModels(message.payload)
        .then(models => sendResponse({ ok: true, data: { models } } satisfies ModelListResponse))
        .catch(error => sendResponse(errorResponse(error) satisfies ModelListResponse));
      return true;
    }
  });
}
