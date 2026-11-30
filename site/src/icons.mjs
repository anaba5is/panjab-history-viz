const paths = {
  book: '<path d="M11 5.8v13m0-13c-2.5-2-5.3-2.5-8-1.5v12.2c2.7-1 5.5-.5 8 1.5 2.5-2 5.3-2.5 8-1.5V4.3c-2.7-1-5.5-.5-8 1.5Z"/>',
  trail: '<circle cx="5" cy="16.5" r="2"/><circle cx="16.5" cy="5.5" r="2"/><path d="M7 16.5h7a3 3 0 0 0 0-6h-4a2.5 2.5 0 0 1 0-5h4.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  list: '<path d="M8 6h10M8 11h10M8 16h10M4 6h.01M4 11h.01M4 16h.01"/>',
  globe: '<circle cx="11" cy="11" r="7.5"/><ellipse cx="11" cy="11" rx="3.6" ry="7.5"/><path d="M4 11h14"/>',
  flag: '<path d="M5.5 19V4.5m0 .5c4-3 7 2 11-1v9c-4 3-7-2-11 1"/>',
  info: '<circle cx="11" cy="11" r="7.5"/><path d="M11 10v4.5m0-7h.01"/>',
  layers: '<path d="M2.75 8 11 3.5 19.25 8 11 12.5 2.75 8Zm0 4L11 16.5l8.25-4.5M2.75 16 11 20.5l8.25-4.5"/>',
  plus: '<path d="M4 11h14M11 4v14"/>',
  minus: '<path d="M4 11h14"/>',
  target: '<circle cx="11" cy="11" r="6"/><path d="M11 2.5v4m0 9v4m-8.5-8.5h4m9 0h4"/>',
  left: '<path d="m13.85 5.25-5.75 5.75 5.75 5.75"/>',
  right: '<path d="m8.15 5.25 5.75 5.75-5.75 5.75"/>',
  play: '<path d="m8.25 5.75 8 5.25-8 5.25z" fill="currentColor"/>',
  pause: '<path d="M8.25 5.8v10.4m5.5-10.4v10.4" stroke-width="2.1"/>',
  close: '<path d="m5.5 5.5 11 11m0-11-11 11"/>',
};

export function renderIcon(node, name = node.dataset.icon) {
  const existing = node.querySelector(':scope > svg');
  existing?.remove();
  node.insertAdjacentHTML('afterbegin', `<svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`);
}
