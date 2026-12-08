import { labelKey, mapLabelBudget, placeMapLabels } from './map-label-layout.mjs';
import { positionAreaCallout, positionAreaCaption, territoryCaption } from './territory-labels.mjs';

const waterways = new Set(['Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej']);
const coreProvinces = new Set(['punjab-india', 'punjab-pakistan', 'punjab-before-1966', 'west-punjab',
  'haryana', 'himachal-pradesh', 'chandigarh']);
const shortOpeningAnchors = { Ravi: [74.552, 31.829], Sutlej: [78.931, 31.671] };
const localContext = {
  'harappa-city': { rivers: ['Ravi'], townBudget: 1 },
  'khalsa-founded': { rivers: ['Ravi', 'Beas', 'Sutlej'], townBudget: 2, includeTerritories: true },
  'hujwiri-lahore': { rivers: ['Ravi'], townBudget: 0, includeTerritories: true },
  'wazir-khan-mosque': { rivers: ['Ravi'], townBudget: 1, includeTerritories: true },
  'kartarpur-community': { rivers: ['Ravi'], townBudget: 1 },
  'farid-pakpattan': { rivers: ['Sutlej'], townBudget: 1 },
  'amritsar-lahore-railway': { rivers: ['Ravi', 'Beas'], townBudget: 0, counterpart: 'Lahore' },
  'misls-take-lahore': { rivers: ['Chenab', 'Ravi', 'Sutlej'], townBudget: 0, includeTerritories: true },
  'punjab-annexed': { rivers: ['Ravi', 'Sutlej'], townBudget: 0, includeTerritories: true },
  'ranjit-singh-lahore': { rivers: ['Ravi', 'Sutlej'], townBudget: 0, includeTerritories: true, comparison: true },
};
const hud = '#event-panel, #chronology, #map-tools, .masthead-actions, .brand, dialog[open], .map-disclosure[open] .map-popover, .maplibregl-ctrl, #partition-note, #return-to-story-date';

function ringContains([longitude, latitude], ring) {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [x, y] = ring[index];
    const [x0, y0] = ring[previous];
    if ((y > latitude) !== (y0 > latitude) && longitude < (x0 - x) * (latitude - y) / (y0 - y) + x) inside = !inside;
  }
  return inside;
}

function territoryContains(box, polygons, map) {
  const corners = [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]]
    .map(point => map.unproject(point).toArray());
  return polygons.some(([outer, ...holes]) =>
    corners.every(corner => ringContains(corner, outer) && !holes.some(hole => ringContains(corner, hole))));
}

const extentCache = new WeakMap();

function outlineExtent(ring) {
  if (extentCache.has(ring)) return extentCache.get(ring);
  const extent = {
    west: Infinity, south: Infinity, east: -Infinity, north: -Infinity,
  };
  for (const [lon, lat] of ring) {
    extent.west = Math.min(extent.west, lon);
    extent.south = Math.min(extent.south, lat);
    extent.east = Math.max(extent.east, lon);
    extent.north = Math.max(extent.north, lat);
  }
  extentCache.set(ring, extent);
  return extent;
}

function areaPlacement(map, polygons, bounds, viewport, anchor, metrics, room, callout) {
  const boxes = [];
  for (const [outline] of polygons) {
    const extent = outlineExtent(outline);
    if (extent.east < bounds.getWest() || extent.west > bounds.getEast()
      || extent.north < bounds.getSouth() || extent.south > bounds.getNorth()) continue;
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const point of outline) {
      const { x, y } = map.project(point);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    const box = { left: Math.max(left, 5), right: Math.min(right, viewport.width - 5),
      top: Math.max(top, 5), bottom: Math.min(bottom, viewport.height - 5) };
    if (box.left < box.right && box.top < box.bottom) boxes.push(box);
  }
  if (!boxes.length) return;
  const contains = (x, y) => {
    const point = map.unproject([x, y]).toArray();
    return polygons.some(([outline, ...holes]) => ringContains(point, outline) && !holes.some(hole => ringContains(point, hole)));
  };
  return positionAreaCaption(anchor, boxes, metrics, room, contains)
    ?? (callout ? positionAreaCallout(anchor, boxes, metrics, room, contains) : undefined);
}

function drawCallout(leader, { x, y, caption, dot }) {
  leader.hidden = !dot || !caption;
  if (leader.hidden) return;
  const dx = Math.max(caption.left, Math.min(x, caption.right)) - x;
  const dy = Math.max(caption.top, Math.min(y, caption.bottom)) - y;
  leader.style.left = x + 'px';
  leader.style.top = y + 'px';
  leader.style.width = Math.hypot(dx, dy) + 'px';
  leader.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
}

function contextRank(feature, event) {
  const [longitude, latitude] = feature.geometry.coordinates;
  const [eventLon, eventLat] = event.coordinates;
  return Math.hypot(longitude - eventLon, latitude - eventLat) + feature.properties.tier * 1.3;
}

export function createMapCaptions(view, host, map, { onSelect, onTerritorySelect }) {
  const plane = document.createElement('div');
  plane.className = 'atlas-label-plane';
  view.append(plane);
  const entries = new Map();

  function entry(candidate) {
    const { key, name, kind, pinned, active, selectEvent, selectTerritory } = candidate;
    const cached = entries.get(key);
    if (cached) return cached;
    const node = document.createElement('div');
    node.dataset.mapMarker = '';
    node.dataset.labelKind = kind;
    node.style.position = 'absolute';
    node.style.inset = '0';
    const caption = document.createElement('span');
    caption.dataset.mapCaption = '';
    caption.dataset.labelKind = kind;
    caption.dataset.labelSource = candidate.source ?? '';
    caption.textContent = name;
    if (candidate.territoryId) caption.dataset.territoryId = candidate.territoryId;
    if (candidate.wrap) {
      if (candidate.wrap === 'min-content') caption.style.width = 'min-content';
      else caption.style.maxWidth = candidate.wrap;
      caption.style.whiteSpace = 'normal';
      caption.style.textAlign = 'center';
    }
    let dot;
    let target;
    let leader;
    if (active) {
      target = document.createElement('button');
      target.type = 'button';
      target.className = 'atlas-ml-pin';
      target.dataset.event = selectEvent.id;
      target.setAttribute('aria-current', 'true');
      target.setAttribute('aria-label', selectEvent.title + ', ' + selectEvent.place);
      target.addEventListener('click', click => {
        click.stopPropagation();
        onSelect(selectEvent.id);
      });
      dot = document.createElement('span');
      dot.className = 'atlas-ml-pin-dot';
      target.append(dot);
      node.append(target);
    } else if ((pinned || selectTerritory) && candidate.source !== 'journey') {
      dot = document.createElement(selectTerritory ? 'button' : 'span');
      target = dot;
      dot.className = 'atlas-label-dot';
      dot.dataset.mapDot = '';
      if (selectTerritory) {
        if (!pinned) {
          leader = document.createElement('span');
          leader.className = 'atlas-label-leader';
          leader.hidden = true;
          node.append(leader);
        }
        dot.type = 'button';
        dot.setAttribute('aria-label', name);
        dot.addEventListener('click', click => {
          click.stopPropagation();
          onTerritorySelect(selectTerritory);
        });
      }
      node.append(dot);
    }
    node.append(caption);
    node.style.visibility = 'hidden';
    plane.append(node);
    const bounds = caption.getBoundingClientRect();
    const result = { node, target, caption, leader, width: bounds.width, height: bounds.height };
    entries.set(key, result);
    return result;
  }

  function render({ event, year, records, reference, settings, mode, openingNames, route, allTerritories, focused }) {
    if (!event) return;
    const visible = new Set();
    const candidates = [];
    const globe = mode === 'globe';
    const shortOpening = openingNames && host.clientHeight < 500;
    const lahoreTract = event.id === 'misls-take-lahore' && year === 1765;
    const leftCaption = lahoreTract || event.id === 'kartarpur-community';
    const stopContext = localContext[event.id];
    const focus = !openingNames && !globe && mode !== 'territory' && (year === event.year || stopContext?.comparison) ? stopContext : undefined;
    const partition = event.id === 'partition-punjab' && !host.parentElement.hasAttribute('data-year-override') && !globe;
    const reorganisation = event.id === 'punjabi-suba' && (year === 1961 || year === 1966) && !globe;
    const zoom = map.getZoom();
    const mapBounds = map.getBounds();
    const mapBox = host.getBoundingClientRect();

    function push(key, name, kind, coordinates, details = {}) {
      const inBounds = mapBounds.contains(coordinates);
      if (!inBounds && !details.placeArea) return;
      const point = map.project(coordinates);
      const finite = Number.isFinite(point.x) && Number.isFinite(point.y);
      if (!finite && !details.placeArea) return;
      const input = { key, name, kind, x: point.x, y: point.y, ...details };
      const label = entry(input);
      const radians = (input.angle ?? 0) * Math.PI / 180;
      const cos = Math.abs(Math.cos(radians));
      const sin = Math.abs(Math.sin(radians));
      candidates.push({ ...input, width: label.width * cos + label.height * sin,
        height: label.width * sin + label.height * cos, label,
        ...(input.placeArea && { placeArea: room => input.placeArea(finite ? { x: point.x, y: point.y, visible: inBounds } : undefined,
          { width: label.width + 4, height: label.height + 3 }, room) }),
      });
    }

    function addTerritory(record) {
      const text = territoryCaption(record);
      const name = territoryNameCounts.get(text.title) > 1 ? record.name : text.title;
      const selected = record.id === focused;
      const himachal = reorganisation && record.id === 'himachal-pradesh';
      const confederacy = record.id === 'sikh-confederacy';
      const empire = record.id === 'sikh-empire' && event.era === 'empire';
      const compactEmpire = empire && (host.clientWidth <= 740 || host.clientHeight < 500);
      const annexation = record.id === 'british-east-india-company' && event.id === 'punjab-annexed';
      const ghaznavidLahore = record.id === 'ghaznavid-empire' && event.id === 'hujwiri-lahore';
      const datedLahore = ghaznavidLahore
        || (record.id === 'mughal-empire' && event.id === 'wazir-khan-mosque');
      const alternatives = himachal ? [[77.2, 31.4], [76.25, 32.35], [78.02, 31.65], [77.85, 32.15], [77.02, 32.52]]
        : confederacy ? [[75.8, 31.25], [75.8, 31.3], [74.79, 31.91], [75.08, 31.76], [75.55, 31.64], [75.84, 30.59]]
        : empire ? [[73.34, 32.32], [74.46, 32.12], [74.77, 31.86], [73.62, 32.25], [74.31, 32.29], [74.78, 31.94], [72.94, 31.25]]
        : ghaznavidLahore ? [[73.9, 31.95], [73.8, 31.87], [74.4, 31.02], [74.7, 31]]
        : datedLahore ? [[73.84, 31.13], [74.7, 31], [73.3, 31.55], [74.7, 31.97], [73.95, 31.91]]
        : [];
      if (ghaznavidLahore && host.clientWidth <= 740) alternatives.unshift([73.8, 31.87]);
      if (confederacy && lahoreTract && host.clientWidth <= 740) alternatives.unshift([75.75, 30.75], [75.75, 30.7]);
      if (compactEmpire) alternatives.unshift([73.7, 32.1], [73.75, 32.05]);
      const supportingExtent = confederacy || empire || datedLahore || annexation;
      const kind = allTerritories && text.format === 'province' ? 'province'
        : text.format === 'power' && !supportingExtent ? 'major' : 'area';
      const wrap = himachal || record.id === 'himachal-pradesh' && allTerritories ? '4.75rem'
        : kind === 'province' ? '7rem' : confederacy || empire || datedLahore ? 'min-content' : undefined;
      const leadWithAlternatives = (confederacy && lahoreTract) || ghaznavidLahore || compactEmpire;
      const anchors = leadWithAlternatives ? [...alternatives, record.label] : [record.label, ...alternatives];
      const territoryId = record.id;
      const canSearch = !text.point && (allTerritories || selected || reorganisation);
      const canCallout = selected || (allTerritories || reorganisation) && !globe && record.kind === 'province';
      const key = ['territory', territoryId, kind, wrap, name, canCallout].join(':');
      for (const anchor of anchors) {
        push(key, name, kind, anchor, {
          pinned: text.point,
          source: 'territory',
          wrap, territoryId,
          selectTerritory: text.point || canCallout ? territoryId : undefined,
          acceptBox: text.point ? undefined : box => territoryContains(box, record.polygons, map),
        });
      }
      if (canSearch) push(key, name, kind, record.label, {
        source: 'territory', wrap, territoryId,
        selectTerritory: canCallout ? territoryId : undefined,
        placeArea: (anchor, metrics, room) => areaPlacement(map, record.polygons, mapBounds, mapBox, anchor, metrics, room, canCallout),
      });
    }

    const ending = route.length > 0;
    if (ending) {
      for (const stop of [route[0], route.at(-1)]) {
        const name = stop.place.split(/\s*[·•]\s*/, 1)[0];
        // A route endpoint label is offset from the map-native stop dot.
        push('journey:' + stop.id, name, 'town', stop.coordinates, { pinned: true, source: 'journey' });
      }
    }
    const placeNames = event.place.split(/\s*[·•]\s*/);
    const name = event.id === 'khalsa-founded' ? placeNames.at(-1) : placeNames[0];
    if (!ending && !openingNames && !partition) push('event:' + event.id + ':' + name, name, 'active', event.coordinates, {
      active: true, pinned: true, selectEvent: event, side: leftCaption ? 'left' : 'right',
    });
    const shortAnandpur = event.id === 'khalsa-founded' && host.clientHeight < 500 && mode !== 'territory';
    const showStoryLabels = !globe && !ending;
    const territoryLabels = settings.history && !openingNames && (allTerritories || showStoryLabels)
      ? records.filter(record => {
        if (record.id === focused) return true;
        if (shortAnandpur && record.id === 'kahlur') return false;
        if (allTerritories && (!globe || record.kind === 'polity')) return true;
        return showStoryLabels && record.emphasis !== 'context' && (!focus || focus.includeTerritories);
      })
        .sort((a, b) => Number(b.id === focused) - Number(a.id === focused)
          || (allTerritories ? Number(coreProvinces.has(b.id)) - Number(coreProvinces.has(a.id))
            || Number(b.kind === 'province') - Number(a.kind === 'province') : 0)
          || territoryCaption(a).priority - territoryCaption(b).priority)
      : [];
    const territoryNameCounts = new Map();
    for (const record of territoryLabels) {
      const { title } = territoryCaption(record);
      territoryNameCounts.set(title, (territoryNameCounts.get(title) ?? 0) + 1);
    }
    const preferredId = lahoreTract ? 'sikh-confederacy' : event.era === 'empire' ? 'sikh-empire' : null;
    // Keep the named rivers and settlements of an authored view ahead of surrounding territories.
    const priorityExtents = territoryLabels.filter(record => (allTerritories && !focus)
      || record.id === focused || record.id === preferredId);
    for (const record of priorityExtents) addTerritory(record);
    if (focus?.counterpart && settings.places && !ending) {
      const city = reference.features.find(feature => feature.properties.type === 'town'
        && feature.properties.name === focus.counterpart);
      if (city) push('paired-city:' + focus.counterpart, focus.counterpart, 'active',
        city.geometry.coordinates, { pinned: true, source: 'settlement', side: 'left' });
    }
    if (!ending && partition && settings.places) {
      for (const feature of reference?.features ?? []) {
        const { name, type } = feature.properties;
        if (type === 'town' && (name === 'Lahore' || name === 'Amritsar')) {
          push('partition:' + name, name, 'town', feature.geometry.coordinates, {
            pinned: true, source: 'settlement', side: name === 'Lahore' ? 'left' : 'right',
          });
        }
      }
    }
    if (settings.places && !ending) {
      const refs = reference?.features ?? [];
      for (const feature of refs.filter(f => f.properties.type === 'river')
        .sort((a, b) => Number(waterways.has(b.properties.name)) - Number(waterways.has(a.properties.name)))) {
        if (settings.rivers && !globe && (!openingNames || openingNames.includes(feature.properties.name))
          && (!reorganisation || feature.properties.name === 'Sutlej')
          && (!partition || ['Beas', 'Sutlej'].includes(feature.properties.name))
          && (!focus || focus.rivers.includes(feature.properties.name))) {
          const { name } = feature.properties;
          const coordinates = (shortOpening && shortOpeningAnchors[name]) || feature.geometry.coordinates;
          push('river:' + name, name, 'river', coordinates, { angle: feature.properties.angle });
        }
      }
      for (const feature of refs.filter(f => !openingNames && !partition && !reorganisation && focus?.townBudget !== 0 && f.properties.type === (globe ? 'world' : 'town'))
        .sort((a, b) => contextRank(a, event) - contextRank(b, event))) {
        const { name, type } = feature.properties;
        push(type + ':' + name, name, type === 'world' ? 'major' : 'town',
          feature.geometry.coordinates, { pinned: type === 'town', source: type === 'town' ? 'settlement' : 'world' });
      }
    }
    for (const record of territoryLabels) {
      if (!priorityExtents.includes(record)) addTerritory(record);
    }
    if (settings.places && !globe && !openingNames && !ending && !focus && !lahoreTract && !partition && !reorganisation) {
      for (const feature of reference?.features ?? []) {
        if (feature.properties.type === 'landform') push('range:' + feature.properties.name,
          feature.properties.name, 'range', feature.geometry.coordinates, { angle: feature.properties.angle });
      }
    }
    const exclusions = [...host.parentElement.querySelectorAll(hud + ', #river-opening')].flatMap(element => {
      if (!element.getClientRects().length || getComputedStyle(element).visibility === 'hidden') return [];
      const box = element.getBoundingClientRect();
      return [{ left: box.left - mapBox.left - 5, top: box.top - mapBox.top - 5,
        right: box.right - mapBox.left + 5, bottom: box.bottom - mapBox.top + 5 }];
    });
    const placements = placeMapLabels(candidates, {
      width: mapBox.width, height: mapBox.height, exclusions, budget: mapLabelBudget(zoom),
      categoryLimits: { town: focus?.townBudget ?? (lahoreTract ? 2 : zoom < 5 ? 3 : 6), river: zoom < 5 ? 6 : 7 },
    });
    for (const item of placements) {
      const { node, target, caption, leader } = item.label;
      const selection = item.active ? target : node;
      selection.dataset.nameKey = labelKey(item.name);
      node.style.visibility = '';
      if (target) {
        if (!item.dot && target === document.activeElement) map.getCanvas().focus({ preventScroll: true });
        target.hidden = !item.dot;
        target.style.left = item.x + 'px';
        target.style.top = item.y + 'px';
      }
      if (leader) drawCallout(leader, item);
      if (item.caption) {
        caption.hidden = false;
        caption.style.left = (item.caption.left + item.caption.right - item.label.width) / 2 + 'px';
        caption.style.top = (item.caption.top + item.caption.bottom - item.label.height) / 2 + 'px';
        caption.style.transform = item.angle ? `rotate(${item.angle}deg)` : '';
      } else caption.hidden = true;
      visible.add(item.key);
    }
    for (const [key, item] of entries) {
      const shown = visible.has(key);
      if (!shown) {
        if (item.target === document.activeElement) map.getCanvas().focus({ preventScroll: true });
        item.node.style.visibility = 'hidden';
      }
      if (item.target?.dataset.event) item.target.setAttribute('aria-current', String(shown));
    }
    return placements;
  }

  function clear() {
    entries.clear();
    plane.replaceChildren();
  }

  return { render, clear };
}
