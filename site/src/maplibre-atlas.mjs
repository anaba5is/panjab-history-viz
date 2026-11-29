import { bounds, borders, rivers } from '../assets/map-geometry.mjs';
import { eventScopes } from './data/event-framing.mjs';
import { territorySnapshot } from './data/territories.mjs';
import {
  basemapStyle, colorForTerritory, labelFeatures, loadEngine, referenceFeatures, reliefTerritories, terrainStyle,
} from './maplibre-style.mjs';

const punjab = [74.6, 31.5];
const world = [72, 23];
const zooms = { landmark: 6.9, site: 6.3, district: 5.9, regional: 5.25, basin: 4.75 };
const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const collection = features => ({ type: 'FeatureCollection', features });
const line = (coordinates, properties = {}) => ({ type: 'Feature', geometry: { type: 'MultiLineString', coordinates }, properties });
const riverData = collection(rivers.map(({ name, lines }) => line(lines, { name })));
const borderData = collection([line(borders)]);
const historyLayers = ['territories-fill', 'territories-line', 'territories-disputed', 'territory-selected', 'territories-point', 'territory-names', 'territory-point-names'];
const names = ['name-world', 'name-town', 'name-landform', 'town-dots'];

function isRegional([longitude, latitude]) {
  const [west, south, east, north] = bounds;
  return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

function placeName(event) {
  return event.place.split(/\s*[·•]\s*/, 1)[0];
}

export async function createMapLibreAtlas(host, { onSelect, onCameraChange, onInteract, onTerritorySelect }) {
  const engine = await loadEngine();
  const view = document.createElement('div');
  view.className = 'atlas-maplibre';
  host.append(view);
  const map = new engine.Map({
    container: view, style: basemapStyle(), center: punjab, zoom: 4.3,
    minZoom: -.95, maxZoom: 8.4, maxPitch: 55, attributionControl: { compact: true }, renderWorldCopies: false,
  });
  view.dataset.renderer = 'maplibre';
  const surface = map.getCanvas();
  surface.classList.add('atlas-map-surface');
  surface.setAttribute('aria-label', 'Interactive globe of Greater Punjab');
  surface.setAttribute('aria-description', 'Use the arrow keys to pan, plus or minus to zoom, or Home for the regional view.');
  map.addControl(new engine.ScaleControl({ unit: 'metric', maxWidth: 95 }), 'bottom-right');

  let mode = 'region';
  let loaded = false;
  let event;
  let nearby = [];
  let settings = {};
  let snapshot = {};
  let records = [];
  let year;
  let focused;
  let camera;
  let markerFrame = 0;
  let markers = [];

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
    const x = leftEdge ? (width + leftEdge) / 2 : width * (cameraMode === 'globe' ? .59 : anchorX);
    const y = height * (cameraMode === 'globe' ? .45 : anchorY);
    const dx = Math.min(width * .64, Math.max(-width * .64, (x - width / 2) * 2));
    const dy = (y - height / 2) * 2;
    return { left: Math.max(0, dx), right: Math.max(0, -dx), top: Math.max(0, dy), bottom: Math.max(0, -dy) };
  }

  function frame(cameraMode, { animate = true } = {}) {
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
      zoom = mobile ? 3.85 : 4.5;
      pitch = 9;
    } else if (cameraMode === 'story') {
      zoom += .26;
    }
    move(cameraMode, { center, zoom, pitch, bearing: 0, padding: box }, animate);
  }

  function move(cameraMode, target, animate = true) {
    setMode(cameraMode);
    camera = target;
    if (loaded) {
      if (cameraMode === 'globe' && map.getTerrain()) map.setTerrain(null);
      if (animate && !motion()) map.easeTo({ ...target, duration: 540 });
      else map.jumpTo(target);
    }
  }

  function syncTerrain() {
    const show = settings.terrain && map.getZoom() >= 3.5;
    if (Boolean(map.getTerrain()) !== Boolean(show)) map.setTerrain(show ? terrainStyle : null);
  }

  function showLayers() {
    const visible = (id, show) => map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
    visible('relief', settings.terrain);
    visible('flat', !settings.terrain);
    visible('grid', settings.grid);
    visible('rivers', settings.rivers);
    visible('name-river', settings.rivers && settings.places);
    visible('borders', settings.borders && year >= 1947);
    for (const id of historyLayers) visible(id, settings.history);
    for (const id of names) visible(id, settings.places);
    syncTerrain();
  }

  function updatePlaces() {
    if (!event) return;
    map.getSource('reference').setData(referenceFeatures({ center: event.coordinates, year }));
  }

  function updateTerritories() {
    map.getSource('territories').setData(reliefTerritories(records));
    map.getSource('labels').setData(labelFeatures(records));
    map.setFilter('territory-selected', ['==', ['get', 'id'], focused ?? '']);
    updatePlaces();
  }

  function updateMarkers() {
    const liveFocus = document.activeElement?.dataset.event;
    for (const { marker } of markers) marker.remove();
    markers = [];
    if (!event) return;
    const events = [event, ...nearby.filter(item => item.id !== event.id)
      .sort((a, b) => Math.abs(a.year - event.year) - Math.abs(b.year - event.year))];
    for (const item of events) {
      const button = document.createElement('button');
      const active = item === event;
      button.type = 'button';
      button.className = 'atlas-ml-pin';
      button.dataset.event = item.id;
      button.setAttribute('aria-label', `${item.title}, ${item.place}, ${item.date}`);
      button.setAttribute('aria-current', String(active));
      button.title = item.title;
      const dot = document.createElement('span');
      dot.className = 'atlas-ml-pin-dot';
      button.append(dot);
      if (active) {
        const label = document.createElement('span');
        label.className = 'atlas-ml-pin-label';
        label.textContent = placeName(item);
        button.append(label);
      }
      button.addEventListener('click', click => {
        click.stopPropagation();
        onSelect(item.id);
      });
      const marker = new engine.Marker({ element: button, opacityWhenCovered: '0' }).setLngLat(item.coordinates).addTo(map);
      markers.push({ button, marker, item });
    }
    placeMarkers();
    if (liveFocus) restorePinFocus(liveFocus);
  }

  function placeMarkers() {
    const seen = [];
    const box = host.getBoundingClientRect();
    const dock = host.parentElement.querySelector('#chronology').getBoundingClientRect();
    const panel = host.parentElement.querySelector('#event-panel');
    const panelBox = getComputedStyle(panel).visibility === 'hidden' ? null : panel.getBoundingClientRect();
    for (const { button, item } of markers) {
      const p = map.project(item.coordinates);
      const active = item === event;
      const covered = panelBox && p.x + box.left > panelBox.left && p.x + box.left < panelBox.right
        && p.y + box.top > panelBox.top && p.y + box.top < panelBox.bottom;
      const visible = active || (mode !== 'globe' && !covered && p.y > 60 && p.y + box.top < dock.top
        && p.x > 11 && p.x < box.width - 11 && !seen.some(other => p.dist(other) < 26));
      if (!visible && button === document.activeElement) surface.focus({ preventScroll: true });
      button.hidden = !visible;
      if (visible) seen.push(p);
    }
    const c = map.getCenter();
    view.dataset.camera = [c.lng, c.lat, map.getZoom()].map(value => value.toFixed(4)).join(' ');
  }

  function scheduleMarkers() {
    if (!markerFrame) markerFrame = requestAnimationFrame(() => {
      markerFrame = 0;
      placeMarkers();
    });
  }

  function restorePinFocus(id) {
    const target = markers.find(({ item }) => item.id === id)?.button;
    (target && !target.hidden ? target : surface).focus({ preventScroll: true });
  }

  map.once('load', () => {
    loaded = true;
    map.getSource('rivers').setData(riverData);
    map.getSource('borders').setData(borderData);
    showLayers();
    updateTerritories();
    if (camera) map.jumpTo(camera);
    updateMarkers();
    view.dataset.ready = 'true';
  });
  map.on('move', scheduleMarkers);
  map.on('zoomend', () => { if (loaded) syncTerrain(); });
  map.on('movestart', change => {
    if (!change.originalEvent) return;
    setMode('custom');
    onInteract();
  });
  map.on('click', click => {
    if (!loaded || !settings.history) return;
    const hit = map.queryRenderedFeatures(click.point, {
      layers: ['territory-names', 'territory-point-names', 'territories-point', 'territories-fill'],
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
    if (mode !== 'custom' && mode !== 'territory') frame(mode, { animate: false });
    scheduleMarkers();
  }).observe(host);

  function zoomBy(delta) {
    onInteract();
    if (!loaded) return;
    setMode('custom');
    map.easeTo({ zoom: map.getZoom() + delta, duration: motion() ? 0 : 200 });
  }

  return {
    surface,
    update({ event: next, events, layers, year: date, overview, preserveZoom, followStory, followPlayback }) {
      const first = !event;
      const changed = next !== event;
      const rebuilt = date !== year;
      const changedMarkers = changed || events.length !== nearby.length || events.some((item, index) => item !== nearby[index]);
      event = next;
      nearby = events;
      settings = layers;
      year = date;
      if (rebuilt) {
        snapshot = territorySnapshot(year);
        records = snapshot.territories.map(record => ({ ...record, color: colorForTerritory(record) }));
        focused = undefined;
      }
      if (loaded) {
        showLayers();
        if (rebuilt) updateTerritories();
        else if (changed) updatePlaces();
        if (changedMarkers) updateMarkers();
      }
      if (!changed) return;
      if (followStory) frame('story');
      else if (followPlayback) frame('playback');
      else if (first && overview) frame('region', { animate: false });
      else if (preserveZoom && mode === 'custom' && loaded) move('custom', { center: event.coordinates });
      else frame('event', { animate: !first });
    },
    focusRegion() { onInteract(); frame('region'); },
    reset() { onInteract(); frame('region'); },
    showGlobe() { onInteract(); frame('globe'); },
    focusStory() { frame('story'); },
    focusPlayback({ animate = true } = {}) { frame('playback', { animate }); },
    focusTerritory(id) {
      const record = records.find(item => item.id === id);
      if (!record) return;
      focused = id;
      if (loaded) map.setFilter('territory-selected', ['==', ['get', 'id'], id]);
      move('territory', { center: record.label });
    },
    zoomIn() { zoomBy(.44); },
    zoomOut() { zoomBy(-.44); },
    restorePinFocus,
    getContext() {
      return { ...snapshot, year, territories: records };
    },
  };
}
