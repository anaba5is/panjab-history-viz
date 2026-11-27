import { bounds, rivers, borders } from '../assets/map-geometry.mjs';
import { territorySnapshot } from './data/territories.mjs';
import { createGlobe, createProjector } from './globe.mjs';
import { linePath, territoryPaths, wrapLongitude } from './globe-path.mjs';

const namespace = 'http://www.w3.org/2000/svg';
const radians = Math.PI / 180;
const center = [74.6, 31.5];
const worldCenter = [72, 23];
const [west, south, east, north] = bounds;
const mainRivers = new Set(['Indus', 'Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej']);

const places = [
  ['Kabul', 69.21, 34.56, 1],
  ['Peshawar', 71.52, 34.02, 1],
  ['Taxila', 72.84, 33.75, 2],
  ['Srinagar', 74.80, 34.08, 1],
  ['Jammu', 74.86, 32.73, 2],
  ['Sialkot', 74.52, 32.49, 2],
  ['Lahore', 74.36, 31.52, 1],
  ['Amritsar', 74.87, 31.63, 1],
  ['Nankana Sahib', 73.71, 31.45, 2],
  ['Faisalabad', 73.14, 31.42, 2],
  ['Harappa', 72.87, 30.63, 1],
  ['Multan', 71.52, 30.16, 1],
  ['Bahawalpur', 71.69, 29.40, 2],
  ['Jalandhar', 75.58, 31.33, 2],
  ['Ludhiana', 75.86, 30.90, 1],
  ['Anandpur Sahib', 76.51, 31.23, 2],
  ['Sirhind', 76.38, 30.64, 2],
  ['Chandigarh', 76.78, 30.73, 1],
  ['Patiala', 76.39, 30.34, 2],
  ['Shimla', 77.17, 31.10, 2],
  ['Panipat', 76.96, 29.39, 2],
  ['Delhi', 77.21, 28.61, 1],
  ['Bikaner', 73.31, 28.02, 2],
];
const riverLabels = [
  ['Indus', 70.55, 30.81, -75],
  ['Jhelum', 72.32, 31.58, -66],
  ['Chenab', 73.28, 32.36, -40],
  ['Ravi', 73.46, 30.90, -38],
  ['Beas', 75.40, 31.79, -60],
  ['Sutlej', 75.16, 30.88, -18],
  ['Yamuna', 77.42, 29.03, 76],
];
const regionLabels = [
  ['Hindu Kush', 69.72, 36.0, -16],
  ['Salt Range', 72.19, 32.77, -10],
  ['Himalaya', 77.4, 34.8, 13],
  ['Thar Desert', 72.47, 28.76, -9],
  ['Punjab Plain', 73.85, 30.10, -14],
];
const worldLabels = [
  ['Arabian Sea', 66.3, 16.0, 0],
  ['Bay of Bengal', 88.9, 16.4, 0],
  ['Indian Ocean', 78.0, 0, 0],
];

const colorFamilies = {
  western: ['#e0998c', '#db8990', '#e4ad93', '#cf91a7'],
  eastern: ['#91cbb6', '#84bfdd', '#a9cda9', '#6fb6af'],
  sikh: ['#f0c17b', '#dcaa76', '#f1ca99', '#e7b184'],
  colonial: ['#b0b5ec', '#c0a9dc', '#a0b6e3', '#bdb1d6'],
  context: ['#b4c38a', '#a3c7bd', '#aabddb', '#c3ba9a'],
  modern: ['#8cc7c3', '#e0b27b', '#93b5df', '#c7b390'],
  cultural: ['#c6a6db', '#aeb9e0', '#d8b4cc', '#d5c39e'],
};
const focusColors = {
  'sikh-empire': '#f0c17b',
  'sikh-confederacy': '#f0c17b',
  'durrani-empire': '#e0998c',
  'mughal-empire': '#91cbb6',
  'maratha-empire': '#84bfdd',
  'british-east-india-company': '#b0b5ec',
  'british-raj': '#b0b5ec',
  'punjab-india': '#e0b27b',
  'punjab-pakistan': '#8cc7c3',
};
const territoryOrder = { province: 1, disputed: 2 };

export const territoryColors = Object.fromEntries(Object.entries(colorFamilies).map(([group, colors]) => [group, colors[0]]));

const categoryColors = { culture: '#d9b683', faith: '#d5ab83', power: '#bfafdc', society: '#86c1ca' };
const mapDefaults = { terrain: true, grid: true, rivers: true, places: true, borders: false, history: true };

export const mapSources = {
  physical: {
    title: 'Natural Earth · rivers',
    url: 'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/',
  },
  relief: {
    title: 'Natural Earth · shaded relief',
    url: 'https://www.naturalearthdata.com/downloads/10m-raster-data/10m-shaded-relief/',
  },
  political: {
    title: 'Cliopatria 0.2.2 · historical extents',
    url: 'https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2',
  },
};

function svgElement(name, attributes = {}, value) {
  const element = document.createElementNS(namespace, name);
  for (const [key, attribute] of Object.entries(attributes)) element.setAttribute(key, attribute);
  if (value) element.textContent = value;
  return element;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function validCoordinates(coordinates) {
  return Array.isArray(coordinates) && Number.isFinite(coordinates[0]) && Number.isFinite(coordinates[1]);
}

function isRegional([lon, lat]) {
  return lon >= west && lon <= east && lat >= south && lat <= north;
}

function eventLocation(event) {
  return event.place?.split(/\s*[,·]\s*/)[0] || event.title;
}

function activate(node, action) {
  node.addEventListener('click', action);
  node.addEventListener('keydown', keyboard => {
    if (keyboard.key !== ' ' && keyboard.key !== 'Enter') return;
    keyboard.preventDefault();
    action();
  });
}

function createPin(event, active, onSelect) {
  const node = svgElement('g', {
    class: active ? 'atlas-pin atlas-pin--active' : 'atlas-pin',
    'data-event': event.id,
    role: 'button',
    tabindex: '0',
    'aria-label': `${event.title}, ${event.place}, ${event.date ?? event.year}`,
    'aria-current': String(active),
  });
  const location = eventLocation(event);
  const text = svgElement('text', { class: 'atlas-pin-label', x: 15, y: -12 }, location);
  node.style.setProperty('--pin-color', active ? '#f2bf80' : categoryColors[event.category] ?? '#c5bbab');
  node.append(
    svgElement('circle', { class: 'atlas-pin-hit', r: 15 }),
    svgElement('circle', { class: 'atlas-pin-halo', r: active ? 15 : 9 }),
    svgElement('circle', { class: 'atlas-pin-ring', r: active ? 7.2 : 4 }),
    svgElement('circle', { class: 'atlas-pin-core', r: active ? 3 : 1.7 }),
    text,
    svgElement('title', {}, event.title),
  );
  activate(node, () => onSelect(event.id));
  return { node, text, location, event, active };
}

function createPlace(layer, name, lon, lat, angle, className, priority = 1) {
  const node = svgElement('g', { class: className });
  if (className === 'atlas-place-name') {
    node.append(svgElement('circle', { r: priority === 1 ? 2.45 : 1.75 }));
    node.append(svgElement('text', { x: 7, y: 3.5 }, name));
  } else {
    node.append(svgElement('text', { 'text-anchor': 'middle', transform: `rotate(${angle})` }, name));
  }
  layer.append(node);
  return { name, coords: [lon, lat], node, priority };
}

function graticule(stepLat, stepLon, limits) {
  const [minLon, minLat, maxLon, maxLat] = limits;
  const grid = [];
  for (let lon = minLon; lon <= maxLon; lon += stepLon) {
    grid.push([[lon, minLat], [lon, maxLat]]);
  }
  for (let lat = minLat; lat <= maxLat; lat += stepLat) {
    const line = [];
    for (let lon = minLon; lon <= maxLon; lon += 12) line.push([lon, lat]);
    if (line.at(-1)[0] !== maxLon) line.push([maxLon, lat]);
    grid.push(line);
  }
  return grid;
}

const worldGrid = graticule(15, 30, [-180, -75, 180, 75]);
const regionalGrid = graticule(3, 3, [48, 12, 108, 51]);

function makeTerritoryRecord(territory, color, onSelect) {
  const shape = svgElement('g', {
    class: 'atlas-polity', 'data-polity': territory.name, 'data-kind': territory.kind ?? 'polity', 'data-group': territory.group,
  });
  const fill = svgElement('path', { class: 'atlas-polity-fill' });
  const casing = svgElement('path', { class: 'atlas-polity-casing' });
  const outline = svgElement('path', { class: 'atlas-polity-outline' });
  shape.style.setProperty('--polity-color', color);
  shape.append(fill, casing, outline);

  const label = svgElement('g', {
    class: `atlas-polity-label${territory.polygons.length ? '' : ' atlas-polity-label--point'}`,
    'data-territory-button': territory.id,
    'aria-label': territory.name,
    role: 'button',
    tabindex: '0',
  });
  label.style.setProperty('--polity-color', color);
  const text = svgElement('text', { y: -7 }, territory.name);
  label.append(svgElement('circle', { r: 3 }), text, svgElement('title', {}, territory.name));
  activate(label, () => onSelect(territory.id));
  return { ...territory, color, shape, fill, casing, outline, label, text };
}

function uniqueColors(territories) {
  const colorsInUse = new Map();
  return territories.map(territory => {
    const colors = colorFamilies[territory.group] ?? colorFamilies.context;
    const hash = [...territory.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const used = colorsInUse.get(territory.group) ?? new Set();
    const choices = colors.slice(hash % colors.length).concat(colors.slice(0, hash % colors.length));
    const preferred = focusColors[territory.id];
    const color = preferred ?? choices.find(candidate => !used.has(candidate)) ?? choices[0];
    used.add(color);
    colorsInUse.set(territory.group, used);
    return { ...territory, color };
  });
}

function shown(node, visible) {
  const display = visible ? '' : 'none';
  if (node.style.display !== display) node.style.display = display;
}

function moveNode(node, point) {
  node.setAttribute('transform', `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
}

function pointOnScreen(point, view, margin = 7) {
  return point.visible && point.x > margin && point.x < view.width - margin
    && point.y > margin && point.y < view.height - margin;
}

function textBox(x, y, width, anchor = 'start') {
  const offset = anchor === 'middle' ? width / 2 : anchor === 'end' ? width : 0;
  return { left: x - offset, right: x - offset + width, top: y - 11, bottom: y + 3 };
}

function roomForLabel(box, occupied, view) {
  const overlaps = used => box.left < used.right + 4 && box.right > used.left - 4
    && box.top < used.bottom + 3 && box.bottom > used.top - 3;
  return box.left >= view.labelLeft && box.right <= view.width - 8 && box.top >= 9
    && box.bottom <= view.labelBottom && !view.obstacles.some(overlaps) && !occupied.some(overlaps);
}

function drawPins(markers, view, near) {
  const points = [];
  const occupied = [];
  for (const marker of markers) {
    const point = view.locate(marker.event.coordinates);
    const visible = pointOnScreen(point, view) && (marker.active || near)
      && !points.some(other => Math.hypot(point.x - other.x, point.y - other.y) < 17);
    shown(marker.node, visible);
    if (!visible) continue;
    moveNode(marker.node, point);
    points.push(point);
    const width = marker.location.length * 6.35 + 6;
    const labelPositions = [[14, -11, 'start'], [-14, -11, 'end'], [14, 21, 'start'], [-14, 21, 'end']];
    const placement = labelPositions.find(([x, y, anchor]) =>
      roomForLabel(textBox(point.x + x, point.y + y, width, anchor), occupied, view));
    const fallback = point.x + width + 17 <= view.width - 8 ? labelPositions[0] : labelPositions[1];
    const [xOffset, yOffset, anchor] = placement ?? fallback;
    marker.text.setAttribute('x', xOffset);
    marker.text.setAttribute('y', yOffset);
    marker.text.setAttribute('text-anchor', anchor);
    occupied.push({ left: point.x - 9, right: point.x + 9, top: point.y - 9, bottom: point.y + 9 });
    if (marker.active) occupied.push(textBox(point.x + xOffset, point.y + yOffset, width, anchor));
  }
  return occupied;
}

function drawTerritories(records, view, near, occupied, focused) {
  for (const record of records) {
    const { fill, border } = territoryPaths(record.polygons, view);
    record.fill.setAttribute('d', fill);
    record.casing.setAttribute('d', border);
    record.outline.setAttribute('d', border);
    record.shape.classList.toggle('is-selected', record.id === focused);
  }

  const ordered = records.slice().sort((a, b) =>
    Number(b.id === focused) - Number(a.id === focused) || Number(a.polygons.length === 0) - Number(b.polygons.length === 0));
  let count = 0;
  for (const record of ordered) {
    const coords = validCoordinates(record.anchor) ? record.anchor : record.polygons[0]?.[0]?.[0];
    const point = coords ? view.locate(coords) : null;
    if (!point || !pointOnScreen(point, view) || (!near && count >= 3)) {
      shown(record.label, false);
      continue;
    }
    const width = record.name.length * (view.compact ? 5.9 : 6.4) + 8;
    const options = [[0, -10, 'middle'], [8, 3, 'start'], [-8, 3, 'end'], [0, 17, 'middle']];
    const position = options.find(([x, y, anchor]) =>
      roomForLabel(textBox(point.x + x, point.y + y, width, anchor), occupied, view));
    const visible = Boolean(position);
    shown(record.label, visible);
    if (!visible) continue;
    const [x, y, anchor] = position;
    record.text.setAttribute('x', x);
    record.text.setAttribute('y', y);
    record.text.setAttribute('text-anchor', anchor);
    moveNode(record.label, point);
    occupied.push(textBox(point.x + x, point.y + y, width, anchor));
    count++;
  }
}

function drawPlaceLabels(records, view, occupied, nearby) {
  for (const record of records) {
    const point = view.locate(record.coords);
    const dot = record.node.classList.contains('atlas-place-name');
    const box = textBox(point.x + (dot ? 7 : 0), point.y + (dot ? 3 : 0), record.name.length * 6.1 + 5, dot ? 'start' : 'middle');
    const visible = pointOnScreen(point, view) && (record.priority === 1 || nearby) && roomForLabel(box, occupied, view);
    shown(record.node, visible);
    if (!visible) continue;
    moveNode(record.node, point);
    occupied.push(box);
  }
}

export function createMap(host, { onSelect = () => {}, onCameraChange = () => {}, onTerritorySelect } = {}) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'atlas-globe-surface';
  canvas.setAttribute('aria-hidden', 'true');
  const map = svgElement('svg', {
    class: 'atlas-map-svg',
    'aria-label': 'Interactive globe of Greater Punjab',
    'aria-description': 'Use the arrow keys to rotate, plus and minus to zoom, or Home to reset.',
    role: 'group',
    tabindex: '0',
  });
  const grid = svgElement('path', { class: 'atlas-graticule', 'aria-hidden': 'true' });
  const politics = svgElement('g', { class: 'atlas-polities', 'aria-hidden': 'true' });
  const politicalNames = svgElement('g', { class: 'atlas-political-names', 'aria-label': 'Historical territories' });
  const water = svgElement('g', { class: 'atlas-rivers', 'aria-hidden': 'true' });
  const boundary = svgElement('path', { class: 'atlas-boundary', 'aria-hidden': 'true' });
  const names = svgElement('g', { class: 'atlas-place-labels', 'aria-hidden': 'true' });
  const pins = svgElement('g', { class: 'atlas-pins', 'aria-label': 'Events on this map' });
  const scale = document.createElement('div');
  scale.className = 'atlas-map-scale';
  scale.setAttribute('aria-hidden', 'true');
  const scaleLine = document.createElement('span');
  const scaleText = document.createElement('span');
  scale.append(scaleLine, scaleText);

  const riverLines = rivers.map(({ name, lines }) => {
    const node = svgElement('path', { class: mainRivers.has(name) ? 'atlas-river atlas-river--major' : 'atlas-river' });
    water.append(node);
    return { node, lines };
  });
  const waterLabels = riverLabels.map(([name, lon, lat, angle]) => createPlace(water, name, lon, lat, angle, 'atlas-river-name'));
  const regionNames = regionLabels.map(([name, lon, lat, angle]) => createPlace(names, name, lon, lat, angle, 'atlas-region-name'));
  const worldNames = worldLabels.map(([name, lon, lat, angle]) => createPlace(names, name, lon, lat, angle, 'atlas-region-name'));
  const townNames = places.map(([name, lon, lat, priority]) => createPlace(names, name, lon, lat, 0, 'atlas-place-name', priority))
    .sort((a, b) => a.priority - b.priority);

  map.append(grid, politics, water, boundary, names, politicalNames, pins);
  host.classList.add('atlas-map-host');
  host.append(canvas, map, scale);
  const surface = createGlobe(canvas);
  void surface.ready.then(ready => { canvas.dataset.terrain = ready ? 'ready' : 'unavailable'; });

  let activeEvent;
  let events = [];
  let layers = { ...mapDefaults };
  let markers = [];
  let snapshot = { title: '', note: '', territories: [], source: null };
  let mapYear;
  let records = [];
  let focusedTerritory;
  let layout;
  let camera = { lon: worldCenter[0], lat: worldCenter[1], zoom: 1 };
  let mode = 'globe';
  let pointerGesture;
  let renderFrame = 0;
  let animation = 0;
  let flightTarget;
  let latestSurface = '';
  let suppressClick = 0;
  const pointers = new Map();

  function measure() {
    const { width, height, left, top } = host.getBoundingClientRect();
    const compact = width <= 740 && height > 480;
    const short = height <= 480;
    const style = getComputedStyle(host);
    const dockHeight = parseFloat(style.getPropertyValue('--dock-height')) || 0;
    const x = parseFloat(style.getPropertyValue('--atlas-globe-x')) || (compact ? .50 : .63);
    const y = parseFloat(style.getPropertyValue('--atlas-globe-y')) || (compact ? .36 : .44);
    const globeRadius = Math.max(1, Math.min(width * (compact ? .43 : .32), height * (compact ? .33 : .365)));
    const regionRadius = Math.max(globeRadius, Math.min(width * (compact ? 4.6 : 2.36), height * (compact ? 3.2 : 4.32)));
    const overlays = host.parentElement?.querySelectorAll('.map-tools, .event-panel') ?? [];
    const obstacles = Array.from(overlays, overlay => {
      const box = overlay.getBoundingClientRect();
      return { left: box.left - left, top: box.top - top, right: box.right - left, bottom: box.bottom - top };
    });
    return {
      width, height, compact, x: width * x, y: height * y, globeRadius, regionRadius, obstacles,
      labelLeft: (compact ? 8 : width * (short ? .24 : .255)),
      labelBottom: height - Math.max(14, dockHeight + 12),
    };
  }

  function viewFor(current = camera) {
    layout ??= measure();
    const radius = layout.globeRadius * current.zoom;
    const view = { ...layout, lon: current.lon, lat: current.lat, radius };
    view.locate = createProjector(view);
    return view;
  }

  function setMode(next) {
    if (mode === next) return;
    mode = next;
    map.dataset.mode = mode;
    onCameraChange(mode);
  }

  function roundedCamera(view) {
    return [view.lon.toFixed(4), view.lat.toFixed(4), view.radius.toFixed(2)].join(' ');
  }

  function draw() {
    renderFrame = 0;
    const view = viewFor();
    if (!view.width || !view.height) return;
    const viewBox = `0 0 ${view.width} ${view.height}`;
    if (map.getAttribute('viewBox') !== viewBox) map.setAttribute('viewBox', viewBox);
    map.dataset.camera = roundedCamera(view);
    const surfaceKey = [view.lon, view.lat, view.radius, view.width, view.height, view.x, view.y, layers.terrain, devicePixelRatio].join('/');
    if (latestSurface !== surfaceKey) {
      latestSurface = surfaceKey;
      surface.draw({ ...view, terrain: layers.terrain });
    }
    const near = camera.zoom >= 2.5;
    const detail = camera.zoom >= 4.2;
    map.dataset.scale = near ? 'region' : 'overview';

    shown(grid, layers.grid);
    if (layers.grid) {
      grid.setAttribute('d', (near ? regionalGrid : worldGrid).map(line => linePath(line, view)).join(''));
    }
    const occupied = drawPins(markers, view, near);
    shown(politics, layers.history);
    shown(politicalNames, layers.history);
    if (layers.history) drawTerritories(records, view, near, occupied, focusedTerritory);
    shown(water, layers.rivers && near);
    if (layers.rivers && near) {
      for (const { node, lines } of riverLines) node.setAttribute('d', lines.map(line => linePath(line, view)).join(''));
      for (const record of waterLabels) shown(record.node, detail);
      if (detail) drawPlaceLabels(waterLabels, view, occupied, true);
    }
    const showBoundary = layers.borders && mapYear >= 1947;
    shown(boundary, showBoundary);
    if (showBoundary) boundary.setAttribute('d', borders.map(line => linePath(line, view)).join(''));

    shown(names, layers.places);
    if (layers.places) {
      for (const record of worldNames) shown(record.node, !near);
      for (const record of [...regionNames, ...townNames]) shown(record.node, near);
      drawPlaceLabels(near ? [...regionNames, ...townNames] : worldNames, view, occupied, detail);
    }
    shown(scale, near);
    if (near) {
      const kilometers = [25, 50, 100, 200, 300, 500, 1000].findLast(value => value * view.radius / 6371 < 90) ?? 25;
      scaleLine.style.width = `${kilometers * view.radius / 6371}px`;
      scaleText.textContent = `≈ ${kilometers} km`;
    }
  }

  function queueDraw() {
    if (!renderFrame) renderFrame = requestAnimationFrame(draw);
  }

  function freezeCamera() {
    cancelAnimationFrame(animation);
    animation = 0;
    flightTarget = undefined;
  }

  function fly(target, { animate = true } = {}) {
    freezeCamera();
    if (!animate || motion.matches) {
      camera = target;
      queueDraw();
      return;
    }
    flightTarget = target;
    const origin = { ...camera };
    const lonDelta = wrapLongitude(target.lon - origin.lon);
    const logZoom = Math.log(target.zoom / origin.zoom);
    const start = performance.now();
    function advance(time) {
      const progress = Math.min(1, (time - start) / 570);
      if (progress === 1) {
        camera = target;
        animation = 0;
        flightTarget = undefined;
      } else {
        const amount = progress * progress * (3 - 2 * progress);
        camera = {
          lon: wrapLongitude(origin.lon + lonDelta * amount),
          lat: origin.lat + (target.lat - origin.lat) * amount,
          zoom: origin.zoom * Math.exp(logZoom * amount),
        };
        animation = requestAnimationFrame(advance);
      }
      queueDraw();
    }
    animation = requestAnimationFrame(advance);
  }

  function preset(targetMode, coordinates = activeEvent?.coordinates) {
    const view = viewFor();
    const point = validCoordinates(coordinates) ? coordinates : center;
    if (targetMode === 'globe') {
      const [lon, lat] = isRegional(point) ? worldCenter : point;
      return { lon, lat, zoom: 1 };
    }
    const [lon, lat] = isRegional(point)
      ? center.map((value, index) => value + (point[index] - value) * .62) : center;
    return { lon, lat, zoom: view.regionRadius / view.globeRadius };
  }

  function showGlobe() {
    focusedTerritory = undefined;
    setMode('globe');
    fly(preset('globe'));
  }

  function focusRegion() {
    focusedTerritory = undefined;
    setMode('region');
    fly(preset('region'));
  }

  function focusEvent() {
    if (!validCoordinates(activeEvent?.coordinates)) {
      focusRegion();
      return;
    }
    const [lon, lat] = activeEvent.coordinates;
    focusedTerritory = undefined;
    setMode(isRegional(activeEvent.coordinates) ? 'region' : 'custom');
    fly({ ...preset('region'), lon, lat });
  }

  function focusTerritory(id) {
    const territory = records.find(record => record.id === id);
    if (!validCoordinates(territory?.anchor)) return false;
    const [lon, lat] = territory.anchor;
    focusedTerritory = id;
    setMode(isRegional(territory.anchor) ? 'region' : 'custom');
    fly({ ...preset('region'), lon, lat });
    return true;
  }

  function rebuildTerritories() {
    const previousFocus = document.activeElement?.getAttribute('data-territory-button');
    const territories = uniqueColors(snapshot.territories);
    records = territories.map(record => {
      const output = makeTerritoryRecord(record, record.color, id => {
        if (onTerritorySelect) onTerritorySelect(id);
        else focusTerritory(id);
      });
      output.anchor = record.label;
      return output;
    });
    const ordered = records.toSorted((a, b) => (territoryOrder[a.kind] ?? 0) - (territoryOrder[b.kind] ?? 0));
    politics.replaceChildren(...ordered.map(record => record.shape));
    politicalNames.replaceChildren(...records.map(record => record.label));
    if (previousFocus) records.find(record => record.id === previousFocus)?.label.focus({ preventScroll: true });
  }

  function rebuildPins() {
    const previousFocus = document.activeElement?.getAttribute('data-event');
    const candidates = activeEvent ? events
      .filter(event => event.id !== activeEvent.id && validCoordinates(event.coordinates))
      .sort((a, b) => Math.abs(a.year - activeEvent.year) - Math.abs(b.year - activeEvent.year)) : [];
    if (validCoordinates(activeEvent?.coordinates)) candidates.unshift(activeEvent);
    markers = candidates.map(event => createPin(event, event.id === activeEvent?.id, onSelect));
    pins.replaceChildren(...markers.slice().reverse().map(marker => marker.node));
    if (previousFocus) markers.find(marker => marker.event.id === previousFocus)?.node.focus({ preventScroll: true });
  }

  function update({ event, events: nextEvents = events, layers: overrides = layers, year = event?.year } = {}) {
    const first = !activeEvent;
    const eventChanged = event?.id !== activeEvent?.id;
    const neighborsChanged = nextEvents.length !== events.length || nextEvents.some((item, index) => item !== events[index]);
    const previousYear = mapYear;
    activeEvent = event;
    mapYear = year;
    events = nextEvents;
    layers = { ...mapDefaults, ...overrides };
    layout = measure();
    if (eventChanged || neighborsChanged) rebuildPins();
    if (Number.isFinite(mapYear) && mapYear !== previousYear) {
      focusedTerritory = undefined;
      snapshot = territorySnapshot(mapYear);
      rebuildTerritories();
    }
    if (eventChanged) {
      focusedTerritory = undefined;
      if (mode === 'custom') setMode('region');
      fly(preset(mode), { animate: !first });
    } else queueDraw();
  }

  function zoomBy(factor, animate = true) {
    const origin = flightTarget ?? camera;
    const { regionRadius, globeRadius } = viewFor();
    const cap = Math.max(2, regionRadius / globeRadius * 3.25);
    const zoom = clamp(origin.zoom * factor, 1, cap);
    if (zoom === origin.zoom) return;
    setMode('custom');
    fly({ ...origin, zoom }, { animate });
  }

  map.addEventListener('keydown', key => {
    if (key.target !== map) return;
    const amount = clamp(11 / Math.sqrt(camera.zoom), 1.25, 11);
    const directions = { ArrowLeft: [-amount, 0], ArrowRight: [amount, 0], ArrowUp: [0, amount], ArrowDown: [0, -amount] };
    if (Object.hasOwn(directions, key.key)) {
      const [dx, dy] = directions[key.key];
      setMode('custom');
      fly({ ...camera, lon: wrapLongitude(camera.lon + dx), lat: clamp(camera.lat + dy, -86, 86) }, { animate: false });
    } else if (key.key === '+' || key.key === '=') zoomBy(1.35);
    else if (key.key === '-') zoomBy(1 / 1.35);
    else if (key.key === 'Home') showGlobe();
    else return;
    key.preventDefault();
    key.stopPropagation();
  });

  map.addEventListener('wheel', event => {
    event.preventDefault();
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 80 : 1);
    zoomBy(Math.exp(-clamp(pixels, -140, 140) * .0021), false);
  }, { passive: false });

  function pointerDistance() {
    if (pointers.size < 2) return 0;
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function startGesture(x, y, moved = false) {
    pointerGesture = { x, y, moved, camera: { ...camera }, radius: viewFor().radius, gap: pointerDistance() };
  }

  map.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size === 2) return;
    const { clientX: x, clientY: y, pointerId } = event;
    freezeCamera();
    pointers.set(pointerId, { x, y });
    startGesture(x, y, pointers.size === 2);
    if (!event.target.closest('[data-event], [data-territory-button]') || pointers.size === 2) {
      for (const id of pointers.keys()) map.setPointerCapture(id);
    }
  });

  map.addEventListener('pointermove', event => {
    if (!pointerGesture || !pointers.has(event.pointerId)) return;
    const { clientX: x, clientY: y, pointerId } = event;
    pointers.set(pointerId, { x, y });
    const origin = pointerGesture;
    const deltaX = x - origin.x;
    const deltaY = y - origin.y;
    if (!origin.moved && Math.hypot(deltaX, deltaY) < 4) return;
    origin.moved = true;
    setMode('custom');
    map.classList.add('atlas-map-svg--panning');
    if (!map.hasPointerCapture(pointerId)) map.setPointerCapture(pointerId);
    if (origin.gap > 0) {
      const { globeRadius, regionRadius } = viewFor();
      camera.zoom = clamp(origin.camera.zoom * pointerDistance() / origin.gap, 1, regionRadius / globeRadius * 3.25);
    } else {
      const degreesPerPixel = 1 / (origin.radius * radians);
      const eastWest = Math.max(.35, Math.cos(origin.camera.lat * radians));
      camera.lon = wrapLongitude(origin.camera.lon - deltaX * degreesPerPixel / eastWest);
      camera.lat = clamp(origin.camera.lat + deltaY * degreesPerPixel, -86, 86);
    }
    queueDraw();
  });

  function endGesture(event) {
    if (!pointers.delete(event.pointerId)) return;
    if (pointerGesture?.moved) suppressClick = performance.now() + 250;
    if (pointers.size) {
      const [p] = pointers.values();
      startGesture(p.x, p.y, true);
    } else {
      pointerGesture = undefined;
      map.classList.remove('atlas-map-svg--panning');
    }
  }

  map.addEventListener('pointerup', endGesture);
  map.addEventListener('pointercancel', endGesture);
  map.addEventListener('lostpointercapture', endGesture);
  map.addEventListener('click', event => {
    if (performance.now() < suppressClick && event.detail) event.stopPropagation();
  }, true);

  const resize = new ResizeObserver(() => {
    layout = measure();
    if (mode === 'region') {
      freezeCamera();
      camera.zoom = layout.regionRadius / layout.globeRadius;
    }
    queueDraw();
  });
  resize.observe(host);
  map.dataset.mode = mode;
  queueDraw();

  return {
    update,
    zoomIn: () => zoomBy(1.35),
    zoomOut: () => zoomBy(1 / 1.35),
    reset: showGlobe,
    showGlobe,
    focusRegion,
    focusEvent,
    focusTerritory,
    getContext() {
      return {
        ...snapshot,
        year: mapYear,
        territories: records.map(({ id, name, group, from, to, polygons, anchor, kind, note, source, color }) =>
          ({ id, name, group, from, to, polygons, label: anchor, kind, note, source, color })),
        polities: layers.history ? records.map(record => record.name) : [],
        historyVisible: layers.history,
        offMap: Boolean(activeEvent && !validCoordinates(activeEvent.coordinates)),
        borderVisible: Boolean(layers.borders && mapYear >= 1947),
      };
    },
  };
}
