const regionalPowers = new Set([
  'achaemenid-empire',
  'british-east-india-company',
  'british-raj',
  'durrani-empire',
  'ghaznavid-empire',
  'india',
  'khalsa-under-banda-singh-bahadur',
  'kushan-empire',
  'maurya-empire',
  'mughal-empire',
  'pakistan',
  'sikh-confederacy',
  'sikh-empire',
]);

const regionalProvinces = new Set(['punjab-india', 'punjab-pakistan', 'punjab-province', 'west-punjab']);
const shortNames = new Map([
  ['british-east-india-company', ['East India Company']],
  ['kashmir-disputed', ['Kashmir', 'Modern dispute outline']],
  ['north-west-frontier', ['North-West Frontier', 'Province']],
  ['north-west-frontier-modern', ['North-West Frontier', 'Province']],
  ['union-of-soviet-socialist-republics', ['Soviet Union']],
]);

const formats = {
  power: { size: 16, weight: 500, tracking: .32, family: 'Newsreader, Georgia, serif' },
  area: { size: 13.5, weight: 500, tracking: .25, family: 'Newsreader, Georgia, serif' },
  province: { size: 11.8, weight: 600, tracking: .13, family: '"Public Sans", sans-serif' },
  point: { size: 11, weight: 500, tracking: 0, family: '"Public Sans", sans-serif' },
  qualifier: { size: 10.4, weight: 500, tracking: .13, family: '"Public Sans", sans-serif' },
};

export function territoryCaption({ id, name, kind, polygons }) {
  const power = regionalPowers.has(id) || id.startsWith('delhi-sultanate-');
  const province = kind === 'province' || kind === 'disputed';
  const point = polygons.length === 0;
  const format = point ? 'point' : power ? 'power' : province ? 'province' : 'area';
  const priority = point ? kind === 'site' ? 3 : kind === 'misl' ? 5 : 4
    : regionalProvinces.has(id) ? 0 : power || kind === 'disputed' ? 1 : 2;
  const [title, qualifier = ''] = shortNames.get(id)
    ?? (id === 'patiala-state' && name === 'Patiala and Nabha states' ? ['Patiala & Nabha'] : name.split(' · ', 2));
  return { title, qualifier, format, priority, point };
}

export function measureTerritoryCaption(context, caption, compact) {
  const primary = formats[caption.format];
  const size = compact && caption.format === 'power' ? 14 : primary.size;
  function width(value, format, size) {
    context.font = `${format.weight} ${size}px ${format.family}`;
    return context.measureText(value).width + Math.max(0, value.length - 1) * format.tracking;
  }
  const qualifierSize = formats.qualifier.size;
  const mainWidth = width(caption.title, primary, size);
  const secondaryWidth = caption.qualifier ? width(caption.qualifier, formats.qualifier, qualifierSize) : 0;
  return {
    size, tracking: primary.tracking, qualifierSize,
    width: Math.ceil(Math.max(mainWidth, secondaryWidth)) + 6,
    height: Math.ceil(size + (caption.qualifier ? qualifierSize + 3 : 0)) + 5,
  };
}

export function visibleTerritoryBounds(bounds, view) {
  return bounds.map(box => ({
    left: Math.max(box.left, view.labelLeft),
    right: Math.min(box.right, view.width - 8),
    top: Math.max(box.top, 9),
    bottom: Math.min(box.bottom, view.labelBottom),
  })).filter(box => box.left < box.right && box.top < box.bottom);
}

function captionBox(x, y, metrics, align = 'middle') {
  const left = x - (align === 'middle' ? metrics.width / 2 : align === 'end' ? metrics.width : 0);
  const top = y - metrics.height / 2;
  return { left, right: left + metrics.width, top, bottom: top + metrics.height };
}

function areaLabelFits(box, contains) {
  // Test the middle and edges as well as the corners for concave areas.
  for (const x of [box.left, (box.left + box.right) / 2, box.right]) {
    for (const y of [box.top, (box.top + box.bottom) / 2, box.bottom]) {
      if (!contains(x, y)) return false;
    }
  }
  return true;
}

function* areaCandidates(anchor, bounds, { width, height }) {
  if (anchor?.visible) yield anchor;
  const candidates = [];
  for (const box of bounds) {
    const horizontalRoom = box.right - box.left - width;
    const verticalRoom = box.bottom - box.top - height;
    if (horizontalRoom < 0 || verticalRoom < 0) continue;
    for (const dx of [.5, .25, .75, .08, .92]) {
      for (const dy of [.5, .28, .72, .1, .9]) {
        const x = box.left + width / 2 + horizontalRoom * dx;
        const y = box.top + height / 2 + verticalRoom * dy;
        const distance = anchor ? Math.hypot(x - anchor.x, y - anchor.y) : 0;
        candidates.push({ x, y, distance });
      }
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  yield* candidates;
}

export function positionAreaCaption(anchor, bounds, metrics, room, contains) {
  for (const { x, y } of areaCandidates(anchor, bounds, metrics)) {
    const box = captionBox(x, y, metrics);
    if (room(box) && areaLabelFits(box, contains)) return { x, y, align: 'middle', box };
  }
}

export function positionPointCaption(anchor, metrics, room, showName = true, callout = false) {
  const dot = { left: anchor.x - 4, right: anchor.x + 4, top: anchor.y - 4, bottom: anchor.y + 4 };
  if (!room(dot)) return;
  const position = { x: anchor.x, y: anchor.y, dot, anchor };
  if (!showName) return position;
  const gap = metrics.height / 2 + 8;
  const offsets = [[11, 0, 'start'], [-11, 0, 'end'], [0, -gap, 'middle'], [0, gap, 'middle']];
  if (callout) offsets.push(
    [22, -13, 'start'], [22, 13, 'start'], [-22, -13, 'end'], [-22, 13, 'end'],
    [0, -gap - 13, 'middle'], [0, gap + 13, 'middle'],
  );
  for (const [dx, dy, align] of offsets) {
    const x = anchor.x + dx;
    const y = anchor.y + dy;
    const box = captionBox(x, y, metrics, align);
    if (room(box)) return { ...position, x, y, align, box };
  }
  return position;
}

export function positionAreaCallout(anchor, bounds, metrics, room, contains) {
  for (const candidate of areaCandidates(anchor, bounds, { width: 5, height: 5 })) {
    if (!contains(candidate.x, candidate.y)) continue;
    const position = positionPointCaption(candidate, metrics, room, true, true);
    if (position?.box) return position;
  }
}
