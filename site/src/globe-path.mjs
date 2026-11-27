const maxStep = 1.5;

export function wrapLongitude(lon) {
  return ((lon + 180) % 360 + 360) % 360 - 180;
}

function sampleLine(coordinates) {
  const points = [coordinates[0]];
  for (let index = 1; index < coordinates.length; index++) {
    const [lon, lat] = coordinates[index - 1];
    const deltaLon = wrapLongitude(coordinates[index][0] - lon);
    const deltaLat = coordinates[index][1] - lat;
    const steps = Math.max(1, Math.ceil(Math.hypot(deltaLon, deltaLat) / maxStep));
    for (let step = 1; step <= steps; step++) {
      points.push([lon + deltaLon * step / steps, lat + deltaLat * step / steps]);
    }
  }
  return points;
}

const lineCache = new WeakMap();

function samples(coordinates) {
  if (!lineCache.has(coordinates)) lineCache.set(coordinates, sampleLine(coordinates));
  return lineCache.get(coordinates);
}

function coordinatesOf(point) {
  return `${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
}

function horizonPoint(a, b, view) {
  const progress = a.depth / (a.depth - b.depth);
  const x = a.x + progress * (b.x - a.x) - view.x;
  const y = a.y + progress * (b.y - a.y) - view.y;
  const factor = view.radius / Math.hypot(x, y);
  return { x: view.x + x * factor, y: view.y + y * factor };
}

function limbArc(start, end, view) {
  const angle = point => Math.atan2(point.y - view.y, point.x - view.x);
  const sweep = (angle(start) - angle(end) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
  const radius = view.radius.toFixed(1);
  return `A${radius} ${radius} 0 0 ${sweep >= 0 ? 1 : 0} ${coordinatesOf(start)}Z`;
}

export function linePath(coordinates, view) {
  if (coordinates.length < 2) return '';
  const points = samples(coordinates);
  let previous = view.locate(points[0]);
  let path = previous.visible ? `M${coordinatesOf(previous)}` : '';
  for (let index = 1; index < points.length; index++) {
    const next = view.locate(points[index]);
    if (previous.visible !== next.visible) {
      const point = horizonPoint(previous, next, view);
      path += `${next.visible ? 'M' : 'L'}${coordinatesOf(point)}`;
    }
    if (next.visible) path += `L${coordinatesOf(next)}`;
    previous = next;
  }
  return path;
}

function polygonRing(ring, view) {
  const points = samples(ring).slice(0, -1).map(view.locate);
  const firstHidden = points.findIndex(point => !point.visible);
  if (firstHidden < 0) {
    const path = points.map((point, index) => `${index ? 'L' : 'M'}${coordinatesOf(point)}`).join('') + 'Z';
    return { fill: path, border: path };
  }

  let fill = '';
  let border = '';
  let start;
  let visiblePath = '';
  let previous = points[firstHidden];
  for (let step = 1; step <= points.length; step++) {
    const next = points[(firstHidden + step) % points.length];
    if (next.visible) {
      if (!previous.visible) {
        start = horizonPoint(previous, next, view);
        visiblePath = `M${coordinatesOf(start)}`;
      }
      visiblePath += `L${coordinatesOf(next)}`;
    } else if (previous.visible) {
      const end = horizonPoint(previous, next, view);
      visiblePath += `L${coordinatesOf(end)}`;
      border += visiblePath;
      fill += visiblePath + limbArc(start, end, view);
    }
    previous = next;
  }
  return { fill, border };
}

export function territoryPaths(polygons, view) {
  const paths = { fill: '', border: '' };
  for (const rings of polygons) {
    for (const ring of rings) {
      if (ring.length < 4) continue;
      const { fill, border } = polygonRing(ring, view);
      paths.fill += fill;
      paths.border += border;
    }
  }
  return paths;
}
