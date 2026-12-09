import { eras, history, isSikhEvent, defaultEventId } from './data/chronology.mjs';
import { artwork } from './artwork.mjs';
import { createEventIndex } from './event-index.mjs';
import { chapters, journeys } from './data/history-guide.mjs';
import { createHistoryGuide } from './history-guide.mjs';
import { renderIcon } from './icons.mjs';
import { createJourneyControls } from './journey-controls.mjs';
import { createMapLibrary } from './map-library.mjs';
import { createMapLibreAtlas } from './maplibre-atlas.mjs';
import { createTimeline } from './timeline.mjs';

const element = id => document.getElementById(id);
const text = (id, value) => { element(id).textContent = value; };
const story = element('story');
const storyTitle = element('story-title');
const storyGuideButton = element('story-guide-return');
const wideStory = matchMedia('(min-width: 960px)');
const eventIndex = element('event-index');
const guide = element('atlas-guide');
const historyDialog = element('history-guide');
const historyButton = element('open-history');
const historyToolbar = element('history-toolbar');
const layerControl = element('layers');
const territoryKey = element('territories');
const territoryList = element('territory-list');
const territoryScope = element('all-territories');
const yearInput = element('map-year');
const calendarEra = element('map-era');
const reorganisationControl = element('compare-reorganisation');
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
let storyGuideReturn;
let renderedStory;
const artRequests = new WeakMap();
let displayedArt;
let previewArt;
let mapYear;
let mapContext;
let selectedTerritory;
let displayedMapYear;
let guided;
let guideVisit = window.history.state?.panjabGuide;
let dismissingGuide = false;
let routedHash = location.hash;
const journeyControls = createJourneyControls(element('guided-tour'), {
  onStep(direction) {
    const index = guided.events.indexOf(selected);
    const event = guided.events[index + direction];
    if (event) selectMapStop(event);
    else if (direction > 0 && guided.type === 'journey') finishJourney();
  },
  onContinue() {
    if (guided.phase === 'ending') leaveJourneyEnding();
    else beginJourney();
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
    atlas.dataset.guideLocation = '';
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
  onRead(id, trigger, guideReturn) {
    select(eventsById.get(id), { open: true, opener: trigger ?? historyButton, guideReturn });
  },
  onFollow({ type, id }) {
    const resume = guided?.type === type && guided.entry.id === id ? selected.id : undefined;
    startGuided(type, id, resume);
  },
  onBrowseEra(id, trigger) {
    setAtlasHash();
    stopPlayback();
    eventBrowser.open(trigger ?? historyButton, trailEnabled, id);
  },
  onRouteChange: saveGuideRoute,
  onDismiss: dismissHistory,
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
const shortEventCard = matchMedia('(max-height: 500px)');
const eventHandle = element('event-handle');
const mapToolsToggle = element('toggle-map-tools');
const eraMoment = element('era-moment');
let eraMomentTimer;
function dismissEraMoment() {
  clearTimeout(eraMomentTimer);
  if (eraMoment.contains(document.activeElement)) dock.focus({ preventScroll: true });
  eraMoment.hidden = true;
}
element('skip-era-moment').addEventListener('click', dismissEraMoment);
eraMoment.addEventListener('keydown', event => {
  if (event.key === 'Escape') dismissEraMoment();
});
let panelEvent;
let panelTransition;
new ResizeObserver(() => {
  const height = Math.ceil(dock.getBoundingClientRect().height + parseFloat(getComputedStyle(dock).marginBottom));
  atlas.style.setProperty('--dock-height', `${height}px`);
}).observe(dock);

const mapOptions = {
  initialEra: selected.era,
  onSelect: id => {
    const event = eventsById.get(id);
    if (!event) return;
    const open = event === selected;
    if (open && sideReaderOpen()) {
      storyTitle.focus();
      return;
    }
    const opener = open
      ? mapHost.querySelector(`[data-event="${id}"][aria-current="true"]`) ?? mapHost.querySelector(`[data-event="${id}"]`)
      : undefined;
    select(event, { open, opener, preserveZoom: true });
  },
  onCameraChange: mode => {
    element('world-view').setAttribute('aria-pressed', String(mode === 'globe'));
    element('region-view').setAttribute('aria-pressed', String(mode === 'region'));
  },
  onInteract: stopPlayback,
  onAnnounce: message => text('announcement', message),
  onTerritorySelect: id => {
    selectTerritory(id, { reveal: true });
  },
};
const mapHost = element('map');
const map = await createMapLibreAtlas(mapHost, mapOptions).catch(async error => {
  console.warn('MapLibre could not start. Using the atlas globe fallback.', error);
  mapHost.replaceChildren();
  const { createMap } = await import('./map.mjs');
  return createMap(mapHost, mapOptions);
}).catch(error => {
  text('atlas-startup', 'The atlas could not load. Reload the page to try again.');
  throw error;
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

function updateMap(eraEvents = activeEvents().filter(event => event.era === selected.era), { overview, preserveZoom, cinematic } = {}) {
  map.update({
    event: selected, events: eraEvents, layers, year: mapYear ?? selected.year,
    allTerritories: territoryScope.checked,
    followPlayback: playback !== null, followStory: sideReaderOpen(), overview,
    introduce: overview && !location.hash && !atlas.hasAttribute('data-skip-to-chronology'), preserveZoom, cinematic,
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
  element('territory-coverage').hidden = !territoryScope.checked || year < -600 || year >= 1947;
  text('territory-note', mapContext.territories.length ? mapContext.note : 'This date has no regional territory records.');
  const empire = selected.era === 'empire' && layers.history
    && mapContext.territories.find(territory => territory.id === 'sikh-empire');
  const empireKey = element('empire-extent');
  empireKey.hidden = !empire;
  if (empire) {
    empireKey.style.setProperty('--swatch', empire.color);
    text('empire-extent-name', empire.name + ' extent');
  }
  const returnButton = element('return-to-story-date');
  const yearLabel = `Map: ${formatYear(year)}`;
  returnButton.hidden = mapYear === undefined;
  returnButton.setAttribute('aria-label', `${yearLabel}. Return to story date`);
  atlas.toggleAttribute('data-year-override', mapYear !== undefined);
  text('map-year-status', yearLabel);
  reorganisationControl.hidden = selected.id !== 'punjabi-suba';
  if (!reorganisationControl.hidden) reorganisationControl.textContent = year === 1961 ? 'Show 1966 map' : 'Show 1961 map';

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
  if (enableTerritories()) updateMap();
  selectedTerritory = territory.id;
  renderTerritoryDetail();
  map.focusTerritory(territory.id);
}

function enableTerritories() {
  if (layers.history) return false;
  layers.history = true;
  layerControl.querySelector('[name="history"]').checked = true;
  return true;
}

function updateMapYearLimit() {
  const limit = calendarEra.value === 'bce' ? -history[0].year : history.at(-1).year;
  yearInput.max = limit;
}

function setMapYear(year) {
  mapYear = year === selected.year ? undefined : year;
  selectedTerritory = undefined;
  updateMap();
  text('announcement', `Map year ${formatYear(year)}. ${selected.title}.`);
}

function renderEventSummary() {
  const summary = shortEventCard.matches ? selected.compactSummary ?? selected.summary : selected.summary;
  text('event-summary', summary);
}
shortEventCard.addEventListener('change', renderEventSummary);

function render({ announce = false, overview, preserveZoom, cinematic } = {}) {
  const era = erasById.get(selected.era);
  eventPanel.dataset.scene = selected.id;
  const events = activeEvents();
  const eraEvents = events.filter(event => event.era === era.id);
  text('event-era', era.title);
  text('event-date', selected.date);
  text('event-title', selected.title);
  text('event-place', selected.place);
  renderEventSummary();
  text('read-label', selected.featured ? 'Read the story' : 'Read the entry');
  const illustration = artwork[selected.id];
  renderPreview(illustration?.readerOnly ? undefined : illustration);
  if (panelEvent && panelEvent !== selected.id && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    panelTransition?.cancel();
    panelTransition = eventPanel.querySelector('.event-details').animate(
      [{ opacity: .25, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
  }
  panelEvent = selected.id;

  timeline.render({ era, events, eraEvents, selected });
  if (guided) journeyControls.render({ ...guided, event: selected });
  updateMap(eraEvents, { overview, preserveZoom, cinematic });
  if (story.open) renderStory();
  if (announce) text('announcement', `${era.title}. ${selected.date}. ${selected.title}. ${selected.place}.`);
}

function select(event, { open = false, opener, guideReturn, keepPlaying = false, save = true, preserveZoom = false } = {}) {
  if (!event) return;
  const changingEra = selected.era !== event.era;
  if (!keepPlaying) stopPlayback();
  if (guided?.phase === 'ending' || (guided && !guided.events.includes(event))) endGuided();
  if (guided?.phase === 'opening' && event !== selected) guided.phase = undefined;
  if (trailEnabled && !isSikhEvent(event)) {
    trailEnabled = false;
    previousSelection = undefined;
  }
  selected = event;
  mapYear = undefined;
  selectedTerritory = undefined;
  if (save && !historyDialog.open) setAtlasHash();
  render({ announce: true, preserveZoom, cinematic: changingEra && !guided ? 'era' : undefined });
  if (changingEra && !guided && !open && event.id !== 'partition-punjab' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    clearTimeout(eraMomentTimer);
    text('era-moment-title', erasById.get(event.era).title);
    eraMoment.hidden = false;
    eraMomentTimer = setTimeout(dismissEraMoment, 1500);
  }
  if (open) openStory(opener, guideReturn);
}

function selectMapStop(event, { animate = true } = {}) {
  select(event);
  map.focusPlayback({ animate, cinematic: true });
}

function atlasHash() {
  return guided ? `tour/${guided.type}/${guided.entry.id}/${selected.id}` : selected.id;
}

function setAtlasHash() {
  writeAtlasHash(atlasHash());
}

function writeAtlasHash(hash, visit) {
  if (location.hash === '#' + hash) return;
  const url = new URL(location.href);
  url.hash = hash;
  if (visit) {
    guideVisit = visit;
    window.history.pushState({ ...window.history.state, panjabGuide: visit }, '', url);
  } else window.history.replaceState(window.history.state, '', url);
  routedHash = location.hash;
}

function saveGuideRoute({ tab, id }, visit) {
  atlas.removeAttribute('data-guide-location');
  writeAtlasHash(id ? `history/${tab}/${id}` : `history/${tab}`, visit);
}

function openHistory(route, trigger, { replaceEntry = false, restore } = {}) {
  if (dismissingGuide) return;
  const visit = !replaceEntry && !historyDialog.open
    ? { previousHash: location.hash, atlasHash: atlasHash(), launcherId: trigger?.id }
    : undefined;
  stopPlayback();
  closeStoryForAtlas();
  historyGuide.open(route, trigger, restore);
  for (const button of [historyButton, historyToolbar]) button.setAttribute('aria-expanded', 'true');
  saveGuideRoute(historyGuide.getRoute(), visit);
}

function dismissHistory() {
  if (dismissingGuide) return;
  if (!guideVisit || !location.hash.startsWith('#history/')) {
    historyGuide.close({ restoreFocus: true });
    return;
  }
  dismissingGuide = true;
  window.history.back();
}

function startGuided(type, id, eventId, { focus = true } = {}) {
  const entries = type === 'chapter' ? chapters : type === 'journey' ? journeys : [];
  const entry = entries.find(item => item.id === id);
  if (!entry) return false;
  closeStoryForAtlas();
  const events = entry.stops.map(stop => eventsById.get(stop));
  const event = events.find(item => item.id === eventId) ?? events[0];
  const phase = type === 'journey' && !eventId ? 'opening' : undefined;
  guided = { type, entry, events };
  selectMapStop(event, { animate: focus });
  if (phase === 'opening') {
    guided.phase = phase;
    journeyControls.render({ ...guided, event: selected });
    text('announcement', `${entry.title}. ${events.length} stops. ${entry.span}.`);
  }
  if (focus) journeyControls.focus();
  return true;
}

function beginJourney() {
  guided.phase = undefined;
  journeyControls.render({ ...guided, event: selected });
  journeyControls.focusNext();
  text('announcement', `First stop. ${erasById.get(selected.era).title}. ${selected.title}. ${selected.place}.`);
}

function finishJourney() {
  stopPlayback();
  guided.phase = 'ending';
  journeyControls.render({ ...guided, event: selected });
  map.showJourneyRoute(guided.events);
  journeyControls.focus();
  text('announcement', `${guided.entry.title} complete. The map joins all ${guided.events.length} stops in reading order.`);
}

function leaveJourneyEnding() {
  endGuided();
  setAtlasHash();
  historyButton.focus({ preventScroll: true });
}

function endGuided() {
  if (guided?.phase === 'ending') map.clearJourneyRoute();
  guided = undefined;
  journeyControls.hide();
}

element('guided-tour').addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (guided?.phase === 'opening') beginJourney();
  else if (guided?.phase === 'ending') leaveJourneyEnding();
  else return;
  event.preventDefault();
});

function applyAtlasHash() {
  routedHash = location.hash;
  const departedVisit = guideVisit;
  guideVisit = window.history.state?.panjabGuide;
  if (departedVisit || guideVisit) {
    closeStoryForAtlas();
    eventBrowser.close();
    if (guide.open) guide.close();
  }
  if (dismissingGuide) {
    dismissingGuide = false;
    historyGuide.close({ restoreFocus: true });
    // Closing the panel preserves choices made on the map while the Guide was open.
    if (atlasHash() !== departedVisit?.atlasHash) setAtlasHash();
    return;
  }
  const [route, section, id, eventId] = location.hash.slice(1).split('/');
  if (route === 'history') {
    const launcher = guideVisit?.launcherId ? element(guideVisit.launcherId) : undefined;
    openHistory({ tab: section, id }, launcher, { replaceEntry: true });
    return;
  }
  if (historyDialog.open) historyGuide.close({ restoreFocus: historyDialog.contains(document.activeElement) });
  if (location.hash === '#chronology'
    || (location.hash === departedVisit?.previousHash && atlasHash() === departedVisit.atlasHash)) return;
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
  atlas.removeAttribute('data-playing');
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
  atlas.dataset.playing = '';
}

function storyEvents() {
  return guided?.events ?? activeEvents();
}

function stepStory(direction) {
  const events = storyEvents();
  const next = events[events.indexOf(selected) + direction];
  if (!next) return;
  select(next);
  storyTitle.focus({ preventScroll: true });
}

function renderStory() {
  const focusWasInside = story.contains(document.activeElement);
  const events = storyEvents();
  const position = events.indexOf(selected);
  element('story-prev').disabled = position <= 0;
  element('story-next').disabled = position < 0 || position === events.length - 1;
  const progress = element('story-progress');
  progress.hidden = !guided;
  progress.textContent = guided ? `${guided.entry.title} · ${position + 1} of ${events.length}` : '';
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

function swapArtwork(surface, art, { describe = false, onReady, onFailure } = {}) {
  const request = {};
  artRequests.set(surface, request);
  if (!art) {
    surface.replaceChildren();
    surface.removeAttribute('data-art-state');
    surface.removeAttribute('aria-busy');
    return;
  }

  const loaded = surface.querySelector('img');
  if (!loaded) surface.style.setProperty('--art-placeholder', art.placeholder);
  surface.dataset.artState = 'loading';
  if (describe) surface.setAttribute('aria-busy', 'true');
  const image = artworkImage(art, { describe });
  image.style.setProperty('--art-position', art.position ?? 'center');
  image.style.setProperty('--art-mobile-position', art.mobilePosition ?? art.position ?? 'center');
  image.style.setProperty('--art-fit', art.previewFit ?? 'cover');
  image.decode().then(() => {
    if (artRequests.get(surface) !== request) return;
    const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let outgoing;
    if (animate && loaded) {
      const style = getComputedStyle(loaded);
      outgoing = document.createElement('span');
      outgoing.className = 'art-outgoing';
      outgoing.setAttribute('aria-hidden', 'true');
      outgoing.style.backgroundImage = `url(${JSON.stringify(loaded.currentSrc || loaded.src)})`;
      outgoing.style.backgroundSize = style.objectFit;
      outgoing.style.backgroundPosition = style.objectPosition;
      outgoing.style.filter = style.filter;
      outgoing.style.transform = style.transform;
    }
    surface.replaceChildren(...(outgoing ? [outgoing, image] : [image]));
    surface.style.setProperty('--art-placeholder', art.placeholder);
    surface.dataset.artState = 'ready';
    surface.removeAttribute('aria-busy');
    onReady?.();
    if (animate) {
      const fade = image.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
      if (outgoing) fade.finished.then(() => outgoing.remove(), () => outgoing.remove());
    }
  }, () => {
    if (artRequests.get(surface) !== request) return;
    surface.replaceChildren();
    surface.removeAttribute('data-art-state');
    surface.removeAttribute('aria-busy');
    onFailure?.();
  });
}

function renderPreview(art) {
  if (art === previewArt) return;
  previewArt = art;
  const preview = element('event-preview');
  preview.hidden = !art;
  swapArtwork(preview, art, {
    onReady() {
      if (!art.previewCredit) return;
      const credit = document.createElement('span');
      credit.className = 'event-art-credit';
      credit.textContent = art.previewCredit;
      preview.append(credit);
    },
    onFailure() { preview.hidden = true; },
  });
}

function renderArtwork(art) {
  if (art === displayedArt) return;
  displayedArt = art;
  const scene = element('story-scene');
  const figure = element('story-figure');
  const credit = element('image-credit');
  figure.hidden = !art;
  if (!art) credit.replaceChildren();
  swapArtwork(scene, art, {
    describe: true,
    onReady() {
      credit.replaceChildren(sourceLink({ title: art.credit, url: art.url }));
      if (art.licenseUrl) credit.append(' · ', sourceLink({ title: 'License', url: art.licenseUrl }));
    },
    onFailure() {
      credit.replaceChildren();
      figure.hidden = true;
    },
  });
}

function setStoryGuideReturn(guideReturn) {
  storyGuideReturn = guideReturn;
  storyGuideButton.hidden = !guideReturn;
  if (guideReturn) {
    text('story-guide-return-label', guideReturn.route.tab === 'journeys' ? 'Back to journey' : 'Back to chapter');
  }
}

function openStory(opener = document.activeElement, guideReturn) {
  stopPlayback();
  historyGuide.close();
  if (opener && opener !== document.body && !story.contains(opener)) closeTarget = opener;
  setStoryGuideReturn(guideReturn);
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
  setStoryGuideReturn();
}

storyGuideButton.addEventListener('click', () => {
  if (!storyGuideReturn) return;
  const restore = storyGuideReturn;
  openHistory(restore.route, closeTarget, { replaceEntry: true, restore });
});

function showStoryDialog() {
  const docked = wideStory.matches;
  story.dataset.presentation = docked ? 'side' : 'modal';
  text('story-map-label', docked ? 'Recenter map' : 'View map');
  if (docked) {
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
  for (const button of [historyButton, historyToolbar]) button.setAttribute('aria-expanded', 'false');
  if (location.hash.startsWith('#history/')) setAtlasHash();
  syncStoryPresentation();
});

function openIndex(opener, era, filterTrail = trailEnabled) {
  stopPlayback();
  historyGuide.close();
  eventBrowser.open(opener, trailEnabled, era, filterTrail);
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

function skipToChronology() {
  map.skipOpening?.();
  dock.focus();
  dock.scrollIntoView({ block: 'nearest' });
}

skipLink.addEventListener('click', event => {
  event.preventDefault();
  skipToChronology();
});
function skipPendingOpening(event) {
  if (!atlas.hasAttribute('data-river-opening')
    && event.target.closest('#map, .masthead-actions, #event-panel, #map-tools, #chronology')) map.skipOpening?.();
}
atlas.addEventListener('click', skipPendingOpening, { capture: true });
atlas.addEventListener('focusin', skipPendingOpening);
element('read').addEventListener('click', event => openStory(event.currentTarget));
element('story-prev').addEventListener('click', () => stepStory(-1));
element('story-next').addEventListener('click', () => stepStory(1));
element('story-map').addEventListener('click', () => {
  if (!sideReaderOpen()) {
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
element('browse-sikh').addEventListener('click', event => openIndex(event.currentTarget, undefined, true));
historyToolbar.addEventListener('click', event => openHistory({ tab: 'chapters' }, event.currentTarget));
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
element('view-territory-map').addEventListener('click', () => {
  setCompactTools(false);
  mapSurface?.focus({ preventScroll: true });
});
territoryScope.addEventListener('change', () => {
  stopPlayback();
  if (territoryScope.checked) enableTerritories();
  updateMap();
});
calendarEra.addEventListener('change', updateMapYearLimit);
element('map-year-form').addEventListener('submit', event => {
  event.preventDefault();
  stopPlayback();
  territoryScope.checked = true;
  enableTerritories();
  setMapYear(yearInput.valueAsNumber * (calendarEra.value === 'bce' ? -1 : 1));
});
reorganisationControl.addEventListener('click', () => {
  stopPlayback();
  const year = mapYear === 1961 ? 1966 : 1961;
  setMapYear(year);
  text('announcement', year === 1961
    ? '1961 map. Punjab before reorganisation.'
    : '1966 map. Punjab, Haryana and Himachal Pradesh. Chandigarh is the shared capital of Punjab and Haryana.');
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
  setStoryGuideReturn();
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
    dismissHistory();
    event.preventDefault();
  } else if (event.key === 'Escape' && story.open) {
    story.close();
    event.preventDefault();
  } else if (event.key === 'Escape' && map.skipMotion?.()) {
    event.preventDefault();
  }
  if (event.target.closest?.('input, select, textarea, button, summary, a, [contenteditable], [role="button"], #map, #story, #history-guide')) return;
  if (event.key === 'ArrowLeft' && step(-1)) event.preventDefault();
  if (event.key === 'ArrowRight' && step(1)) event.preventDefault();
});
window.addEventListener('popstate', applyAtlasHash);
window.addEventListener('hashchange', () => {
  if (location.hash !== routedHash) applyAtlasHash();
});

render({ overview: !eventFromURL(), announce: Boolean(eventFromURL()) });
timeline.setPlaying(false);
atlas.removeAttribute('data-starting');
element('atlas-startup').hidden = true;
if (location.hash.startsWith('#history/') || location.hash.startsWith('#tour/')) applyAtlasHash();
if (atlas.hasAttribute('data-skip-to-chronology')) {
  atlas.removeAttribute('data-skip-to-chronology');
  if (historyDialog.open) historyGuide.close();
  skipToChronology();
}
