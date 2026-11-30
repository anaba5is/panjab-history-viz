const spelling = new Map([['punjab', 'panjab'], ['gandhara', 'gandara']]);
const numeric = /^\p{Number}+$/u;

function words(value) {
  const normalized = value.normalize('NFD')
    .replace(/(\p{Script=Latin})\p{Mark}+/gu, '$1')
    .toLowerCase()
    .replace(/\b(?:b\.c\.?e?|a\.d|c\.e)\b/g, era => era.replaceAll('.', ''))
    .replace(/(?<=\d),(?=\d)/g, '')
    .replace(/[’']/g, '');
  return (normalized.match(/\p{Letter}[\p{Letter}\p{Mark}]*|\p{Number}+/gu) ?? [])
    .map(word => spelling.get(word) ?? word);
}

function queryWords(query) {
  const tokens = words(query);
  return [...new Set(tokens.map((word, index) => {
    if (numeric.test(tokens[index - 1]) || numeric.test(tokens[index + 1])) {
      if (word === 'bc') return 'bce';
      if (word === 'ad') return 'ce';
    }
    return word;
  }))];
}

function termScore(record, term, dateOnly) {
  if (term === 'bce' || term === 'ce') return term === record.calendar ? 0 : -1;
  if (numeric.test(term)) {
    if (term === record.year) return 10;
    if (record.date.includes(term)) return 8;
    return !dateOnly && record.context.includes(term) ? 1 : -1;
  }
  const includesTerm = word => word.includes(term);
  if (record.title.some(includesTerm)) return 6;
  if (record.place.some(includesTerm)) return 4;
  if (record.date.some(includesTerm)) return 3;
  if (record.context.some(includesTerm)) return 1;
  return -1;
}

export function createEventSearch(history, eras, isSikhEvent) {
  const titles = new Map(eras.map(era => [era.id, era.title]));
  const records = history.map(event => ({
    event,
    onTrail: isSikhEvent(event),
    calendar: event.year < 0 ? 'bce' : 'ce',
    year: String(Math.abs(event.year)),
    date: words(event.date),
    title: words(event.title),
    place: words(event.place),
    context: words([event.summary, ...event.body, titles.get(event.era)].join(' ')),
  }));

  return function find({ query = '', era, category, trail = false } = {}) {
    const terms = queryWords(query);
    const dateOnly = terms.every(term => term === 'bce' || term === 'ce' || numeric.test(term));
    const matches = [];
    for (const record of records) {
      const { event, onTrail } = record;
      if ((trail && !onTrail) || (era && event.era !== era) || (category && event.category !== category)) continue;
      const scores = terms.map(term => termScore(record, term, dateOnly));
      if (scores.some(score => score < 0)) continue;
      matches.push({ event, score: scores.reduce((sum, score) => sum + score, 0) });
    }
    if (terms.length) matches.sort((first, second) => second.score - first.score);
    return matches.map(({ event }) => event);
  };
}

export function createEventIndex(dialog, { eras, history, isSikhEvent, imageFor, onSelect, onTrailChange }) {
  const search = dialog.querySelector('#search');
  const eraFilter = dialog.querySelector('#index-era');
  const categoryFilter = dialog.querySelector('#category');
  const trailFilter = dialog.querySelector('#index-trail');
  const followTrail = dialog.querySelector('#index-follow-trail');
  const clear = dialog.querySelector('#index-clear');
  const count = dialog.querySelector('#result-count');
  const list = dialog.querySelector('#index-list');
  let find;
  let trail = false;
  let followingTrail = false;
  let opener;
  let matches = [];

  for (const era of eras) eraFilter.add(new Option(era.title, era.id));

  function render() {
    find ??= createEventSearch(history, eras, isSikhEvent);
    matches = find({ query: search.value, era: eraFilter.value, category: categoryFilter.value, trail });
    trailFilter.setAttribute('aria-pressed', String(trail));
    followTrail.hidden = !trail && !followingTrail;
    followTrail.textContent = followingTrail ? 'Show full timeline' : 'Follow Sikh trail';
    clear.hidden = Boolean(matches.length && !search.value && !eraFilter.value && !categoryFilter.value);
    count.textContent = matches.length ? `${matches.length} ${matches.length === 1 ? 'event' : 'events'}` : 'No matching events';
    const entries = matches.map((event, index) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.className = 'index-event';
      button.type = 'button';
      button.value = String(index);
      const date = document.createElement('time');
      const details = document.createElement('span');
      const title = document.createElement('strong');
      const place = document.createElement('small');
      date.textContent = event.date;
      title.textContent = event.title;
      place.textContent = event.place;
      details.append(title, place);
      button.append(date, details);
      const image = imageFor(event);
      if (image) {
        image.alt = '';
        button.append(image);
      }
      item.append(button);
      return item;
    });
    list.replaceChildren(...entries);
    list.scrollTop = 0;
  }

  function reset(trailDefault, era = '') {
    search.value = '';
    eraFilter.value = era;
    categoryFilter.value = '';
    trail = trailDefault;
    render();
  }

  search.addEventListener('input', render);
  eraFilter.addEventListener('change', render);
  categoryFilter.addEventListener('change', render);
  trailFilter.addEventListener('click', () => {
    trail = !trail;
    render();
  });
  followTrail.addEventListener('click', () => {
    const target = opener;
    opener = undefined;
    dialog.close();
    onTrailChange(!followingTrail);
    target?.focus({ preventScroll: true });
  });
  clear.addEventListener('click', () => {
    reset(false);
    search.focus();
  });
  search.addEventListener('keydown', event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey
        || (event.key !== 'ArrowDown' && event.key !== 'Enter')) return;
    const button = list.firstElementChild?.firstElementChild;
    if (!button) return;
    event.preventDefault();
    if (event.key === 'Enter' && matches.length === 1) button.click();
    else button.focus();
  });
  list.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const item = event.target.closest('.index-event')?.parentElement;
    if (!item) return;
    const neighbors = {
      ArrowUp: item.previousElementSibling,
      ArrowDown: item.nextElementSibling,
      Home: list.firstElementChild,
      End: list.lastElementChild,
    };
    if (!Object.hasOwn(neighbors, event.key)) return;
    event.preventDefault();
    const target = neighbors[event.key]?.firstElementChild;
    if (target) target.focus();
    else if (event.key === 'ArrowUp') search.focus();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('.index-event');
    if (!button) return;
    const selected = matches[Number(button.value)];
    const target = opener;
    opener = undefined;
    dialog.close();
    onSelect(selected, target);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    opener?.focus({ preventScroll: true });
    opener = undefined;
  });

  return {
    close() {
      opener = undefined;
      dialog.close();
    },
    open(trigger, following, era, filterTrail = following) {
      opener = trigger;
      followingTrail = following;
      reset(filterTrail, era);
      dialog.showModal();
    },
  };
}
