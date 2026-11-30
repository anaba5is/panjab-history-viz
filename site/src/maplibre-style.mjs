import { landforms, riverNames, settlements, worldLabels } from './data/map-labels.mjs';
import { eraGrade } from './era-grade.mjs';
import { provinceColors } from './territory-colors.mjs';

const WORLD = [-180, -90, 180, 90];
const REGIONAL = [59, 21, 93, 42];
const ETOPO = [62, 24, 88, 40];
const TILE_SIZE = 256;
const PROTOCOL = 'panjabrelief';
const EMPTY = { type: 'FeatureCollection', features: [] };
export const terrainStyle = { source: 'terrain', exaggeration: 1.24 };
const water = [28, 51, 68];
const shadow = [101, 92, 72];
const light = [225, 215, 190];
const reliefRiverNames = new Set(['Indus', 'Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej', 'Panjnad']);
const reliefTerritoryColors = {
  western: '#a46c54', eastern: '#5c8675', sikh: '#b18a51', colonial: '#788bab',
  modern: '#6b9388', context: '#817997', cultural: '#90966e',
};
const primaryRivers = ['in', ['get', 'name'], ['literal', [...reliefRiverNames]]];
const fiveRivers = ['in', ['get', 'name'], ['literal', ['Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej']]];
const boundaryFilter = disputed => ['all', ['==', ['geometry-type'], 'Polygon'],
  [disputed ? '==' : '!=', ['get', 'kind'], 'disputed']];
const empire = ['==', ['get', 'id'], 'sikh-empire'];
const supporting = ['==', ['get', 'emphasis'], 'supporting'];
const overview = ['==', ['get', 'emphasis'], 'overview'];
const province = ['==', ['get', 'kind'], 'province'];
const territoryOrder = ['coalesce', ['get', 'order'], 0];
export const empirePaint = { fill: .35, line: .92 };
export const territoryPaint = {
  fill: (empireOpacity = empirePaint.fill) => ['case', ['==', ['get', 'emphasis'], 'context'], 0,
    empire, empireOpacity,
    overview, ['case', province, .31, ['==', ['get', 'kind'], 'disputed'], .075, .15],
    supporting, .125,
    ['==', ['get', 'kind'], 'disputed'], .10, .19],
  line: (empireOpacity = empirePaint.line) => ['case', ['==', ['get', 'emphasis'], 'context'], .24,
    empire, empireOpacity,
    overview, ['case', province, .91, .68],
    supporting, .78,
    .76],
};
const terrainCredit = '<a href="https://doi.org/10.25921/fd45-gt74">NOAA NCEI ETOPO 2022</a>';
const reliefCredit = '<a href="https://www.naturalearthdata.com/">Natural Earth</a> · ' + terrainCredit;
let inputs;

export const eraTiles = era => [`${PROTOCOL}://era/{z}/{x}/{y}?era=${era}`];

export function eraSky(era) {
  const { color, amount } = eraGrade(era);
  const mix = base => `rgb(${base.map((value, channel) => Math.round(value + (color[channel] - value) * amount)).join(',')})`;
  return {
    'sky-color': mix([17, 20, 22]),
    'horizon-color': mix([119, 140, 147]),
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, .35, 5, 0],
  };
}

function loadImage(url) {
  const image = new Image();
  image.src = url.href;
  return image.decode().then(() => image);
}

function colorRelief(image, { feather = false, shaded = true } = {}) {
  const contrast = feather ? 1.34 : 1.23;
  const { width, height } = image;
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const land = data[i + 3] / 255;
    const tone = shaded ? Math.max(0, Math.min(1, .8 + (data[i] / 255 - .8) * contrast)) : .8;
    for (let channel = 0; channel < 3; channel++) {
      const ground = shadow[channel] + (light[channel] - shadow[channel]) * tone;
      data[i + channel] = water[channel] + land * (ground - water[channel]);
    }
    if (feather) {
      const row = Math.floor(i / 4 / width);
      const column = (i / 4) % width;
      const weight = Math.min(1, Math.min(row, height - row - 1, column, width - column - 1) / 145);
      data[i + 3] = 255 * weight * weight * (3 - 2 * weight);
    } else data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function latitude(y, tiles) {
  return Math.atan(Math.sinh(Math.PI * (1 - 2 * y / tiles))) * 180 / Math.PI;
}

function drawMercator(context, image, bounds, z, x, y) {
  const [west, south, east, north] = bounds;
  const tiles = 2 ** z;
  const tileWest = -180 + 360 * x / tiles;
  const pixelsPerDegree = tiles * TILE_SIZE / 360;
  const start = Math.max(0, Math.ceil((west - tileWest) * pixelsPerDegree));
  const end = Math.min(TILE_SIZE, Math.floor((east - tileWest) * pixelsPerDegree));
  if (start >= end || latitude(y, tiles) < south || latitude(y + 1, tiles) > north) return;

  const sourceStart = (tileWest + start / pixelsPerDegree - west) * image.width / (east - west);
  const sourceWidth = (end - start) / pixelsPerDegree * image.width / (east - west);
  const pixelsPerLatitude = image.height / (north - south);
  for (let row = 0; row < TILE_SIZE; row++) {
    let sourceY;
    let sourceHeight = 1;
    if (context.imageSmoothingEnabled) {
      // Integrate the source strip covered by this output row at world zoom.
      const top = Math.min(north, latitude(y + row / TILE_SIZE, tiles));
      const bottom = Math.max(south, latitude(y + (row + 1) / TILE_SIZE, tiles));
      if (top <= bottom) continue;
      sourceY = (north - top) * pixelsPerLatitude;
      sourceHeight = (top - bottom) * pixelsPerLatitude;
    } else {
      const lat = latitude(y + (row + .5) / TILE_SIZE, tiles);
      if (lat < south || lat > north) continue;
      sourceY = Math.min(image.height - 1, Math.max(0, (north - lat) * pixelsPerLatitude - .5));
    }
    context.drawImage(image, sourceStart, sourceY, sourceWidth, sourceHeight, start, row, end - start, 1);
  }
}

function registerTiles(maplibre, worldImage, regionalImage) {
  const global = colorRelief(worldImage);
  const regional = colorRelief(regionalImage, { feather: true });
  let flat;
  let elevation;
  maplibre.addProtocol(PROTOCOL, async (request, abort) => {
    abort.signal.throwIfAborted();
    const url = new URL(request.url);
    const [z, x, y] = url.pathname.split('/').slice(1).map(Number);
    const canvas = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
    const context = canvas.getContext('2d');
    const dem = url.hostname === 'dem';
    if (dem) {
      elevation ??= loadImage(new URL('../assets/maplibre/panjab-dem.webp', import.meta.url)).catch(error => {
        elevation = undefined;
        throw error;
      });
      const heightMap = await elevation;
      abort.signal.throwIfAborted();
      context.imageSmoothingEnabled = false;
      // Terrarium's RGB encoding for an elevation of zero metres.
      context.fillStyle = 'rgb(128 0 0)';
      context.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      drawMercator(context, heightMap, ETOPO, z, x, y);
    } else if (url.hostname === 'era') {
      drawMercator(context, worldImage, WORLD, z, x, y);
      context.globalCompositeOperation = 'source-in';
      context.fillStyle = `rgb(${eraGrade(url.searchParams.get('era')).color.join(',')})`;
      context.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    } else if (url.hostname === 'flat') {
      flat ??= colorRelief(worldImage, { shaded: false });
      drawMercator(context, flat, WORLD, z, x, y);
    } else {
      drawMercator(context, global, WORLD, z, x, y);
      if (z > 2) drawMercator(context, regional, REGIONAL, z, x, y);
    }
    const blob = await canvas.convertToBlob(dem ? { type: 'image/png' } : { type: 'image/webp', quality: .92 });
    abort.signal.throwIfAborted();
    return { data: await blob.arrayBuffer() };
  });
}

export function loadEngine() {
  inputs ??= Promise.all([
    import(new URL('../assets/maplibre/maplibre-gl.mjs', import.meta.url).href),
    loadImage(new URL('../assets/globe-relief.webp', import.meta.url)),
    loadImage(new URL('../assets/globe-detail.webp', import.meta.url)),
  ]).then(async ([module, world, regional]) => {
    const maplibre = module.default ?? module;
    const worker = new URL('../assets/maplibre/maplibre-gl-worker.mjs', import.meta.url);
    if (worker.protocol === 'data:') {
      const source = await fetch(worker).then(response => response.text());
      maplibre.setWorkerUrl(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
    } else {
      maplibre.setWorkerUrl(worker.href);
    }
    registerTiles(maplibre, world, regional);
    return maplibre;
  }).catch(error => {
    inputs = undefined;
    throw error;
  });
  return inputs;
}

export function basemapStyle(era) {
  return {
    version: 8,
    projection: { type: 'globe' },
    sky: eraSky(era),
    sources: {
      relief: {
        type: 'raster',
        tiles: [`${PROTOCOL}://color/{z}/{x}/{y}`],
        tileSize: TILE_SIZE,
        maxzoom: 8,
        attribution: reliefCredit,
      },
      flat: { type: 'raster', tiles: [`${PROTOCOL}://flat/{z}/{x}/{y}`], tileSize: TILE_SIZE, maxzoom: 5 },
      'era-land': { type: 'raster', tiles: eraTiles(era), tileSize: TILE_SIZE, maxzoom: 5 },
      terrain: {
        type: 'raster-dem',
        encoding: 'terrarium',
        tiles: [`${PROTOCOL}://dem/{z}/{x}/{y}`],
        tileSize: TILE_SIZE,
        maxzoom: 8,
        attribution: terrainCredit,
      },
      territories: { type: 'geojson', data: EMPTY, tolerance: 0 },
      'previous-empire': { type: 'geojson', data: EMPTY, tolerance: 0 },
      rivers: { type: 'geojson', data: EMPTY },
      'opening-water': { type: 'geojson', data: EMPTY },
      'journey-route': { type: 'geojson', data: EMPTY },
      'railway-link': { type: 'geojson', data: EMPTY },
      'partition-award': { type: 'geojson', data: EMPTY },
      'partition-shade': { type: 'geojson', data: EMPTY },
      grid: { type: 'geojson', data: coordinateGrid() },
      borders: { type: 'geojson', data: EMPTY },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': `rgb(${water.join(',')})` } },
      { id: 'relief', type: 'raster', source: 'relief', paint: { 'raster-fade-duration': 0 } },
      { id: 'flat', type: 'raster', source: 'flat', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0 } },
      { id: 'era-land', type: 'raster', source: 'era-land', layout: { visibility: 'none' },
        paint: { 'raster-opacity': eraGrade(era).amount, 'raster-fade-duration': 0,
          'raster-opacity-transition': { duration: 0 } } },
      {
        id: 'grid', type: 'line', source: 'grid', layout: { visibility: 'none' },
        paint: { 'line-color': '#536568', 'line-opacity': .28, 'line-width': .8 },
      },
      {
        id: 'previous-empire-fill', type: 'fill', source: 'previous-empire',
        paint: { 'fill-color': ['get', 'wash'], 'fill-opacity': 0 },
      },
      {
        id: 'previous-empire-line', type: 'line', source: 'previous-empire',
        paint: { 'line-color': ['get', 'wash'], 'line-width': 1, 'line-opacity': 0 },
      },
      {
        id: 'territories-fill', type: 'fill', source: 'territories',
        filter: ['==', ['geometry-type'], 'Polygon'],
        layout: { 'fill-sort-key': territoryOrder },
        paint: { 'fill-color': ['get', 'wash'], 'fill-opacity': territoryPaint.fill() },
      },
      {
        id: 'territories-line', type: 'line', source: 'territories',
        filter: boundaryFilter(false),
        layout: { 'line-sort-key': territoryOrder },
        paint: {
          'line-color': ['case', overview, ['case', province, '#414d47', '#635b4d'], ['get', 'wash']],
          'line-width': ['case', overview, ['case', province, 1.35, 1], supporting, 1.25, empire, 1, .7],
          'line-opacity': territoryPaint.line(),
        },
      },
      {
        id: 'territories-disputed', type: 'line', source: 'territories', filter: boundaryFilter(true),
        paint: { 'line-color': ['get', 'wash'], 'line-width': 1.1, 'line-opacity': .82, 'line-dasharray': [3, 2] },
      },
      {
        id: 'territory-selected', type: 'line', source: 'territories',
        filter: ['==', ['get', 'id'], ''],
        paint: { 'line-color': ['get', 'wash'], 'line-width': 2.4, 'line-opacity': .95 },
      },
      {
        id: 'partition-tints', type: 'fill', source: 'partition-shade',
        paint: { 'fill-color': ['get', 'color'], 'fill-opacity': .061, 'fill-antialias': false },
      },
      {
        id: 'journey-route', type: 'line', source: 'journey-route',
        filter: ['==', ['geometry-type'], 'LineString'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#865628', 'line-width': 2.2, 'line-opacity': .91 },
      },
      {
        id: 'journey-stops', type: 'circle', source: 'journey-route',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-color': '#865628', 'circle-radius': 4.2,
          'circle-stroke-color': '#f3e5c6', 'circle-stroke-width': 1.4 },
      },
      {
        id: 'river-glow', type: 'line', source: 'rivers', minzoom: 3.1, filter: fiveRivers,
        paint: { 'line-color': '#c2e1eb', 'line-width': 4.1, 'line-opacity': .34, 'line-blur': 1.65 },
      },
      {
        id: 'rivers', type: 'line', source: 'rivers', minzoom: 3.1,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['case', fiveRivers, '#2e6680', '#4c7687'], 'line-opacity': ['case', primaryRivers, .92, .34],
          'line-width': ['interpolate', ['linear'], ['zoom'],
            3.1, ['case', fiveRivers, 1.75, primaryRivers, 1.15, .65],
            6, ['case', fiveRivers, 1.95, primaryRivers, 1.3, .65]],
        },
      },
      {
        id: 'river-focus', type: 'line', source: 'rivers', minzoom: 3.1,
        filter: ['==', ['get', 'name'], ''],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#2f6571', 'line-width': 2.85, 'line-opacity': .94 },
      },
      {
        id: 'borders-casing', type: 'line', source: 'borders',
        layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#f5e9d3', 'line-opacity': .86,
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 2.65, 6, 3.6, 8, 4.25],
        },
      },
      {
        id: 'borders', type: 'line', source: 'borders',
        layout: { visibility: 'none', 'line-join': 'round' },
        paint: {
          'line-color': '#34313f', 'line-dasharray': [3, 2],
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 1.15, 6, 1.75, 8, 2.1],
        },
      },
      {
        id: 'railway-link', type: 'line', source: 'railway-link', minzoom: 5.3,
        paint: { 'line-color': '#865631', 'line-width': 2.2, 'line-opacity': .88, 'line-dasharray': [1.4, 1] },
      },
      {
        id: 'opening-water-glow', type: 'line', source: 'opening-water',
        paint: { 'line-color': '#cbe9df', 'line-width': 7, 'line-blur': 3, 'line-opacity': .74 },
      },
      {
        id: 'opening-water-line', type: 'line', source: 'opening-water',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#376f7c', 'line-width': 3 },
      },
      {
        id: 'partition-award-casing', type: 'line', source: 'partition-award',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#f0dfbf', 'line-width': 5.2, 'line-opacity': .82 },
      },
      {
        id: 'partition-award-line', type: 'line', source: 'partition-award',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#743832', 'line-width': 2.3, 'line-opacity': .9 },
      },
    ],
  };
}

function pointsCollection(features) {
  return { type: 'FeatureCollection', features };
}

function point(coordinates, properties) {
  return { type: 'Feature', geometry: { type: 'Point', coordinates }, properties };
}

function coordinateGrid() {
  const lines = [];
  for (let lon = -180; lon < 180; lon += 15) lines.push([[lon, -80], [lon, 80]]);
  for (let lat = -75; lat <= 75; lat += 15) {
    lines.push(Array.from({ length: 73 }, (_, index) => [-180 + index * 5, lat]));
  }
  return { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: lines } };
}

const territoryAreas = new WeakMap();

function outlineArea(polygons) {
  if (!territoryAreas.has(polygons)) {
    let area = 0;
    for (const [exterior] of polygons) {
      let sum = 0;
      for (let index = 1; index < exterior.length; index++) {
        const [x, y] = exterior[index - 1];
        const [nextX, nextY] = exterior[index];
        sum += x * nextY - nextX * y;
      }
      area += Math.abs(sum);
    }
    territoryAreas.set(polygons, area);
  }
  return territoryAreas.get(polygons);
}

export function reliefTerritories(records, { allTerritories = false } = {}) {
  // Draw the smaller areas above their parent regions so a click can reach them.
  const ordered = allTerritories ? [...records].sort((a, b) => outlineArea(b.polygons) - outlineArea(a.polygons)) : records;
  return {
    type: 'FeatureCollection',
    features: ordered.map((record, index) => ({
      type: 'Feature',
      geometry: record.polygons.length ? { type: 'MultiPolygon', coordinates: record.polygons }
        : { type: 'Point', coordinates: record.label },
      properties: { id: record.id, kind: record.kind, wash: record.color, emphasis: record.emphasis,
        ...(allTerritories && { order: index }) },
    })),
  };
}

export function referenceFeatures({ center, year, eventId }) {
  const [centerLon, centerLat] = center;
  const towns = settlements
    .filter(([, lon, lat, , from, to = Infinity]) => year >= from && year <= to
      && Math.hypot(lon - centerLon, lat - centerLat) > .2)
    .map(([name, lon, lat, tier]) => {
      const pairedCity = eventId === 'partition-punjab' && (name === 'Lahore' || name === 'Amritsar');
      return point([lon, lat], { name, tier: pairedCity ? 0 : tier, angle: 0, type: 'town' });
    });
  const waterways = riverNames
    .filter(([name]) => reliefRiverNames.has(name))
    .map(([name, tier, anchors]) => {
      const [lon, lat, angle = 0] = anchors.reduce((closest, candidate) =>
        Math.hypot(candidate[0] - centerLon, candidate[1] - centerLat) < Math.hypot(closest[0] - centerLon, closest[1] - centerLat)
          ? candidate : closest);
      return point([lon, lat], { name, tier, angle, type: 'river' });
    });
  return pointsCollection([
    ...towns, ...waterways,
    ...worldLabels.map(([name, , anchors]) => point(anchors[0].slice(0, 2), { name, tier: 1, angle: 0, type: 'world' })),
    ...landforms.map(([name, lon, lat, angle, tier]) => point([lon, lat], { name, tier, angle, type: 'landform' })),
  ]);
}

export function colorForTerritory({ id, group }) {
  if (id === 'sikh-empire') return '#966133';
  if (id === 'east-punjab') return '#a47d65';
  return provinceColors[id] ?? reliefTerritoryColors[group] ?? reliefTerritoryColors.context;
}
