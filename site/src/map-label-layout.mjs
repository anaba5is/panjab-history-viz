export const mapLabelBudget = zoom => zoom < 5 ? 12 : 18;

export function labelKey(name) {
  return name.normalize('NFKD')
    .replace(/\p{M}|['’]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();
}

export function labelIdentity(name, kind) {
  return (kind === 'river' ? 'river:' : 'place:') + labelKey(name);
}

const inset = 5;
const dotRadius = 4;

function intersects(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function fits(box, width, height, occupied) {
  return box.left >= inset && box.right <= width - inset && box.top >= inset && box.bottom <= height - inset
    && occupied.every(other => !intersects(box, other));
}

function centeredBox(x, y, width, height) {
  return { left: x - width / 2, top: y - height / 2, right: x + width / 2, bottom: y + height / 2 };
}

export function placeMapLabels(candidates, { width, height, exclusions, budget, categoryLimits = {} }) {
  const occupied = [...exclusions];
  const names = new Set();
  const placed = [];
  const counts = {};
  let captions = 0;
  for (const item of candidates) {
    const { name, kind, pinned, active } = item;
    let { x, y } = item;
    const identity = labelIdentity(name, kind);
    if (!name || names.has(identity) || captions >= budget) continue;
    if ((counts[kind] ?? 0) >= (categoryLimits[kind] ?? Infinity)) continue;
    const room = box => fits(box, width, height, occupied);
    let caption;
    let dot;
    if (item.placeArea) {
      const position = item.placeArea(room);
      if (position) {
        caption = position.box;
        dot = position.dot;
        x = position.anchor?.x ?? position.x;
        y = position.anchor?.y ?? position.y;
      }
    } else {
      const radius = kind === 'active' ? 6 : dotRadius;
      dot = pinned ? centeredBox(x, y, 2 * radius, 2 * radius) : null;
      if (dot && !room(dot)) continue;
      const w = item.width + 4;
      const h = item.height + 3;
      const side = item.side === 'left' ? -1 : 1;
      const offsets = pinned
        ? [[side * (w / 2 + 9), 0], [-side * (w / 2 + 9), 0], [0, -h / 2 - 8], [0, h / 2 + 8]]
        : [[0, 0], [0, 18], [0, -18], [22, 0], [-22, 0], [0, 34], [0, -34]];
      for (const [dx, dy] of offsets) {
        const box = centeredBox(x + dx, y + dy, w, h);
        if (room(box) && (!item.acceptBox || item.acceptBox(box))) {
          caption = box;
          break;
        }
      }
    }
    if (!caption && !active) continue;
    if (dot) occupied.push(dot);
    if (caption) {
      occupied.push(caption);
      names.add(identity);
      captions++;
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
    placed.push({ ...item, x, y, caption, dot });
  }
  return placed;
}
