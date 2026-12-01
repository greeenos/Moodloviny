import { defineBackground } from 'wxt/utils/define-background';
import { startServiceWorker } from '../src/service-worker';

export default defineBackground(() => startServiceWorker());
