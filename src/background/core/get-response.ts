import type Config from '../types/config';
import type GPTAnswer from '../types/gpt-answer';
import normalizeText from 'background/utils/normalize-text';
import getContentWithHistory from './get-content-with-history';
import { formatModelResponse, parseModelResponse } from './parse-model-response';
import { getProviderBaseURL, normalizeModelId, normalizeProvider } from 'shared/provider';
import {
  MAX_WORD_LIMIT_TOKENS,
  CHAT_COMPLETION_MESSAGE_TYPE,
  type ChatCompletionResponse,
  sendRuntimeMessage
} from 'shared/extension-messages';

async function getChatGPTResponse(
  config: Config,
  questionElement: HTMLElement,
  question: string,
  currentAnswer?: string
): Promise<GPTAnswer> {
  const contentHandler = await getContentWithHistory(
    config,
    questionElement,
    question,
    currentAnswer
  );
  const provider = normalizeProvider(config.provider);
  const configuredMaxTokens = config.maxTokens ?? 200;
  const maxTokens = Math.max(1, Math.min(configuredMaxTokens, MAX_WORD_LIMIT_TOKENS));
  const req = await sendRuntimeMessage<ChatCompletionResponse>({
    type: CHAT_COMPLETION_MESSAGE_TYPE,
    payload: {
      provider,
      apiKey: config.apiKey,
      baseURL: getProviderBaseURL(provider, config.baseURL),
      timeoutMs: config.timeout === false ? null : 20_000,
      body: {
        model: normalizeModelId(config.model),
        messages: contentHandler.messages,
        maxTokens
      }
    }
  });

  if (!req.ok) throw new Error(req.error);

  const parsed = parseModelResponse(req.data.text);
  const learningMode = config.learningMode ?? 'answer';
  if (learningMode === 'answer' && parsed.answers.length === 0) {
    throw new Error('Model nevrátil žádnou použitelnou odpověď.');
  }
  const response = formatModelResponse(parsed, learningMode) || req.data.text.trim();
  if (typeof contentHandler.saveResponse === 'function') contentHandler.saveResponse(req.data.text);

  return {
    question,
    response,
    normalizedResponse: normalizeText(parsed.answers.join('\n') || response),
    confidence: parsed.confidence,
    explanation: parsed.explanation
  };
}

export default getChatGPTResponse;
