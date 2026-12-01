import { resolve } from 'node:path';
import { defineConfig } from 'wxt';

// Chromium build (Chrome, Brave, Opera, Edge): `npm run build` -> .output/chrome-mv3,
// `npm run zip` -> the zip attached to GitHub releases.
export default defineConfig({
  imports: false,
  alias: {
    shared: resolve('src/shared'),
    background: resolve('src/background'),
    popup: resolve('src/popup')
  },
  manifest: {
    name: 'Moodloviny',
    description: 'AI asistent pro řešení Moodle kvízů - OpenAI, Gemini, Claude, OpenRouter',
    permissions: ['storage', 'activeTab'],
    optional_host_permissions: ['https://*/*'],
    host_permissions: [
      'https://api.openai.com/*',
      'https://generativelanguage.googleapis.com/*',
      'https://api.anthropic.com/*',
      'https://openrouter.ai/*'
    ],
    icons: { 16: 'icon.png', 32: 'icon.png', 48: 'icon.png', 128: 'icon.png' },
    action: { default_icon: 'icon.png' }
  }
});
