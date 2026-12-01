// Live check against the real provider APIs: `npm run smoke`.
//
// Each provider uses its key from the environment (OPENAI_API_KEY, GEMINI_API_KEY,
// ANTHROPIC_API_KEY, OPENROUTER_API_KEY) and asks the default model for "pong".
// Without a key it sends a fake one: the provider must then answer with an auth
// error, which still proves the endpoint, headers and CORS handling are right.
// Requests carry a chrome-extension:// Origin, as the extension's own fetch does.
import { createChatCompletion, listModels } from '../src/service-worker/provider-client';
import {
  detectProviderFromKey,
  getDefaultModelForProvider,
  type Provider
} from '../src/shared/provider';

const KEYS: Record<Provider, string | undefined> = {
  openai: process.env.OPENAI_API_KEY,
  gemini: process.env.GEMINI_API_KEY,
  claude: process.env.ANTHROPIC_API_KEY,
  openrouter: process.env.OPENROUTER_API_KEY
};
const FAKE: Record<Provider, string> = {
  openai: 'sk-proj-moodloviny-smoke-invalid',
  gemini: 'AIzaSyMoodlovinySmokeInvalidKey000000000',
  claude: 'sk-ant-api03-moodloviny-smoke-invalid',
  openrouter: 'sk-or-v1-moodloviny-smoke-invalid'
};
const AUTH_ERROR =
  /api key|apikey|x-api-key|authentication|unauthori[sz]ed|invalid|incorrect|not valid|no auth|user not found/i;

const realFetch = globalThis.fetch;
globalThis.fetch = (input, init = {}) =>
  realFetch(input, {
    ...init,
    headers: { ...init.headers, Origin: 'chrome-extension://moodloviny-smoke' }
  });

let failed = 0;
for (const provider of Object.keys(KEYS) as Provider[]) {
  const live = Boolean(KEYS[provider]);
  const apiKey = KEYS[provider] ?? FAKE[provider];
  if (detectProviderFromKey(apiKey) !== provider)
    console.warn(`  ${provider}: key shape not recognized`);
  const model =
    process.env[`${provider.toUpperCase()}_MODEL`] ?? getDefaultModelForProvider(provider);
  const run = async (what: string, call: () => Promise<string>) => {
    try {
      const result = await call();
      const ok = live || (provider === 'openrouter' && what === 'models'); // OpenRouter lists models without auth
      if (!ok) failed++;
      console.log(
        `${ok ? 'OK  ' : 'FAIL'} ${provider} ${what}: ${live || ok ? result : 'a fake key was accepted?!'}`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const ok = !live && AUTH_ERROR.test(message);
      if (!ok) failed++;
      console.log(
        `${ok ? 'OK  ' : 'FAIL'} ${provider} ${what}: ${live ? '' : '(fake key) '}${message.slice(0, 140)}`
      );
    }
  };
  await run(
    'models',
    async () => `${(await listModels({ provider, apiKey, timeoutMs: 20_000 })).length} models`
  );
  await run(`chat ${model}`, async () => {
    const { text } = await createChatCompletion({
      provider,
      apiKey,
      timeoutMs: 60_000,
      body: {
        model,
        messages: [{ role: 'user', content: 'Odpověz pouze slovem pong.' }],
        maxTokens: 8
      }
    });
    return JSON.stringify(text.trim().slice(0, 40));
  });
}
process.exit(failed ? 1 : 0);
