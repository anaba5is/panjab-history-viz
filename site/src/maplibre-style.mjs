import { landforms, riverNames, settlements, worldLabels } from './data/map-labels.mjs';
import { territoryCaption } from './territory-labels.mjs';

const WORLD = [-180, -90, 180, 90];
const REGIONAL = [59, 21, 93, 42];
const ETOPO = [62, 24, 88, 40];
const TILE_SIZE = 256;
const PROTOCOL = 'panjabrelief';
const EMPTY = { type: 'FeatureCollection', features: [] };
export const terrainStyle = { source: 'terrain', exaggeration: 1.24 };
const water = [99, 136, 143];
const shadow = [114, 106, 85];
const light = [213, 201, 173];
const labelHalo = '#e1d7c0';
const reliefInk = '#2e3732';
const reliefRiverNames = new Set(['Indus', 'Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej', 'Panjnad']);
const reliefTerritoryColors = {
  western: '#a46c54', eastern: '#5c8675', sikh: '#b18a51', colonial: '#788bab',
  modern: '#6b9388', context: '#817997', cultural: '#90966e',
};
const serif = ['Atlas Newsreader'];
const sans = ['Atlas Public Sans'];
const primaryRivers = ['in', ['get', 'name'], ['literal', [...reliefRiverNames]]];
const boundaryFilter = disputed => ['all', ['==', ['geometry-type'], 'Polygon'],
  [disputed ? '==' : '!=', ['get', 'kind'], 'disputed']];
const terrainCredit = '<a href="https://doi.org/10.25921/fd45-gt74">NOAA NCEI ETOPO 2022</a>';
const reliefCredit = '<a href="https://www.naturalearthdata.com/">Natural Earth</a> · ' + terrainCredit;
let inputs;

function loadImage(url) {
  const image = new Image();
  image.src = url.href;
  return image.decode().then(() => image);
}

function colorRelief(image, { feather = false, shaded = true } = {}) {
  const { width, height } = image;
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const land = data[i + 3] / 255;
    const tone = shaded ? Math.max(0, Math.min(1, .8 + (data[i] / 255 - .8) * 1.23)) : .8;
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

function registerTiles(maplibre, worldImage, regionalImage, elevation) {
  const global = colorRelief(worldImage);
  const regional = colorRelief(regionalImage, { feather: true });
  let flat;
  maplibre.addProtocol(PROTOCOL, async (request, abort) => {
    abort.signal.throwIfAborted();
    const url = new URL(request.url);
    const [z, x, y] = url.pathname.split('/').slice(1).map(Number);
    const canvas = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
    const context = canvas.getContext('2d');
    const dem = url.hostname === 'dem';
    if (dem) {
      context.imageSmoothingEnabled = false;
      // Terrarium's RGB encoding for an elevation of zero metres.
      context.fillStyle = 'rgb(128 0 0)';
      context.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      drawMercator(context, elevation, ETOPO, z, x, y);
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
    loadImage(new URL('../assets/maplibre/panjab-dem.png', import.meta.url)),
  ]).then(async ([module, world, regional, elevation]) => {
    const maplibre = module.default ?? module;
    const worker = new URL('../assets/maplibre/maplibre-gl-worker.mjs', import.meta.url);
    if (worker.protocol === 'data:') {
      const source = await fetch(worker).then(response => response.text());
      maplibre.setWorkerUrl(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
    } else {
      maplibre.setWorkerUrl(worker.href);
    }
    registerTiles(maplibre, world, regional, elevation);
    return maplibre;
  }).catch(error => {
    inputs = undefined;
    throw error;
  });
  return inputs;
}

export function basemapStyle() {
  return {
    version: 8,
    projection: { type: 'globe' },
    'font-faces': {
      [serif[0]]: fontFaces(new URL('../assets/newsreader-latin.woff2', import.meta.url), new URL('../assets/newsreader-latin-ext.woff2', import.meta.url)),
      [sans[0]]: fontFaces(new URL('../assets/public-sans-latin.woff2', import.meta.url), new URL('../assets/public-sans-latin-ext.woff2', import.meta.url)),
    },
    sky: {
      'sky-color': '#172725', 'horizon-color': '#9eb6b5',
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, .48, 5, 0],
    },
    sources: {
      relief: {
        type: 'raster',
        tiles: [`${PROTOCOL}://color/{z}/{x}/{y}`],
        tileSize: TILE_SIZE,
        maxzoom: 8,
        attribution: reliefCredit,
      },
      flat: { type: 'raster', tiles: [`${PROTOCOL}://flat/{z}/{x}/{y}`], tileSize: TILE_SIZE, maxzoom: 5 },
      terrain: {
        type: 'raster-dem',
        encoding: 'terrarium',
        tiles: [`${PROTOCOL}://dem/{z}/{x}/{y}`],
        tileSize: TILE_SIZE,
        maxzoom: 8,
        attribution: terrainCredit,
      },
      territories: { type: 'geojson', data: EMPTY },
      labels: { type: 'geojson', data: EMPTY },
      rivers: { type: 'geojson', data: EMPTY },
      reference: { type: 'geojson', data: EMPTY },
      grid: { type: 'geojson', data: coordinateGrid() },
      borders: { type: 'geojson', data: EMPTY },
    },
    layers: [
      { id: 'ocean', type: 'background', paint: { 'background-color': `rgb(${water.join(',')})` } },
      { id: 'relief', type: 'raster', source: 'relief', paint: { 'raster-fade-duration': 0 } },
      { id: 'flat', type: 'raster', source: 'flat', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0 } },
      {
        id: 'grid', type: 'line', source: 'grid', layout: { visibility: 'none' },
        paint: { 'line-color': '#536568', 'line-opacity': .28, 'line-width': .8 },
      },
      {
        id: 'territories-fill', type: 'fill', source: 'territories',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': ['get', 'wash'], 'fill-opacity': ['case', ['==', ['get', 'kind'], 'disputed'], .11, .19] },
      },
      {
        id: 'territories-line', type: 'line', source: 'territories',
        filter: boundaryFilter(false),
        paint: { 'line-color': ['get', 'wash'], 'line-width': 1.05, 'line-opacity': .76 },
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
        id: 'territories-point', type: 'circle', source: 'territories', minzoom: 4.25,
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 2.6, 'circle-color': ['get', 'wash'],
          'circle-stroke-width': 1.15, 'circle-stroke-color': labelHalo,
        },
      },
      {
        id: 'borders', type: 'line', source: 'borders', layout: { visibility: 'none' },
        paint: { 'line-color': '#4d4940', 'line-width': 1.45, 'line-dasharray': [2, 2] },
      },
      { ...referenceLayer('world', { font: serif, size: 12, color: '#364c50', spacing: .06, zoom: 0 }), maxzoom: 3.4 },
      {
        id: 'rivers', type: 'line', source: 'rivers', minzoom: 3.5,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#4b7680', 'line-opacity': ['case', primaryRivers, .87, .36],
          'line-width': ['case', primaryRivers, 1.35, .65],
        },
      },
      referenceLayer('landform', { font: serif, size: 13, color: '#625747', spacing: .06, zoom: 4.25 }),
      referenceLayer('river', { font: serif, size: 14, color: '#245a6b', spacing: .025, zoom: 4.25 }),
      {
        id: 'town-dots', type: 'circle', source: 'reference', minzoom: 4.8,
        filter: ['==', ['get', 'type'], 'town'],
        paint: { 'circle-color': reliefInk, 'circle-radius': 1.55, 'circle-stroke-color': labelHalo, 'circle-stroke-width': .7 },
      },
      referenceLayer('town', { font: sans, size: 11, color: reliefInk, zoom: 4.8 }),
      {
        id: 'territory-point-names', type: 'symbol', source: 'labels', minzoom: 5.5,
        filter: ['==', ['get', 'point'], true],
        layout: {
          'text-field': ['get', 'label'], 'text-font': sans, 'text-size': 10,
          'text-variable-anchor': ['left', 'right', 'top'], 'text-radial-offset': .45, 'text-padding': 4,
        },
        paint: ink(reliefInk),
      },
      {
        id: 'territory-names', type: 'symbol', source: 'labels',
        filter: ['==', ['get', 'point'], false],
        layout: {
          'text-field': ['format', ['get', 'label'], {}, ['get', 'suffix'], { 'font-scale': .61 }],
          'text-font': serif,
          'text-size': ['interpolate', ['linear'], ['zoom'], 1, 12, 5.5, ['get', 'size']],
          'text-variable-anchor': ['center', 'top', 'bottom', 'left', 'right'],
          'text-radial-offset': .7,
          'text-max-width': 12, 'text-padding': 5, 'symbol-sort-key': ['get', 'priority'],
        },
        paint: ink(reliefInk, 1.1),
      },
    ],
  };
}

function fontFaces(latin, extended) {
  return [
    { url: latin.href, 'unicode-range': ['U+0000-00FF', 'U+2000-206F', 'U+2212-2215'] },
    { url: extended.href, 'unicode-range': ['U+0100-02FF', 'U+0304-0308', 'U+1D00-1EFF'] },
  ];
}

function ink(color, width = 1.2) {
  return { 'text-color': color, 'text-halo-color': labelHalo, 'text-halo-width': width };
}

function referenceLayer(type, { font, size, color, spacing = 0, zoom }) {
  return {
    id: `name-${type}`, type: 'symbol', source: 'reference', minzoom: zoom,
    filter: ['==', ['get', 'type'], type],
    layout: {
      'text-field': ['get', 'name'], 'text-font': font, 'text-size': size,
      'text-letter-spacing': spacing, 'text-rotate': ['get', 'angle'],
      'text-anchor': type === 'town' ? 'left' : 'center',
      'text-offset': type === 'town' ? [.36, 0] : [0, 0],
      ...(type === 'river' ? { 'text-variable-anchor': ['center', 'top', 'bottom'], 'text-radial-offset': .5 } : {}),
      'symbol-sort-key': ['get', 'tier'],
      'text-padding': 4,
    },
    paint: ink(color),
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

export function reliefTerritories(records) {
  return {
    type: 'FeatureCollection',
    features: records.map(record => ({
      type: 'Feature',
      geometry: record.polygons.length ? { type: 'MultiPolygon', coordinates: record.polygons }
        : { type: 'Point', coordinates: record.label },
      properties: { id: record.id, kind: record.kind, wash: record.color },
    })),
  };
}

export function labelFeatures(records) {
  return pointsCollection(records.map(record => {
    const caption = territoryCaption(record);
    return point(record.label, {
      id: record.id, label: caption.title, suffix: caption.qualifier ? '\n' + caption.qualifier : '',
      size: caption.priority < 2 ? 20 : 16, priority: caption.priority, point: caption.point,
    });
  }));
}

export function referenceFeatures({ center, year }) {
  const [centerLon, centerLat] = center;
  const towns = settlements
    .filter(([, lon, lat, , from, to = Infinity]) => year >= from && year <= to
      && Math.hypot(lon - centerLon, lat - centerLat) > .2)
    .map(([name, lon, lat, tier]) => point([lon, lat], { name, tier, angle: 0, type: 'town' }));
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

export const colorForTerritory = ({ group }) => reliefTerritoryColors[group] ?? reliefTerritoryColors.context;
