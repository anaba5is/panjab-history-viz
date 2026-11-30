import { renderIcon } from './icons.mjs';

const eraNames = {
  origins: 'Origins', crossroads: 'Crossroads', sultanates: 'Sultanates', gurus: 'Gurus',
  khalsa: 'Khalsa', empire: 'Sikh Empire', colonial: 'British rule', modern: 'Partition',
};

export function createTimeline(dock, eras, { onSelect, onSelectEra, onStep, onPlay, onBrowse }) {
  const segments = dock.querySelector('#eras');
  const scroll = segments.parentElement;
  const eraPicker = dock.querySelector('#era-picker');
  const slider = dock.querySelector('#scrubber');
  const markers = dock.querySelector('#scrub-markers');
  const previous = dock.querySelector('#previous');
  const next = dock.querySelector('#next');
  const play = dock.querySelector('#play');
  const browse = dock.querySelector('#era-index');
  const startDate = dock.querySelector('#timeline-start');
  const currentDate = dock.querySelector('#timeline-current');
  const eraName = dock.querySelector('#timeline-era-name');
  const eraSpan = dock.querySelector('#timeline-era-span');
  const eraPosition = dock.querySelector('#timeline-era-position');
  const endDate = dock.querySelector('#timeline-end');
  let shownEvents = [];

  for (const era of eras) {
    const shortName = eraNames[era.id] ?? era.title;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'era-button';
    button.dataset.era = era.id;
    button.setAttribute('aria-label', era.title);
    button.setAttribute('aria-description', era.span);
    button.title = `${era.title} · ${era.span}`;
    for (const label of [shortName, era.span]) {
      const span = document.createElement('span');
      span.textContent = label;
      button.append(span);
    }
    button.addEventListener('click', () => onSelectEra(era.id));
    segments.append(button);
    const option = new Option(shortName, era.id);
    option.setAttribute('aria-label', `${era.title} · ${era.span}`);
    eraPicker.add(option);
  }

  eraPicker.addEventListener('change', () => onSelectEra(eraPicker.value));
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
  browse.addEventListener('click', event => onBrowse(event.currentTarget));

  function maskPartialLabels() {
    const viewport = scroll.getBoundingClientRect();
    const clipped = scroll.scrollWidth > scroll.clientWidth + 1;
    scroll.toggleAttribute('data-scrollable', clipped);
    for (const button of segments.children) {
      const text = button.firstElementChild.getBoundingClientRect();
      button.toggleAttribute('data-partial', clipped && (text.left < viewport.left + 5 || text.right > viewport.right - 5));
    }
  }

  function revealCurrentEra() {
    const current = segments.querySelector('[aria-current]');
    if (!current || !scroll.clientWidth) return;
    const viewport = scroll.getBoundingClientRect();
    const cell = current.getBoundingClientRect();
    if (scroll.scrollWidth > scroll.clientWidth + 1) {
      scroll.scrollLeft += cell.left - viewport.left - (viewport.width - cell.width) / 2;
    }
    maskPartialLabels();
  }

  scroll.addEventListener('scroll', maskPartialLabels, { passive: true });
  const eraResize = new ResizeObserver(revealCurrentEra);
  eraResize.observe(scroll);
  eraResize.observe(segments);

  function render({ era, events, eraEvents, selected }) {
    const erasInView = new Set(events.map(event => event.era));
    const previousEra = segments.querySelector('[aria-current]')?.dataset.era;
    for (const button of segments.children) {
      button.disabled = !erasInView.has(button.dataset.era);
      const current = button.dataset.era === era.id;
      button.tabIndex = current ? 0 : -1;
      if (current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    for (const option of eraPicker.options) option.disabled = !erasInView.has(option.value);
    eraPicker.value = era.id;
    if (previousEra !== era.id) revealCurrentEra();

    const stop = eraEvents.indexOf(selected);
    const stopsChanged = eraEvents.length !== shownEvents.length
      || eraEvents.some((event, index) => event !== shownEvents[index]);
    if (stopsChanged) {
      shownEvents = eraEvents;
      markers.replaceChildren(...eraEvents.map(event => {
        const marker = document.createElement('span');
        marker.className = event.featured ? 'scrub-marker is-featured' : 'scrub-marker';
        return marker;
      }));
    }

    eraName.textContent = `${eraNames[era.id] ?? era.title} · `;
    eraSpan.textContent = era.span;
    eraPosition.textContent = `· ${stop + 1} of ${eraEvents.length}`;
    slider.min = 0;
    slider.max = Math.max(0, eraEvents.length - 1);
    slider.value = stop;
    slider.disabled = eraEvents.length < 2;
    slider.setAttribute('aria-valuetext', `${selected.date}, ${selected.title}`);
    markers.style.setProperty('--progress', `${100 * stop / Math.max(1, eraEvents.length - 1)}%`);
    startDate.textContent = stop > 0 ? eraEvents[0].date : '';
    currentDate.textContent = selected.date;
    currentDate.title = selected.date;
    endDate.textContent = stop < eraEvents.length - 1 ? eraEvents.at(-1).date : '';
    previous.disabled = selected === events[0];
    next.disabled = selected === events.at(-1);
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
