import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatModelResponse,
  parseModelResponse
} from '../src/background/core/parse-model-response';
import { pickBestReponse } from '../src/background/utils/pick-best-response';
import {
  REASONING_HEADROOM_TOKENS,
  detectProviderFromKey,
  getFallbackModelsForProvider,
  isDefaultBaseURL,
  isReasoningModel,
  supportsImageInput
} from '../src/shared/provider';
import {
  extractAnthropicText,
  extractOpenAIText,
  getAPIErrorMessage,
  providerHeaders,
  toOpenAIBody
} from '../src/service-worker/provider-client';

test('parses a structured model response', () => {
  const parsed = parseModelResponse(
    '```json\n{"answers":["Praha"],"confidence":0.91,"explanation":"Je hlavním městem."}\n```'
  );
  assert.deepEqual(parsed.answers, ['Praha']);
  assert.equal(parsed.confidence, 0.91);
  assert.equal(formatModelResponse(parsed, 'answer'), 'Praha');
  assert.match(formatModelResponse(parsed, 'explain'), /hlavním městem/);
});

test('falls back to line-separated answers', () => {
  assert.deepEqual(parseModelResponse('A\nB').answers, ['A', 'B']);
});

test('rejects a weak answer match', () => {
  const candidate = { element: {} as HTMLElement, value: 'Praha' };
  assert.equal(pickBestReponse('zcela jiná odpověď', [candidate]).element, null);
  assert.equal(pickBestReponse('Praha', [candidate]).element, candidate.element);
});

test('normalizes OpenAI-compatible and Anthropic responses', () => {
  assert.equal(
    extractOpenAIText({ choices: [{ message: { content: [{ text: 'Praha' }] } }] }),
    'Praha'
  );
  assert.equal(extractAnthropicText({ content: [{ type: 'text', text: 'Praha' }] }), 'Praha');
  assert.equal(getAPIErrorMessage({ error: { message: 'Neplatný klíč' } }, 401), 'Neplatný klíč');
  assert.equal(
    getAPIErrorMessage([{ error: { code: 400, message: 'Please pass a valid API key' } }], 400),
    'Please pass a valid API key'
  );
});

test('recommends current models and recognizes multimodal OpenRouter options', () => {
  assert.deepEqual(getFallbackModelsForProvider('openai'), [
    'gpt-6-astra',
    'gpt-5.6-sol',
    'gpt-5.6-terra',
    'gpt-5.6-luna'
  ]);
  assert.equal(supportsImageInput('openrouter/free'), true);
  assert.equal(supportsImageInput('thinkingmachines/inkling:free'), true);
  assert.equal(supportsImageInput('inclusionai/ling-3.0-flash-vl:free'), true);
});

test('detects the provider from any API key shape', () => {
  assert.equal(detectProviderFromKey('sk-ant-api03-abc'), 'claude');
  assert.equal(detectProviderFromKey('sk-or-v1-abc'), 'openrouter');
  assert.equal(detectProviderFromKey('AIzaSyA1234567890abcdefghijklmnopqrstu'), 'gemini');
  assert.equal(detectProviderFromKey(' sk-proj-abc '), 'openai');
  assert.equal(detectProviderFromKey('sk-abc'), 'openai');
  assert.equal(detectProviderFromKey('my-proxy-token'), undefined);
  assert.equal(isDefaultBaseURL('https://api.anthropic.com/v1/'), true);
  assert.equal(isDefaultBaseURL(''), true);
  assert.equal(isDefaultBaseURL('https://my-proxy.example/v1'), false);
});

test('gives reasoning models room to think before answering', () => {
  for (const model of [
    'gpt-5.6-sol',
    'gpt-6-astra',
    'o3',
    'gemini-2.5-flash',
    'models/gemini-3.8-flash',
    'openrouter/free',
    'openai/gpt-5.6-sol'
  ])
    assert.equal(isReasoningModel(model), true, model);
  for (const model of ['gpt-4o', 'gemini-2.0-flash', 'claude-opus-5', 'anthropic/claude-sonnet-5'])
    assert.equal(isReasoningModel(model), false, model);
  const body = (provider: 'openai' | 'gemini', model: string) =>
    toOpenAIBody({ provider, apiKey: 'k', body: { model, messages: [], maxTokens: 8 } });
  assert.equal(body('openai', 'gpt-5.6-sol').max_completion_tokens, 8 + REASONING_HEADROOM_TOKENS);
  assert.equal(body('openai', 'gpt-4o').max_completion_tokens, 8);
  assert.equal(body('gemini', 'gemini-2.5-flash').max_tokens, 8 + REASONING_HEADROOM_TOKENS);
});

test('sends Anthropic the headers a browser extension needs', () => {
  const headers = providerHeaders('claude', 'sk-ant-x');
  assert.equal(headers['x-api-key'], 'sk-ant-x');
  assert.equal(headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.equal(providerHeaders('openai', 'sk-x').Authorization, 'Bearer sk-x');
});
