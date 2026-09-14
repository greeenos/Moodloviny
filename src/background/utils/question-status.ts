type Status = 'loading' | 'success' | 'warning' | 'error';

function getStatusElement(questionElement: HTMLElement): HTMLDivElement {
  const existing = questionElement.parentElement?.querySelector<HTMLDivElement>(
    ':scope > [data-moodloviny-status]'
  );
  if (existing) return existing;

  const element = document.createElement('div');
  element.dataset.moodlovinyStatus = 'true';
  element.setAttribute('role', 'status');
  element.setAttribute('aria-live', 'polite');
  Object.assign(element.style, {
    margin: '0.4rem 0',
    padding: '0.35rem 0.55rem',
    borderRadius: '0.3rem',
    fontSize: '0.85rem',
    lineHeight: '1.3'
  });
  questionElement.insertAdjacentElement('afterend', element);
  return element;
}

export function showQuestionStatus(
  questionElement: HTMLElement,
  status: Status,
  message: string,
  retry?: () => void
): void {
  const element = getStatusElement(questionElement);
  const colors: Record<Status, [string, string]> = {
    loading: ['#fff8dc', '#705700'],
    success: ['#e8f8ee', '#146b36'],
    warning: ['#fff3cd', '#795500'],
    error: ['#fdebec', '#8a1c24']
  };
  element.replaceChildren(document.createTextNode(message));
  element.style.background = colors[status][0];
  element.style.color = colors[status][1];

  if (retry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Zkusit znovu';
    Object.assign(button.style, { marginLeft: '0.6rem', color: 'inherit', cursor: 'pointer' });
    button.addEventListener('click', event => {
      event.stopPropagation();
      retry();
    });
    element.appendChild(button);
  }
}
