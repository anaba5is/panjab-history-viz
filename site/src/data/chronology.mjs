import { early } from './early.mjs';
import { sikh } from './sikh.mjs';
import { modern } from './modern.mjs';
import { context } from './context.mjs';

export const eras = [
  { id: 'origins', title: 'Origins & early cities', span: 'Prehistory–c. 1200 BCE' },
  { id: 'crossroads', title: 'Ancient crossroads', span: 'c. 600 BCE–1000 CE' },
  { id: 'sultanates', title: 'Sultanates', span: 'c. 1000–1468' },
  { id: 'gurus', title: 'The Gurus', span: '1469–1698' },
  { id: 'khalsa', title: 'Khalsa & misls', span: '1699–1798' },
  { id: 'empire', title: 'Sikh Empire', span: '1799–1849' },
  { id: 'colonial', title: 'British rule', span: '1850–1946' },
  { id: 'modern', title: 'Partition & after', span: '1947 onward' },
];

export const history = [...early, ...sikh, ...modern, ...context].sort((a, b) => a.year - b.year);
const regionalContext = new Set(['akbar-lahore', 'shalamar-gardens', 'bulleh-shah-kasur', 'heer-waris-shah']);
const sikhIds = new Set(sikh.filter(event => !regionalContext.has(event.id)).map(event => event.id));
export const isSikhEvent = event => sikhIds.has(event.id) || event.sikh === true;
export const defaultEventId = 'khalsa-founded';
