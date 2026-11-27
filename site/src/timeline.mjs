import { renderIcon } from './icons.mjs';

function timelineEvent(event, image) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'timeline-event';
  button.dataset.timelineEvent = event.id;

  const date = document.createElement('span');
  date.className = 'timeline-event-date';
  date.textContent = event.date;
  const title = document.createElement('span');
  title.className = 'timeline-event-title';
  title.textContent = event.title;

  button.append(date, title);
  if (image) {
    image.className = 'timeline-event-image';
    button.append(image);
  }
  item.append(button);
  return item;
}

export function createTimeline(dock, eras, { onSelect, onSelectEra, onStep, onPlay, imageFor }) {
  const detail = dock.querySelector('#timeline-detail');
  const browse = dock.querySelector('#timeline-browse');
  const segments = dock.querySelector('#timeline-eras');
  const rail = dock.querySelector('#timeline-events');
  const slider = dock.querySelector('#scrubber');
  const markers = dock.querySelector('#scrub-markers');
  const previous = dock.querySelector('#previous');
  const next = dock.querySelector('#next');
  const play = dock.querySelector('#play');
  const trail = dock.querySelector('#trail');
  const eraName = dock.querySelector('#timeline-era-name');
  const eraRange = dock.querySelector('#timeline-era-range');
  const date = dock.querySelector('#timeline-date');
  const title = dock.querySelector('#timeline-title');
  const position = dock.querySelector('#timeline-position');

  let shownEvents = [];
  let stopIndex = 0;

  for (const era of eras) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.era = era.id;
    button.textContent = era.title;
    button.title = era.span;
    button.addEventListener('click', () => onSelectEra(era.id));
    segments.append(button);
  }

  segments.addEventListener('keydown', event => {
    if (!event.target.matches('button') || event.altKey || event.ctrlKey || event.metaKey) return;
    const available = Array.from(segments.children).filter(button => !button.disabled);
    const index = available.indexOf(event.target);
    const destinations = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: available.length - 1 };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    const target = available[destinations[event.key]];
    if (!target) return;
    onSelectEra(target.dataset.era);
    target.focus({ preventScroll: true });
  });
  slider.addEventListener('input', () => onSelect(shownEvents[slider.valueAsNumber]));
  previous.addEventListener('click', () => onStep(-1));
  next.addEventListener('click', () => onStep(1));
  play.addEventListener('click', onPlay);

  function revealSelection() {
    if (detail.hidden) return;

    const button = rail.children[stopIndex]?.firstElementChild;
    if (!button) return;
    const viewport = rail.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    if (item.top < viewport.top) rail.scrollTop += item.top - viewport.top;
    else if (item.bottom > viewport.bottom) rail.scrollTop += item.bottom - viewport.bottom;
  }

  function revealCurrentEra() {
    const current = segments.querySelector('[aria-current]');
    if (!current) return;
    const room = segments.getBoundingClientRect();
    const location = current.getBoundingClientRect();
    if (location.left < room.left || location.right > room.right) {
      segments.scrollLeft += location.left - room.left - (room.width - location.width) / 2;
    }
  }

  new ResizeObserver(revealCurrentEra).observe(segments);

  function setExpanded(expanded, restoreFocus = false) {
    detail.hidden = !expanded;
    browse.setAttribute('aria-expanded', String(expanded));
    dock.toggleAttribute('data-timeline-expanded', expanded);
    if (expanded) revealSelection();
    if (restoreFocus) browse.focus({ preventScroll: true });
  }

  browse.addEventListener('click', () => setExpanded(detail.hidden));
  document.addEventListener('pointerdown', event => {
    if (!detail.hidden && !detail.contains(event.target) && !browse.contains(event.target) && !segments.contains(event.target)) setExpanded(false);
  });
  document.addEventListener('focusin', event => {
    if (!detail.hidden && !dock.contains(event.target)) setExpanded(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || detail.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    setExpanded(false, true);
  }, { capture: true });

  rail.addEventListener('click', event => {
    const button = event.target.closest('.timeline-event');
    if (!button) return;
    onSelect(shownEvents.find(stop => stop.id === button.dataset.timelineEvent));
    setExpanded(false, true);
  });

  rail.addEventListener('keydown', event => {
    if (!event.target.closest('.timeline-event') || event.altKey || event.ctrlKey || event.metaKey) return;

    let target;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') target = stopIndex - 1;
    else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') target = stopIndex + 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = shownEvents.length - 1;
    else return;

    event.preventDefault();
    if (target < 0 || target >= shownEvents.length || target === stopIndex) return;
    onSelect(shownEvents[target]);
    rail.children[target]?.firstElementChild.focus({ preventScroll: true });
  });

  function render({ era, events, eraEvents, selected, trailEnabled }) {
    const erasInView = new Set(events.map(event => event.era));
    const previousEra = segments.querySelector('[aria-current]')?.dataset.era;
    for (const button of segments.children) {
      button.disabled = !erasInView.has(button.dataset.era);
      const current = button.dataset.era === era.id;
      button.tabIndex = current ? 0 : -1;
      if (current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    if (previousEra !== era.id) revealCurrentEra();

    const stopsChanged = eraEvents.length !== shownEvents.length
      || eraEvents.some((event, index) => event !== shownEvents[index]);
    const stop = eraEvents.indexOf(selected);
    if (stopsChanged) {
      shownEvents = eraEvents;
      rail.replaceChildren(...eraEvents.map(event => timelineEvent(event, imageFor(event))));
      markers.replaceChildren(...eraEvents.map(event => {
        const marker = document.createElement('span');
        marker.className = event.featured ? 'scrub-marker is-featured' : 'scrub-marker';
        return marker;
      }));
    }

    for (const [index, item] of Array.from(rail.children).entries()) {
      const button = item.firstElementChild;
      button.tabIndex = index === stop ? 0 : -1;
      if (index === stop) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    }

    slider.min = 0;
    slider.max = eraEvents.length - 1;
    slider.value = stop;
    slider.disabled = eraEvents.length < 2;
    slider.setAttribute('aria-valuetext', `${selected.date}, ${selected.title}`);
    markers.style.setProperty('--progress', `${100 * stop / Math.max(1, eraEvents.length - 1)}%`);
    date.textContent = selected.date;
    title.textContent = selected.title;
    title.title = selected.title;
    eraName.textContent = era.title;
    eraRange.textContent = era.span;
    position.textContent = `${stop + 1} of ${eraEvents.length}`;
    previous.disabled = selected === events[0];
    next.disabled = selected === events.at(-1);
    trail.setAttribute('aria-pressed', String(trailEnabled));
    if (stopsChanged || stop !== stopIndex) {
      stopIndex = stop;
      revealSelection();
    }
  }

  function setPlaying(playing) {
    const label = playing ? 'Pause timeline' : 'Play timeline';
    renderIcon(play, playing ? 'pause' : 'play');
    play.title = label;
    play.setAttribute('aria-label', label);
    play.setAttribute('aria-pressed', String(playing));
  }

  return { render, setPlaying };
}
