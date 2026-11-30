import { createMapCaptions } from './map-captions.mjs';
import { bounds, borders, rivers } from '../assets/map-geometry.mjs';
import { eventScopes } from './data/event-framing.mjs';
import { territorySnapshot } from './data/territories.mjs';
import { visibleTerritories } from './territory-scene.mjs';
import { openingRiverSequence } from './opening-rivers.mjs';
import { eraGrade } from './era-grade.mjs';
import { journeyBounds } from './journey-route.mjs';
import { createPartitionScene } from './partition-scene.mjs';
import {
  basemapStyle, colorForTerritory, loadEngine, referenceFeatures, reliefTerritories, terrainStyle,
  empirePaint, eraSky, eraTiles, territoryPaint,
} from './maplibre-style.mjs';

const punjab = [74.6, 31.5];
const world = [72, 23];
const zooms = { landmark: 6.9, site: 6.3, district: 5.9, regional: 5.25, basin: 4.75 };
const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const collection = features => ({ type: 'FeatureCollection', features });
const line = (coordinates, properties = {}) => ({ type: 'Feature', geometry: { type: 'MultiLineString', coordinates }, properties });
const riverData = collection(rivers.map(({ name, lines }) => line(lines, { name })));
const borderData = collection([line(borders)]);
const historyLayers = ['territories-fill', 'territories-line', 'territories-disputed', 'territory-selected',
  'previous-empire-fill', 'previous-empire-line'];

function isRegional([longitude, latitude]) {
  const [west, south, east, north] = bounds;
  return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

// Invert the horizontal component of cubic-bezier(.65, 0, .35, 1).
function storyEasing(progress) {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 12; step++) {
    const t = (low + high) / 2;
    const u = 1 - t;
    const x = 1.95 * u * u * t + 1.05 * u * t * t + t * t * t;
    if (x < progress) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  return t * t * (3 - 2 * t);
}

export async function createMapLibreAtlas(host, { initialEra, onSelect, onCameraChange, onInteract, onTerritorySelect, onAnnounce }) {
  const engine = await loadEngine();
  const view = document.createElement('div');
  view.className = 'atlas-maplibre';
  host.append(view);
  const map = new engine.Map({
    container: view, style: basemapStyle(initialEra), center: punjab, zoom: 4.3,
    minZoom: -.95, maxZoom: 8.4, maxPitch: 55, attributionControl: false, renderWorldCopies: false,
  });
  view.dataset.renderer = 'maplibre';
  const surface = map.getCanvas();
  surface.classList.add('atlas-map-surface');
  surface.setAttribute('aria-label', 'Interactive globe of Greater Punjab');
  surface.setAttribute('aria-description', 'Use the arrow keys to pan, plus or minus to zoom, or Home for the regional view.');

  let mode = 'region';
  let loaded = false;
  let event;
  let reference;
  let settings = {};
  let snapshot = {};
  let records = [];
  let sceneRecords = [];
  let opening = false;
  let allTerritories = false;
  let year;
  let focused;
  let empireFade = 0;
  let route = [];
  let railwayLinked = false;
  let gradedEra = initialEra;
  let camera;
  let markerFrame = 0;
  const captions = createMapCaptions(view, host, map, { onSelect, onTerritorySelect });
  const riverOpening = openingRiverSequence(map, host, rivers, scheduleCaptions, onAnnounce);
  const partitionScene = createPartitionScene(map, host.parentElement, scheduleCaptions, onAnnounce);
  let idleTimer;

  function stopIdle() {
    clearTimeout(idleTimer);
    idleTimer = undefined;
  }

  function scheduleIdle() {
    if (motion()) return;
    idleTimer = setTimeout(() => {
      if (motion() || mode !== 'region') return;
      if (!document.hidden && !host.parentElement.querySelector('dialog[open]')) {
        const c = map.getCenter();
        map.easeTo({ center: [c.lng + .035, c.lat], duration: 1600, easing: t => t });
      }
      scheduleIdle();
    }, idleTimer === undefined ? 6500 : 1650);
  }

  function setMode(value) {
    mode = value;
    view.dataset.mode = value;
    onCameraChange(value);
  }

  function padding(cameraMode) {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const css = getComputedStyle(host);
    const anchorX = parseFloat(css.getPropertyValue('--atlas-globe-x')) || .68;
    const anchorY = parseFloat(css.getPropertyValue('--atlas-globe-y')) || .46;
    const reader = host.parentElement.querySelector('#story[data-presentation="side"][open]');
    const leftEdge = reader && cameraMode === 'story'
      ? (reader.getBoundingClientRect().right - host.getBoundingClientRect().left) : 0;
    const wideOpening = opening && cameraMode === 'region' && width >= 900 && height >= 650;
    const regionX = wideOpening ? parseFloat(css.getPropertyValue('--atlas-opening-x')) || anchorX : anchorX;
    const x = leftEdge ? (width + leftEdge) / 2 : width * (cameraMode === 'globe' ? .59 : regionX);
    const y = height * (cameraMode === 'globe' ? .45 : anchorY);
    const dx = Math.min(width * .64, Math.max(-width * .64, (x - width / 2) * 2));
    const dy = (y - height / 2) * 2;
    return { left: Math.max(0, dx), right: Math.max(0, -dx), top: Math.max(0, dy), bottom: Math.max(0, -dy) };
  }

  function frameJourney(animate) {
    const viewport = host.getBoundingClientRect();
    const panel = host.parentElement.querySelector('#event-panel').getBoundingClientRect();
    const dock = host.parentElement.querySelector('#chronology').getBoundingClientRect();
    const portrait = panel.width > viewport.width * .6;
    const box = {
      left: portrait ? 35 : panel.right - viewport.left + 35,
      right: portrait ? 35 : 65,
      top: 72,
      bottom: viewport.bottom - (portrait ? panel.top : dock.top) + 24,
    };
    const bounds = journeyBounds(route);
    const local = bounds[1][0] - bounds[0][0] < 1;
    const target = map.cameraForBounds(bounds, { padding: box, absolutePadding: true });
    if (target) {
      // Leave room for spherical projection and the labels next to endpoint dots.
      const margin = viewport.height < 500 ? .64 : .44;
      const zoom = Math.min(local ? 7.25 : 6.35, target.zoom - margin);
      move('journey', { ...target, zoom, pitch: 0 }, animate);
    }
  }

  function frame(cameraMode, { animate = true, cinematic = false } = {}) {
    if (cameraMode === 'journey' && route.length) {
      frameJourney(animate);
      return;
    }
    const coordinates = event?.coordinates ?? punjab;
    const box = padding(cameraMode);
    const mobile = host.clientWidth <= 740;
    const local = isRegional(coordinates);
    const desired = zooms[eventScopes.get(event?.id)] ?? zooms.site;
    let center = coordinates;
    let zoom = (local ? desired : Math.min(desired, 5.6)) - (mobile ? .62 : 0);
    let pitch = 13;
    if (cameraMode === 'globe') {
      center = local ? world : coordinates;
      const size = Math.min(host.clientWidth - box.left - box.right, host.clientHeight * .82);
      zoom = Math.max(-.95, Math.log2(Math.max(200, size) * .8 * Math.PI / 512));
      pitch = 0;
    } else if (cameraMode === 'region') {
      center = punjab;
      zoom = mobile ? 3.55 : 3.5;
      pitch = 11;
      if (opening) {
        const wide = host.clientWidth >= 900 && host.clientHeight >= 650;
        if (wide) {
          zoom = host.clientWidth >= 1240 ? 5.05 : 4.72;
          pitch = 43;
        } else {
          zoom += host.clientHeight < 500 ? .42 : .6;
        }
      }
    } else if (cameraMode === 'story') {
      zoom += .26;
    } else if (event?.id === 'partition-punjab') {
      center = [74.79, 31.53];
      zoom = mobile ? 5.55 : host.clientHeight < 500 ? 5.7 : 6.12;
      pitch = 5;
    } else if (event?.id === 'amritsar-lahore-railway') {
      center = [74.60, 31.60];
      zoom = mobile ? 6.22 : 6.36;
      if (host.clientWidth >= 1200 && host.clientHeight >= 650) zoom = 6.92;
      pitch = 9;
    } else if (event?.id === 'misls-take-lahore') {
      center = [74.97, 31.62];
      zoom = mobile ? 5.55 : 5.82;
      pitch = 9;
      if (!mobile && host.clientHeight < 500) box.bottom += host.clientHeight * .115;
    } else if (event?.id === 'punjabi-suba') {
      center = [75.85, 30.44];
      const short = host.clientHeight < 500;
      const tablet = !mobile && !short && host.clientWidth < 1200;
      zoom = Math.min(mobile ? 5.4 : tablet ? 5.94 : 6.05, (short ? 4.9 : 5.25) + Math.log2(host.clientHeight / 390));
      pitch = 0;
      if (tablet) box.left = host.clientWidth * .27;
      if (short && !mobile) {
        zoom -= .24;
        box.top = 0;
        box.bottom = 0;
      }
    } else if (event?.era === 'empire') {
      center = [73.82, 31.8];
      zoom = mobile ? 4.51 : host.clientHeight < 500 ? 4.7 : 5.02;
      pitch = 8;
      if (host.clientWidth >= 1200 && host.clientHeight >= 650) {
        box.left = host.clientWidth * .34;
        zoom = 5.24;
        pitch = 17;
      }
    }
    move(cameraMode, { center, zoom, pitch, bearing: 0, padding: box }, animate, cinematic);
  }

  function move(cameraMode, target, animate = true, cinematic = false) {
    stopIdle();
    setMode(cameraMode);
    camera = target;
    if (loaded) {
      if (target.zoom !== undefined && target.zoom !== map.getZoom() && map.getTerrain()) map.setTerrain(null);
      if (animate && !motion() && cinematic) {
        const c = map.getCenter();
        const distance = Math.hypot(((target.center[0] - c.lng + 540) % 360) - 180, target.center[1] - c.lat);
        const duration = Math.min(2400, 1600 + distance * 34);
        map.flyTo({ ...target, duration, curve: distance > 3 ? 1.5 : 1.18, easing: storyEasing });
      } else if (animate && !motion()) map.easeTo({ ...target, duration: 540 });
      else map.jumpTo(target);
    }
  }

  function syncTerrain() {
    // MapLibre’s elevation mesh fog matrix requires the Mercator rendering path.
    // The spherical view keeps the baked ETOPO hillshade on its surface.
    const show = settings.terrain && map.getZoom() >= 6.5
      && !map.isZooming() && map.style.projection?.useGlobeRendering === false;
    if (Boolean(map.getTerrain()) !== Boolean(show)) map.setTerrain(show ? terrainStyle : null);
  }

  function showLayers() {
    const visible = (id, show) => map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
    visible('relief', settings.terrain);
    visible('flat', !settings.terrain);
    visible('era-land', true);
    visible('grid', settings.grid);
    visible('rivers', settings.rivers);
    visible('river-glow', settings.rivers);
    visible('river-focus', settings.rivers);
    visible('railway-link', settings.places);
    for (const id of ['borders-casing', 'borders']) visible(id, settings.borders);
    for (const id of historyLayers) visible(id, settings.history && (allTerritories || !route.length));
    syncTerrain();
  }

  function updateGrade() {
    const era = event?.era;
    if (!era || era === gradedEra) return;
    gradedEra = era;
    map.setSky(eraSky(era));
    map.getSource('era-land').setTiles(eraTiles(era));
    map.setPaintProperty('era-land', 'raster-opacity', eraGrade(era).amount);
  }

  function updatePlaces() {
    if (!event) return;
    reference = referenceFeatures({ center: event.coordinates, year, eventId: event.id });
    const lahore = event.id === 'amritsar-lahore-railway' && year === event.year && !route.length
      && reference.features.find(feature => feature.properties.type === 'town' && feature.properties.name === 'Lahore');
    const linked = Boolean(lahore);
    if (linked !== railwayLinked) {
      railwayLinked = linked;
      const features = linked ? [line([[lahore.geometry.coordinates, event.coordinates]])] : [];
      map.getSource('railway-link').setData(collection(features));
    }
  }

  function updateTerritories() {
    sceneRecords = visibleTerritories(records, event, { year, focused, allTerritories });
    map.getSource('territories').setData(reliefTerritories(sceneRecords, { allTerritories }));
    map.setFilter('river-focus', ['==', ['get', 'name'], event?.id === 'harappa-city' ? 'Ravi' : '']);
    map.setFilter('territory-selected', ['==', ['get', 'id'], focused ?? '']);
    partitionScene.render(!route.length && event?.id === 'partition-punjab' && year === 1947);
    updatePlaces();
  }

  function fadeEmpire(previous) {
    if (!previous && !empireFade) return;
    cancelAnimationFrame(empireFade);
    const source = map.getSource('previous-empire');
    function paint(fraction) {
      for (const type of ['fill', 'line']) {
        const opacity = type + '-opacity';
        map.setPaintProperty('territories-' + type, opacity, territoryPaint[type](empirePaint[type] * fraction));
        map.setPaintProperty('previous-empire-' + type, opacity, empirePaint[type] * (1 - fraction));
      }
    }

    if (!previous || motion()) {
      paint(1);
      source.setData(collection([]));
      empireFade = 0;
      return;
    }
    paint(0);
    source.setData(reliefTerritories([previous]));
    const start = performance.now();
    function tick(now) {
      const fraction = motion() ? 1 : Math.min(1, (now - start) / 550);
      paint(fraction);
      if (fraction < 1) empireFade = requestAnimationFrame(tick);
      else {
        source.setData(collection([]));
        empireFade = 0;
      }
    }
    empireFade = requestAnimationFrame(tick);
  }

  function updateCaptions() {
    if (!loaded) return;
    captions.render({ event, year, records: sceneRecords, reference, settings, mode, allTerritories, focused,
      openingNames: riverOpening.active ? riverOpening.names : null, route });
    const center = map.getCenter();
    view.dataset.camera = [center.lng, center.lat, map.getZoom()].map(value => value.toFixed(4)).join(' ');
  }

  function scheduleCaptions() {
    if (!markerFrame) markerFrame = requestAnimationFrame(() => {
      markerFrame = 0;
      updateCaptions();
    });
  }

  function updateJourneyRoute() {
    const coordinates = route.map(stop => stop.coordinates);
    const features = coordinates.map((point, index) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: point },
      properties: { stop: index + 1 },
    }));
    if (coordinates.length > 1) features.unshift(line([coordinates]));
    map.getSource('journey-route').setData(collection(features));
    showLayers();
    updateTerritories();
    scheduleCaptions();
  }

  function restorePinFocus(id) {
    updateCaptions();
    const target = view.querySelector(`button[data-event="${id}"][aria-current="true"]`);
    (target && getComputedStyle(target).visibility !== 'hidden' ? target : surface).focus({ preventScroll: true });
  }

  map.once('load', () => {
    loaded = true;
    map.getSource('rivers').setData(riverData);
    map.getSource('borders').setData(borderData);
    showLayers();
    updateGrade();
    updateTerritories();
    if (camera) map.jumpTo(camera);
    if (route.length) {
      updateJourneyRoute();
      frameJourney(false);
    }
    if (opening) riverOpening.start();
    updateCaptions();
    document.fonts.ready.then(() => { captions.clear(); scheduleCaptions(); });
    view.dataset.ready = 'true';
    if (mode === 'region') scheduleIdle();
  });
  map.on('move', scheduleCaptions);
  map.on('zoomstart', () => { if (loaded && map.getTerrain()) map.setTerrain(null); });
  map.on('zoomend', () => { if (loaded) map.once('idle', syncTerrain); });
  map.on('movestart', change => {
    if (!change.originalEvent) return;
    riverOpening.stop({ settle: false });
    stopIdle();
    setMode('custom');
    onInteract();
  });
  map.on('click', click => {
    if (!loaded || !settings.history || (route.length && !allTerritories)) return;
    const hit = map.queryRenderedFeatures(click.point, {
      layers: ['territories-fill'],
    })[0];
    if (hit?.properties.id) onTerritorySelect(hit.properties.id);
  });
  surface.addEventListener('keydown', key => {
    if (key.key !== 'Home') return;
    key.preventDefault();
    onInteract();
    frame('region');
  });
  new ResizeObserver(() => {
    if (!loaded) return;
    map.resize();
    if (!riverOpening.active && mode !== 'custom' && mode !== 'territory') frame(mode, { animate: false });
    scheduleCaptions();
  }).observe(host);

  new MutationObserver(scheduleCaptions).observe(host.parentElement, {
    subtree: true, attributes: true, attributeFilter: ['open', 'data-map-tools-open', 'data-expanded', 'data-journey-bookend'],
  });

  function zoomBy(delta) {
    onInteract();
    if (!loaded) {
      const zoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), (camera?.zoom ?? map.getZoom()) + delta));
      move('custom', { ...camera, zoom });
      return;
    }
    setMode('custom');
    map.easeTo({ zoom: map.getZoom() + delta, duration: motion() ? 0 : 200 });
  }

  return {
    surface,
    update({ event: next, layers, year: date, overview, introduce, preserveZoom, followStory, followPlayback,
      cinematic, allTerritories: showAll = false }) {
      const first = !event;
      const changed = next !== event;
      if (changed && !first && riverOpening.active) riverOpening.stop();
      const rebuilt = date !== year;
      const coverageChanged = allTerritories !== showAll;
      allTerritories = showAll;
      const previousEmpire = rebuilt && event?.era === 'empire' && next.era === 'empire'
        ? records.find(record => record.id === 'sikh-empire') : undefined;
      event = next;
      if (changed) opening = first && Boolean(introduce);
      view.dataset.scene = next.id;
      settings = layers;
      year = date;
      if (rebuilt) {
        snapshot = territorySnapshot(year);
        records = snapshot.territories.map(record => ({ ...record, color: colorForTerritory(record) }));
        focused = undefined;
      }
      if (loaded) {
        if (rebuilt) {
          const empire = records.find(record => record.id === 'sikh-empire');
          fadeEmpire(previousEmpire?.polygons === empire?.polygons ? undefined : previousEmpire);
        }
        showLayers();
        updateGrade();
        if (rebuilt || changed || coverageChanged) updateTerritories();
        scheduleCaptions();
      }
      if (!changed) return;
      if (followStory) frame('story');
      else if (followPlayback || cinematic === 'journey') frame('playback', { cinematic: Boolean(cinematic) });
      else if (first && overview) frame('region', { animate: false });
      else if (preserveZoom && mode === 'custom' && loaded) move('custom', { center: event.coordinates });
      else frame('event', { animate: !first, cinematic: Boolean(cinematic) });
    },
    focusRegion() { onInteract(); frame('region'); },
    reset() { onInteract(); frame('region'); },
    showGlobe() { onInteract(); frame('globe'); },
    focusStory() { frame('story'); },
    showJourneyRoute(stops) {
      route = stops;
      if (!loaded) return;
      updateJourneyRoute();
      frameJourney(true);
    },
    clearJourneyRoute() {
      route = [];
      if (!loaded) return;
      updateJourneyRoute();
      frame('event', { animate: false });
    },
    focusPlayback({ animate = true, cinematic = false } = {}) { frame('playback', { animate, cinematic }); },
    focusTerritory(id) {
      const record = records.find(item => item.id === id);
      if (!record) return;
      focused = id;
      if (loaded) updateTerritories();
      move('territory', { center: record.label });
    },
    zoomIn() { zoomBy(.44); },
    zoomOut() { zoomBy(-.44); },
    restorePinFocus,
    skipOpening() {
      if (loaded || !opening) return riverOpening.stop();
      opening = false;
      if (mode === 'region') frame('region', { animate: false });
      return true;
    },
    skipMotion() {
      if (riverOpening.stop() || partitionScene.skip()) return true;
      if (!empireFade) return false;
      fadeEmpire(undefined);
      return true;
    },
    getContext() {
      return { ...snapshot, year, territories: records };
    },
  };
}
