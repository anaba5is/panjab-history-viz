const tabs = new Map([
  ['chapters', 'Chapters'],
  ['journeys', 'Journeys'],
  ['maps', 'Maps'],
]);

function node(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function action(label, command, value, className) {
  const button = node('button', className, label);
  button.type = 'button';
  button.dataset.guideAction = command;
  if (value !== undefined) button.value = value;
  return button;
}

function guideImage(art, { alt = art.alt ?? '', mobileCrop = false } = {}) {
  const image = node('img');
  image.src = art.src;
  image.alt = alt;
  image.decoding = 'async';
  image.style.setProperty('--guide-image-focus', art.position ?? 'center');
  if (mobileCrop) image.style.setProperty('--guide-image-mobile-focus', art.mobilePosition ?? art.position ?? 'center');
  return image;
}

function guideFigure(art, className, credit = art.credit) {
  const figure = node('figure', `guide-figure ${className}`);
  const image = guideImage(art, { mobileCrop: true });
  figure.append(image);
  image.addEventListener('error', () => { figure.hidden = true; }, { once: true });
  if (credit) {
    const caption = node('figcaption', '', credit);
    const url = art.source?.url ?? art.source ?? art.url;
    if (url) {
      const link = node('a', '', credit);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      if (credit !== art.credit) link.title = art.credit;
      caption.replaceChildren(link);
    }
    if (art.licenseUrl) {
      const rights = node('a', '', 'Rights information');
      rights.href = art.licenseUrl;
      rights.target = '_blank';
      rights.rel = 'noopener noreferrer';
      caption.append(' ', rights);
    }
    figure.append(caption);
  }
  return figure;
}

export function createHistoryGuide(dialog, {
  eras, history, chapters, journeys, artworkFor, onLocate, onRead, onFollow, onBrowseEra,
  createMapLibrary, onRouteChange, onDismiss,
}) {
  const byEra = new Map(eras.map(era => [era.id, era]));
  const byEvent = new Map(history.map(event => [event.id, event]));
  const collections = {
    chapters: new Map(chapters.map(chapter => [chapter.id, chapter])),
    journeys: new Map(journeys.map(journey => [journey.id, journey])),
  };
  const sideView = matchMedia('(min-width: 960px)');
  let route = { tab: 'chapters' };
  let opener;

  dialog.classList.add('history-guide');
  const masthead = node('header', 'guide-masthead');
  const label = node('p', 'guide-label', 'History guide');
  label.id = 'history-guide-title';
  dialog.setAttribute('aria-labelledby', label.id);
  const nav = node('nav', 'guide-navigation');
  nav.setAttribute('aria-label', 'History guide sections');
  const tabButtons = new Map([...tabs].map(([id, name]) => [id, action(name, 'tab', id)]));
  nav.append(...tabButtons.values());
  const closeButton = action('×', 'close', undefined, 'guide-close');
  closeButton.setAttribute('aria-label', 'Close history guide');
  masthead.append(label, nav, closeButton);
  const scroll = node('div', 'guide-scroll');
  const content = node('div', 'guide-content');
  scroll.append(content);
  dialog.replaceChildren(masthead, scroll);

  function normalize(requested) {
    const tab = tabs.has(requested?.tab) ? requested.tab : 'chapters';
    return collections[tab]?.has(requested?.id) ? { tab, id: requested.id } : { tab };
  }

  function collectionSpan(item) {
    if (route.tab === 'chapters') return byEra.get(item.id)?.span;
    if (item.span) return item.span;
    const dates = item.stops.map(id => byEvent.get(id)?.date).filter(Boolean);
    return dates.length > 1 ? `${dates[0]} to ${dates.at(-1)}` : dates[0];
  }

  function collectionArt(item) {
    const stops = item.cover ? [item.cover, ...item.stops] : item.stops;
    for (const id of stops) {
      const art = artworkFor(id);
      if (art?.src) return art;
    }
    return undefined;
  }

  function renderIntroduction() {
    const chaptersPage = route.tab === 'chapters';
    const intro = node('header', `guide-introduction${chaptersPage ? ' guide-introduction-featured' : ''}`);
    const copy = node('div', 'guide-introduction-copy');
    copy.append(
      node('h2', 'guide-display', chaptersPage ? 'A history of Panjab' : 'Journeys across Panjab'),
      node('p', 'guide-deck', chaptersPage
        ? 'From Indus cities to the present, follow the people and places of Panjab across both sides of today’s border.'
        : 'Cross eras on the globe through the places connected by water, faith, power and migration.'),
    );
    intro.append(copy);
    if (chaptersPage) {
      const art = artworkFor('canal-colonies');
      if (art?.src) intro.append(guideFigure(art, 'guide-frontispiece', 'Imperial Gazetteer of India, 1909'));
    }
    return intro;
  }

  function renderCollection() {
    const list = node('ul', `guide-collection guide-collection-${route.tab}`);
    list.setAttribute('aria-label', tabs.get(route.tab));
    list.setAttribute('role', 'list');
    for (const item of collections[route.tab].values()) {
      const card = node('li', 'guide-card');
      const button = action('', 'detail', item.id, 'guide-card-link');
      const art = collectionArt(item);
      if (art) {
        const image = guideImage(art, { alt: '' });
        const thumbnail = node('span', 'guide-card-image');
        thumbnail.append(image);
        image.addEventListener('error', () => thumbnail.remove(), { once: true });
        button.append(thumbnail);
      }
      const copy = node('span', 'guide-card-copy');
      const title = node('strong', 'guide-card-title', item.title);
      const span = node('span', 'guide-kicker', collectionSpan(item));
      const description = node('span', 'guide-card-intro', item.intro);
      const prefix = `guide-${route.tab}-${item.id}`;
      title.id = `${prefix}-title`;
      span.id = `${prefix}-dates`;
      description.id = `${prefix}-description`;
      button.setAttribute('aria-labelledby', title.id);
      button.setAttribute('aria-describedby', `${span.id} ${description.id}`);
      copy.append(span, title, description);
      button.append(copy);
      card.append(button);
      list.append(card);
    }
    content.append(renderIntroduction(), list);
  }

  function renderStops(item) {
    const section = node('section', 'guide-stops');
    const heading = node('h3', '', 'Stops on the map');
    heading.id = 'history-guide-stops';
    section.setAttribute('aria-labelledby', heading.id);
    const list = node('ol', 'guide-stops-list');
    list.setAttribute('role', 'list');
    for (const id of item.stops) {
      const event = byEvent.get(id);
      if (!event) continue;
      const row = node('li', 'guide-stop');
      const date = node('span', 'guide-stop-date', event.date);
      const info = node('div', 'guide-stop-info');
      info.append(node('h4', '', event.title), node('p', '', event.place));
      const caption = item.captions?.[id];
      if (caption) info.append(node('p', 'guide-stop-caption', caption));
      const controls = node('div', 'guide-stop-actions');
      const read = action('Read', 'read', id, 'guide-text-action');
      read.setAttribute('aria-label', `Read ${event.title}`);
      const locate = action('On the map', 'locate', id, 'guide-text-action');
      locate.setAttribute('aria-label', `Show ${event.title} on the map`);
      controls.append(read, locate);
      row.append(date, info, controls);
      list.append(row);
    }
    section.append(heading, list);
    return section;
  }

  function renderDetail(item) {
    const article = node('article', 'guide-article');
    const intro = node('div', 'guide-article-introduction');
    const copy = node('div', 'guide-article-copy');
    const title = node('h2', 'guide-display', item.title);
    const back = action(`All ${tabs.get(route.tab).toLowerCase()}`, 'back', item.id, 'guide-back');
    copy.append(back, node('p', 'guide-kicker', collectionSpan(item)), title, node('p', 'guide-deck', item.intro));
    const controls = node('div', 'guide-article-actions');
    controls.append(action('Follow on the map', 'follow', undefined, 'guide-primary-action'));
    if (route.tab === 'chapters') {
      controls.append(action('Browse this era', 'era', item.id, 'guide-text-action'));
    }
    copy.append(controls);
    intro.append(copy);
    const art = collectionArt(item);
    if (art) intro.append(guideFigure(art, 'guide-article-figure'));
    const reading = node('div', 'guide-article-reading');
    for (const paragraph of item.paragraphs) reading.append(node('p', '', paragraph));
    article.append(intro, reading, renderStops(item));
    content.append(article);
  }

  function closeThen(callback, ...args) {
    opener = undefined;
    dialog.close();
    callback(...args);
  }

  function locate(...args) {
    if (dialog.dataset.presentation === 'side') onLocate(...args);
    else closeThen(onLocate, ...args);
  }

  function render() {
    content.replaceChildren();
    for (const [tab, button] of tabButtons) {
      if (tab === route.tab) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    if (route.tab === 'maps') {
      createMapLibrary(content, { artworkFor, onLocate: locate });
    }
    else if (route.id) renderDetail(collections[route.tab].get(route.id));
    else renderCollection();
    scroll.scrollTop = 0;
  }

  function focusPage() {
    const heading = content.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    } else tabButtons.get(route.tab).focus({ preventScroll: true });
  }

  function show() {
    dialog.dataset.presentation = sideView.matches ? 'side' : 'modal';
    if (sideView.matches) dialog.show();
    else dialog.showModal();
  }

  function syncPresentation() {
    const presentation = sideView.matches ? 'side' : 'modal';
    if (!dialog.open || dialog.dataset.presentation === presentation) return;
    const focused = document.activeElement;
    const previousScroll = scroll.scrollTop;
    dialog.close();
    show();
    if (dialog.contains(focused)) focused.focus({ preventScroll: true });
    else if (presentation === 'modal') focusPage();
    else focused?.focus({ preventScroll: true });
    scroll.scrollTop = previousScroll;
  }

  function navigate(requested, { returnTo, focusTarget } = {}) {
    route = normalize(requested);
    render();
    const previousCard = returnTo && content.querySelector(`.guide-card-link[value="${CSS.escape(returnTo)}"]`);
    if (previousCard) previousCard.focus();
    else if (focusTarget) focusTarget.focus({ preventScroll: true });
    else focusPage();
    onRouteChange?.({ ...route });
  }

  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-guide-action]');
    if (!button || !dialog.contains(button)) return;
    const { guideAction } = button.dataset;
    switch (guideAction) {
      case 'close': onDismiss(); break;
      case 'tab': navigate({ tab: button.value }, { focusTarget: event.detail === 0 ? button : undefined }); break;
      case 'back': navigate({ tab: route.tab }, { returnTo: button.value }); break;
      case 'detail': navigate({ tab: route.tab, id: button.value }); break;
      case 'read': closeThen(onRead, button.value, opener, {
        route: { ...route }, scrollTop: scroll.scrollTop, stopId: button.value,
      }); break;
      case 'locate': locate(button.value); break;
      case 'era': closeThen(onBrowseEra, button.value, opener); break;
      case 'follow': {
        const { id, title, stops, captions } = collections[route.tab].get(route.id);
        closeThen(onFollow, { type: route.tab === 'chapters' ? 'chapter' : 'journey', id, title, stops, captions });
        break;
      }
    }
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = undefined;
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || dialog.dataset.presentation !== 'side') return;
    event.preventDefault();
    onDismiss();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    onDismiss();
  });
  sideView.addEventListener('change', syncPresentation);

  return {
    open(requested, trigger = document.activeElement, restore) {
      if (!dialog.open) opener = trigger === document.body ? undefined : trigger;
      const next = normalize(requested);
      const preserveContent = restore && route.tab === next.tab && route.id === next.id;
      route = next;
      if (!preserveContent) render();
      if (!dialog.open) show();
      const stop = restore && content.querySelector(`[data-guide-action="read"][value="${CSS.escape(restore.stopId)}"]`);
      if (stop) {
        scroll.scrollTop = restore.scrollTop;
        stop.scrollIntoView({ block: 'nearest' });
        stop.focus({ preventScroll: true });
      } else focusPage();
    },
    close({ restoreFocus = false } = {}) {
      if (!restoreFocus) opener = undefined;
      dialog.close();
    },
    getRoute() { return { ...route }; },
  };
}
