// Scene emphasis selects existing records. The territory key keeps the complete snapshot.
const anchors = {
  'harappa-city': ['harappa-site', 'ganweriwala-site', 'rakhigarhi-site'],
  'kartarpur-community': [],
  'farid-pakpattan': [],
  'hujwiri-lahore': ['ghaznavid-empire'],
  'wazir-khan-mosque': ['mughal-empire'],
  'amritsar-lahore-railway': [],
  'khalsa-founded': ['mughal-empire', 'kahlur'],
  'misls-take-lahore': ['sikh-confederacy'],
  'punjab-annexed': ['british-east-india-company'],
  'partition-punjab': [],
  'punjabi-suba': ['punjab-india', 'haryana', 'himachal-pradesh', 'chandigarh'],
};

export function visibleTerritories(records, event, { opening, year, focused, allTerritories }) {
  if (allTerritories) return records.map(record => ({
    ...record, emphasis: record.id === focused ? 'focus' : 'overview',
  }));
  if (!event) return [];
  const [lon, lat] = event.coordinates;
  const distance = record => Math.hypot(record.label[0] - lon, record.label[1] - lat);
  if (opening && year === event.year) return records.filter(record => ['mughal-empire', 'kahlur', focused].includes(record.id))
    .map(record => ({ ...record, emphasis: record.id === focused ? 'focus' : 'context' }));
  const ordered = [...records].sort((a, b) => distance(a) - distance(b));
  const beforeReorganisation = event.id === 'punjabi-suba' && year === 1961;
  const hasEmpire = event.era === 'empire' && records.some(record => record.id === 'sikh-empire');
  const specified = beforeReorganisation ? ['punjab-before-1966']
    : hasEmpire && event.id === 'ranjit-singh-lahore' ? ['sikh-empire']
    : year === event.year ? anchors[event.id] : undefined;
  const defaultIds = ordered.filter(record => distance(record) <= 5.5).slice(0, 4).map(record => record.id);
  if (hasEmpire) defaultIds.unshift('sikh-empire');
  const focus = new Set(specified ?? defaultIds);
  if (!specified && !focus.size && ordered.length && distance(ordered[0]) <= 8) focus.add(ordered[0].id);
  if (focused) focus.add(focused);
  const context = new Set(ordered.filter(record => !focus.has(record.id) && record.polygons.length && distance(record) < 9)
    .slice(0, 3).map(record => record.id));
  return records.flatMap(record => {
    if (focus.has(record.id)) {
      const supporting = event.id === 'hujwiri-lahore' && record.id === 'ghaznavid-empire' && focused !== record.id;
      return [{ ...record, emphasis: supporting ? 'supporting' : 'focus' }];
    }
    if (context.has(record.id)) return [{ ...record, emphasis: 'context' }];
    return [];
  });
}
