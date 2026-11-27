import { bounds, rivers, polities, borders, world } from "../assets/map-geometry.mjs";

const namespace = "http://www.w3.org/2000/svg";
const longitudeScale = Math.cos(32 * Math.PI / 180);
const [west, south, east, north] = bounds;
const center = [74.45, 31.55];
const extent = { width: (east - west) * longitudeScale, height: north - south };
const relief = new URL("../assets/map-relief.webp", import.meta.url).href;
const mainRivers = new Set(["Indus", "Jhelum", "Chenab", "Ravi", "Beas", "Sutlej"]);
const places = [
  ["Peshawar", 71.5249, 34.0151, 1],
  ["Taxila", 72.842, 33.746, 2],
  ["Srinagar", 74.7973, 34.0837, 2],
  ["Jammu", 74.8570, 32.7266, 1],
  ["Sialkot", 74.5229, 32.4945, 2],
  ["Lahore", 74.3587, 31.5204, 1],
  ["Amritsar", 74.8723, 31.6340, 1],
  ["Nankana Sahib", 73.7068, 31.4490, 2],
  ["Faisalabad", 73.135, 31.418, 2],
  ["Harappa", 72.8657, 30.6281, 1],
  ["Multan", 71.5249, 30.1575, 1],
  ["Bahawalpur", 71.6911, 29.3956, 2],
  ["Jalandhar", 75.5762, 31.3260, 2],
  ["Ludhiana", 75.8573, 30.9010, 1],
  ["Anandpur Sahib", 76.5065, 31.2342, 2],
  ["Sirhind", 76.3810, 30.6371, 2],
  ["Chandigarh", 76.7794, 30.7333, 1],
  ["Patiala", 76.3869, 30.3398, 2],
  ["Shimla", 77.1734, 31.1048, 2],
  ["Panipat", 76.9635, 29.3909, 2],
  ["Delhi", 77.2090, 28.6139, 1],
  ["Bikaner", 73.3119, 28.0229, 2],
  ["Kabul", 69.2075, 34.5553, 2],
];
const riverLabels = [
  ["Indus", 70.55, 30.81, -79],
  ["Jhelum", 72.32, 31.58, -67],
  ["Chenab", 73.28, 32.36, -40],
  ["Ravi", 73.46, 30.90, -38],
  ["Beas", 75.40, 31.79, -61],
  ["Sutlej", 75.16, 30.88, -18],
  ["Yamuna", 77.42, 29.03, 78],
];
const regionLabels = [
  ["SALT RANGE", 72.19, 32.77, -10],
  ["HIMALAYA", 76.81, 33.91, 19],
  ["THAR DESERT", 72.47, 28.76, -9],
  ["PUNJAB PLAIN", 73.85, 30.10, -14],
];
const categoryColors = {
  culture: "#d8b47b",
  faith: "#f0a65b",
  power: "#c4a5dc",
  society: "#80c6cb",
  sikh: "#f0a65b",
};
const mapDefaults = { rivers: true, places: true, borders: false, history: true };
const modernBoundaryStart = 1947;
const maximumZoom = 3.15;

export const mapSources = {
  physical: {
    title: "Natural Earth · rivers",
    url: "https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/",
  },
  relief: {
    title: "Natural Earth · shaded relief",
    url: "https://www.naturalearthdata.com/downloads/10m-raster-data/10m-gray-earth/",
  },
  political: {
    title: "Cliopatria 0.2.2 · historical extents",
    url: "https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2",
  },
};

function svgElement(name, attributes = {}, value) {
  const element = document.createElementNS(namespace, name);
  for (const [key, attribute] of Object.entries(attributes)) {
    element.setAttribute(key, attribute);
  }
  if (value) element.textContent = value;
  return element;
}

function project([lon, lat]) {
  return [(lon - west) * longitudeScale, north - lat];
}

function coordinateInMap(coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length < 2) return false;
  const [lon, lat] = coordinates;
  return Number.isFinite(lon) && Number.isFinite(lat)
    && lon >= west && lon <= east && lat >= south && lat <= north;
}

function segmentsToPath(lines, close = false) {
  return lines.map(segment => segment.map((point, index) => {
    const [x, y] = project(point);
    return `${index ? "L" : "M"}${x.toFixed(3)} ${y.toFixed(3)}`;
  }).join("") + (close ? "Z" : "")).join("");
}

function bound(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function makeLabel(label, coordinates, angle, options = {}) {
  const [x, y] = project(coordinates);
  const group = svgElement("g", { class: options.className, transform: `translate(${x} ${y})` });
  const shape = svgElement("g", { transform: angle ? `rotate(${angle})` : "" });
  const text = svgElement("text", options.dot ? { x: 7, y: 3.6 } : { "text-anchor": "middle" }, label);
  if (options.dot) shape.append(svgElement("circle", { r: options.priority === 1 ? 2.7 : 1.8 }));
  shape.append(text);
  group.append(shape);
  return { group, x, y, label, priority: options.priority ?? 1 };
}

function makeGraticule() {
  const grid = [];
  for (let lon = 66; lon <= 84; lon += 2) grid.push([[lon, north], [lon, south]]);
  for (let lat = 24; lat <= 38; lat += 2) grid.push([[west, lat], [east, lat]]);
  return svgElement("path", { class: "atlas-graticule", d: segmentsToPath(grid) });
}

function eventLocation(event) {
  return event.place?.split(/\s*[,·]\s*/)[0] || event.title;
}

function createLocator() {
  const panel = document.createElement("figure");
  panel.className = "atlas-locator";
  panel.hidden = true;
  const label = document.createElement("figcaption");
  const graph = svgElement("svg", { viewBox: "0 0 360 141", "aria-hidden": "true" });
  const worldPoint = ([lon, lat]) => [lon + 180, 83 - lat];
  const atlasOutline = world.map(polygon => polygon.map((point, index) => {
    const [x, y] = worldPoint(point);
    return `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join("") + "Z").join("");
  graph.append(svgElement("path", { class: "atlas-locator-land", d: atlasOutline }));
  const [centerX, centerY] = worldPoint(center);
  graph.append(
    svgElement("circle", { class: "atlas-locator-origin", cx: centerX, cy: centerY, r: 4 }),
    svgElement("text", { x: centerX - 6, y: centerY - 5, "text-anchor": "end" }, "Punjab"),
  );
  const target = svgElement("circle", { class: "atlas-locator-target", r: 5 });
  graph.append(target);
  panel.append(graph, label);
  return {
    panel,
    update(event, visible) {
      panel.hidden = !visible;
      if (!visible) return;
      const [x, y] = worldPoint(event.coordinates);
      target.setAttribute("cx", x);
      target.setAttribute("cy", y);
      label.textContent = eventLocation(event);
    },
  };
}

function makeMarker(event, active, onSelect) {
  const group = svgElement("g", {
    class: `atlas-pin${active ? " atlas-pin--active" : ""}`,
    "data-event": event.id,
    role: "button",
    tabindex: "0",
    "aria-label": `${event.title}, ${event.place}, ${event.date ?? event.year}`,
    "aria-current": active ? "true" : "false",
  });
  const ring = svgElement("g", { class: "atlas-pin-shape" });
  const swatch = event.era === "gurus" || event.era === "khalsa" || event.era === "empire"
    ? categoryColors.sikh : categoryColors[event.category] || categoryColors.culture;
  ring.style.setProperty("--pin-color", swatch);
  ring.append(
    svgElement("circle", { class: "atlas-pin-hit", r: 14 }),
    svgElement("circle", { class: "atlas-pin-halo", r: active ? 15 : 8 }),
    svgElement("circle", { class: "atlas-pin-ring", r: active ? 8 : 4 }),
    svgElement("circle", { class: "atlas-pin-core", r: active ? 3 : 1.8 }),
  );
  const text = svgElement(
    "text",
    { class: "atlas-pin-label", x: active ? 14 : 10, y: active ? -11 : -8 },
    eventLocation(event),
  );
  ring.append(text);
  group.append(ring, svgElement("title", {}, event.title));
  group.addEventListener("click", () => onSelect(event.id));
  group.addEventListener("keydown", keyboard => {
    if (keyboard.key !== " " && keyboard.key !== "Enter") return;
    keyboard.preventDefault();
    onSelect(event.id);
  });
  const [x, y] = project(event.coordinates);
  return { group, text, event, x, y, active };
}

export function createMap(host, { onSelect = () => {} } = {}) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const map = svgElement("svg", {
    class: "atlas-map-svg",
    "aria-label": "Interactive relief map of Greater Punjab",
    "aria-description": "Use the arrow keys to pan, plus and minus to zoom, or Home to reset.",
    role: "group",
    tabindex: "0",
  });
  const terrain = svgElement("image", {
    href: relief,
    width: extent.width,
    height: extent.height,
    preserveAspectRatio: "none",
    "aria-hidden": "true",
  });
  const politicalLayer = svgElement("g", { class: "atlas-polities", "aria-hidden": "true" });
  const riverLayer = svgElement("g", { class: "atlas-rivers", "aria-hidden": "true" });
  const boundaryLayer = svgElement("path", {
    class: "atlas-boundary",
    d: segmentsToPath(borders),
    "aria-hidden": "true",
  });
  const regionLayer = svgElement("g", { class: "atlas-region-labels", "aria-hidden": "true" });
  const placeLayer = svgElement("g", { class: "atlas-place-labels", "aria-hidden": "true" });
  const pinLayer = svgElement("g", { class: "atlas-pins", "aria-label": "Events on this map" });
  const status = document.createElement("div");
  status.className = "atlas-map-status";
  status.setAttribute("aria-live", "polite");
  const scale = document.createElement("div");
  scale.className = "atlas-map-scale";
  scale.setAttribute("aria-hidden", "true");
  const scaleLine = document.createElement("span");
  const scaleText = document.createElement("span");
  scale.append(scaleLine, scaleText);
  const locator = createLocator();

  host.classList.add("atlas-map-host");
  host.append(map, status, scale, locator.panel);
  map.append(terrain, makeGraticule(), politicalLayer, regionLayer, riverLayer, boundaryLayer, placeLayer, pinLayer);
  for (const river of rivers) {
    riverLayer.append(svgElement("path", {
      class: mainRivers.has(river.name) ? "atlas-river atlas-river--major" : "atlas-river",
      d: segmentsToPath(river.lines),
    }));
  }
  const riverNames = riverLabels.map(([name, lon, lat, angle]) =>
    makeLabel(name, [lon, lat], angle, { className: "atlas-river-name" }));
  const regions = regionLabels.map(([name, lon, lat, angle]) =>
    makeLabel(name, [lon, lat], angle, { className: "atlas-region-name" }));
  const townLabels = places.map(([name, lon, lat, priority]) =>
    makeLabel(name, [lon, lat], 0, { className: "atlas-place-name", dot: true, priority }))
    .sort((left, right) => left.priority - right.priority);
  for (const object of riverNames) riverLayer.append(object.group);
  for (const object of regions) regionLayer.append(object.group);
  for (const object of townLabels) placeLayer.append(object.group);

  let activeEvent = null;
  let events = [];
  let layers = mapDefaults;
  let markers = [];
  let historical = [];
  let activeIsDistant = false;
  let zoom = 1;
  let frame = null;
  let animation = 0;
  let pointer = null;
  let pinch = null;
  let preventClick = false;
  const pointers = new Map();
  const pathCache = new WeakMap();

  function camera() {
    const { width, height } = host.getBoundingClientRect();
    const compact = width <= 680;
    const anchor = compact ? .49 : .645;
    const vertical = compact ? .47 : .49;
    const side = compact ? width : width * .64;
    const latitudeSpan = compact ? 7.1 : 7.8;
    const base = Math.max(1, Math.min(side / (9.35 * longitudeScale), height / latitudeSpan));
    return { width, height, anchor, vertical, base, compact };
  }

  function keepTerrainInView(next) {
    const overflowX = Math.max(0, (next.width - extent.width) / 2);
    const overflowY = Math.max(0, (next.height - extent.height) / 2);
    const maxX = Math.max(-overflowX, extent.width - next.width + overflowX);
    const maxY = Math.max(-overflowY, extent.height - next.height + overflowY);
    return {
      ...next,
      x: bound(next.x, -overflowX, maxX),
      y: bound(next.y, -overflowY, maxY),
    };
  }

  function defaultFrame() {
    const layout = camera();
    const { width, height, anchor, vertical, base, compact } = layout;
    const mapWidth = width / (base * zoom);
    const mapHeight = height / (base * zoom);
    const point = coordinateInMap(activeEvent?.coordinates) ? activeEvent.coordinates : center;
    const [centerX, centerY] = project(center);
    const [pointX, pointY] = project(point);
    const lead = compact ? .29 : .19;
    const attune = zoom > 1 ? .84 : lead;
    let x = centerX + (pointX - centerX) * attune - mapWidth * anchor;
    let y = centerY + (pointY - centerY) * attune - mapHeight * vertical;
    const left = compact ? .1 : .36;
    x = bound(x, pointX - mapWidth * .88, pointX - mapWidth * left);
    y = bound(y, pointY - mapHeight * .82, pointY - mapHeight * .14);
    return keepTerrainInView({ x, y, width: mapWidth, height: mapHeight });
  }

  function setFixedSize(label, scaleValue) {
    label.group.setAttribute("transform", `translate(${label.x} ${label.y}) scale(${scaleValue})`);
  }

  function draw(next) {
    frame = next;
    const layout = camera();
    if (!layout.width || !layout.height || !next.width || !next.height) return;
    map.setAttribute("viewBox", [next.x, next.y, next.width, next.height].join(" "));
    const size = next.width / layout.width;
    const activePoint = coordinateInMap(activeEvent?.coordinates) ? project(activeEvent.coordinates) : null;
    for (const label of [...riverNames, ...regions]) {
      setFixedSize(label, size);
      label.group.style.display = layout.compact && label.label === "Yamuna" ? "none" : "";
    }
    const labelAreas = [];
    for (const label of townLabels) {
      const distance = activePoint ? Math.hypot(label.x - activePoint[0], label.y - activePoint[1]) / size : Infinity;
      const x = (label.x - next.x) / size;
      const y = (label.y - next.y) / size;
      const right = x + 9 + label.label.length * (layout.compact ? 5.3 : 6);
      const overlaps = labelAreas.some(area => Math.abs(y - area.y) < 11 && x < area.right && right > area.x);
      const canShow = distance > 16
        && (label.priority === 1 || zoom > 1.36 || (!layout.compact && layout.width > 1200))
        && !overlaps;
      label.group.style.display = canShow ? "" : "none";
      if (canShow) labelAreas.push({ x, y, right });
      setFixedSize(label, size);
    }

    const occupied = [];
    for (const marker of markers) {
      const inFrame = marker.x > next.x + size * 9 && marker.x < next.x + next.width - size * 9
        && marker.y > next.y + size * 9 && marker.y < next.y + next.height - size * 9;
      const overlaps = occupied.some(other => Math.hypot(marker.x - other.x, marker.y - other.y) / size < 22);
      const visible = inFrame && (marker.active || !overlaps);
      marker.group.style.display = visible ? "" : "none";
      if (!visible) continue;
      occupied.push(marker);
      setFixedSize(marker, size);
      const nearRight = marker.x > next.x + next.width - size * 132;
      marker.text.setAttribute("x", nearRight ? "-14" : "14");
      marker.text.setAttribute("text-anchor", nearRight ? "end" : "start");
    }

    const kmPerPixel = size * 111.2;
    const candidates = [5, 10, 20, 25, 50, 100, 200, 500];
    const length = candidates.findLast(value => value / kmPerPixel <= 86) || 5;
    scaleLine.style.width = `${length / kmPerPixel}px`;
    scaleText.textContent = `≈ ${length} km`;
  }

  function fly(next, animate = true) {
    cancelAnimationFrame(animation);
    if (!frame || !animate || motion.matches || frame.width === 0 || frame.height === 0) {
      draw(next);
      return;
    }
    const from = frame;
    const start = performance.now();
    function step(time) {
      const progress = Math.min(1, (time - start) / 420);
      const amount = 1 - (1 - progress) ** 3;
      const current = {};
      for (const key of ["x", "y", "width", "height"]) current[key] = from[key] + (next[key] - from[key]) * amount;
      draw(current);
      if (progress < 1) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  }

  function paintHistorical(year) {
    historical = layers.history
      ? polities.filter(([, start, end]) => year >= start && year <= end)
      : [];
    const visible = historical.slice().sort((left, right) => (left[3] === "sikh") - (right[3] === "sikh"));
    politicalLayer.replaceChildren(...visible.map(record => {
      const [name, , , color, polygons] = record;
      if (!pathCache.has(polygons)) pathCache.set(polygons, segmentsToPath(polygons.flat(), true));
      return svgElement("path", { class: `atlas-polity atlas-polity--${color}`, d: pathCache.get(polygons), "data-polity": name });
    }));
  }

  function paintPins() {
    if (!activeEvent) {
      markers = [];
      pinLayer.replaceChildren();
      return;
    }
    const candidates = events.filter(item => item.id !== activeEvent.id && item.era === activeEvent.era
      && coordinateInMap(item.coordinates)).sort((left, right) =>
      Math.abs(left.year - activeEvent.year) - Math.abs(right.year - activeEvent.year));
    if (coordinateInMap(activeEvent.coordinates)) candidates.unshift(activeEvent);
    const focused = document.activeElement?.getAttribute("data-event");
    markers = candidates.map(item => makeMarker(item, item.id === activeEvent.id, onSelect));
    pinLayer.replaceChildren(...markers.slice().reverse().map(marker => marker.group));
    if (focused) markers.find(marker => marker.event.id === focused)?.group.focus({ preventScroll: true });
  }

  function update({ event, events: nextEvents = events, layers: overrides = layers } = {}) {
    const eventChanged = (event?.id ?? null) !== (activeEvent?.id ?? null);
    const dataChanged = eventChanged || nextEvents.length !== events.length
      || nextEvents.some((item, index) => item !== events[index]);
    activeEvent = event ?? null;
    events = nextEvents;
    layers = { ...mapDefaults, ...overrides };
    activeIsDistant = Boolean(activeEvent?.coordinates && !coordinateInMap(activeEvent.coordinates));
    locator.update(activeEvent, activeIsDistant);
    if (dataChanged) paintPins();
    paintHistorical(activeEvent?.year);
    const borderVisible = Boolean(layers.borders && activeEvent?.year >= modernBoundaryStart);
    riverLayer.style.display = layers.rivers ? "" : "none";
    placeLayer.style.display = layers.places ? "" : "none";
    boundaryLayer.style.display = borderVisible ? "" : "none";
    status.replaceChildren();
    if (activeIsDistant) {
      const distant = document.createElement("span");
      distant.className = "atlas-map-distant";
      distant.textContent = `${eventLocation(activeEvent)} lies outside this regional map`;
      status.append(distant);
    }
    if (historical.length) {
      const historicalLabel = document.createElement("span");
      historicalLabel.className = "atlas-map-polities";
      const names = [...new Set(historical.map(record => record[0]))];
      historicalLabel.textContent = `Approximate extents · ${names.join(" · ")}`;
      status.append(historicalLabel);
    }
    if (borderVisible) {
      const boundaryLabel = document.createElement("span");
      boundaryLabel.textContent = "Present-day India–Pakistan boundary · generalized";
      status.append(boundaryLabel);
    } else if (layers.borders) {
      const boundaryLabel = document.createElement("span");
      boundaryLabel.textContent = "Present-day boundary available from 1947";
      status.append(boundaryLabel);
    }
    if (eventChanged || !frame) fly(defaultFrame());
    else draw(frame);
  }

  function applyZoom(value, clientX, clientY) {
    const previous = zoom;
    zoom = bound(value, 1, maximumZoom);
    if (!frame || previous === zoom) return;
    if (clientX === undefined || zoom === 1) {
      fly(defaultFrame());
      return;
    }
    cancelAnimationFrame(animation);
    const box = host.getBoundingClientRect();
    const fractionX = (clientX - box.left) / box.width;
    const fractionY = (clientY - box.top) / box.height;
    const { width, height } = defaultFrame();
    fly(keepTerrainInView({
      width,
      height,
      x: frame.x + fractionX * (frame.width - width),
      y: frame.y + fractionY * (frame.height - height),
    }), false);
  }

  map.addEventListener("wheel", event => {
    if (!map.contains(document.activeElement) && !event.ctrlKey && camera().compact) return;
    event.preventDefault();
    applyZoom(zoom * Math.exp(-event.deltaY * .0014), event.clientX, event.clientY);
  }, { passive: false });

  map.addEventListener("keydown", event => {
    if (event.target !== map || !frame) return;
    const directions = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    if (Object.hasOwn(directions, event.key)) {
      const [x, y] = directions[event.key];
      fly(keepTerrainInView({
        ...frame,
        x: frame.x + x * frame.width * .11,
        y: frame.y + y * frame.height * .11,
      }));
    } else if (event.key === "+" || event.key === "=") {
      applyZoom(zoom * 1.35);
    } else if (event.key === "-") {
      applyZoom(zoom / 1.35);
    } else if (event.key === "Home") {
      zoom = 1;
      fly(defaultFrame());
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  });

  map.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !frame) return;
    const onPin = Boolean(event.target.closest(".atlas-pin"));
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { distance: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom };
      pointer = null;
      for (const id of pointers.keys()) map.setPointerCapture(id);
      return;
    }
    if (pointers.size > 2) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, onPin, dragged: false, at: frame };
    if (!onPin) map.setPointerCapture(event.pointerId);
  });

  map.addEventListener("pointermove", event => {
    if (pointers.has(event.pointerId)) pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch.distance > 0) applyZoom(pinch.zoom * distance / pinch.distance, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      preventClick = true;
      return;
    }
    if (pointer?.id !== event.pointerId || pointer.onPin) return;
    const deltaX = event.clientX - pointer.x;
    const deltaY = event.clientY - pointer.y;
    if (!pointer.dragged && Math.hypot(deltaX, deltaY) < 4) return;
    pointer.dragged = true;
    map.classList.add("atlas-map-svg--panning");
    cancelAnimationFrame(animation);
    const pixels = camera().width;
    if (!pixels) return;
    const distance = pointer.at.width / pixels;
    fly(keepTerrainInView({
      ...pointer.at,
      x: pointer.at.x - deltaX * distance,
      y: pointer.at.y - deltaY * distance,
    }), false);
  });

  function finishPointer(event) {
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointer?.id === event.pointerId) {
      preventClick = preventClick || pointer.dragged;
      pointer = null;
    }
    map.classList.remove("atlas-map-svg--panning");
    if (!pointers.size) setTimeout(() => { preventClick = false; }, 0);
  }

  map.addEventListener("pointerup", finishPointer);
  map.addEventListener("pointercancel", finishPointer);
  map.addEventListener("lostpointercapture", finishPointer);
  map.addEventListener("click", event => {
    if (preventClick) event.stopPropagation();
  }, true);

  const resize = new ResizeObserver(() => fly(defaultFrame(), false));
  resize.observe(host);
  fly(defaultFrame(), false);

  return {
    update,
    zoomIn: () => applyZoom(zoom * 1.35),
    zoomOut: () => applyZoom(zoom / 1.35),
    reset() {
      zoom = 1;
      fly(defaultFrame());
    },
    getContext() {
      return {
        polities: [...new Set(historical.map(record => record[0]))],
        offMap: activeIsDistant,
        borderVisible: Boolean(layers.borders && activeEvent?.year >= modernBoundaryStart),
      };
    },
  };
}
