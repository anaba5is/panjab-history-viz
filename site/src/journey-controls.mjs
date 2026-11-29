import { renderIcon } from './icons.mjs';

export function createJourneyControls(host, { onStep, onOverview, onExit }) {
  const navigation = document.createElement('div');
  navigation.className = 'journey-navigation';
  host.setAttribute('aria-label', 'Guided map journey');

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
  const overview = control('guided-notes', 'Read overview', button => onOverview(button));
  const exit = control('guided-exit', 'Exit guided map', () => onExit(), 'close');
  overview.className = 'journey-overview';

  const title = document.createElement('span');
  title.id = 'guided-title';
  const position = document.createElement('span');
  position.id = 'guided-position';
  overview.setAttribute('aria-describedby', 'guided-title guided-position');
  overview.append(title, position);

  const caption = document.createElement('p');
  caption.id = 'guided-caption';
  navigation.append(previous, overview, next, exit);
  host.append(navigation, caption);

  function render({ entry, events, event }) {
    const index = events.findIndex(stop => stop.id === event?.id);
    title.textContent = entry.title;
    overview.title = entry.title;
    position.textContent = index < 0 ? 'Resume journey' : `${index + 1} of ${events.length}`;
    previous.setAttribute('aria-disabled', String(index <= 0));
    next.setAttribute('aria-disabled', String(index >= events.length - 1));
    caption.textContent = entry.captions?.[event?.id] ?? '';
    caption.hidden = !caption.textContent;
    host.hidden = false;
  }

  return {
    render,
    hide() { host.hidden = true; },
    focus() { overview.focus({ preventScroll: true }); },
  };
}
