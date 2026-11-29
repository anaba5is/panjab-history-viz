// Most stops use a local view of their anchor. A named landmark can use a
// tighter view, while a corridor, province, or river basin needs more context.
const scopeGroups = {
  basin: [
    'rigvedic-rivers', 'darius-indus', 'indus-waters-treaty', 'indus-floods-2010',
  ],
  regional: [
    'iltutmish-uch', 'dipalpur-tughluq', 'shah-mir-kashmir', 'timur-punjab', 'khizr-khan-sayyids',
    'lodi-sirhind', 'babur-punjab', 'dal-khalsa-misls', 'durrani-punjab', 'misls-take-lahore',
    'sikh-kingdom-kashmir', 'ladakh-tibet-agreement', 'amritsar-treaty-1846', 'punjab-annexed',
    'phulkari-shawl', 'canal-colonies', 'punjab-land-alienation-act', 'north-west-frontier-province',
    'partition-punjab', 'bahawalpur-accession', 'pepsu-patiala', 'west-pakistan-one-unit',
    'punjab-front-1965', 'punjabi-suba', 'green-revolution', 'pakistan-punjab-restored',
    'punjab-accord-1985', 'punjab-disappearances', 'lahore-declaration', 'farm-laws-protests',
    'punjab-floods-2025',
  ],
  district: [
    'hydaspes', 'hyphasis-beas', 'faxian-gandhara', 'salt-range-temples', 'nagarkot-ghaznavids',
    'humayun-sirhind', 'bhangani-sirmaur', 'nadaun-beas-1691', 'anandpur-chamkaur',
    'banda-singh-sirhind', 'banda-singh-captured', 'chhota-ghallughara', 'vadda-ghallughara',
    'heer-waris-shah', 'sada-kaur-kanhaiya', 'treaty-amritsar', 'attock-indus-crossing',
    'multan-sikh-empire', 'sikh-kingdom-peshawar', 'jamrud-frontier', 'sobraon-sutlej',
    'gogera-1857', 'amritsar-lahore-railway', 'kalka-shimla-railway', 'kangra-earthquake',
    'pagri-sambhal-jatta', 'kartarpur-corridor',
  ],
  landmark: [
    'kalibangan-field', 'mohenjo-daro-bath', 'bhir-mound', 'ashoka-taxila', 'sirkap', 'takht-i-bahi',
    'sirsukh', 'martand-sun-temple', 'biruni-nandana', 'rukn-alam', 'rohtas-suri', 'adi-granth',
    'guru-hargobind-akal-takht', 'jahangir-shahdara', 'wazir-khan-mosque', 'shalamar-gardens',
    'badshahi-mosque', 'khalsa-founded', 'jallianwala-bagh', 'walton-refugee-camp',
    'bhakra-dam', 'operation-blue-star', 'chandigarh-capitol-unesco',
  ],
};

export const eventScopes = new Map(Object.entries(scopeGroups).flatMap(([scope, ids]) =>
  ids.map(id => [id, scope])));
