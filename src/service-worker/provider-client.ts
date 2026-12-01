import type {
  ChatCompletionRequestPayload,
  ChatContentPart,
  ChatMessage
} from 'shared/extension-messages';
import {
  REASONING_HEADROOM_TOKENS,
  getProviderBaseURL,
  isReasoningModel,
  normalizeModelId,
  type Provider
} from 'shared/provider';

const ANTHROPIC_VERSION = '2023-06-01';

export class HTTPError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

function safelyParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

export function getAPIErrorMessage(data: unknown, status: number): string {
  // Gemini's OpenAI-compatible endpoint wraps its error in an array.
  if (Array.isArray(data)) data = data[0];
  if (typeof data === 'object' && data !== null) {
    const record = data as Record<string, unknown>;
    const maybeError = record.error;
    if (typeof maybeError === 'string') return maybeError;
    if (typeof maybeError === 'object' && maybeError !== null) {
      const message = (maybeError as Record<string, unknown>).message;
      if (typeof message === 'string' && message) return message;
    }
    if (typeof record.raw === 'string' && record.raw.trim()) return record.raw.trim();
  }

  if (status === 429) return 'Překročen limit nebo dostupná kvóta poskytovatele.';
  if (status === 404) return 'Model nebo API endpoint nebyl nalezen.';
  return `API vrátilo stav ${status}.`;
}

async function requestJson(
  url: string,
  init: RequestInit,
  timeoutMs?: number | null
): Promise<Record<string, unknown>> {
  const controller = timeoutMs && timeoutMs > 0 ? new AbortController() : undefined;
  const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs!) : undefined;

  try {
    const response = await fetch(url, { ...init, signal: controller?.signal });
    const responseText = await response.text();
    const responseData = responseText ? safelyParseJson(responseText) : {};
    if (!response.ok)
      throw new HTTPError(response.status, getAPIErrorMessage(responseData, response.status));
    if (!responseData || typeof responseData !== 'object')
      throw new Error('API odpověď je prázdná.');
    return responseData as Record<string, unknown>;
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('API požadavek vypršel.');
    }
    throw error;
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

export function providerHeaders(provider: Provider, apiKey: string): Record<string, string> {
  if (provider === 'claude') {
    return {
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      // The extension's fetch carries a chrome-extension:// Origin; without this header
      // Anthropic rejects it as a browser CORS request.
      'anthropic-dangerous-direct-browser-access': 'true',
      'Content-Type': 'application/json'
    };
  }

  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    ...(provider === 'openrouter'
      ? { 'HTTP-Referer': 'https://github.com/greeenos/Moodloviny', 'X-Title': 'Moodloviny' }
      : {})
  };
}

function dataUrlToAnthropicPart(part: ChatContentPart): Record<string, unknown> | null {
  if (part.type === 'text') return part;
  const match = part.image_url.url.match(/^data:([^;,]+);base64,(.+)$/);
  if (!match) return null;
  return {
    type: 'image',
    source: { type: 'base64', media_type: match[1], data: match[2] }
  };
}

export function toAnthropicBody(payload: ChatCompletionRequestPayload): Record<string, unknown> {
  const system = payload.body.messages
    .filter(message => message.role === 'system')
    .map(message => (typeof message.content === 'string' ? message.content : ''))
    .filter(Boolean)
    .join('\n\n');

  const messages = payload.body.messages
    .filter(message => message.role !== 'system')
    .map(message => ({
      role: message.role,
      content:
        typeof message.content === 'string'
          ? message.content
          : message.content.map(dataUrlToAnthropicPart).filter(Boolean)
    }));

  return {
    model: payload.body.model,
    max_tokens: payload.body.maxTokens,
    ...(system ? { system } : {}),
    messages
  };
}

export function toOpenAIBody(payload: ChatCompletionRequestPayload): Record<string, unknown> {
  const maxTokens =
    payload.body.maxTokens + (isReasoningModel(payload.body.model) ? REASONING_HEADROOM_TOKENS : 0);
  return {
    model: payload.body.model,
    messages: payload.body.messages,
    [payload.provider === 'gemini' || payload.provider === 'openrouter'
      ? 'max_tokens'
      : 'max_completion_tokens']: maxTokens
  };
}

export function extractOpenAIText(data: Record<string, unknown>): string {
  const choices = data.choices;
  if (!Array.isArray(choices)) return '';
  const message = (choices[0] as Record<string, unknown> | undefined)?.message as
    | Record<string, unknown>
    | undefined;
  const content = message?.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map(part =>
      typeof part === 'object' && part !== null ? (part as Record<string, unknown>).text : ''
    )
    .filter((part): part is string => typeof part === 'string')
    .join('\n');
}

export function extractAnthropicText(data: Record<string, unknown>): string {
  if (!Array.isArray(data.content)) return '';
  return data.content
    .map(part =>
      typeof part === 'object' && part !== null ? (part as Record<string, unknown>).text : ''
    )
    .filter((part): part is string => typeof part === 'string')
    .join('\n');
}

export async function createChatCompletion(
  payload: ChatCompletionRequestPayload
): Promise<{ text: string; model?: string }> {
  const baseURL = getProviderBaseURL(payload.provider, payload.baseURL);
  if (!baseURL) throw new Error('Chybí API endpoint.');
  const isClaude = payload.provider === 'claude';
  const data = await requestJson(
    `${baseURL}${isClaude ? '/messages' : '/chat/completions'}`,
    {
      method: 'POST',
      headers: providerHeaders(payload.provider, payload.apiKey),
      body: JSON.stringify(isClaude ? toAnthropicBody(payload) : toOpenAIBody(payload))
    },
    payload.timeoutMs
  );
  const text = isClaude ? extractAnthropicText(data) : extractOpenAIText(data);
  if (!text.trim()) throw new Error('API nevrátilo textovou odpověď.');
  return { text, model: typeof data.model === 'string' ? data.model : payload.body.model };
}

export async function listModels({
  provider,
  apiKey,
  baseURL,
  timeoutMs
}: {
  provider: Provider;
  apiKey: string;
  baseURL?: string;
  timeoutMs?: number | null;
}): Promise<string[]> {
  const resolvedBaseURL = getProviderBaseURL(provider, baseURL);
  if (!resolvedBaseURL) return [];
  const data = await requestJson(
    `${resolvedBaseURL}/models`,
    { method: 'GET', headers: providerHeaders(provider, apiKey) },
    timeoutMs
  );
  if (!Array.isArray(data.data)) return [];
  return data.data
    .map(item =>
      typeof item === 'object' && item !== null ? (item as Record<string, unknown>).id : undefined
    )
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
    .map(normalizeModelId);
}

export type { ChatMessage };
