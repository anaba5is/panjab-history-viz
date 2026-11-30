import { bounds, rivers, borders } from '../assets/map-geometry.mjs';
import { eventScopes } from './data/event-framing.mjs';
import { territorySnapshot } from './data/territories.mjs';
import { doabs, landforms, panjabPlainAnchors, riverNames, settlements, worldLabels } from './data/map-labels.mjs';
import { journeyBounds } from './journey-route.mjs';
import { provinceColors } from './territory-colors.mjs';
import { visibleTerritories } from './territory-scene.mjs';
import { createGlobe, createProjector } from './globe.mjs';
import { linePath, riverLabelAnchors, territoryPaths, wrapLongitude } from './globe-path.mjs';
import {
  measureTerritoryCaption, positionAreaCallout, positionAreaCaption, positionPointCaption, territoryCaption, visibleTerritoryBounds,
} from './territory-labels.mjs';

const namespace = 'http://www.w3.org/2000/svg';
const radians = Math.PI / 180;
const center = [74.6, 31.5];
const worldCenter = [72, 23];
const maxGlobeZoom = 28;
const sceneMagnification = { landmark: 6.6, site: 3.75, district: 2.85, regional: 1.92, basin: 1.48 };
const worldSceneLimit = 2.45;
const [west, south, east, north] = bounds;
const mainRivers = new Set(['Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej']);
const trunkRivers = new Set(['Indus', 'Panjnad']);
const mainCities = new Set(['Lahore', 'Amritsar', 'Multan']);
const sideReader = '#story[data-presentation="side"][open]';
const mapObstacles = `.map-tools, .map-disclosure[open] > .map-popover, #return-to-story-date, .event-panel, .masthead-actions, .brand, ${sideReader}, #history-guide[data-presentation="side"][open]`;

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
  regionalRelief: {
    title: 'NOAA NCEI · ETOPO 2022 15 Arc-Second Global Relief Model',
    url: 'https://doi.org/10.25921/fd45-gt74',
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

function createPlace(layer, name, anchors, className, options = {}) {
  const { tier = 1, from = -Infinity, to = Infinity, minDepth = 0, point = className === 'atlas-place-name' } = options;
  const node = svgElement('g', { class: className, 'data-map-label': name });
  const text = svgElement('text', {}, name);
  if (point) {
    node.dataset.tier = tier;
    node.append(svgElement('circle', { r: tier === 1 ? 2.15 : 1.5 }));
  }
  node.append(text);
  layer.append(node);
  return { name, anchors, node, point, text, tier, from, to, minDepth };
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

  const caption = territoryCaption(territory);
  const label = svgElement('g', {
    class: 'atlas-polity-label',
    'data-label-format': caption.format,
    'data-territory-button': territory.id,
    'aria-label': territory.name,
    role: 'button',
    tabindex: '0',
  });
  label.style.setProperty('--polity-color', color);
  const dot = svgElement('circle', { r: 3.25 });
  const leader = svgElement('line', { class: 'atlas-polity-label-leader' });
  const text = svgElement('text', { class: 'atlas-polity-label-title', 'dominant-baseline': 'central' }, caption.title);
  const qualifier = svgElement('text', { class: 'atlas-polity-label-qualifier', 'dominant-baseline': 'central' }, caption.qualifier);
  label.append(leader, dot, text, qualifier, svgElement('title', {}, territory.name));
  activate(label, () => onSelect(territory.id));
  return { ...territory, color, shape, fill, casing, outline, label, dot, leader, text, qualifier, caption };
}

function uniqueColors(territories) {
  const colorsInUse = new Map();
  return territories.map(territory => {
    const colors = colorFamilies[territory.group] ?? colorFamilies.context;
    const hash = [...territory.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const used = colorsInUse.get(territory.group) ?? new Set();
    const choices = colors.slice(hash % colors.length).concat(colors.slice(0, hash % colors.length));
    const preferred = provinceColors[territory.id] ?? focusColors[territory.id];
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
  const sine = Math.sin(angle * radians);
  const cosine = Math.cos(angle * radians);
  const centerX = x + 4 * sine;
  const centerY = y - 4 * cosine;
  const halfWidth = width / 2 * Math.abs(cosine) + 6 * Math.abs(sine);
  const halfHeight = width / 2 * Math.abs(sine) + 6 * Math.abs(cosine);
  return { left: centerX - halfWidth, right: centerX + halfWidth, top: centerY - halfHeight, bottom: centerY + halfHeight };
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
    if (!visible && marker.node === document.activeElement) {
      marker.node.ownerSVGElement?.focus({ preventScroll: true });
    }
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

function projectTerritories(records, view, focused, storyTerritories) {
  const placements = [];
  for (const record of records) {
    const emphasis = storyTerritories ? storyTerritories.get(record.id) : 'overview';
    shown(record.shape, Boolean(emphasis));
    record.shape.toggleAttribute('data-context', emphasis === 'context');
    if (!emphasis) {
      shown(record.label, false);
      continue;
    }
    const paths = territoryPaths(record.polygons, view);
    record.fill.setAttribute('d', paths.fill);
    record.casing.setAttribute('d', paths.border);
    record.outline.setAttribute('d', paths.border);
    record.shape.classList.toggle('is-selected', record.id === focused);
    if (emphasis === 'context') {
      shown(record.label, false);
      continue;
    }
    const anchor = validCoordinates(record.anchor) ? view.locate(record.anchor) : null;
    placements.push({ record, anchor, paths });
  }
  placements.sort((a, b) => Number(b.record.id === focused) - Number(a.record.id === focused)
    || (!storyTerritories ? Number(b.record.kind === 'province') - Number(a.record.kind === 'province') : 0)
    || a.record.caption.priority - b.record.caption.priority
    || Math.hypot((a.anchor?.x ?? view.x) - view.x, (a.anchor?.y ?? view.y) - view.y)
      - Math.hypot((b.anchor?.x ?? view.x) - view.x, (b.anchor?.y ?? view.y) - view.y));
  return placements;
}

function drawTerritoryLabels(placements, view, tier, occupied, focused, context, metricsCache, limit, {
  labelMisls = false, allTerritories = false,
} = {}) {
  let count = 0;
  const canPlace = box => roomForLabel(box, occupied, view);
  for (const { record, anchor, paths } of placements) {
    const { caption, label, text, qualifier, dot, leader } = record;
    const selected = record.id === focused;
    let position;
    let placement;
    const allow = selected || (tier && caption.point) || (!caption.point && count < limit);
    if (allow) {
      const key = JSON.stringify([caption.title, caption.qualifier, caption.format, view.compact]);
      if (!metricsCache.has(key)) metricsCache.set(key, measureTerritoryCaption(context, caption, view.compact));
      const metrics = metricsCache.get(key);
      if (caption.point) {
        if (anchor && pointOnScreen(anchor, view)) {
          const showName = selected || (count < limit && (record.kind !== 'misl' || labelMisls || tier >= 3));
          position = positionPointCaption(anchor, metrics, canPlace, showName, labelMisls);
          placement = 'point';
        }
      } else {
        const bounds = visibleTerritoryBounds(paths.bounds, view);
        let path;
        const contains = (x, y) => {
          path ??= new Path2D(paths.fill);
          return context.isPointInPath(path, x, y, 'evenodd');
        };
        if (bounds.length) position = positionAreaCaption(anchor, bounds, metrics, canPlace, contains);
        placement = 'area';
        const callout = selected || tier >= 2 || (tier && (allTerritories || caption.priority < 2));
        if (!position && callout && bounds.length) {
          position = positionAreaCallout(anchor, bounds, metrics, canPlace, contains);
          placement = 'callout';
        }
      }
      if (position) {
        const { align, box, dot: dotBox } = position;
        const revealToLeft = position.x + metrics.width + 12 > view.width - 8;
        const textAnchor = align ?? (revealToLeft ? 'end' : 'start');
        const x = box ? 0 : revealToLeft ? -10 : 10;
        label.dataset.labelPlacement = placement;
        label.toggleAttribute('data-name-hidden', !box);
        text.style.fontSize = `${metrics.size}px`;
        text.style.letterSpacing = `${metrics.tracking}px`;
        qualifier.style.fontSize = `${metrics.qualifierSize}px`;
        text.setAttribute('text-anchor', textAnchor);
        qualifier.setAttribute('text-anchor', textAnchor);
        text.setAttribute('x', x);
        qualifier.setAttribute('x', x);
        text.setAttribute('y', caption.qualifier ? -(metrics.qualifierSize + 3) / 2 : 0);
        qualifier.setAttribute('y', (metrics.size + 3) / 2);
        if (dotBox) {
          const dx = position.anchor.x - position.x;
          const dy = position.anchor.y - position.y;
          dot.setAttribute('cx', dx);
          dot.setAttribute('cy', dy);
          leader.setAttribute('x1', dx);
          leader.setAttribute('y1', dy);
          leader.setAttribute('x2', Math.sign(dx) * 2);
          leader.setAttribute('y2', Math.sign(dy) * (metrics.height / 2 + 1));
          occupied.push(dotBox);
        }
        shown(dot, Boolean(dotBox));
        shown(leader, placement === 'callout' || (labelMisls && Boolean(box)));
        if (box) occupied.push(box);
        shown(qualifier, Boolean(caption.qualifier));
        moveNode(label, position);
        count += Number(Boolean(box));
      }
    }
    label.classList.toggle('is-selected', selected);
    if (!position && label === document.activeElement) label.ownerSVGElement?.focus({ preventScroll: true });
    shown(label, Boolean(position));
  }
  return count;
}

const townLabelPositions = [[-7, 3, 'end'], [7, 3, 'start'], [0, -7, 'middle'], [0, 14, 'middle'], [10, 20, 'start']];
const riverLabelPositions = [[0, -5, 'middle'], [0, 12, 'middle'], [7, -7, 'middle']];
const areaLabelPositions = [[0, -3, 'middle']];

function labelAngle(fallback, tangent, view) {
  if (!tangent) return fallback;
  const [start, end] = tangent.map(view.locate);
  if (!start.visible || !end.visible) return fallback;
  const angle = Math.atan2(end.y - start.y, end.x - start.x) / radians;
  return clamp((angle + 270) % 180 - 90, -72, 72);
}

function drawPlaceLabels(records, view, occupied, tier, year, activeName) {
  for (const record of records) {
    let placement;
    if (record.tier <= tier && record.from <= year && year <= record.to && record.name !== activeName) {
      const majorCaption = record.node.classList.contains('atlas-panjab-name');
      const worldCaption = record.node.classList.contains('atlas-world-name');
      const widthPerLetter = majorCaption ? 7.5 : worldCaption ? 6.8 : view.compact ? 5.4 : 5.95;
      const width = record.name.length * widthPerLetter + 2;
      const river = record.node.classList.contains('atlas-river-name');
      const positions = record.point ? townLabelPositions : river ? riverLabelPositions : areaLabelPositions;
      for (const [lon, lat, fallback = 0, tangent] of record.anchors) {
        const point = view.locate([lon, lat]);
        if (!pointOnScreen(point, view) || point.depth < record.minDepth) continue;
        const angle = labelAngle(fallback, tangent, view);
        const sine = Math.sin(angle * radians);
        const cosine = Math.cos(angle * radians);
        for (const [dx, dy, anchor] of positions) {
          const x = river ? dx * cosine - dy * sine : dx;
          const y = river ? dx * sine + dy * cosine : dy;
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

export function createMap(host, { onSelect = () => {}, onCameraChange = () => {}, onInteract = () => {}, onTerritorySelect } = {}) {
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = labelCanvas.height = 1;
  const labelContext = labelCanvas.getContext('2d');
  const labelMetrics = new Map();
  document.fonts?.addEventListener('loadingdone', () => {
    labelMetrics.clear();
    queueDraw();
  });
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
  const riverCasings = svgElement('g');
  const riverStrokes = svgElement('g');
  const riverCaptions = svgElement('g');
  water.append(riverCasings, riverStrokes, riverCaptions);
  const boundary = svgElement('g', { class: 'atlas-boundary', 'aria-hidden': 'true' });
  const boundaryCasing = svgElement('path', { class: 'atlas-boundary-casing' });
  const boundaryLine = svgElement('path', { class: 'atlas-boundary-line' });
  boundary.append(boundaryCasing, boundaryLine);
  const names = svgElement('g', { class: 'atlas-place-labels', 'aria-hidden': 'true' });
  const pins = svgElement('g', { class: 'atlas-pins', 'aria-label': 'Events on this map' });
  const journey = svgElement('g', { 'aria-hidden': 'true' });
  const journeyLine = svgElement('path', { fill: 'none', stroke: '#e4b876', 'stroke-width': 2.2 });
  const journeyStops = svgElement('g', { fill: '#e4b876', stroke: '#503820', 'stroke-width': 1.4 });
  journey.append(journeyLine, journeyStops);
  const scale = document.createElement('div');
  scale.className = 'atlas-map-scale';
  scale.setAttribute('aria-hidden', 'true');
  const scaleLine = document.createElement('span');
  const scaleText = document.createElement('span');
  scale.append(scaleLine, scaleText);

  const riverLines = rivers.map(({ name, lines }) => {
    const order = mainRivers.has(name) ? 'panjab' : trunkRivers.has(name) ? 'trunk' : 'tributary';
    const node = svgElement('path', { class: `atlas-river atlas-river--${order}`, 'data-river': name });
    const casing = order === 'tributary' ? null : svgElement('path', { class: 'atlas-river-casing' });
    if (casing) riverCasings.append(casing);
    riverStrokes.append(node);
    return { node, casing, lines, tier: order === 'tributary' ? 2 : 1 };
  });
  const linesByName = new Map(rivers.map(({ name, lines }) => [name, lines]));
  const waterLabels = riverNames.map(([name, tier, anchors]) =>
    createPlace(riverCaptions, name, riverLabelAnchors(anchors, linesByName.get(name) ?? []), 'atlas-river-name', { tier }));
  const isPrimaryWater = ({ name }) => mainRivers.has(name) || trunkRivers.has(name);
  const primaryWater = waterLabels.filter(isPrimaryWater);
  const otherWater = waterLabels.filter(record => !isPrimaryWater(record));
  const panjabName = createPlace(names, 'Panjab', panjabPlainAnchors, 'atlas-panjab-name', { minDepth: .14 });
  const panjabOverview = createPlace(names, 'Panjab', [[73.6, 30.85]], 'atlas-world-reference', { minDepth: .2, point: true });
  const regionalNames = landforms.map(([name, lon, lat, angle, tier]) =>
    createPlace(names, name, [[lon, lat, angle]], 'atlas-region-name', { tier }));
  const doabNames = doabs.map(([name, lon, lat, angle]) =>
    createPlace(names, name, [[lon, lat, angle]], 'atlas-doab-name', { tier: 3, from: 1600 }));
  const worldNames = worldLabels.map(([name, kind, anchors]) =>
    createPlace(names, name, anchors, `atlas-world-name atlas-world-name--${kind}`, { minDepth: .24 }));
  const townNames = settlements.map(([name, lon, lat, tier, from, to]) =>
    createPlace(names, name, [[lon, lat]], 'atlas-place-name', { tier, from, to }));
  const featuredNames = townNames.filter(record => mainCities.has(record.name));
  const regionalLandmarks = regionalNames.filter(record => record.tier === 1);
  const detailNames = [...regionalNames.filter(record => record.tier > 1), ...townNames.filter(record => !mainCities.has(record.name))];

  map.append(grid, politics, water, boundary, names, politicalNames, pins, journey);
  host.classList.add('atlas-map-host');
  host.append(canvas, map, scale);
  const surface = createGlobe(canvas);
  void surface.ready.then(ready => { canvas.dataset.terrain = ready ? 'ready' : 'unavailable'; });

  let activeEvent;
  let route = [];
  let events = [];
  let layers = { ...mapDefaults };
  let territoryOverview = false;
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
  let pendingPinFocus;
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
    // Change regional framing with the viewport proportions so crossing the
    // narrow controls breakpoint doesn't abruptly pull away from the rivers.
    const portrait = clamp((height / Math.max(1, width) - .9) / .8, 0, 1);
    const regionRadius = Math.max(globeRadius, Math.min(width * (.63 + 1.11 * portrait), height * (1.05 + .29 * portrait)));
    const overlays = host.parentElement?.querySelectorAll(mapObstacles) ?? [];
    const obstacles = [];
    let eventPanelTop = height;
    let headerBottom = 0;
    for (const overlay of overlays) {
      const box = overlay.getBoundingClientRect();
      if (box.width && box.height && getComputedStyle(overlay).visibility !== 'hidden') {
        obstacles.push({ left: box.left - left, top: box.top - top, right: box.right - left, bottom: box.bottom - top });
        if (overlay.matches('.event-panel')) eventPanelTop = box.top - top;
        if (overlay.matches('.brand, .masthead-actions')) headerBottom = Math.max(headerBottom, box.bottom - top);
      }
    }
    const reader = host.parentElement.querySelector(sideReader)?.getBoundingClientRect();
    const mapX = reader ? (reader.right - left + width) / 2 : width * x;
    const portraitY = Math.max(headerBottom + 24, Math.min(height * y, eventPanelTop - 64));
    const mapY = reader ? (reader.top - top + height - dockHeight) / 2 : compact ? portraitY : height * y;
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
    const surfaceKey = [view.lon, view.lat, view.radius, view.width, view.height, view.x, view.y, layers.terrain, activeEvent?.era, devicePixelRatio].join('/');
    if (latestSurface !== surfaceKey) {
      latestSurface = surfaceKey;
      surface.draw({ ...view, terrain: layers.terrain, era: activeEvent?.era });
    }
    const near = camera.zoom >= 1.7;
    const tier = !near ? 0 : view.radius >= (view.compact ? 1120 : 1440) ? 3
      : view.radius >= (view.compact ? 540 : 780) ? 2 : 1;
    map.dataset.scale = near ? 'region' : 'overview';

    shown(grid, layers.grid);
    if (layers.grid) {
      const gridLines = near && isRegional([view.lon, view.lat]) ? regionalGrid : worldGrid;
      grid.setAttribute('d', gridLines.map(line => linePath(line, view)).join(''));
    }
    const journeyPoints = route.map(stop => view.locate(stop.coordinates));
    const occupied = journeyPoints.length
      ? journeyPoints.filter(point => pointOnScreen(point, view))
        .map(({ x, y }) => ({ left: x - 7, right: x + 7, top: y - 7, bottom: y + 7 }))
      : drawPins(markers, view, near);
    if (pendingPinFocus && !animation) {
      const target = markers.find(marker => marker.event.id === pendingPinFocus)?.node;
      pendingPinFocus = undefined;
      if (document.activeElement === map && target && target.style.display !== 'none') {
        target.focus({ preventScroll: true });
      }
    }
    const labelYear = mapYear ?? activeEvent?.year;
    const activeName = activeEvent ? eventLocation(activeEvent) : undefined;
    shown(politics, layers.history);
    shown(politicalNames, layers.history);
    shown(names, layers.places);
    const storyTerritories = layers.history && !territoryOverview ? new Map(visibleTerritories(
      snapshot.territories, activeEvent, { year: mapYear, focused: focusedTerritory },
    ).map(record => [record.id, record.emphasis])) : undefined;
    const territoryLabels = layers.history ? projectTerritories(records, view, focusedTerritory, storyTerritories) : [];
    const visibleMisls = tier ? territoryLabels.filter(placement => placement.record.kind === 'misl'
      && placement.anchor && pointOnScreen(placement.anchor, view)) : [];
    if (layers.places) {
      drawPlaceLabels([panjabName], view, occupied, tier, labelYear);
      drawPlaceLabels([panjabOverview], view, occupied, near ? 0 : 1, labelYear);
      if (!territoryOverview && !visibleMisls.length) drawPlaceLabels(featuredNames, view, occupied, tier, labelYear, activeName);
      drawPlaceLabels(worldNames, view, occupied, near ? 0 : 1, labelYear);
    }
    const priorityLabel = ({ record }) => record.caption.priority < 2 || record.id === focusedTerritory
      || (territoryOverview && !record.caption.point);
    const labelLimit = tier ? view.compact ? 13 : 18 : 3;
    let politicalCount = drawTerritoryLabels(territoryLabels.filter(priorityLabel), view, tier,
      occupied, focusedTerritory, labelContext, labelMetrics, labelLimit, { allTerritories: territoryOverview });
    const earlyMisls = new Set(visibleMisls.filter(placement => !priorityLabel(placement)).slice(0, 5));
    politicalCount += drawTerritoryLabels([...earlyMisls], view, tier, occupied, focusedTerritory,
      labelContext, labelMetrics, Math.min(2, labelLimit - politicalCount), { labelMisls: true });
    if (layers.places && (territoryOverview || visibleMisls.length)) drawPlaceLabels(featuredNames, view, occupied, tier, labelYear, activeName);
    shown(water, layers.rivers && near);
    if (layers.rivers && near) {
      for (const river of riverLines) {
        const visible = river.tier <= tier;
        shown(river.node, visible);
        if (river.casing) shown(river.casing, visible);
        if (!visible) continue;
        const path = river.lines.map(line => linePath(line, view)).join('');
        river.node.setAttribute('d', path);
        river.casing?.setAttribute('d', path);
      }
      drawPlaceLabels(primaryWater, view, occupied, tier, labelYear);
    }
    drawTerritoryLabels(territoryLabels.filter(placement => !priorityLabel(placement) && !earlyMisls.has(placement)), view, tier,
      occupied, focusedTerritory, labelContext, labelMetrics, labelLimit - politicalCount);
    if (layers.places) {
      drawPlaceLabels(regionalLandmarks, view, occupied, tier, labelYear);
      drawPlaceLabels(doabNames, view, occupied, tier, labelYear);
    }
    if (layers.rivers && near) drawPlaceLabels(otherWater, view, occupied, tier, labelYear);
    if (layers.places) drawPlaceLabels(detailNames, view, occupied, tier, labelYear, activeName);
    shown(boundary, layers.borders);
    if (layers.borders) {
      const path = borders.map(line => linePath(line, view)).join('');
      boundaryCasing.setAttribute('d', path);
      boundaryLine.setAttribute('d', path);
    }

    shown(journey, Boolean(route.length));
    shown(pins, !route.length);
    shown(riverCaptions, !route.length);
    if (route.length) {
      if (!territoryOverview) {
        shown(politics, false);
        shown(politicalNames, false);
      }
      shown(names, false);
      journeyLine.setAttribute('d', linePath(route.map(stop => stop.coordinates), view));
      for (const [index, point] of journeyPoints.entries()) {
        const circle = journeyStops.children[index];
        circle.setAttribute('cx', point.x);
        circle.setAttribute('cy', point.y);
        shown(circle, pointOnScreen(point, view));
      }
    }
    shown(scale, near && !route.length);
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
    onInteract();
    focusedTerritory = undefined;
    setMode('globe');
    fly(preset('globe'));
  }

  function focusRegion() {
    onInteract();
    focusedTerritory = undefined;
    setMode('region');
    fly(preset('region'));
  }

  function focusLocation(coordinates) {
    if (!validCoordinates(coordinates)) return;
    const [lon, lat] = coordinates;
    const zoom = flightTarget?.zoom ?? camera.zoom;
    if (mode === 'event' || mode === 'playback' || mode === 'story' || (mode === 'region' && !isRegional(coordinates))) setMode('custom');
    fly({ lon, lat, zoom });
  }

  function eventPreset(factor = 1) {
    const view = viewFor();
    const coordinates = validCoordinates(activeEvent?.coordinates) ? activeEvent.coordinates : center;
    const [lon, lat] = coordinates;
    const scope = eventScopes.get(activeEvent?.id) ?? 'site';
    const requested = sceneMagnification[scope] * factor;
    // Keep distant scenes legible at the resolution of the global relief.
    const magnification = isRegional(coordinates) ? requested : Math.min(requested, worldSceneLimit);
    const zoom = view.regionRadius * magnification / view.globeRadius;
    return { lon, lat, zoom: clamp(zoom, 1, maxGlobeZoom) };
  }

  function focusEvent({ animate = true } = {}) {
    focusedTerritory = undefined;
    setMode('event');
    fly(eventPreset(), { animate });
  }

  function focusPlayback({ animate = true } = {}) {
    focusedTerritory = undefined;
    setMode('playback');
    fly(eventPreset(), { animate });
  }

  function frameJourney(animate) {
    const [[west, south], [east, north]] = journeyBounds(route);
    const lon = (west + east) / 2;
    const lat = (south + north) / 2;
    const width = Math.min(layout.x, layout.width - layout.x) * 1.35;
    const height = Math.min(layout.y, layout.labelBottom - layout.y) * 1.35;
    const spanX = Math.max(.65, (east - west) * Math.cos(lat * radians)) * radians;
    const spanY = Math.max(.45, north - south) * radians;
    const radius = Math.min(width / spanX, height / spanY);
    setMode('journey');
    fly({ lon, lat, zoom: clamp(radius / layout.globeRadius, 1, maxGlobeZoom) }, { animate });
  }

  function showJourneyRoute(stops) {
    route = stops;
    journeyStops.replaceChildren(...stops.map(() => svgElement('circle', { r: 4 })));
    layout = measure();
    frameJourney(true);
  }

  function clearJourneyRoute() {
    route = [];
    journeyStops.replaceChildren();
    layout = measure();
    focusEvent({ animate: false });
  }

  function storyPreset(preserveZoom = false) {
    const target = eventPreset(1.12);
    if (preserveZoom) target.zoom = Math.max(target.zoom, flightTarget?.zoom ?? camera.zoom);
    return target;
  }

  function focusStory({ preserveZoom = true } = {}) {
    if (!validCoordinates(activeEvent?.coordinates)) return;
    layout = measure();
    focusedTerritory = undefined;
    setMode('story');
    fly(storyPreset(preserveZoom));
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

  function update({
    event, events: nextEvents = events, layers: overrides = layers, year = event?.year,
    allTerritories = false,
    followPlayback = false, followStory = false, overview = false, preserveZoom = false,
  } = {}) {
    const first = !activeEvent;
    const eventChanged = event?.id !== activeEvent?.id;
    const neighborsChanged = nextEvents.length !== events.length || nextEvents.some((item, index) => item !== events[index]);
    const previousYear = mapYear;
    activeEvent = event;
    mapYear = year;
    events = nextEvents;
    layers = { ...mapDefaults, ...overrides };
    territoryOverview = allTerritories;
    layout = measure();
    if (eventChanged || neighborsChanged) rebuildPins();
    if (Number.isFinite(mapYear) && mapYear !== previousYear) {
      focusedTerritory = undefined;
      snapshot = territorySnapshot(mapYear);
      rebuildTerritories();
    }
    if (eventChanged) {
      focusedTerritory = undefined;
      const keepZoom = preserveZoom && mode === 'custom';
      if (followStory) focusStory({ preserveZoom: keepZoom });
      else if (followPlayback) focusPlayback({ animate: !first });
      else if (first && overview) fly(preset('region'), { animate: false });
      else if (keepZoom) focusLocation(activeEvent?.coordinates);
      else focusEvent({ animate: !first });
    } else queueDraw();
  }

  function zoomBy(factor, animate = true) {
    onInteract();
    const origin = animate ? (flightTarget ?? camera) : camera;
    const zoom = clamp(origin.zoom * factor, 1, maxGlobeZoom);
    if (zoom === origin.zoom) return;
    setMode('custom');
    fly({ ...origin, zoom }, { animate });
  }

  map.addEventListener('keydown', key => {
    if (key.target !== map) return;
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (Object.hasOwn(directions, key.key)) {
      onInteract();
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
    if (!pointers.size) suppressClick = 0;
    onInteract();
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
    if (mode === 'region' && scaleChanged) {
      const zoom = layout.regionRadius / layout.globeRadius;
      if (flightTarget) fly({ ...flightTarget, zoom });
      else camera.zoom = zoom;
    } else if (mode === 'journey' && route.length && scaleChanged) {
      frameJourney(false);
    } else if ((mode === 'event' || mode === 'playback' || mode === 'story') && scaleChanged) {
      freezeCamera();
      camera = mode === 'story' ? storyPreset() : eventPreset();
    }
    queueDraw();
  });
  resize.observe(host);
  for (const overlay of host.parentElement.querySelectorAll('.masthead, .map-tools, .map-popover, #return-to-story-date, .event-panel, .chronology, #story, #history-guide')) resize.observe(overlay);
  for (const menu of host.parentElement.querySelectorAll('.map-disclosure')) {
    menu.addEventListener('toggle', () => {
      layout = measure();
      queueDraw();
    });
  }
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
    showJourneyRoute,
    clearJourneyRoute,
    restorePinFocus(id) {
      pendingPinFocus = id;
      map.focus({ preventScroll: true });
      queueDraw();
    },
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
        borderVisible: layers.borders,
      };
    },
  };
}
