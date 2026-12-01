import { defineContentScript } from 'wxt/utils/define-content-script';
import { startContentScript } from '../src/background';

export default defineContentScript({
  matches: ['*://*/**/mod/quiz/attempt.php*', '*://*/mod/quiz/attempt.php*', 'file:///*'],
  runAt: 'document_end',
  main: startContentScript
});
