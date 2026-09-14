import type Config from '../types/config';
import imageToBase64 from 'background/utils/image-to-base64';
import { supportsImageInput } from 'shared/provider';
import type { ChatContentPart, ChatMessage } from 'shared/extension-messages';

const MAX_HISTORY_MESSAGES = 8;
const MAX_HISTORY_CHARACTERS = 12_000;

type History = {
  host: string;
  cmid: string;
  attempt: string;
  history: ChatMessage[];
};

function getInstruction(mode: NonNullable<Config['learningMode']>): string {
  const common = `Respond in the same language as the question. Return valid JSON only, without markdown, using this schema: {"answers":["exact answer text"],"confidence":0.0,"explanation":"short explanation","hint":"short hint","verdict":"review verdict"}. Confidence must be between 0 and 1. For choice questions, copy each selected answer exactly as written and preserve its order. For ordering questions, return answers in the correct order. Never invent an option.`;
  if (mode === 'hint')
    return `${common} Give a useful hint without revealing the answer. Keep answers empty.`;
  if (mode === 'explain') return `${common} Solve the question and briefly explain why.`;
  if (mode === 'review')
    return `${common} Review the student's current answer. Put the assessment in verdict and feedback in explanation.`;
  return `${common} Solve the question. Keep explanation concise.`;
}

async function getContent(
  config: Config,
  questionElement: HTMLElement,
  question: string,
  currentAnswer?: string
): Promise<string | ChatContentPart[]> {
  const mode = config.learningMode ?? 'answer';
  const questionWithAnswer =
    mode === 'review'
      ? `${question}\n\nStudent's current answer: ${currentAnswer || '(empty)'}`
      : question;
  const imageRoot = questionElement.closest('.formulation') ?? questionElement;
  const imagesElements = imageRoot.querySelectorAll('img');

  if (!config.includeImages || !supportsImageInput(config.model) || imagesElements.length === 0) {
    return questionWithAnswer;
  }

  const contentWithImages: ChatContentPart[] = [];
  const base64ImagesResolved = await Promise.allSettled(
    Array.from(imagesElements).map(imgEl => imageToBase64(imgEl))
  );

  for (const result of base64ImagesResolved) {
    if (result.status === 'fulfilled') {
      contentWithImages.push({ type: 'image_url', image_url: { url: result.value } });
    } else if (config.logs) {
      console.error(result.reason);
    }
  }
  contentWithImages.push({ type: 'text', text: questionWithAnswer });
  return contentWithImages;
}

function createNewHistory(): History {
  const urlParams = new URLSearchParams(document.location.search);
  return {
    host: document.location.host,
    cmid: urlParams.get('cmid') ?? '',
    attempt: urlParams.get('attempt') ?? '',
    history: []
  };
}

function loadPastHistory(): History | null {
  try {
    return JSON.parse(sessionStorage.getItem('moodlovinyHistory') ?? 'null') as History | null;
  } catch {
    sessionStorage.removeItem('moodlovinyHistory');
    return null;
  }
}

function areHistoryFromSameQuiz(a: History, b: History): boolean {
  return a.host === b.host && a.cmid === b.cmid && a.attempt === b.attempt;
}

function messageSize(message: ChatMessage): number {
  return typeof message.content === 'string'
    ? message.content.length
    : message.content.reduce(
        (size, part) =>
          size + (part.type === 'text' ? part.text.length : part.image_url.url.length),
        0
      );
}

export function trimHistory(messages: ChatMessage[]): ChatMessage[] {
  const trimmed = messages.slice(-MAX_HISTORY_MESSAGES);
  let size = trimmed.reduce((sum, message) => sum + messageSize(message), 0);
  while (trimmed.length > 2 && size > MAX_HISTORY_CHARACTERS) {
    const removed = trimmed.splice(0, 2);
    size -= removed.reduce((sum, message) => sum + messageSize(message), 0);
  }
  return trimmed;
}

async function getContentWithHistory(
  config: Config,
  questionElement: HTMLElement,
  question: string,
  currentAnswer?: string
): Promise<{ messages: ChatMessage[]; saveResponse?: (response: string) => void }> {
  const mode = config.learningMode ?? 'answer';
  const content = await getContent(config, questionElement, question, currentAnswer);
  const systemMessage: ChatMessage = { role: 'system', content: getInstruction(mode) };
  const message: ChatMessage = { role: 'user', content };
  const historyMessage: ChatMessage = {
    role: 'user',
    content:
      mode === 'review'
        ? `${question}\n\nStudent's current answer: ${currentAnswer || '(empty)'}`
        : question
  };
  if (!config.history) return { messages: [systemMessage, message] };

  const pastHistory = loadPastHistory();
  const newHistory = createNewHistory();
  const history =
    pastHistory && areHistoryFromSameQuiz(pastHistory, newHistory) ? pastHistory : newHistory;
  history.history = trimHistory(history.history);

  return {
    messages: [systemMessage, ...history.history, message],
    saveResponse(response: string) {
      history.history = trimHistory([
        ...history.history,
        historyMessage,
        { role: 'assistant', content: response }
      ]);
      sessionStorage.setItem('moodlovinyHistory', JSON.stringify(history));
    }
  };
}

export function clearStoredHistory(): void {
  sessionStorage.removeItem('moodlovinyHistory');
}

export default getContentWithHistory;
