import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatModelResponse,
  parseModelResponse
} from '../src/background/core/parse-model-response';
import { pickBestReponse } from '../src/background/utils/pick-best-response';
import { getFallbackModelsForProvider, supportsImageInput } from '../src/shared/provider';
import {
  extractAnthropicText,
  extractOpenAIText,
  getAPIErrorMessage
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
