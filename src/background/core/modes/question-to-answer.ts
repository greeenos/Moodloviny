import type GPTAnswer from '../../types/gpt-answer';

type Props = {
  questionElement: HTMLElement;
  gptAnswer: GPTAnswer;
  removeListener: () => void;
};

/**
 * Question to answer mode:
 * Simply turn the question into the answer by clicking on it
 * @param props
 */
function questionToAnswerMode(props: Props) {
  const questionElement = props.questionElement;

  props.removeListener();

  const questionBackup = questionElement.cloneNode(true);
  questionElement.replaceChildren(document.createTextNode(props.gptAnswer.response));
  questionElement.style.whiteSpace = 'pre-wrap';

  // To go back to the question / answer
  questionElement.addEventListener('click', function () {
    const contentIsResponse = questionElement.textContent === props.gptAnswer.response;

    questionElement.style.whiteSpace = contentIsResponse ? 'initial' : 'pre-wrap';
    if (contentIsResponse) {
      questionElement.replaceChildren(
        ...Array.from(questionBackup.childNodes).map(node => node.cloneNode(true))
      );
    } else {
      questionElement.replaceChildren(document.createTextNode(props.gptAnswer.response));
    }
  });
}

export default questionToAnswerMode;
