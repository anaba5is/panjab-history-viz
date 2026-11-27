const paths = {
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  book: '<path d="M5 3.5h12.25a1 1 0 0 1 1 1v14.75H6a2.5 2.5 0 0 1-2.5-2.5V5A1.5 1.5 0 0 1 5 3.5Z"/><path d="M18.25 14.75H6a2.5 2.5 0 0 0-2.5 2.5M8 7.75h6"/>',
  read: '<rect x="4" y="4" width="14" height="14" rx="1.2"/><path d="M8 9h6m-6 4h4"/>',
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
