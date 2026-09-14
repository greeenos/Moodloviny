import type { Provider } from 'shared/provider';

type Config = {
  provider?: Provider;
  apiKey: string;
  model: string;
  code?: string;
  infinite?: boolean;
  typing?: boolean;
  mouseover?: boolean;
  cursor?: boolean;
  logs?: boolean;
  title?: boolean;
  timeout?: boolean;
  history?: boolean;
  includeImages?: boolean;
  mode?: 'autocomplete' | 'question-to-answer' | 'clipboard';
  baseURL?: string;
  maxTokens?: number;
  minConfidence?: number;
  learningMode?: 'answer' | 'hint' | 'explain' | 'review';
};

export default Config;
