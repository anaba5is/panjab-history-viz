import { bounds, rivers, borders } from '../assets/map-geometry.mjs';
import { territorySnapshot } from './data/territories.mjs';
import { doabs, landforms, panjabPlainAnchors, riverNames, settlements, worldLabels } from './data/map-labels.mjs';
import { createGlobe, createProjector } from './globe.mjs';
import { linePath, territoryPaths, wrapLongitude } from './globe-path.mjs';

const namespace = 'http://www.w3.org/2000/svg';
const radians = Math.PI / 180;
const center = [74.6, 31.5];
const worldCenter = [72, 23];
const maxGlobeZoom = 28;
const [west, south, east, north] = bounds;
const mainRivers = new Set(['Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej']);
const mainCities = new Set(['Lahore', 'Amritsar', 'Multan']);
const mapObstacles = '.map-tools, .event-panel, .masthead-actions, .brand, #story[data-presentation="side"][open]';

const colorFamilies = {
  western: ['#cca193', '#ca97a1', '#c4a08d', '#bb96a3'],
  eastern: ['#a5c5ac', '#9fbcca', '#b5c19d', '#92b5ab'],
  sikh: ['#d0b397', '#c49f84', '#d0b3a9', '#c5a697'],
  colonial: ['#aebbd3', '#b5a6c8', '#a2b6d2', '#b6acbe'],
  context: ['#a9b099', '#9baca6', '#a2aebb', '#b0aa9b'],
  modern: ['#99c6b4', '#d2a88c', '#a2bad6', '#c4ba9c'],
  cultural: ['#aea0b4', '#a6adbc', '#b8a5af', '#b2a99a'],
};
const focusColors = {
  'sikh-empire': colorFamilies.sikh[0],
  'sikh-confederacy': colorFamilies.sikh[0],
  'durrani-empire': colorFamilies.western[0],
  'mughal-empire': colorFamilies.eastern[0],
  'maratha-empire': colorFamilies.eastern[1],
  'british-east-india-company': colorFamilies.colonial[0],
  'british-raj': colorFamilies.colonial[0],
  'punjab-india': colorFamilies.modern[1],
  'punjab-pakistan': colorFamilies.modern[0],
};
const territoryOrder = { province: 1, disputed: 2 };

export const territoryColors = Object.fromEntries(Object.entries(colorFamilies).map(([group, colors]) => [group, colors[0]]));

const mapDefaults = { terrain: true, grid: false, rivers: true, places: true, borders: false, history: true };

export const mapSources = {
  physical: {
    title: 'Natural Earth · rivers',
    url: 'https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/',
  },
  relief: {
    title: 'Natural Earth · shaded relief',
    url: 'https://www.naturalearthdata.com/downloads/10m-raster-data/10m-shaded-relief/',
  },
  geography: {
    title: 'Journal of Punjab Studies · Historical geography and ecology',
    url: 'https://punjab.global.ucsb.edu/research/journal/volume-11',
  },
  settlements: {
    title: 'Natural Earth · populated places',
    url: 'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/',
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
  const location = event.place?.split(/\s*[,·•]\s*/)[0] || event.title;
  if (location.length < 19 || !validCoordinates(event.coordinates)) return location;
  const [lon, lat] = event.coordinates;
  // Keep long site descriptions in the event card and use their nearby town on the map.
  return settlements.find(([, x, y, tier, from, to = Infinity]) =>
    tier <= 2 && from <= event.year && event.year <= to && Math.hypot(x - lon, y - lat) < .05)?.[0] ?? location;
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
  node.append(
    svgElement('circle', { class: 'atlas-pin-hit', r: 15 }),
    svgElement('circle', { class: 'atlas-pin-ring', r: active ? 7 : 5 }),
    svgElement('circle', { class: 'atlas-pin-core', r: active ? 4 : 2.25 }),
    text,
    svgElement('title', {}, event.title),
  );
  activate(node, () => onSelect(event.id));
  return { node, text, location, event, active };
}

function createPlace(layer, name, anchors, className, { tier = 1, from = -Infinity, to = Infinity } = {}) {
  const node = svgElement('g', { class: className, 'data-map-label': name });
  const text = svgElement('text', {}, name);
  const point = className === 'atlas-place-name';
  if (point) {
    node.dataset.tier = tier;
    node.append(svgElement('circle', { r: tier === 1 ? 2.15 : 1.5 }));
  }
  node.append(text);
  layer.append(node);
  return { name, anchors, node, point, text, tier, from, to };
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

function rotatedTextBox(x, y, width, angle) {
  const sine = Math.abs(Math.sin(angle * radians));
  const cosine = Math.abs(Math.cos(angle * radians));
  const halfWidth = width / 2 * cosine + 6 * sine;
  const halfHeight = width / 2 * sine + 6 * cosine;
  return { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight - 4, bottom: y + halfHeight - 4 };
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
    if (marker.active) {
      occupied.push({ left: point.x - 7, right: point.x + 7, top: point.y - 7, bottom: point.y + 7 });
      occupied.push(textBox(point.x + xOffset, point.y + yOffset, width, anchor));
    }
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

const townLabelPositions = [[-7, 3, 'end'], [7, 3, 'start'], [0, -7, 'middle'], [0, 14, 'middle'], [10, 20, 'start']];
const riverLabelPositions = [[0, -4, 'middle'], [-4, 3, 'middle'], [4, -8, 'middle']];
const areaLabelPositions = [[0, -3, 'middle']];

function drawPlaceLabels(records, view, occupied, tier, year, activeName) {
  for (const record of records) {
    let placement;
    if (record.tier <= tier && record.from <= year && year <= record.to && record.name !== activeName) {
      const majorCaption = record.node.classList.contains('atlas-panjab-name');
      const width = record.name.length * (majorCaption ? 7.5 : view.compact ? 5.4 : 5.95) + 2;
      const positions = record.point ? townLabelPositions
        : record.node.classList.contains('atlas-river-name') ? riverLabelPositions : areaLabelPositions;
      for (const [lon, lat, angle = 0] of record.anchors) {
        const point = view.locate([lon, lat]);
        if (!pointOnScreen(point, view)) continue;
        for (const [x, y, anchor] of positions) {
          const box = angle ? rotatedTextBox(point.x + x, point.y + y, width, angle)
            : textBox(point.x + x, point.y + y, width, anchor);
          if (!roomForLabel(box, occupied, view)) continue;
          placement = { x, y, anchor, point, angle, box };
          break;
        }
        if (placement) break;
      }
    }
    shown(record.node, Boolean(placement));
    if (!placement) continue;
    const { x, y, anchor, point, angle, box } = placement;
    record.text.setAttribute('x', x);
    record.text.setAttribute('y', y);
    record.text.setAttribute('text-anchor', anchor);
    if (angle) record.text.setAttribute('transform', `rotate(${angle} ${x} ${y})`);
    else record.text.removeAttribute('transform');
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
  const waterLabels = riverNames.map(([name, tier, anchors]) => createPlace(water, name, anchors, 'atlas-river-name', { tier }));
  const panjabName = createPlace(names, 'Panjab', panjabPlainAnchors, 'atlas-panjab-name');
  const regionalNames = landforms.map(([name, lon, lat, angle, tier]) =>
    createPlace(names, name, [[lon, lat, angle]], 'atlas-region-name', { tier }));
  const doabNames = doabs.map(([name, lon, lat, angle]) =>
    createPlace(names, name, [[lon, lat, angle]], 'atlas-doab-name', { tier: 3, from: 1600 }));
  const worldNames = worldLabels.map(([name, lon, lat, angle]) => createPlace(names, name, [[lon, lat, angle]], 'atlas-region-name'));
  const townNames = settlements.map(([name, lon, lat, tier, from, to]) =>
    createPlace(names, name, [[lon, lat]], 'atlas-place-name', { tier, from, to }));
  const featuredNames = townNames.filter(record => mainCities.has(record.name));
  const detailNames = [...regionalNames, ...townNames.filter(record => !mainCities.has(record.name))];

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
  let mode = 'region';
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
    const style = getComputedStyle(host);
    const dockHeight = parseFloat(style.getPropertyValue('--dock-height')) || 0;
    const x = parseFloat(style.getPropertyValue('--atlas-globe-x')) || (compact ? .50 : .63);
    const y = parseFloat(style.getPropertyValue('--atlas-globe-y')) || (compact ? .36 : .44);
    const globeRadius = Math.max(1, Math.min(width * (compact ? .43 : .32), height * (compact ? .33 : .365)));
    const regionRadius = Math.max(globeRadius, compact ? Math.min(width * 1.74, height * 1.34) : Math.min(width * .63, height * 1.05));
    const overlays = host.parentElement?.querySelectorAll(mapObstacles) ?? [];
    const obstacles = [];
    for (const overlay of overlays) {
      const box = overlay.getBoundingClientRect();
      if (box.width && box.height && getComputedStyle(overlay).visibility !== 'hidden') {
        obstacles.push({ left: box.left - left, top: box.top - top, right: box.right - left, bottom: box.bottom - top });
      }
    }
    const reader = host.parentElement.querySelector('#story[data-presentation="side"][open]')?.getBoundingClientRect();
    const mapX = reader ? (reader.right - left + width) / 2 : width * x;
    const mapY = reader ? (reader.top - top + height - dockHeight) / 2 : height * y;
    return {
      width, height, compact, x: mapX, y: mapY, globeRadius, regionRadius, obstacles,
      labelLeft: 8,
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
    const near = camera.zoom >= 1.7;
    const tier = !near ? 0 : view.radius >= (view.compact ? 1120 : 1440) ? 3
      : view.radius >= (view.compact ? 540 : 780) ? 2 : 1;
    map.dataset.scale = near ? 'region' : 'overview';

    shown(grid, layers.grid);
    if (layers.grid) {
      grid.setAttribute('d', (near ? regionalGrid : worldGrid).map(line => linePath(line, view)).join(''));
    }
    const occupied = drawPins(markers, view, near);
    const labelYear = mapYear ?? activeEvent?.year ?? 1699;
    const activeName = activeEvent ? eventLocation(activeEvent) : undefined;
    shown(politics, layers.history);
    shown(politicalNames, layers.history);
    shown(names, layers.places);
    if (layers.places) {
      drawPlaceLabels([panjabName], view, occupied, tier, labelYear);
      drawPlaceLabels(featuredNames, view, occupied, tier, labelYear, activeName);
      drawPlaceLabels(worldNames, view, occupied, near ? 0 : 1, labelYear);
    }
    shown(water, layers.rivers && near);
    if (layers.rivers && near) {
      for (const { node, lines } of riverLines) node.setAttribute('d', lines.map(line => linePath(line, view)).join(''));
      drawPlaceLabels(waterLabels, view, occupied, tier, labelYear);
    }
    if (layers.places) drawPlaceLabels(doabNames, view, occupied, tier, labelYear);
    if (layers.history) drawTerritories(records, view, near, occupied, focusedTerritory);
    if (layers.places) drawPlaceLabels(detailNames, view, occupied, tier, labelYear, activeName);
    const showBoundary = layers.borders && mapYear >= 1947;
    shown(boundary, showBoundary);
    if (showBoundary) boundary.setAttribute('d', borders.map(line => linePath(line, view)).join(''));

    shown(scale, near);
    if (near) {
      const kilometers = [5, 10, 25, 50, 100, 200, 300, 500, 1000].findLast(value => value * view.radius / 6371 < 90) ?? 5;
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

  function preset(targetMode) {
    const view = viewFor();
    const point = validCoordinates(activeEvent?.coordinates) ? activeEvent.coordinates : center;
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

  function focusLocation(coordinates) {
    if (!validCoordinates(coordinates)) return;
    const [lon, lat] = coordinates;
    const zoom = Math.max(camera.zoom, flightTarget?.zoom ?? camera.zoom);
    if (mode === 'playback' || mode === 'story' || (mode === 'region' && !isRegional(coordinates))) setMode('custom');
    fly({ lon, lat, zoom });
  }

  function focusEvent() {
    focusedTerritory = undefined;
    focusLocation(activeEvent?.coordinates);
  }

  function playbackPreset() {
    const view = viewFor();
    const coordinates = validCoordinates(activeEvent?.coordinates) ? activeEvent.coordinates : center;
    const [lon, lat] = coordinates;
    const magnification = !isRegional(coordinates) ? 1.85 : view.compact ? 2.4 : 2.65;
    return { lon, lat, zoom: view.regionRadius * magnification / view.globeRadius };
  }

  function focusPlayback({ animate = true } = {}) {
    focusedTerritory = undefined;
    setMode('playback');
    fly(playbackPreset(), { animate });
  }

  function storyPreset() {
    const target = playbackPreset();
    target.zoom = Math.max(target.zoom * 1.18, camera.zoom, flightTarget?.zoom ?? 1);
    return target;
  }

  function focusStory() {
    if (!validCoordinates(activeEvent?.coordinates)) return;
    layout = measure();
    focusedTerritory = undefined;
    setMode('story');
    fly(storyPreset());
  }

  function focusTerritory(id) {
    const territory = records.find(record => record.id === id);
    if (!validCoordinates(territory?.anchor)) return false;
    focusedTerritory = id;
    focusLocation(territory.anchor);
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

  function update({ event, events: nextEvents = events, layers: overrides = layers, year = event?.year, followPlayback = false, followStory = false } = {}) {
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
      if (followStory) focusStory();
      else if (followPlayback) focusPlayback({ animate: !first });
      else if (first) {
        if (validCoordinates(event?.coordinates) && !isRegional(event.coordinates)) setMode('globe');
        fly(preset(mode), { animate: false });
      }
      else focusEvent();
    } else queueDraw();
  }

  function zoomBy(factor, animate = true) {
    const origin = flightTarget ?? camera;
    const zoom = clamp(origin.zoom * factor, 1, maxGlobeZoom);
    if (zoom === origin.zoom) return;
    setMode('custom');
    fly({ ...origin, zoom }, { animate });
  }

  map.addEventListener('keydown', key => {
    if (key.target !== map) return;
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (Object.hasOwn(directions, key.key)) {
      const { width, height, radius } = viewFor();
      const maxStep = Math.min(width, height) * .18 / (radius * radians);
      const amount = Math.min(11 / Math.sqrt(camera.zoom), maxStep);
      const [dx, dy] = directions[key.key];
      setMode('custom');
      fly({ ...camera, lon: wrapLongitude(camera.lon + dx * amount), lat: clamp(camera.lat + dy * amount, -86, 86) }, { animate: false });
    } else if (key.key === '+' || key.key === '=') zoomBy(1.35);
    else if (key.key === '-') zoomBy(1 / 1.35);
    else if (key.key === 'Home') focusRegion();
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
    const onFeature = event.target.closest('[data-event], [data-territory-button]');
    // A feature click can carry a pending zoom-in into its camera move.
    if (!onFeature || pointers.size) freezeCamera();
    pointers.set(pointerId, { x, y });
    startGesture(x, y, pointers.size === 2);
    if (!onFeature || pointers.size === 2) {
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
    if (!origin.moved && animation) {
      freezeCamera();
      origin.camera = { ...camera };
      origin.radius = viewFor().radius;
    }
    origin.moved = true;
    setMode('custom');
    map.classList.add('atlas-map-svg--panning');
    if (!map.hasPointerCapture(pointerId)) map.setPointerCapture(pointerId);
    if (origin.gap > 0) {
      camera.zoom = clamp(origin.camera.zoom * pointerDistance() / origin.gap, 1, maxGlobeZoom);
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
    const previousRadius = layout?.regionRadius;
    const previousGlobeRadius = layout?.globeRadius;
    layout = measure();
    const scaleChanged = layout.regionRadius !== previousRadius || layout.globeRadius !== previousGlobeRadius;
    if ((mode === 'region' || mode === 'playback' || mode === 'story') && scaleChanged) {
      freezeCamera();
      if (mode === 'playback') camera = playbackPreset();
      else if (mode === 'story') camera = storyPreset();
      else camera.zoom = layout.regionRadius / layout.globeRadius;
    }
    queueDraw();
  });
  resize.observe(host);
  for (const overlay of host.parentElement.querySelectorAll('.map-tools, .event-panel, .chronology, #story')) resize.observe(overlay);
  map.dataset.mode = mode;
  queueDraw();

  return {
    update,
    zoomIn: () => zoomBy(1.35),
    zoomOut: () => zoomBy(1 / 1.35),
    reset: focusRegion,
    showGlobe,
    focusRegion,
    focusEvent,
    focusStory,
    focusPlayback,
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
