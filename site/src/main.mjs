import { eras, history, isSikhEvent, defaultEventId } from './data/chronology.mjs';
import { artwork } from './artwork.mjs';
import { createEventIndex } from './event-index.mjs';
import { chapters, journeys } from './data/history-guide.mjs';
import { createHistoryGuide } from './history-guide.mjs';
import { renderIcon } from './icons.mjs';
import { createJourneyControls } from './journey-controls.mjs';
import { createMapLibrary } from './map-library.mjs';
import { createMap } from './map.mjs';
import { createMapLibreAtlas } from './maplibre-atlas.mjs';
import { createTimeline } from './timeline.mjs';

const element = id => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const story = element('story');
const storyTitle = element('story-title');
const wideStory = matchMedia('(min-width: 960px)');
const eventIndex = element('event-index');
const guide = element('atlas-guide');
const historyDialog = element('history-guide');
const historyButton = element('open-history');
const layerControl = element('layers');
const territoryKey = element('territories');
const territoryList = element('territory-list');
const yearInput = element('map-year');
const calendarEra = element('map-era');
const skipLink = element('skip-link');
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
let renderedStory;
let displayedArt;
let previewArt;
let mapYear;
let mapContext;
let selectedTerritory;
let displayedMapYear;
let guided;
const journeyControls = createJourneyControls(element('guided-tour'), {
  onStep(direction) {
    const index = guided.events.indexOf(selected);
    const event = guided.events[index + direction];
    if (event) selectMapStop(event);
  },
  onOverview(trigger) {
    const tab = guided.type === 'chapter' ? 'chapters' : 'journeys';
    openHistory({ tab, id: guided.entry.id }, trigger);
  },
  onExit() {
    endGuided();
    setAtlasHash();
    historyButton.focus({ preventScroll: true });
  },
});
const eventBrowser = createEventIndex(eventIndex, {
  eras, history, isSikhEvent, imageFor: eventThumbnail,
  onSelect: (event, opener) => select(event, { open: true, opener }),
  onTrailChange: setSikhTrail,
});
const historyGuide = createHistoryGuide(historyDialog, {
  eras, history, chapters, journeys, artworkFor: guideArtwork, createMapLibrary,
  onLocate(id, { snapshot = false } = {}) {
    closeStoryForAtlas();
    const event = eventsById.get(id);
    if (snapshot) {
      select(event);
      map.focusRegion();
      if (getComputedStyle(mapToolsToggle).display !== 'none') setCompactTools(true);
      territoryKey.open = true;
      territoryKey.querySelector('summary').focus({ preventScroll: true });
    } else {
      selectMapStop(event);
      if (!historyDialog.open) mapSurface?.focus({ preventScroll: true });
    }
  },
  onRead(id) {
    select(eventsById.get(id), { open: true, opener: historyButton });
  },
  onFollow({ type, id }) {
    const resume = guided?.type === type && guided.entry.id === id ? selected.id : undefined;
    startGuided(type, id, resume);
  },
  onBrowseEra(id) {
    setAtlasHash();
    stopPlayback();
    eventBrowser.open(historyButton, trailEnabled, id);
  },
  onRouteChange: saveGuideRoute,
});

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
  onBrowse: opener => openIndex(opener, selected.era),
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

const mapOptions = {
  onSelect: id => {
    const event = eventsById.get(id);
    if (!event) return;
    const open = event === selected;
    const opener = open ? mapHost.querySelector(`[data-event="${id}"]`) : undefined;
    select(event, { open, opener, preserveZoom: true });
  },
  onCameraChange: mode => {
    element('world-view').setAttribute('aria-pressed', String(mode === 'globe'));
    element('region-view').setAttribute('aria-pressed', String(mode === 'region'));
  },
  onInteract: stopPlayback,
  onTerritorySelect: id => {
    selectTerritory(id, { reveal: true });
  },
};
const mapHost = element('map');
const map = await createMapLibreAtlas(mapHost, mapOptions).catch(error => {
  console.warn('MapLibre could not start. Using the atlas globe fallback.', error);
  mapHost.replaceChildren();
  return createMap(mapHost, mapOptions);
});
const mapSurface = map.surface ?? mapHost.querySelector('.atlas-map-svg');

for (const node of document.querySelectorAll('[data-icon]')) renderIcon(node);

function eventFromURL() {
  return eventsById.get(location.hash.slice(1));
}

function activeEvents() {
  return trailEnabled ? sikhTrail : history;
}

function sideReaderOpen() {
  return story.open && story.dataset.presentation === 'side';
}

function updateMap(eraEvents = activeEvents().filter(event => event.era === selected.era), { overview, preserveZoom } = {}) {
  map.update({
    event: selected, events: eraEvents, layers, year: mapYear ?? selected.year,
    followPlayback: playback !== null, followStory: sideReaderOpen(), overview, preserveZoom,
  });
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
    if (source && !sources.has(source.url)) sources.set(source.url, source);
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
  const returnButton = element('return-to-story-date');
  const yearLabel = `Map: ${formatYear(year)}`;
  returnButton.hidden = mapYear === undefined;
  returnButton.setAttribute('aria-label', `${yearLabel}. Return to story date`);
  atlas.toggleAttribute('data-year-override', mapYear !== undefined);
  text('map-year-status', yearLabel);

  if (displayedMapYear !== year) {
    displayedMapYear = year;
    calendarEra.value = year < 0 ? 'bce' : 'ce';
    yearInput.value = Math.abs(year);
    updateMapYearLimit();

    const focused = document.activeElement;
    const focusedId = territoryList.contains(focused) ? focused.value : undefined;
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
    if (focusedId) {
      const target = entries.find(item => item.firstElementChild.value === focusedId)?.firstElementChild ?? yearInput;
      target.focus({ preventScroll: true });
    }
  }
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

function render({ announce = false, overview, preserveZoom } = {}) {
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

  timeline.render({ era, events, eraEvents, selected });
  if (guided) journeyControls.render({ entry: guided.entry, events: guided.events, event: selected });
  updateMap(eraEvents, { overview, preserveZoom });
  if (story.open) renderStory();
  if (announce) text('announcement', `${selected.date}. ${selected.title}. ${selected.place}.`);
}

function select(event, { open = false, opener, keepPlaying = false, save = true, preserveZoom = false } = {}) {
  if (!event) return;
  if (!keepPlaying) stopPlayback();
  if (guided && !guided.events.includes(event)) endGuided();
  if (trailEnabled && !isSikhEvent(event)) {
    trailEnabled = false;
    previousSelection = undefined;
  }
  selected = event;
  mapYear = undefined;
  selectedTerritory = undefined;
  if (save && !historyDialog.open) setAtlasHash();
  render({ announce: true, preserveZoom });
  if (open) openStory(opener);
}

function selectMapStop(event, { animate = true } = {}) {
  select(event);
  map.focusPlayback({ animate });
}

function setAtlasHash() {
  const hash = guided ? `tour/${guided.type}/${guided.entry.id}/${selected.id}` : selected.id;
  replaceHash(hash);
}

function replaceHash(hash) {
  if (location.hash === '#' + hash) return;
  const url = new URL(location.href);
  url.hash = hash;
  window.history.replaceState(null, '', url);
}

function saveGuideRoute({ tab, id }) {
  replaceHash(id ? `history/${tab}/${id}` : `history/${tab}`);
}

function openHistory(route, trigger) {
  stopPlayback();
  closeStoryForAtlas();
  historyGuide.open(route, trigger);
  historyButton.setAttribute('aria-expanded', 'true');
  saveGuideRoute(historyGuide.getRoute());
}

function startGuided(type, id, eventId, { focus = true } = {}) {
  const entries = type === 'chapter' ? chapters : type === 'journey' ? journeys : [];
  const entry = entries.find(item => item.id === id);
  if (!entry) return false;
  closeStoryForAtlas();
  const events = entry.stops.map(stop => eventsById.get(stop));
  const event = events.find(item => item.id === eventId) ?? events[0];
  guided = { type, entry, events };
  selectMapStop(event, { animate: focus });
  if (focus) journeyControls.focus();
  return true;
}

function endGuided() {
  guided = undefined;
  journeyControls.hide();
}

function applyAtlasHash() {
  if (location.hash === '#chronology') return;
  const [route, section, id, eventId] = location.hash.slice(1).split('/');
  if (route === 'history') {
    openHistory({ tab: section, id });
    return;
  }
  historyGuide.close();
  if (route === 'tour' && startGuided(section, id, eventId, { focus: false })) return;
  endGuided();
  select(eventFromURL() ?? defaultEvent, { save: false });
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
  const focusWasInside = story.contains(document.activeElement);
  const events = activeEvents();
  const position = events.indexOf(selected);
  element('story-prev').disabled = position === 0;
  element('story-next').disabled = position === events.length - 1;
  if (renderedStory === selected) return;
  renderedStory = selected;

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
  story.scrollTop = 0;
  const focused = document.activeElement;
  if (focusWasInside && (!story.contains(focused) || focused.disabled)) storyTitle.focus({ preventScroll: true });
}

function imageURL(art) {
  return art.src ?? new URL(`../assets/stories/${art.file}`, import.meta.url).href;
}

function guideArtwork(id, { variant } = {}) {
  const original = artwork[id];
  const art = variant === 'map' ? original?.pages ?? original : original;
  if (!art) return null;
  return { ...art, src: imageURL(art), source: art.url };
}

function artworkImage(art, { describe = false, lazy = false } = {}) {
  const image = new Image();
  image.alt = describe ? art.alt ?? '' : '';
  image.decoding = 'async';
  if (lazy) image.loading = 'lazy';
  image.addEventListener('error', () => image.remove(), { once: true });
  image.src = imageURL(art);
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

function openStory(opener = document.activeElement) {
  stopPlayback();
  historyGuide.close();
  if (opener && opener !== document.body && !story.contains(opener)) closeTarget = opener;
  if (story.open) {
    storyTitle.focus();
    return;
  }
  renderStory();
  showStoryDialog();
  storyTitle.focus({ preventScroll: true });
  element('read').setAttribute('aria-expanded', 'true');
}

function closeStoryForAtlas() {
  if (!story.open) return;
  story.close();
  element('read').setAttribute('aria-expanded', 'false');
  renderedStory = undefined;
  closeTarget = null;
}

function showStoryDialog() {
  story.dataset.presentation = wideStory.matches ? 'side' : 'modal';
  if (wideStory.matches) {
    story.show();
    map.focusStory();
  } else story.showModal();
}

function syncStoryPresentation() {
  const presentation = wideStory.matches ? 'side' : 'modal';
  if (!story.open || story.dataset.presentation === presentation || eventIndex.open || guide.open || historyDialog.open) return;
  const scroll = story.scrollTop;
  const focused = story.contains(document.activeElement) ? document.activeElement : null;
  story.close();
  showStoryDialog();
  focused?.focus({ preventScroll: true });
  story.scrollTop = scroll;
}

wideStory.addEventListener('change', syncStoryPresentation);
eventIndex.addEventListener('close', syncStoryPresentation);
guide.addEventListener('close', syncStoryPresentation);
historyDialog.addEventListener('close', () => {
  if (historyDialog.open) return;
  historyButton.setAttribute('aria-expanded', 'false');
  if (location.hash.startsWith('#history/')) setAtlasHash();
  syncStoryPresentation();
});

function openIndex(opener, era) {
  stopPlayback();
  historyGuide.close();
  eventBrowser.open(opener, trailEnabled, era);
}

function setSikhTrail(enabled) {
  if (trailEnabled === enabled) return;
  trailEnabled = enabled;
  if (enabled) {
    previousSelection = selected;
    select(isSikhEvent(selected) ? selected : sikhTrail[0]);
  } else {
    select(previousSelection ?? selected);
    previousSelection = undefined;
  }
  text('announcement', enabled ? 'The timeline is showing the Sikh history trail.' : 'The full timeline is showing.');
}

for (const button of document.querySelectorAll('[data-close]')) {
  button.addEventListener('click', () => button.closest('dialog').close());
}

skipLink.addEventListener('click', event => {
  event.preventDefault();
  dock.focus();
  dock.scrollIntoView({ block: 'nearest' });
});
element('read').addEventListener('click', event => openStory(event.currentTarget));
element('story-prev').addEventListener('click', () => {
  if (step(-1)) storyTitle.focus({ preventScroll: true });
});
element('story-next').addEventListener('click', () => {
  if (step(1)) storyTitle.focus({ preventScroll: true });
});
element('story-map').addEventListener('click', () => {
  if (sideReaderOpen()) mapSurface?.focus({ preventScroll: true });
  else {
    closeTarget = mapSurface;
    story.close();
  }
  map.focusStory();
});
element('zoom-in').addEventListener('click', () => map.zoomIn());
element('zoom-out').addEventListener('click', () => map.zoomOut());
element('reset-map').addEventListener('click', () => map.reset());
element('world-view').addEventListener('click', () => map.showGlobe());
element('region-view').addEventListener('click', () => map.focusRegion());
element('browse').addEventListener('click', event => openIndex(event.currentTarget));
historyButton.addEventListener('click', () => {
  openHistory({ tab: 'chapters', id: selected.era }, historyButton);
});
function setCompactTools(open) {
  if (open) stopPlayback();
  mapToolsToggle.setAttribute('aria-expanded', String(open));
  atlas.toggleAttribute('data-map-tools-open', open);
  if (!open) {
    layerControl.open = false;
    territoryKey.open = false;
  }
}

mapToolsToggle.addEventListener('click', () => setCompactTools(!atlas.hasAttribute('data-map-tools-open')));
const mapTools = element('map-tools');
mapTools.addEventListener('focusin', stopPlayback);
mapTools.addEventListener('pointerdown', stopPlayback);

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
  historyGuide.close();
  guide.showModal();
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
story.addEventListener('close', () => {
  const read = element('read');
  if (story.open || read.getAttribute('aria-expanded') !== 'true') return;
  read.setAttribute('aria-expanded', 'false');
  renderedStory = undefined;
  const target = closeTarget;
  closeTarget = null;
  const pinId = target?.getAttribute('data-event');
  if (pinId) {
    map.restorePinFocus(pinId);
    return;
  }
  if (target?.isConnected) target.focus({ preventScroll: true });
  if (document.activeElement !== target) mapSurface?.focus({ preventScroll: true });
});

document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); });
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || guide.open || eventIndex.open || historyDialog.matches(':modal')) return;
  if (story.open && story.dataset.presentation === 'modal') return;
  if (event.key === 'Escape' && story.open && story.contains(event.target)) {
    story.close();
    event.preventDefault();
    return;
  }
  const disclosure = layerControl.open ? layerControl : territoryKey.open ? territoryKey : null;
  if (event.key === 'Escape' && disclosure) {
    disclosure.open = false;
    disclosure.querySelector('summary').focus({ preventScroll: true });
    event.preventDefault();
  } else if (event.key === 'Escape' && atlas.hasAttribute('data-map-tools-open')) {
    setCompactTools(false);
    mapToolsToggle.focus();
    event.preventDefault();
  } else if (event.key === 'Escape' && historyDialog.open) {
    const focusedGuide = historyDialog.contains(event.target);
    historyGuide.close();
    if (focusedGuide) historyButton.focus({ preventScroll: true });
    event.preventDefault();
  } else if (event.key === 'Escape' && story.open) {
    story.close();
    event.preventDefault();
  }
  if (event.target.closest?.('input, select, textarea, button, summary, a, [contenteditable], [role="button"], #map, #story, #history-guide')) return;
  if (event.key === 'ArrowLeft' && step(-1)) event.preventDefault();
  if (event.key === 'ArrowRight' && step(1)) event.preventDefault();
});
window.addEventListener('hashchange', applyAtlasHash);

render({ overview: !eventFromURL() });
timeline.setPlaying(false);
if (location.hash.startsWith('#history/') || location.hash.startsWith('#tour/')) applyAtlasHash();
