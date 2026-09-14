import type Config from '../types/config';
import Logs from 'background/utils/logs';
import getChatGPTResponse from './get-response';
import createAndNormalizeQuestion from './create-question';
import clipboardMode from './modes/clipboard';
import questionToAnswerMode from './modes/question-to-answer';
import autoCompleteMode from './modes/autocomplete';
import { showQuestionStatus } from 'background/utils/question-status';

type Props = {
  config: Config;
  questionElement: HTMLElement;
  form: HTMLElement;
  inputQuery: string;
  removeListener: () => void;
};

function getCurrentAnswer(inputs: NodeListOf<HTMLElement>): string {
  return Array.from(inputs)
    .map(element => {
      if (element instanceof HTMLInputElement) {
        if ((element.type === 'checkbox' || element.type === 'radio') && !element.checked)
          return '';
        return element.type === 'checkbox' || element.type === 'radio'
          ? element.parentElement?.textContent?.trim() || element.value
          : element.value;
      }
      if (element instanceof HTMLSelectElement)
        return element.selectedOptions[0]?.textContent?.trim() || '';
      if (element instanceof HTMLTextAreaElement) return element.value;
      return element.textContent?.trim() || '';
    })
    .filter(Boolean)
    .join('\n');
}

async function reply(props: Props): Promise<void> {
  if (props.config.cursor) props.questionElement.style.cursor = 'wait';
  showQuestionStatus(props.questionElement, 'loading', 'Moodloviny: zpracovávám otázku…');

  const question = createAndNormalizeQuestion(props.form);
  const inputList: NodeListOf<HTMLElement> = props.form.querySelectorAll(props.inputQuery);

  try {
    const gptAnswer = await getChatGPTResponse(
      props.config,
      props.questionElement,
      question,
      getCurrentAnswer(inputList)
    );

    if (props.config.logs) {
      Logs.question(question);
      Logs.response(gptAnswer);
    }

    const learningMode = props.config.learningMode ?? 'answer';
    if (learningMode !== 'answer') {
      questionToAnswerMode({
        gptAnswer,
        questionElement: props.questionElement,
        removeListener: props.removeListener
      });
      showQuestionStatus(
        props.questionElement,
        'success',
        'Moodloviny: studijní odpověď je připravena.'
      );
      return;
    }

    const minConfidence = props.config.minConfidence ?? 0.58;
    if (
      props.config.mode === 'autocomplete' &&
      gptAnswer.confidence !== undefined &&
      gptAnswer.confidence < minConfidence
    ) {
      throw new Error(
        `Nízká jistota modelu (${Math.round(gptAnswer.confidence * 100)} %). Odpověď nebyla vyplněna.`
      );
    }

    switch (props.config.mode) {
      case 'clipboard':
        clipboardMode({ ...props, gptAnswer });
        break;
      case 'question-to-answer':
        questionToAnswerMode({ ...props, gptAnswer });
        break;
      case 'autocomplete':
      default:
        autoCompleteMode({ ...props, inputList, gptAnswer });
        break;
    }

    const confidence =
      gptAnswer.confidence === undefined
        ? ''
        : ` · jistota ${Math.round(gptAnswer.confidence * 100)} %`;
    showQuestionStatus(props.questionElement, 'success', `Moodloviny: hotovo${confidence}`);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    if (props.config.logs) console.error(error);
    showQuestionStatus(
      props.questionElement,
      'error',
      `Moodloviny: ${message}`,
      () => void reply(props)
    );
  } finally {
    if (props.config.cursor) props.questionElement.style.cursor = 'pointer';
  }
}

export default reply;
