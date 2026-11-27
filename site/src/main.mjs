import { eras, history, isSikhEvent, defaultEventId } from './data/chronology.mjs';
import { artwork } from './artwork.mjs';
import { renderIcon } from './icons.mjs';
import { createMap } from './map.mjs';
import { createTimeline } from './timeline.mjs';

const element = id => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const story = element('story');
const wideStory = matchMedia('(min-width: 960px)');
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
const eventsById = new Map(history.map(event => [event.id, event]));
const erasById = new Map(eras.map(era => [era.id, era]));
const sikhTrail = history.filter(isSikhEvent);
const defaultEvent = eventsById.get(defaultEventId) ?? history[0];

let selected = eventFromURL() ?? defaultEvent;
let trailEnabled = false;
let playback = null;
let previousSelection;
let closeTarget;
let displayedArt;
let previewArt;
let indexOpener;
let mapYear;
let mapContext;
let selectedTerritory;
const searchableText = new Map(history.map(event => [
  event.id,
  normalize([event.title, event.place, event.date, event.year, event.summary, ...event.body,
    erasById.get(event.era).title].join(' ')),
]));

const dock = element('chronology');
const timeline = createTimeline(dock, eras, {
  onSelect: select,
  onSelectEra: id => {
    if (selected.era === id) return;
    const events = activeEvents().filter(event => event.era === id);
    select(events.find(event => event.featured) ?? events[0]);
  },
  onStep: step,
  onPlay: togglePlayback,
  imageFor: eventThumbnail,
});
const atlas = element('atlas');
const eventPanel = element('event-panel');
const eventHandle = element('event-handle');
const mapToolsToggle = element('toggle-map-tools');
let panelEvent;
let panelTransition;
new ResizeObserver(() => {
  const height = Math.ceil(dock.getBoundingClientRect().height + parseFloat(getComputedStyle(dock).marginBottom));
  atlas.style.setProperty('--dock-height', `${height}px`);
}).observe(dock);

const map = createMap(element('map'), {
  onSelect: id => {
    const event = eventsById.get(id);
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
for (const era of eras) indexEra.add(new Option(era.title, era.id));

function eventFromURL() {
  return eventsById.get(location.hash.slice(1));
}

function activeEvents() {
  return trailEnabled ? sikhTrail : history;
}

function sideReaderOpen() {
  return story.open && story.dataset.presentation === 'side';
}

function updateMap(eraEvents = activeEvents().filter(event => event.era === selected.era)) {
  map.update({ event: selected, events: eraEvents, layers, year: mapYear ?? selected.year, followPlayback: playback !== null, followStory: sideReaderOpen() });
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
  atlas.toggleAttribute('data-year-override', mapYear !== undefined);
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
  stopPlayback();
  if (reveal) {
    if (getComputedStyle(mapToolsToggle).display !== 'none') setCompactTools(true);
    territoryKey.open = true;
  }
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
  const era = erasById.get(selected.era);
  const events = activeEvents();
  const eraEvents = events.filter(event => event.era === era.id);
  text('event-era', era.title);
  text('event-date', selected.date);
  text('event-title', selected.title);
  text('event-place', selected.place);
  text('event-summary', selected.summary);
  text('read-label', selected.featured ? 'Read the story' : 'Read the entry');
  renderPreview(artwork[selected.id]);
  if (panelEvent && panelEvent !== selected.id && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    panelTransition?.cancel();
    panelTransition = eventPanel.querySelector('.event-details').animate(
      [{ opacity: .25, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }
  panelEvent = selected.id;

  timeline.render({ era, events, eraEvents, selected, trailEnabled });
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
  timeline.setPlaying(false);
}

function togglePlayback() {
  if (playback !== null) {
    stopPlayback();
    return;
  }
  if (mapYear !== undefined) setMapYear(selected.year);
  const events = activeEvents();
  playback = window.setInterval(() => {
    if (!step(1, true) || selected === activeEvents().at(-1)) stopPlayback();
  }, 3600);
  if (selected === events.at(-1)) select(events[0], { keepPlaying: true });
  else if (sideReaderOpen()) map.focusStory();
  else map.focusPlayback();
  timeline.setPlaying(true);
}

function renderStory() {
  const era = erasById.get(selected.era);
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
  image.alt = describe ? art.alt ?? '' : '';
  image.decoding = 'async';
  if (lazy) image.loading = 'lazy';
  image.addEventListener('error', () => image.remove(), { once: true });
  image.src = art.src ?? new URL(`../assets/stories/${art.file}`, import.meta.url);
  return image;
}

function eventThumbnail(event) {
  const art = artwork[event.id];
  if (!art) return null;
  const image = artworkImage(art, { lazy: true });
  image.style.objectPosition = art.mobilePosition ?? art.position ?? 'center';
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
  const figure = element('story-figure');
  const credit = element('image-credit');
  scene.replaceChildren();
  credit.replaceChildren();
  figure.hidden = !art;
  if (!art) return;
  const image = artworkImage(art, { describe: true });
  image.addEventListener('error', () => { if (art === displayedArt) figure.hidden = true; }, { once: true });
  scene.append(image);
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
  showStoryDialog();
  element('read').setAttribute('aria-expanded', 'true');
}

function showStoryDialog() {
  story.dataset.presentation = wideStory.matches ? 'side' : 'modal';
  if (wideStory.matches) {
    story.show();
    map.focusStory();
  } else story.showModal();
}

wideStory.addEventListener('change', () => {
  if (!story.open) return;
  const scroll = story.scrollTop;
  const focused = story.contains(document.activeElement) ? document.activeElement : null;
  story.close();
  showStoryDialog();
  focused?.focus({ preventScroll: true });
  story.scrollTop = scroll;
});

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
    const thumb = eventThumbnail(event);
    if (thumb) button.append(thumb);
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

function openIndex(opener) {
  stopPlayback();
  indexOpener = opener;
  indexEra.value = '';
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
element('story-prev').addEventListener('click', () => {
  if (step(-1)) element('story-title').focus({ preventScroll: true });
});
element('story-next').addEventListener('click', () => {
  if (step(1)) element('story-title').focus({ preventScroll: true });
});
element('story-map').addEventListener('click', () => {
  const mapSurface = element('map').querySelector('.atlas-map-svg');
  if (sideReaderOpen()) mapSurface?.focus({ preventScroll: true });
  else {
    closeTarget = mapSurface;
    story.close();
  }
  map.focusStory();
});
element('story-title').tabIndex = -1;
element('zoom-in').addEventListener('click', () => map.zoomIn());
element('zoom-out').addEventListener('click', () => map.zoomOut());
element('reset-map').addEventListener('click', () => map.reset());
element('world-view').addEventListener('click', () => map.showGlobe());
element('region-view').addEventListener('click', () => map.focusRegion());
element('browse').addEventListener('click', event => openIndex(event.currentTarget));
function setCompactTools(open) {
  mapToolsToggle.setAttribute('aria-expanded', String(open));
  atlas.toggleAttribute('data-map-tools-open', open);
  if (!open) {
    layerControl.open = false;
    territoryKey.open = false;
  }
}

mapToolsToggle.addEventListener('click', () => setCompactTools(!atlas.hasAttribute('data-map-tools-open')));

function setEventExpanded(expanded) {
  eventPanel.toggleAttribute('data-expanded', expanded);
  eventHandle.setAttribute('aria-expanded', String(expanded));
  eventHandle.setAttribute('aria-label', expanded ? 'Collapse event summary' : 'Expand event summary');
}

function onSwipe(node, axis, selectDirection) {
  let start;
  let lastSwipe = -Infinity;
  node.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || (axis === 'x' && event.pointerType !== 'touch')) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
    if (axis === 'y') node.setPointerCapture(event.pointerId);
  });
  node.addEventListener('pointercancel', () => { start = undefined; });
  node.addEventListener('pointerup', event => {
    if (start?.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = undefined;
    const [along, across] = axis === 'x' ? [dx, dy] : [dy, dx];
    if (Math.abs(along) < 34 || Math.abs(along) <= Math.abs(across)) return;
    lastSwipe = performance.now();
    selectDirection(Math.sign(along));
  });
  node.addEventListener('click', event => {
    if (event.detail && performance.now() - lastSwipe < 300) event.stopImmediatePropagation();
  }, true);
}

onSwipe(eventHandle, 'y', direction => setEventExpanded(direction < 0));
eventHandle.addEventListener('click', () => setEventExpanded(!eventPanel.hasAttribute('data-expanded')));
onSwipe(eventPanel.querySelector('.event-details'), 'x', direction => {
  if (getComputedStyle(eventHandle).display !== 'none') step(-direction);
});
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
  if (event.target.closest('.map-tools, #toggle-map-tools, [data-territory-button]')) return;
  setCompactTools(false);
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
  const target = getComputedStyle(mapToolsToggle).display === 'none' ? territoryKey.querySelector('summary') : mapToolsToggle;
  target.focus({ preventScroll: true });
});
search.addEventListener('input', renderIndex);
category.addEventListener('change', renderIndex);
indexEra.addEventListener('change', renderIndex);
story.addEventListener('close', () => {
  if (story.open || !closeTarget) return;
  element('read').setAttribute('aria-expanded', 'false');
  const target = closeTarget?.isConnected
    ? closeTarget
    : element('map').querySelector('.atlas-map-svg');
  target?.focus({ preventScroll: true });
  closeTarget = null;
});

document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); });
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || guide.open || eventIndex.open) return;
  if (story.open && story.dataset.presentation === 'modal') return;
  const disclosure = layerControl.open ? layerControl : territoryKey.open ? territoryKey : null;
  if (event.key === 'Escape' && disclosure) {
    disclosure.open = false;
    disclosure.querySelector('summary').focus({ preventScroll: true });
    event.preventDefault();
  } else if (event.key === 'Escape' && atlas.hasAttribute('data-map-tools-open')) {
    setCompactTools(false);
    mapToolsToggle.focus();
    event.preventDefault();
  } else if (event.key === 'Escape' && story.open) {
    story.close();
    event.preventDefault();
  }
  if (event.target.closest?.('input, select, button, [role="button"], #map, #story')) return;
  if (event.key === 'ArrowLeft' && step(-1)) event.preventDefault();
  if (event.key === 'ArrowRight' && step(1)) event.preventDefault();
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#chronology') return;
  select(eventFromURL() ?? defaultEvent, { save: false });
});

render();
timeline.setPlaying(false);
