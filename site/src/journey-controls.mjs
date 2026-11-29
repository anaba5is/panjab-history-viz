import { renderIcon } from './icons.mjs';

export function createJourneyControls(host, { onStep, onOverview, onExit, onContinue }) {
  const navigation = document.createElement('div');
  navigation.className = 'journey-navigation';
  host.setAttribute('aria-label', 'Guided map journey');
  const eventPanel = host.closest('#event-panel');
  const preview = eventPanel.querySelector('.event-preview');

  function control(id, label, action, icon) {
    const button = document.createElement('button');
    button.id = id;
    button.type = 'button';
    button.setAttribute('aria-label', label);
    if (icon) {
      button.className = 'journey-icon';
      button.title = label;
      renderIcon(button, icon);
    }
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') !== 'true') action(button);
    });
    return button;
  }

  const previous = control('guided-previous', 'Previous guided stop', () => onStep(-1), 'left');
  const next = control('guided-next', 'Next guided stop', () => onStep(1), 'right');
  const previousText = document.createElement('span');
  const nextText = document.createElement('span');
  previousText.className = nextText.className = 'journey-step-label';
  previousText.textContent = 'Prev';
  previous.append(previousText);
  next.append(nextText);
  const overview = control('guided-notes', 'Read overview', button => onOverview(button));
  const exit = control('guided-exit', 'Exit guided map', () => onExit(), 'close');
  overview.className = 'journey-overview';

  const title = document.createElement('span');
  title.id = 'guided-title';
  const position = document.createElement('span');
  position.id = 'guided-position';
  overview.setAttribute('aria-describedby', 'guided-title guided-position');
  overview.append(title);

  const caption = document.createElement('p');
  caption.id = 'guided-caption';
  const bookend = document.createElement('div');
  bookend.className = 'journey-bookend';
  const bookendTitle = document.createElement('h1');
  bookendTitle.id = 'journey-bookend-title';
  const bookendDescription = document.createElement('p');
  const continueButton = document.createElement('button');
  continueButton.className = 'primary-button';
  continueButton.type = 'button';
  continueButton.addEventListener('click', onContinue);
  bookend.append(bookendTitle, bookendDescription, continueButton);
  navigation.append(overview, previous, position, next, exit);
  host.append(navigation, caption, bookend);

  function positionControls() {
    const inHeader = !host.hidden && bookend.hidden && host.hasAttribute('data-journey');
    const before = inHeader ? preview : null;
    if (host.nextElementSibling === before) return;
    const focused = host.contains(document.activeElement) && document.activeElement;
    eventPanel.insertBefore(host, before);
    if (focused && !host.hidden) focused.focus({ preventScroll: true });
  }

  function showBookend(show) {
    bookend.hidden = !show;
    eventPanel.toggleAttribute('data-journey-bookend', show);
    eventPanel.setAttribute('aria-labelledby', show ? bookendTitle.id : 'event-title');
  }

  function render({ entry, events, event, phase, type }) {
    if (type === 'journey') host.dataset.journey = entry.id;
    else delete host.dataset.journey;
    const isBookend = phase === 'opening' || phase === 'ending';
    const ending = phase === 'ending';
    showBookend(isBookend);
    navigation.hidden = isBookend;
    if (isBookend) {
      bookendTitle.textContent = entry.title;
      bookendDescription.textContent = ending
        ? 'The line joins the stops in reading order.'
        : `${events.length} stops · ${entry.span}`;
      continueButton.textContent = ending ? 'Explore the atlas' : 'Begin journey';
    }

    const index = events.findIndex(stop => stop.id === event?.id);
    title.textContent = entry.title;
    overview.title = entry.title;
    position.textContent = index < 0 ? 'Resume journey' : `${index + 1} of ${events.length}`;
    previous.setAttribute('aria-disabled', String(index <= 0));
    const last = index === events.length - 1;
    const nextLabel = last && type === 'journey' ? 'Finish journey' : 'Next guided stop';
    nextText.textContent = last ? 'Finish' : 'Next';
    next.setAttribute('aria-disabled', String(last && type !== 'journey'));
    next.setAttribute('aria-label', nextLabel);
    next.title = nextLabel;
    caption.textContent = entry.captions?.[event?.id] ?? '';
    caption.hidden = isBookend || !caption.textContent;
    host.hidden = false;
    positionControls();
  }

  return {
    render,
    hide() {
      showBookend(false);
      host.hidden = true;
      positionControls();
    },
    focus() { (bookend.hidden ? overview : continueButton).focus({ preventScroll: true }); },
    focusNext() { next.focus({ preventScroll: true }); },
  };
}
