import { mapPlates, mapSnapshots } from './data/map-library.mjs';

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = `map-library-${className}`;
  if (text) item.textContent = text;
  return item;
}

function button(className, text, action) {
  const control = node('button', className, text);
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

function list(className) {
  const items = node('ul', className);
  items.setAttribute('role', 'list');
  return items;
}

function image(art, className, { thumbnail = false } = {}) {
  const picture = node('img', className);
  picture.alt = thumbnail ? '' : art.alt;
  picture.decoding = 'async';
  if (thumbnail) picture.loading = 'lazy';
  picture.src = art.src;
  return picture;
}

function sourceLink(url, text) {
  const link = node('a', null, text);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function labels(title, label) {
  return [node('span', 'kicker', label), node('span', 'card-title', title)];
}

function section(title, description, content) {
  const group = node('section', 'section');
  group.append(node('h2', null, title), node('p', 'intro', description), content);
  return group;
}

export function createMapLibrary(container, { artworkFor, onLocate }) {
  const library = document.createElement('div');
  library.className = 'map-library';
  const index = node('div', 'index');
  const plates = list('grid');
  const snapshots = list('snapshots');

  function reset() {
    if (library.firstElementChild !== index) library.replaceChildren(index);
  }

  function inspect(plate, art, opener) {
    const detail = node('article', 'detail');
    const title = node('h2', null, plate.title);
    title.tabIndex = -1;
    const back = button('back', 'Back to maps', () => {
      reset();
      opener.focus();
    });
    const actions = node('div', 'actions');
    actions.append(button('locate', 'Show on globe', () => onLocate(plate.eventId)));
    const source = plate.source?.url ?? art?.source;
    if (source) actions.append(sourceLink(source, art?.src ? 'View original source' : 'View source image'));
    const explanation = node('p', 'detail-copy', plate.note);
    detail.append(back, node('p', 'kicker', plate.label), title, explanation, actions);
    if (art?.src) {
      const figure = node('figure', 'figure');
      const caption = node('figcaption', null, art.credit);
      if (art.licenseUrl) caption.append(' ', sourceLink(art.licenseUrl, 'Rights information'));
      const plateImage = image(art);
      plateImage.addEventListener('error', () => plateImage.remove(), { once: true });
      figure.append(plateImage, caption);
      detail.append(figure);
    }
    library.replaceChildren(detail);
    title.focus();
  }

  for (const plate of mapPlates) {
    const art = plate.source ? null : artworkFor(plate.eventId, { variant: plate.variant });
    const item = node('li', 'card');
    const control = button('plate', null, () => inspect(plate, art, control));
    const copy = node('span', 'card-copy');
    copy.append(...labels(plate.title, plate.label));
    if (art?.src) control.append(image(art, 'thumbnail', { thumbnail: true }));
    control.append(copy);
    item.append(control);
    plates.append(item);
  }

  for (const snapshot of mapSnapshots) {
    const item = node('li');
    const control = button('snapshot', null, () => onLocate(snapshot.eventId, { snapshot: true }));
    control.append(...labels(snapshot.title, snapshot.date), node('span', 'snapshot-note', snapshot.note));
    item.append(control);
    snapshots.append(item);
  }

  index.append(
    section('From the archives', 'Examine period maps and later reconstructions. Each plate explains when it was made and what it shows.', plates),
    section('Explore on the globe', 'Jump to a dated map. Terrain and rivers show present-day geography. The territory key explains the evidence behind each shaded area or marker.', snapshots),
  );
  container.replaceChildren(library);
  reset();
  return { reset };
}
