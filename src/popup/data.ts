export const globalData: {
  actualMode: 'autocomplete' | 'clipboard' | 'question-to-answer';
} = { actualMode: 'autocomplete' };

export const inputsCheckbox = [
  'logs',
  'title',
  'cursor',
  'typing',
  'mouseover',
  'infinite',
  'timeout',
  'history',
  'includeImages'
];
export const mode = document.querySelector('#mode')!;
export const modes = mode.querySelectorAll('button')!;
