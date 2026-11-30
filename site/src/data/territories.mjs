import { historicalTerritoryGeometry, modernTerritoryGeometry, referenceTerritoryGeometry } from '../../assets/territory-geometry.mjs';

import { preReorganisationPunjab } from './pre-reorganisation-punjab.mjs';

const cliopatria = {
  title: 'Cliopatria v0.2.2 · historical territory reconstructions',
  url: 'https://github.com/Seshat-Global-History-Databank/cliopatria/tree/v0.2.2',
};
const delhiChronology = {
  title: 'NCERT · The rulers of Delhi',
  url: 'https://ncert.nic.in/textbook/pdf/gess103.pdf',
};
const delhiDynasties = [
  ['mamluks', 'Mamluks', 1206, 1289],
  ['khaljis', 'Khaljis', 1290, 1319],
  ['tughlaqs', 'Tughlaqs', 1320, 1413],
  ['sayyids', 'Sayyids', 1414, 1450],
  ['lodis', 'Lodis', 1451, 1525],
];
const naturalEarth = {
  title: 'Natural Earth · administrative areas',
  url: 'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/',
};
const disputes = {
  title: 'Natural Earth · disputed boundaries policy',
  url: 'https://www.naturalearthdata.com/about/disputed-boundaries-policy/',
};
const harappa = {
  title: 'Harappa Archaeological Research Project · occupation phases',
  url: 'https://www.harappa.com/content/recent-indus-discoveries-and-highlights-excavations-harappa-1998-2000',
};
const indusResearch = {
  title: 'J. Mark Kenoyer · Measuring the Harappan World',
  url: 'https://www.harappa.com/sites/default/files/pdf/Kenoyer%202010%20Measuring%20the%20Harappan%20World.pdf',
};
const asi = {
  title: 'Archaeological Survey of India · excavations at Kalibangan',
  url: 'https://asi.nic.in/admin/publications/ePublicationReportsDetails/download/40',
};
const taxila = { title: 'UNESCO · Taxila', url: 'https://whc.unesco.org/en/list/139/' };
const taxilaReport = {
  title: 'UNESCO World Heritage · Pakistan’s 2003 report on Taxila, p. 3',
  url: 'https://whc.unesco.org/document/163117#page=3',
};
const xuanzang = {
  title: 'Xuanzang · Record of the Western Regions, fascicles III, IV and XI',
  url: 'https://www.bdkamerica.org/product/the-great-tang-dynasty-record-of-the-western-regions/',
};
const abbasidSind = {
  title: 'N. A. Baloch · The rulers of Sind, Baluchistan and Multan, p. 298',
  url: 'https://en.unesco.org/silkroad/sites/default/files/knowledge-bank-article/vol_IVa%20silk%20road_the%20regions%20of%20sind%2C%20baluchistan%2C%20multan%20and%20kashmir.pdf',
};
const shahi = {
  title: 'Shahi kingdoms research project · titles and chronology of the Shahi kings',
  url: 'https://shahi.pubpub.org/pub/3vjz3c0g/release/1',
};
const multan = {
  title: 'UNESCO History of Central Asia · Sind, Baluchistan, Multan and Kashmir',
  url: 'https://unesdoc.unesco.org/ark:/48223/pf0000111664',
};
const misls = { title: 'Punjabi University · Encyclopaedia of Sikhism, Misls', url: 'https://eos.learnpunjabi.org/MISLS.html' };
const hillStates = { title: 'Government of Himachal Pradesh · history of Bilaspur', url: 'https://hpbilaspur.nic.in/history/' };
const princelyStates = {
  title: 'British Library · Punjab, North-West Frontier Province and Kashmir map',
  url: 'https://searcharchives.bl.uk/catalog/040-002227232',
};
const partition = {
  title: 'British Library · India and Pakistan map, 1948',
  url: 'https://searcharchives.bl.uk/catalog/037-002239000',
};
const indianReorganisation = {
  title: 'India Code · Punjab Reorganisation Act, 1966',
  url: 'https://www.indiacode.nic.in/bitstream/123456789/1645/1/196631.pdf',
};
const punjabCensus = {
  title: 'Census of India 1961 · Punjab Census Atlas, Map 2',
  url: 'https://censusindia.gov.in/nada/index.php/catalog/28171',
};
const statesReorganisation = {
  title: 'India Code · States Reorganisation Act, 1956',
  url: 'https://www.indiacode.nic.in/indiacode/handle/123456789/1680?view_type=browse',
};
const westPunjabCensus = {
  title: '1951 Census of Pakistan · Punjab and Bahawalpur State',
  url: 'https://censusindia.gov.in/nada/index.php/catalog/31666/study-description',
};
const westPakistanOrder = {
  title: 'Pakistan · Province of West Pakistan (Dissolution) Order, 1970',
  url: 'https://railways.gov.pk/SiteImage/Misc/files/ACTS%20ORDINANCES%20PRESIDENTIAL%20ORDERS%20RELATING%20TO%20MINISTRY%20OF%20%20RAILWAYS%20AND%20PAKISTAN%20RAILWAYS%20%281%29%20II%20%282%29.pdf',
};
const ghuridLahore = {
  title: 'UNESCO History of Central Asia · The Ghurids',
  url: 'https://unesdoc.unesco.org/ark:/48223/pf0000111664',
};
const sikhTerritories = {
  title: 'University of Manchester Library · Mapping the Punjab',
  url: 'https://www.digitalexhibitions.manchester.ac.uk/s/sikh-heritage/page/mapping-the-punjab',
};
const gazetteers = {
  1765: {
    title: 'Imperial Gazetteer of India · historical map of 1765',
    url: 'https://commons.wikimedia.org/wiki/File:NWIndia_1765_imperial_gazeteer.JPG',
  },
  1909: {
    title: 'Imperial Gazetteer of India · Punjab, 1909',
    url: 'https://commons.wikimedia.org/wiki/File:Punjab_1909.jpg',
  },
};

function marker(id, name, from, to, label, source, note, group = 'context', kind = 'anchor') {
  return { id, name, from, to, label, source, note, group, kind, polygons: [] };
}

const archaeological = [
  marker('riwat-site', 'Riwat · Soan Valley', -50000, -35000, [73.2, 33.5], {
    title: 'Rendell, Dennell and Halim · excavation at Riwat Site 55',
    url: 'https://doi.org/10.2307/530366',
  }, 'Stone-tool evidence indicates activity in this landscape. Its dating is approximate.', 'cultural', 'site'),
  marker('mehrgarh-site', 'Mehrgarh', -7000, -2600, [67.62, 29.39], {
    title: 'UNESCO Tentative List · Archaeological Site of Mehrgarh',
    url: 'https://whc.unesco.org/en/tentativelists/1876/',
  }, 'Excavated settlement at the foot of the Bolan Pass, with a sequence spanning the seventh to third millennia BCE.', 'cultural', 'site'),
  marker('kunal-site', 'Kunal', -5200, -2600, [75.66, 29.62], asi,
    'Excavated deposits span several phases. The earliest settlement date is debated.', 'cultural', 'site'),
  marker('harappa-site', 'Harappa', -3300, -1300, [72.87, 30.63], harappa,
    'Excavations record Ravi, Kot Diji, urban Harappa and later phases at this settlement.', 'cultural', 'site'),
  marker('ganweriwala-site', 'Ganweriwala', -2600, -1901, [71.15, 28.60], indusResearch,
    'Surveyed Indus-period city near the former Hakra river channel.', 'cultural', 'site'),
  marker('rakhigarhi-site', 'Rakhigarhi', -2600, -1901, [76.11, 29.29], indusResearch,
    'Major settlement of the Indus urban period in present-day Haryana.', 'cultural', 'site'),
  marker('kalibangan-site', 'Kalibangan', -3016, -1901, [74.13, 29.47], asi,
    'Excavations distinguish Early and Mature Harappan occupation at this settlement.', 'cultural', 'site'),
  marker('rupar-site', 'Rupar', -2300, -1700, [76.53, 30.97], indusResearch,
    'Harappan settlement on the Sutlej, near the Shivalik foothills.', 'cultural', 'site'),
  marker('mohenjo-daro-site', 'Mohenjo-daro', -2600, -1901, [68.14, 27.32], {
    title: 'UNESCO · Archaeological Ruins at Moenjodaro', url: 'https://whc.unesco.org/en/list/138/',
  }, 'Major urban center in the lower Indus Valley.', 'cultural', 'site'),
  marker('dholavira-site', 'Dholavira', -3000, -1500, [70.22, 23.89], {
    title: 'UNESCO · Dholavira, a Harappan City', url: 'https://whc.unesco.org/en/list/1645/',
  }, 'Southern Harappan center with long-distance trade connections.', 'cultural', 'site'),
  marker('vedic-river-landscape', 'Vedic river landscape', -1500, -1000, [74.31, 31.27], {
    title: 'Oxford University Press · The Rigveda', url: 'https://academic.oup.com/book/33632',
  }, 'Approximate literary geography described in early Sanskrit hymns.', 'cultural', 'site'),
  marker('bhagwanpura-site', 'Bhagwanpura', -1400, -800, [76.75, 30.05], {
    title: 'Archaeological Survey of India · Excavation at Bhagwanpura',
    url: 'https://books.google.com/books/about/Excavation_at_Bhagwanpura_1975_76_and_Ot.html?id=a9ZtAAAAMAAJ',
  }, 'Excavated settlement with late Harappan and Painted Grey Ware phases.', 'cultural', 'site'),
];

const politicalAnchors = [
  marker('taxila-ancient', 'Taxila', -600, -324, [72.82, 33.74], taxila,
    'Taxila was associated with Gandhara. Ancient accounts place a local ruler here at Alexander’s arrival.'),
  marker('paurava', 'Paurava kingdom', -327, -323, [73.87, 32.55], {
    title: 'Cambridge University Press · Conquest of the Punjab',
    url: 'https://www.cambridge.org/core/books/abs/conquests-of-alexander-the-great/conquest-of-the-punjab/65C3094A037F085D37AC50D957715B8C',
  }, 'Approximate location of the kingdom ruled by Porus, in the Jhelum–Chenab region.', 'eastern'),
  marker('kushan-sirsukh', 'Kushan Sirsukh', 64, 90, [72.85, 33.772], taxilaReport,
    'Pakistan’s World Heritage report places the Kushan conquest of Taxila around 64 CE and records the move to Sirsukh. The regional reconstruction still shades the site as Indo-Parthian through 90 CE.', 'western'),
  marker('taxila-kashmir', 'Taxila · Kashmir dependency', 631, 631, [72.823, 33.748], xuanzang,
    'Xuanzang described Taxila as a dependency of Kashmir. The point marks Taxila and the account leaves the boundary uncertain.'),
  marker('takka-multan', 'Ṭakka · Multan', 631, 645, [71.47, 30.20], xuanzang,
    'Xuanzang describes Ṭakka between the Indus and Beas and names Multan as a dependency. The marker uses Multan, a documented place, within the approximate period of his travels.', 'eastern'),
  marker('abbasid-multan', 'Multan · Abbasid Sind', 750, 750, [71.47, 30.20], abbasidSind,
    'Multan formed part of Sind when it passed from Umayyad to Abbasid rule in 750. The point marks the city beyond the limits of the shaded reconstruction.', 'western'),
  marker('hindu-shahi', 'Hindu Shahi kingdom', 850, 1026, [72.44, 34.01], shahi,
    'Representative location at Hund, a major center of the later Shahi kingdom.'),
  marker('ismaili-multan', 'Ismaili Multan', 960, 1005, [71.47, 30.20], multan,
    'Approximate date range for Ismaili rule centered at Multan.'),
  marker('ghurid-lahore', 'Ghurid Lahore', 1186, 1187, [74.31, 31.59], ghuridLahore,
    'The Ghurids took Lahore in 1186. The broad territorial slice changes in 1188.', 'western'),
  marker('multan-qabacha', 'Qabacha’s Multan', 1206, 1228, [71.47, 30.20], multan,
    'Multan and Uch were centers of Nasir al-Din Qabacha’s independent rule.'),
  marker('langah-multan', 'Langah Sultanate', 1437, 1525, [71.47, 30.20], multan,
    'The Langah dynasty ruled from Multan. The early chronology and extent vary across accounts.', 'western'),
  marker('mughal-lahore', 'Early Mughal rule', 1526, 1528, [74.31, 31.59], {
    title: 'A Historical Atlas of South Asia · the era of Babur and Humayun',
    url: 'https://dsal.uchicago.edu/reference/schwartzberg/',
  }, 'Babur overthrew the Lodi dynasty in 1526. The first regional Mughal polygon in the source begins in 1529.', 'eastern'),
  marker('kahlur', 'Kahlur (Bilaspur)', 1355, 1953, [76.76, 31.34], hillStates,
    'A Sutlej hill state. The location marks the later Bilaspur capital, near the older seat.'),
  marker('bahawalpur', 'Bahawalpur State', 1748, 1954, [71.68, 29.39], {
    title: 'Government of Punjab · Bahawalpur history', url: 'https://bahawalpur.punjab.gov.pk/our-history',
  }, 'An Abbasi-ruled state centered at Bahawalpur. It joined Pakistan in 1947 and was merged into West Pakistan in 1955.'),
  marker('patiala-state', 'Patiala State', 1764, 1947, [76.40, 30.32], misls,
    'Seat of one of the Phulkian states. Patiala later became the capital of PEPSU.', 'sikh'),
  marker('kapurthala-state', 'Kapurthala State', 1801, 1947, [75.38, 31.38], princelyStates,
    'A princely state established by the Ahluwalia rulers, later incorporated into PEPSU.', 'sikh'),
  marker('nabha-state', 'Nabha State', 1801, 1947, [76.15, 30.37], princelyStates,
    'A Phulkian princely state centered on Nabha, later incorporated into PEPSU.', 'sikh'),
  marker('jind-state', 'Jind State', 1782, 1947, [76.32, 30.25], princelyStates,
    'A Phulkian princely state. This marker uses Sangrur, its later capital.', 'sikh'),
  marker('multan-sikh-1818', 'Multan · Sikh Empire', 1818, 1821, [71.47, 30.20], sikhTerritories,
    'Multan was taken in 1818. The wider source polygon first covers the city in the next reconstruction of the southern frontier.', 'sikh'),
  marker('punjab-province', 'Punjab Province', 1849, 1900, [73.15, 31.24], sikhTerritories,
    'The province developed after the annexation of the Sikh Empire. The 1909 outline follows the separation of the North-West Frontier Province.', 'colonial'),
  marker('north-west-frontier', 'North-West Frontier Province', 1901, 1954, [71.52, 34.02], princelyStates,
    'Created in 1901 from frontier districts of British Punjab and adjoining tribal territories.'),
];

const mislCenters = [
  ['ahluwalia', 'Ahluwalia misl', 1799, [75.38, 31.38], 'Kapurthala'],
  ['bhangi', 'Bhangi misl', 1798, [74.31, 31.58], 'Lahore, shared among separate sardars'],
  ['dallewalia', 'Dallewalia misl', 1806, [76.53, 30.97], 'Rupar, among its cis-Sutlej strongholds'],
  ['kanhaiya', 'Kanhaiya misl', 1799, [75.20, 31.82], 'Batala, one of several headquarters'],
  ['karorsinghia', 'Karorsinghia misl', 1799, [76.14, 31.53], 'Hoshiarpur, among its substantial foothill possessions'],
  ['nakai', 'Nakai misl', 1799, [73.91, 31.03], 'The Ravi–Sutlej tract south of Lahore'],
  ['nishanawalia', 'Nishanawalia misl', 1799, [76.78, 30.38], 'Ambala, one of its cis-Sutlej holdings'],
  ['ramgarhia', 'Ramgarhia misl', 1775, [75.64, 31.70], 'Urmar Tanda, near its Beas holdings before the loss of territory in the 1770s'],
  ['shahid', 'Shahid misl', 1799, [74.90, 31.51], 'The Amritsar area, associated with Baba Deep Singh and the Shahid jatha'],
  ['singhpuria', 'Singhpuria misl', 1799, [75.58, 31.33], 'Jalandhar, among the seats held by the misl'],
  ['sukerchakia', 'Sukerchakia misl', 1798, [74.19, 32.16], 'Gujranwala, its headquarters'],
].map(([id, name, to, label, location]) => marker(`${id}-misl`, name, 1764, to, label, misls,
  `${location}. The marker identifies an associated center. The misl’s holdings changed over time.`, 'sikh', 'misl'));

const administrativeAnchors = [
  marker('east-punjab', 'East Punjab', 1947, 1949, [75.43, 30.8], partition,
    'The Indian province formed at Partition, excluding neighboring princely states.', 'modern'),
  marker('punjab-before-1966', 'Punjab · India', 1950, 1965, [75.43, 30.8], indianReorganisation,
    'Punjab before the 1966 reorganisation. PEPSU merged into Punjab in 1956.', 'modern'),
  marker('pepsu', 'PEPSU', 1948, 1955, [76.39, 30.32], statesReorganisation,
    'The Patiala and East Punjab States Union combined eight former princely states.', 'modern'),
  marker('west-pakistan', 'West Pakistan · One Unit', 1955, 1969, [71.78, 30.70], westPakistanOrder,
    'A single province combined Punjab, Sindh, the frontier and other western territories.', 'modern'),
  marker('himachal-before-1966', 'Himachal Pradesh', 1948, 1965, [77.49, 31.45], hillStates,
    'A group of former hill states administered together after 1948. The territory expanded in 1966.', 'modern'),
];

const censusPunjab = {
  id: 'punjab-before-1966', name: 'Punjab · India', kind: 'province', group: 'modern',
  from: 1961, to: 1961, label: [75.7, 30], polygons: preReorganisationPunjab, source: punjabCensus,
  note: 'Generalized exterior of the undivided state traced from the 1961 census map. Small enclaves are omitted.',
};

const history = historicalTerritoryGeometry.flatMap(([id, name, group, from, to, label, polygons]) => {
  const record = { id, name, group, kind: 'polity', from, to, label, polygons, source: cliopatria };
  if (!id.startsWith('delhi-sultanate-')) return [record];

  // Keep the source outline and align its label to the ruling house for the selected year.
  return delhiDynasties.flatMap(([key, dynasty, start, end]) => {
    const first = Math.max(from, start);
    const last = Math.min(to, end);
    if (first > last) return [];
    const dynastyId = `delhi-sultanate-${key}`;
    const dated = { ...record, id: dynastyId, name: `Delhi Sultanate · ${dynasty}`, from: first, to: last };
    if (dynastyId === id) return [dated];
    return [{ ...dated, source: delhiChronology,
      note: 'The ruling house follows the accession chronology. The outline retains Cliopatria’s broader Delhi Sultanate reconstruction for this interval.' }];
  });
});
const modernNotes = {
  'kashmir-disputed': [disputes, 'The combined disputed area is shown without assigning sovereignty. The shape represents the modern dispute area.'],
  'west-punjab': [westPunjabCensus, 'Approximate outline of Pakistan’s Punjab before the One Unit merger, reconstructed from the later province and the historical Bahawalpur boundary.'],
  'north-west-frontier-modern': [westPakistanOrder, 'Restored as a province in 1970 and renamed Khyber Pakhtunkhwa in 2010.'],
  fata: [naturalEarth, 'The tribal areas are shown separately until they merged into Khyber Pakhtunkhwa in 2018.'],
  uttaranchal: [{
    title: 'Press Information Bureau · Uttarakhand Divas',
    url: 'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2021/nov/doc202111911.pdf',
  }, 'The state formed on 9 November 2000 and was renamed Uttarakhand on 1 January 2007. This outline is a generalized Natural Earth reference.'],
};
const administrative = modernTerritoryGeometry.map(([id, name, from, to, label, polygons]) => {
  const [source, note] = modernNotes[id] ?? [naturalEarth,
    'Generalized modern outline. It may differ from the boundary at the beginning of this period.'];
  return { id, name, group: id === 'kashmir-disputed' ? 'context' : 'modern', from, to, label, polygons,
    kind: id === 'kashmir-disputed' ? 'disputed' : 'province', source, note };
});
const traceRanges = {
  1765: {
    'sikh-confederacy': ['Sikh Confederacy', 'sikh', 1764, 1768, 'polity',
      'A 1765 gazetteer reconstruction covers the Lahore and Patiala tracts. Individual misl centers show additional regional context.'],
    bahawalpur: ['Bahawalpur State', 'context', 1764, 1768, 'polity',
      'Approximate Bahawalpur extent traced from the gazetteer’s 1765 historical map.'],
  },
  1909: {
    'punjab-province': ['Punjab Province', 'colonial', 1901, 1946, 'province',
      'Generalized from the 1909 provincial map. Delhi was separated from Punjab in 1912. The boundary provides context for later scenes in this era.'],
    bahawalpur: ['Bahawalpur State', 'context', 1901, 1954, 'polity',
      'Principal extent of the state as mapped in 1909. Bahawalpur joined Pakistan in 1947 and was merged into West Pakistan in 1955.'],
    'patiala-state': ['Patiala and Nabha states', 'sikh', 1901, 1946, 'polity',
      'Approximate combined principal tracts of Patiala and Nabha in 1909. The princely states held additional scattered territory.'],
    'jind-state': ['Jind State', 'sikh', 1901, 1946, 'polity',
      'Main southern tract as mapped in 1909. The state also held territory around Sangrur.'],
    'kapurthala-state': ['Kapurthala State', 'sikh', 1901, 1946, 'polity',
      'Main tract near the Beas as mapped in 1909.'],
    'hill-states': ['Punjab Hill States', 'context', 1901, 1946, 'polity',
      'Selected tracts of the hill states shown together on the 1909 map, including Chamba, Mandi and Sirmaur.'],
  },
};
const traced = referenceTerritoryGeometry.map(([year, id, label, polygons]) => {
  const [name, group, from, to, kind, note] = traceRanges[year][id];
  return { id, name, group, from, to, kind, note, label, polygons, source: gazetteers[year] };
});
const territories = [...history, ...archaeological, ...politicalAnchors, ...mislCenters, ...administrativeAnchors, ...administrative, ...traced, censusPunjab];
const changes = [...new Set(territories.flatMap(territory => [territory.from, territory.to + 1]))].sort((a, b) => a - b);
const localTerritories = new Set(['sikh-empire', 'sikh-confederacy', 'khalsa-under-banda-singh-bahadur', 'mughal-empire',
  'durrani-empire', 'punjab-province', 'punjab-india', 'punjab-pakistan', 'west-punjab', 'british-raj', 'british-east-india-company']);

function territoryPriority(territory) {
  if (localTerritories.has(territory.id)) return 0;
  if (territory.kind === 'polity' || territory.kind === 'province') return 1;
  if (territory.kind === 'disputed' || territory.kind === 'site') return 2;
  if (territory.kind === 'anchor') return 3;
  return 4;
}

export function territorySnapshot(year) {
  const current = new Map();
  for (const territory of territories) {
    if (year < territory.from || year > territory.to) continue;
    const previous = current.get(territory.id);
    if (!previous || territory.from > previous.from) current.set(territory.id, territory);
  }
  const activeTerritories = [...current.values()].sort((a, b) => territoryPriority(a) - territoryPriority(b)
    || a.name.localeCompare(b.name, 'en'));
  const nextChange = changes.findIndex(change => change > year);
  const window = nextChange === -1 ? [changes.at(-1), 9999] : [changes[nextChange - 1] ?? year, changes[nextChange] - 1];

  if (year < -600) {
    return { title: 'Archaeological landscapes', window, territories: activeTerritories, source: harappa,
      note: 'The map marks attested sites. Their occupation dates are approximate. Present-day rivers provide geographic context.' };
  }
  if (year === 1961) {
    return { title: 'Countries, states and provinces', window, territories: activeTerritories, source: punjabCensus,
      note: 'The Punjab outline follows the 1961 census. Other territories follow the atlas’s dated regional reconstructions.' };
  }
  if (year >= 1947) {
    return { title: 'Countries, states and provinces', window, territories: activeTerritories, source: naturalEarth,
      note: 'This map covers Greater Punjab and selected neighbors. Country borders are historical estimates through 2024. State and province outlines are generalized modern references. The Kashmir layer indicates the disputed area.' };
  }
  const source = year >= 1764 && year <= 1768 ? gazetteers[1765] : year >= 1901 ? gazetteers[1909] : cliopatria;
  return { title: 'Historical territories', window, territories: activeTerritories, source,
    note: 'Shaded areas show approximate control in the displayed date ranges. Small states and misl centers also appear as points.' };
}
