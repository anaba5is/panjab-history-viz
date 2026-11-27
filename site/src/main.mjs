import { eras, history, isSikhEvent, defaultEventId } from './data/chronology.mjs';
import { artwork } from './artwork.mjs';
import { renderIcon } from './icons.mjs';
import { createMap } from './map.mjs';

const element = id => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const eraTrack = element('eras');
const timeline = element('scrubber');
const story = element('story');
const eventIndex = element('event-index');
const guide = element('atlas-guide');
const layerControl = element('layers');
const territoryKey = element('territories');
const territoryList = element('territory-list');
const yearInput = element('map-year');
const calendarEra = element('map-era');
const search = element('search');
const skipLink = element('skip-link');
const category = element('category');
const indexEra = element('index-era');
const layers = Object.fromEntries([...layerControl.querySelectorAll('input')].map(input => [input.name, input.checked]));

let selected = eventFromURL() ?? history.find(event => event.id === defaultEventId) ?? history[0];
let trailEnabled = false;
let playback = null;
let previousSelection;
let closeTarget;
let visibleEra;
let displayedArt;
let previewArt;
let indexOpener;
let mapYear;
let mapContext;
let selectedTerritory;
const searchableText = new Map(history.map(event => [
  event.id,
  normalize([event.title, event.place, event.date, event.year, event.summary, ...event.body,
    eras.find(era => era.id === event.era).title].join(' ')),
]));

const dock = element('chronology');
const atlas = element('atlas');
new ResizeObserver(() => {
  const height = Math.ceil(dock.getBoundingClientRect().height + parseFloat(getComputedStyle(dock).marginBottom));
  atlas.style.setProperty('--dock-height', `${height}px`);
}).observe(dock);

const map = createMap(element('map'), {
  onSelect: id => {
    const event = history.find(item => item.id === id);
    if (event) select(event, { open: event.id === selected.id });
  },
  onCameraChange: mode => {
    element('world-view').setAttribute('aria-pressed', String(mode === 'globe'));
    element('region-view').setAttribute('aria-pressed', String(mode === 'region'));
  },
  onTerritorySelect: id => {
    selectTerritory(id, { reveal: true });
  },
});

for (const node of document.querySelectorAll('[data-icon]')) renderIcon(node);
for (const era of eras) {
  indexEra.add(new Option(era.title, era.id));
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'era-button';
  button.dataset.era = era.id;
  for (const label of [era.title, era.span]) {
    const span = document.createElement('span');
    span.textContent = label;
    button.append(span);
  }
  button.addEventListener('click', () => {
    if (selected.era === era.id) return;
    const events = activeEvents().filter(event => event.era === era.id);
    select(events.find(event => event.featured) ?? events[0]);
  });
  eraTrack.append(button);
}

function eventFromURL() {
  return history.find(event => location.hash.slice(1) === event.id);
}

function activeEvents() {
  return trailEnabled ? history.filter(isSikhEvent) : history;
}

function updateMap(eraEvents = activeEvents().filter(event => event.era === selected.era)) {
  map.update({ event: selected, events: eraEvents, layers, year: mapYear ?? selected.year });
  mapContext = map.getContext();
  renderTerritoryKey();
}

function formatYear(year) {
  return year < 0 ? `${(-year).toLocaleString('en')} BCE` : `${year} CE`;
}

function sourceLink(source) {
  const link = document.createElement('a');
  link.href = source.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = source.title;
  return link;
}

function renderTerritoryDetail() {
  const territory = mapContext.territories.find(item => item.id === selectedTerritory);
  const detail = element('territory-detail');
  detail.hidden = !territory;
  if (territory) {
    detail.textContent = `${territory.name}. ${territory.note ?? `${formatYear(territory.from)} to ${formatYear(territory.to)} in the source reconstruction.`}`;
  }

  const sources = new Map();
  for (const source of [territory?.source, mapContext.source]) {
    if (source) sources.set(source.url, source);
  }
  element('territory-source').replaceChildren(...[...sources.values()].map(sourceLink));
  for (const button of territoryList.querySelectorAll('button')) {
    if (button.value === selectedTerritory) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}

function renderTerritoryKey() {
  const year = mapYear ?? selected.year;
  text('territory-title', `${mapContext.title ?? 'Territories'} · ${formatYear(year)}`);
  text('territory-note', mapContext.territories.length ? mapContext.note : 'This date has no regional territory records.');
  element('return-to-story-date').hidden = mapYear === undefined;
  text('map-year-status', `Map: ${formatYear(year)}`);
  calendarEra.value = year < 0 ? 'bce' : 'ce';
  yearInput.value = Math.abs(year);
  updateMapYearLimit();

  const entries = mapContext.territories.map(territory => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.className = 'territory-entry';
    button.type = 'button';
    button.value = territory.id;
    if (!territory.polygons.length) button.dataset.marker = '';
    const swatch = document.createElement('span');
    swatch.className = 'swatch';
    swatch.setAttribute('aria-hidden', 'true');
    if (territory.color) swatch.style.setProperty('--swatch', territory.color);
    const label = document.createElement('span');
    label.textContent = territory.name;
    button.append(swatch, label);
    item.append(button);
    return item;
  });
  territoryList.replaceChildren(...entries);
  renderTerritoryDetail();
}

function selectTerritory(id, { reveal = false } = {}) {
  const territory = mapContext?.territories.find(item => item.id === id);
  if (!territory) return;
  if (reveal) territoryKey.open = true;
  if (!layers.history) {
    layers.history = true;
    layerControl.querySelector('[name="history"]').checked = true;
    updateMap();
  }
  selectedTerritory = territory.id;
  renderTerritoryDetail();
  map.focusTerritory(territory.id);
}

function updateMapYearLimit() {
  const limit = calendarEra.value === 'bce' ? -history[0].year : history.at(-1).year;
  yearInput.max = limit;
}

function setMapYear(year) {
  mapYear = year === selected.year ? undefined : year;
  selectedTerritory = undefined;
  updateMap();
}

function render({ announce = false } = {}) {
  const era = eras.find(item => item.id === selected.era);
  const events = activeEvents();
  const eraEvents = events.filter(event => event.era === era.id);
  const index = events.indexOf(selected);
  const stop = eraEvents.indexOf(selected);
  text('event-era', era.title);
  text('event-date', selected.date);
  text('event-title', selected.title);
  text('event-place', selected.place);
  text('event-summary', selected.summary);
  text('read-label', selected.featured ? 'Read the story' : 'Read the entry');
  renderPreview(artwork[selected.id]);

  for (const button of eraTrack.children) {
    button.disabled = !events.some(event => event.era === button.dataset.era);
    if (button.dataset.era === era.id) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  const eraKey = era.id + (trailEnabled ? ':sikh' : '');
  if (visibleEra !== eraKey) {
    visibleEra = eraKey;
    const markers = eraEvents.map(event => {
      const marker = document.createElement('span');
      marker.className = event.featured ? 'scrub-marker is-featured' : 'scrub-marker';
      return marker;
    });
    element('scrub-markers').replaceChildren(...markers);
    const activeButton = eraTrack.querySelector('[aria-current]');
    const scroll = eraTrack.parentElement;
    const left = activeButton.offsetLeft - (scroll.clientWidth - activeButton.offsetWidth) / 2;
    scroll.scrollTo({ left, behavior: 'instant' });
  }
  timeline.min = 0;
  timeline.max = eraEvents.length - 1;
  timeline.value = stop;
  timeline.disabled = eraEvents.length < 2;
  timeline.setAttribute('aria-valuetext', `${selected.date}, ${selected.title}`);
  element('scrub-markers').style.setProperty('--progress', `${100 * stop / Math.max(1, eraEvents.length - 1)}%`);
  text('timeline-start', stop > 0 ? eraEvents[0].date : '');
  text('timeline-current', selected.date);
  text('timeline-end', stop < eraEvents.length - 1 ? eraEvents.at(-1).date : '');
  element('previous').disabled = index === 0;
  element('next').disabled = index === events.length - 1;
  element('trail').setAttribute('aria-pressed', String(trailEnabled));
  updateMap(eraEvents);
  if (story.open) renderStory();
  if (announce) text('announcement', `${selected.date}. ${selected.title}. ${selected.place}.`);
}

function select(event, { open = false, keepPlaying = false, save = true } = {}) {
  if (!event) return;
  if (!keepPlaying) stopPlayback();
  if (trailEnabled && !isSikhEvent(event)) trailEnabled = false;
  selected = event;
  mapYear = undefined;
  selectedTerritory = undefined;
  if (save && location.hash !== '#' + event.id) {
    const url = new URL(location.href);
    url.hash = event.id;
    window.history.replaceState(null, '', url);
  }
  render({ announce: true });
  if (open) openStory();
}

function step(direction, keepPlaying = false) {
  const events = activeEvents();
  const event = events[events.indexOf(selected) + direction];
  if (!event) return false;
  select(event, { keepPlaying });
  return true;
}

function stopPlayback() {
  if (playback === null) return;
  window.clearInterval(playback);
  playback = null;
  updatePlayButton();
}

function updatePlayButton() {
  const playing = playback !== null;
  const button = element('play');
  const label = playing ? 'Pause timeline' : 'Play timeline';
  renderIcon(button, playing ? 'pause' : 'play');
  button.title = label;
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed', String(playing));
}

function togglePlayback() {
  if (playback !== null) {
    stopPlayback();
    return;
  }
  const events = activeEvents();
  if (selected === events.at(-1)) select(events[0]);
  playback = window.setInterval(() => {
    if (!step(1, true) || selected === activeEvents().at(-1)) stopPlayback();
  }, 3600);
  updatePlayButton();
}

function renderStory() {
  const era = eras.find(item => item.id === selected.era);
  for (const [key, value] of Object.entries({
    era: era.title, date: selected.date, title: selected.title,
    place: selected.place, summary: selected.summary, note: selected.mapNote ?? '',
  })) text('story-' + key, value);
  const paragraphs = selected.body.map(value => {
    const p = document.createElement('p');
    p.textContent = value;
    return p;
  });
  element('story-body').replaceChildren(...paragraphs);
  element('story-note').hidden = !selected.mapNote;
  const sources = selected.sources.map(source => {
    const li = document.createElement('li');
    li.append(sourceLink(source));
    return li;
  });
  element('story-sources').replaceChildren(...sources);
  element('story-sources').parentElement.open = false;
  renderArtwork(artwork[selected.id]);
  const events = activeEvents();
  element('story-prev').disabled = events.indexOf(selected) === 0;
  element('story-next').disabled = selected === events.at(-1);
  story.scrollTop = 0;
}

function artworkImage(art, { describe = false, lazy = false } = {}) {
  const image = new Image();
  image.src = art.src ?? new URL(`../assets/stories/${art.file}`, import.meta.url);
  image.alt = describe ? art.alt ?? '' : '';
  image.decoding = 'async';
  if (lazy) image.loading = 'lazy';
  image.addEventListener('error', () => image.remove(), { once: true });
  return image;
}

function setArtPosition(container, art) {
  container.style.setProperty('--art-position', art.position ?? 'center');
  container.style.setProperty('--art-mobile-position', art.mobilePosition ?? art.position ?? 'center');
}

function renderPreview(art) {
  if (art === previewArt) return;
  previewArt = art;
  const preview = element('event-preview');
  preview.hidden = !art;
  preview.replaceChildren();
  if (!art) return;
  const image = artworkImage(art);
  image.addEventListener('error', () => { if (art === previewArt) preview.hidden = true; }, { once: true });
  setArtPosition(preview, art);
  preview.append(image);
}

function renderArtwork(art) {
  if (art === displayedArt) return;
  displayedArt = art;
  const scene = element('story-scene');
  const credit = element('image-credit');
  scene.replaceChildren();
  credit.replaceChildren();
  credit.hidden = !art;
  if (!art) return;
  setArtPosition(scene, art);
  scene.append(artworkImage(art, { describe: true }));
  credit.append(sourceLink({ title: art.credit, url: art.url }));
  if (art.licenseUrl) {
    credit.append(' · ', sourceLink({ title: 'License', url: art.licenseUrl }));
  }
}

function openStory() {
  stopPlayback();
  if (story.open) return;
  closeTarget = document.activeElement;
  renderStory();
  story.showModal();
}

function normalize(value) {
  return value.normalize('NFD').replace(/\p{Mark}/gu, '').toLowerCase();
}

function renderIndex() {
  const query = normalize(search.value).trim().split(/\s+/).filter(Boolean);
  const matches = activeEvents().filter(event => {
    if (indexEra.value && indexEra.value !== event.era) return false;
    if (category.value && category.value !== event.category) return false;
    const haystack = searchableText.get(event.id);
    return query.every(term => haystack.includes(term));
  });
  text('result-count', matches.length ? `${matches.length} ${matches.length === 1 ? 'event' : 'events'}${trailEnabled ? ' on the Sikh history trail' : ''}` : 'No matching events.');
  const entries = matches.map(event => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.className = 'index-event';
    button.type = 'button';
    const date = document.createElement('time');
    const details = document.createElement('span');
    const title = document.createElement('strong');
    const place = document.createElement('small');
    date.textContent = event.date;
    title.textContent = event.title;
    place.textContent = event.place;
    details.append(title, place);
    button.append(date, details);
    const art = artwork[event.id];
    if (art) {
      const thumb = artworkImage(art, { lazy: true });
      thumb.style.objectPosition = art.mobilePosition ?? art.position ?? 'center';
      button.append(thumb);
    }
    button.addEventListener('click', () => {
      eventIndex.close();
      select(event, { open: true });
      closeTarget = indexOpener;
    });
    li.append(button);
    return li;
  });
  element('index-list').replaceChildren(...entries);
}

function openIndex(opener, era = '') {
  stopPlayback();
  indexOpener = opener;
  indexEra.value = era;
  search.value = '';
  category.value = '';
  renderIndex();
  eventIndex.showModal();
}

for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

skipLink.addEventListener('click', event => {
  event.preventDefault();
  dock.focus();
  dock.scrollIntoView({ block: 'nearest' });
});
element('read').addEventListener('click', openStory);
element('previous').addEventListener('click', () => step(-1));
element('next').addEventListener('click', () => step(1));
element('play').addEventListener('click', togglePlayback);
element('story-prev').addEventListener('click', () => {
  if (step(-1)) element('story-title').focus({ preventScroll: true });
});
element('story-next').addEventListener('click', () => {
  if (step(1)) element('story-title').focus({ preventScroll: true });
});
element('story-map').addEventListener('click', () => {
  closeTarget = element('map').querySelector('.atlas-map-svg');
  story.close();
  map.focusEvent();
});
element('story-title').tabIndex = -1;
element('zoom-in').addEventListener('click', () => map.zoomIn());
element('zoom-out').addEventListener('click', () => map.zoomOut());
element('reset-map').addEventListener('click', () => map.reset());
element('world-view').addEventListener('click', () => map.showGlobe());
element('region-view').addEventListener('click', () => map.focusRegion());
element('browse').addEventListener('click', event => openIndex(event.currentTarget));
element('era-index').addEventListener('click', event => openIndex(event.currentTarget, selected.era));
element('method').addEventListener('click', () => {
  stopPlayback();
  guide.showModal();
});
element('trail').addEventListener('click', () => {
  if (trailEnabled) {
    trailEnabled = false;
    select(previousSelection ?? selected);
    return;
  }
  previousSelection = selected;
  trailEnabled = true;
  select(isSikhEvent(selected) ? selected : activeEvents()[0]);
});
layerControl.addEventListener('change', event => {
  layers[event.target.name] = event.target.checked;
  updateMap();
});
for (const disclosure of [layerControl, territoryKey]) {
  disclosure.addEventListener('toggle', () => {
    if (disclosure.open) (disclosure === layerControl ? territoryKey : layerControl).open = false;
  });
}
document.addEventListener('pointerdown', event => {
  if (event.target.closest('.map-tools, [data-territory-button]')) return;
  layerControl.open = false;
  territoryKey.open = false;
});
territoryList.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) selectTerritory(button.value);
});
calendarEra.addEventListener('change', updateMapYearLimit);
element('map-year-form').addEventListener('submit', event => {
  event.preventDefault();
  stopPlayback();
  setMapYear(yearInput.valueAsNumber * (calendarEra.value === 'bce' ? -1 : 1));
});
element('return-to-story-date').addEventListener('click', () => {
  setMapYear(selected.year);
  territoryKey.querySelector('summary').focus({ preventScroll: true });
});
timeline.addEventListener('input', () => {
  const eraEvents = activeEvents().filter(event => event.era === selected.era);
  select(eraEvents[timeline.valueAsNumber]);
});
search.addEventListener('input', renderIndex);
category.addEventListener('change', renderIndex);
indexEra.addEventListener('change', renderIndex);
story.addEventListener('close', () => {
  const target = closeTarget?.isConnected
    ? closeTarget
    : element('map').querySelector('.atlas-map-svg');
  target?.focus({ preventScroll: true });
  closeTarget = null;
});

document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); });
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || story.open || guide.open || eventIndex.open) return;
  const disclosure = layerControl.open ? layerControl : territoryKey.open ? territoryKey : null;
  if (event.key === 'Escape' && disclosure) {
    disclosure.open = false;
    disclosure.querySelector('summary').focus({ preventScroll: true });
    event.preventDefault();
  }
  if (event.target.closest?.('input, select, button, [role="button"], #map')) return;
  if (event.key === 'ArrowLeft' && step(-1)) event.preventDefault();
  if (event.key === 'ArrowRight' && step(1)) event.preventDefault();
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#chronology') return;
  select(eventFromURL() ?? history.find(event => event.id === defaultEventId) ?? history[0], { save: false });
});

render();
updatePlayButton();
