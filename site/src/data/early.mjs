const harappa = {
  title: 'Archaeological Site of Harappa, UNESCO World Heritage Centre',
  url: 'https://whc.unesco.org/en/tentativelists/1878/',
};
const taxila = {
  title: 'Taxila, UNESCO World Heritage Centre',
  url: 'https://whc.unesco.org/en/list/139/',
};
const arrian = {
  title: 'Arrian, Anabasis of Alexander, Book V',
  url: 'https://www.gutenberg.org/files/46976/46976-h/46976-h.htm',
};
const ghaznavids = {
  title: 'Ghaznavids, Encyclopaedia Iranica',
  url: 'https://www.iranicaonline.org/articles/ghaznavids/',
};
const sultanate = {
  title: 'Delhi Sultanate: Political and Cultural History, Encyclopaedia Iranica',
  url: 'https://www.iranicaonline.org/articles/delhi-sultanate/delhi-sultanate-i-political-and-cultural-history/',
};
const multan = {
  title: 'The Regions of Sind, Baluchistan, Multan and Kashmir, UNESCO',
  url: 'https://unesdoc.unesco.org/ark:/48223/pf0000111664',
};

export const early = [
  {
    id: 'riwat-tools', year: -43000, date: 'c. 45,000 years ago',
    title: 'Stone tools in the Soan Valley', place: 'Riwat • Potwar Plateau',
    coordinates: [73.20, 33.50], era: 'origins', category: 'culture', featured: true,
    summary: 'Quartzite tools at an open-air site offer a glimpse of life in the Pleistocene foothills.',
    body: [
      'At Riwat, excavators recovered a spread of flaked quartzite at an open-air site. Dating the sediments placed this occupation about 45,000 years ago. The tools are among the clues to how early people used the terraces and ridges of the Potwar Plateau.',
      'A separate Riwat locality yielded a proposed tool-bearing layer about two million years old. That argument rests on whether particular stones were deliberately worked and how securely they are associated with the ancient deposits. The map anchors this chapter to the later excavated occupation.',
    ],
    mapNote: 'The pin locates the Riwat area. Individual excavation sites lie outside the modern town.',
    sources: [
      { title: 'Dennell and colleagues, A 45,000-Year-Old Open-air Paleolithic Site at Riwat', url: 'https://doi.org/10.2307/530366' },
      { title: 'University of Exeter, Early Stone Tools in Pakistan', url: 'https://www.exeter.ac.uk/research/projects/archaeology/earlystone/' },
      { title: 'Early Artefacts from Pakistan? Some Questions for the Excavators, Current Anthropology', url: 'https://www.jstor.org/stable/2743525' },
    ],
  },
  {
    id: 'kunal-village', year: -5000, date: 'c. sixth millennium BCE',
    title: 'An early village at Kunal', place: 'Kunal • Ghaggar plain',
    coordinates: [75.659, 29.622], era: 'origins', category: 'society',
    summary: 'Settlement deposits at Kunal preserve evidence of village life before Indus urbanization.',
    body: [
      'Excavations at this mound in present-day Haryana found successive occupations and traces of changing houses and craft production. Figurines, beads, and metal ornaments point to households with skills and connections beyond the immediate settlement.',
      'The date is the Haryana archaeology department’s broad estimate for the earliest occupation. Many artifacts belong to later layers of the mound.',
    ],
    sources: [
      { title: 'Haryana Directorate of Archaeology & Museums, Heritage Monuments and Sites of Haryana', url: 'https://archaeology.haryana.gov.in/sites/default/files/site-docs/Heritage-Monuments-and-Sites-of-Haryana.pdf' },
      { title: 'Divisional Commissioner Hisar, Kunal', url: 'https://commhsr.haryana.gov.in/places-centres/kunal/' },
    ],
  },
  {
    id: 'harappa-ravi', year: -3300, date: 'c. 3300–2800 BCE',
    title: 'The Ravi-phase settlement', place: 'Harappa • Ravi floodplain',
    coordinates: [72.865, 30.63], era: 'origins', category: 'society',
    summary: 'Beneath the later city, early deposits preserve the work of potters and bead makers.',
    body: [
      'The Ravi-phase levels contain handmade painted pottery and debris from small-scale craft production. They show that the site was a place to live and work for centuries before its urban expansion.',
      'The phase is named after the Ravi River. Harappa lies beside an old channel, a reminder that river courses have shifted since the Bronze Age.',
    ],
    sources: [
      harappa,
      { title: 'Harappa Archaeological Research Project, The Ravi Phase', url: 'https://www.harappa.com/content/ravi-phase-new-cultural-manifestation-harappa' },
    ],
  },
  {
    id: 'harappa-city', year: -2600, date: 'c. 2600–1900 BCE',
    title: 'Harappa becomes a city', place: 'Harappa • Ravi floodplain',
    coordinates: [72.865, 30.63], era: 'origins', category: 'culture', featured: true,
    summary: 'Mud-brick neighborhoods, workshops, and inscribed seals reveal an urban society on the Ravi.',
    body: [
      'The city expanded into several walled mounds. Excavations have uncovered workshops, streets, drains, and objects that passed through trading networks. Beads, weights, and seals link Harappa to other settlements in a civilization that extended across much of northwestern South Asia.',
      'Many seals combine an animal image with a short inscription. The Indus signs remain undeciphered, so the archaeological record gives a clearer picture of how Harappa’s residents worked and traded than of their spoken languages or forms of government.',
      'This chapter marks a centuries-long urban phase. Harappa’s inhabitants continually rebuilt and reshaped the city.',
    ],
    sources: [
      harappa,
      { title: 'Kenoyer and Meadow, Inscribed Objects from Harappa Excavations', url: 'https://www.harappa.com/content/inscribed-objects-harappa-excavations-1986-2007' },
    ],
  },
  {
    id: 'ganweriwala-hakra', year: -2550, date: 'c. 2600–1900 BCE',
    title: 'A city along the Hakra', place: 'Ganweriwala • Cholistan',
    coordinates: [71.15, 28.599], era: 'origins', category: 'society',
    summary: 'A large mound in present-day Cholistan marks one of the Indus civilization’s major settlements.',
    body: [
      'Ganweriwala lies in a landscape of archaeological mounds associated with the old Ghaggar–Hakra drainage. Surveys have traced settlements from multiple periods across this now-arid part of the region.',
      'The broad date marks the mature Indus period. Archaeologists continue to investigate the city’s occupation and the histories of the channels beside it.',
    ],
    sources: [
      { title: 'Department of Archaeology and Museums, Pakistan, Ganweriwala site record', url: 'https://doam.gov.pk/public/sites/7243' },
      { title: 'Garcia-Molsosa and colleagues, Archaeological Mounds in Cholistan', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7414161/' },
    ],
  },
  {
    id: 'rakhigarhi-settlement', year: -2500, date: 'third millennium BCE',
    title: 'Urban life at Rakhigarhi', place: 'Rakhigarhi • Hisar district',
    coordinates: [76.114, 29.292], era: 'origins', category: 'society',
    summary: 'Houses, drainage channels, and burials survive beneath the mounds of a major eastern Indus city.',
    body: [
      'In present-day Haryana, excavations have identified city infrastructure and everyday objects across several mounds. A cemetery found near the settlement preserves burials with pottery and ornaments.',
      'Evidence from this site gives the eastern side of the Indus world a history of its own. Burial practices and discoveries at any single site capture only part of the variety within Indus communities.',
    ],
    sources: [
      { title: 'Shinde and colleagues, Archaeological and Anthropological Studies on the Harappan Cemetery of Rakhigarhi', url: 'https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0192299' },
    ],
  },
  {
    id: 'ropar-sutlej', year: -2000, date: 'c. 2000 BCE',
    title: 'Settlement beside the Sutlej', place: 'Rupnagar (Ropar) • Sutlej',
    coordinates: [76.527, 30.968], era: 'origins', category: 'culture',
    summary: 'Ropar’s earliest excavated layers link the Himalayan foothills to the Harappan world.',
    body: [
      'At Ropar, the oldest excavated occupation yielded Harappan material including a steatite seal and metal objects. Later layers preserve Painted Grey Ware and finds from subsequent periods.',
      'The site places the Sutlej foothills within a wide network of settlements. The mound’s layers record many distinct occupations over time.',
    ],
    sources: [
      { title: 'Rupnagar District, Archaeological Museum', url: 'https://rupnagar.nic.in/tourist-place/archeological-museum/' },
      { title: 'Prabhakar and Ansari, Recent Archaeological Investigations at Rupnagar', url: 'https://asc.iitgn.ac.in/assets/publications/research_papers/Recent_Archaeological_Investigations_of_the_Harappan_site_of_Rupnagar_Punjab_VN_Prabhakar_S_Ansari_2015.pdf' },
    ],
  },
  {
    id: 'harappa-late', year: -1900, date: 'c. 1900–1700 BCE',
    title: 'Life after Indus urbanism', place: 'Harappa • Ravi floodplain',
    coordinates: [72.87, 30.63], era: 'origins', category: 'society',
    summary: 'Older urban practices recede while residents and neighboring settlements carry forward local traditions.',
    body: [
      'After about 1900 BCE, Harappa’s buildings and artifacts changed. Archaeologists identify an interval of transition followed by a late phase linked to the Cemetery H burials and pottery.',
      'Regional studies describe significant shifts in the location and size of settlements and in the river landscapes that supported them. Their timing and effects varied from place to place.',
    ],
    sources: [
      harappa,
      { title: 'Giosan and colleagues, Fluvial Landscapes of the Harappan Civilization', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3387054/' },
    ],
  },
  {
    id: 'rigvedic-rivers', year: -1300, date: 'second millennium BCE',
    title: 'Rivers remembered in the Rigveda', place: 'Ravi basin • northwest South Asia',
    coordinates: [74.84, 31.71], era: 'origins', category: 'faith',
    summary: 'Early Vedic hymns recall the rivers and communities of the northwest in an oral tradition.',
    body: [
      'The Rigveda was composed in early Sanskrit and transmitted orally. Its hymns name rivers and peoples of the northwest, and later verses gather names now associated with several Punjab rivers in a single river hymn.',
      'The poems preserve a landscape of ritual and memory. The collection took shape over time, and its place names and narratives are interpreted through linguistic and historical evidence.',
    ],
    mapNote: 'The pin marks a representative point in the Ravi basin. The hymns had no single known place or year of composition.',
    sources: [
      { title: 'Jamison and Brereton, The Rigveda, Oxford University Press', url: 'https://academic.oup.com/book/33632' },
      { title: 'Jamison and Brereton, Dating and Authorship', url: 'https://academic.oup.com/book/33632/chapter-abstract/288152909' },
    ],
  },
  {
    id: 'sunet-painted-grey-ware', year: -900, date: 'c. 1000–600 BCE',
    title: 'Painted Grey Ware at Sunet', place: 'Sunet mound · near Ludhiana',
    coordinates: [75.806, 30.884], era: 'origins', category: 'culture',
    summary: 'A settlement mound preserves pottery from the centuries between the late Indus horizon and the early historic period.',
    body: [
      'At Sunet, archaeologists recorded fine, grey painted pottery in the same occupation layer as Bara, black-slipped and red wares. The excavated sequence places this layer after a period marked by sturdy red ceramics.',
      'The mix of wares shows several ceramic traditions in use at one site. The date follows the excavators’ estimates for the layer and represents a period of occupation.',
    ],
    sources: [
      { title: 'Archaeological Survey of India · Excavations at Sunet, Indian Archaeology 1983–84: A Review, p. 59', url: 'https://assets.ctfassets.net/l47hkrce4wip/7fQVZOij2TMrWnU7avPtU3/5119725e6cc5921b10127009e061c329/005_Indian_Archaeology_A_Review_1983-84.pdf#page=75' },
      { title: 'Census of India · Ludhiana District Handbook, 1961', url: 'https://censusindia.gov.in/nada/index.php/catalog/29505/download/32686/22086_1961_LUD.pdf' },
    ],
  },
  {
    id: 'bhir-mound', year: -600, date: 'c. sixth century BCE',
    title: 'Early Taxila at Bhir Mound', place: 'Bhir Mound • Taxila',
    coordinates: [72.819, 33.744], era: 'crossroads', category: 'culture',
    summary: 'The streets and dwellings at Bhir Mound mark the earliest historic city at Taxila.',
    body: [
      'Bhir Mound preserves stone walls, house foundations, and irregular streets. It is one of several distinct settlement sites around Taxila, with older occupation at Saraikala and later cities at Sirkap and Sirsukh.',
      'The hill country near the Indus carried traffic between the Punjab plains and the regions to the northwest, making Taxila an important point of exchange.',
    ],
    sources: [taxila, { title: 'Taxila Museum, Bhir Mound', url: 'https://taxilamuseum.punjab.gov.pk/node/77' }],
  },
  {
    id: 'darius-indus', year: -518, date: 'c. 518 BCE',
    title: 'Gandāra and Hinduš in Persian records', place: 'Indus crossing • northwest frontier',
    coordinates: [72.240, 33.890], era: 'crossroads', category: 'power',
    summary: 'The inscriptions of Darius I record territories at the eastern edge of the Achaemenid Empire.',
    body: [
      'Gandāra appears in Darius’s inscription at Bisotun, while later records include Hinduš. A foundation text at Susa credits Gandāra with supplying wood and Hinduš with ivory for the royal palace.',
      'These royal records document ties between the Indus region and the Achaemenid court. Scholars continue to debate their territorial extent and the detail of their administration.',
    ],
    mapNote: 'The pin marks the Indus corridor. The extent of the eastern Achaemenid territories is uncertain.',
    sources: [
      { title: 'Encyclopaedia Iranica, Political and Cultural Relations in the Achaemenid Period', url: 'https://www.iranicaonline.org/articles/india-iii-relations-achaemenid-period/' },
    ],
  },
  {
    id: 'hydaspes', year: -326, date: '326 BCE',
    title: 'Porus and Alexander at the Jhelum', place: 'Hydaspes (Jhelum) • northern Punjab',
    coordinates: [73.61, 32.83], era: 'crossroads', category: 'power', featured: true,
    summary: 'The Macedonian campaign reaches a kingdom defended by the ruler known to Greek writers as Porus.',
    body: [
      'Alexander came through Taxila and reached the river the Greek sources call the Hydaspes, now the Jhelum. Porus commanded a force that included war elephants, a detail central to surviving accounts of the encounter.',
      'Porus lost the battle. Arrian reports that Alexander left him in power and added to his territory. That account, written centuries after the campaign, portrays Alexander from the perspective of Greek and Roman military history.',
      'The Macedonian army continued east before refusing to campaign beyond the Hyphasis, identified with the Beas. The expedition then moved downriver through the Indus basin.',
    ],
    mapNote: 'The pin marks the Jhelum corridor. The exact ford and battlefield remain debated.',
    sources: [
      arrian,
      { title: 'Livius, The Hydaspes Campaign', url: 'https://www.livius.org/articles/battle/hydaspes/' },
    ],
  },
  {
    id: 'hyphasis-beas', year: -326, date: '326 BCE',
    title: 'Alexander’s soldiers turn back at the Beas', place: 'Hyphasis (Beas) · Punjab',
    coordinates: [75.310, 31.508], era: 'crossroads', category: 'power',
    summary: 'The army reaches the Beas but resists another eastward campaign. Alexander turns towards the Indus.',
    body: [
      'In Arrian’s account, Alexander wanted to continue east after crossing the Punjab rivers. His officers conveyed the soldiers’ resistance, and the army eventually retraced part of its route before moving downriver.',
      'Arrian wrote centuries after the expedition. His account gives Greek names to places and recounts speeches, which preserve a later interpretation of the decision. The Beas marked the limit of this campaign.',
    ],
    mapNote: 'The marker identifies a representative point on the Beas. The army’s encampment has no securely established location.',
    sources: [arrian],
  },
  {
    id: 'ashoka-taxila', year: -250, date: 'third century BCE',
    title: 'A Buddhist center at Dharmarajika', place: 'Dharmarajika • Taxila',
    coordinates: [72.843, 33.745], era: 'crossroads', category: 'faith',
    summary: 'The great stupa at Taxila begins a long history as a focus of Buddhist worship and monastic life.',
    body: [
      'The earliest phase of the Dharmarajika complex is associated with the Mauryan period and traditionally with Ashoka. Relic worship helped organize the site around its principal stupa.',
      'Later builders added smaller stupas and monastic structures. The surviving ruins belong to many generations of expansion.',
    ],
    sources: [taxila, { title: 'Taxila Museum, The Dharmarajika Complex', url: 'https://taxilamuseum.punjab.gov.pk/index.php' }],
  },
  {
    id: 'sirkap', year: -150, date: 'mid-second century BCE',
    title: 'A new city rises at Sirkap', place: 'Sirkap • Taxila',
    coordinates: [72.830, 33.753], era: 'crossroads', category: 'culture', featured: true,
    summary: 'A fortified street grid brings together distant building traditions and local urban life.',
    body: [
      'Sirkap was laid out on a grid with a long main street. Its houses and religious buildings show a combination of local forms and designs familiar from the Hellenistic world.',
      'Several powers occupied the city over its lifetime. Indo-Greek, Indo-Scythian, and Indo-Parthian material helps archaeologists trace changes in political authority and trade within a settlement that remained in use across those transitions.',
      'Around Taxila, successive cities occupied different ground. Their ruins show successive ideas about how a city should be planned and defended.',
    ],
    sources: [taxila, { title: 'Metropolitan Museum of Art, Gandhara', url: 'https://www.metmuseum.org/essays/gandhara' }],
  },
  {
    id: 'sirsukh', year: 85, date: 'first century CE',
    title: 'Kushan Taxila moves to Sirsukh', place: 'Sirsukh • Taxila',
    coordinates: [72.850, 33.772], era: 'crossroads', category: 'power',
    summary: 'A large fortified settlement becomes the latest of Taxila’s historic cities.',
    body: [
      'At Sirsukh, the surviving circuit of walls has round bastions and a bold masonry profile. UNESCO associates the fortified city with the Kushans and with Central Asian architectural influences.',
      'In the Kushan centuries, the wider Gandharan region participated in long-distance trade. Buddhist institutions and sculpture became prominent across the northwest.',
    ],
    mapNote: 'The territory key marks Kushan Sirsukh using the local archaeological account. The regional reconstruction places Taxila under Indo-Parthian rule until its next time slice in 91 CE.',
    sources: [taxila, { title: 'Metropolitan Museum of Art, Gandhara', url: 'https://www.metmuseum.org/essays/gandhara' }],
  },
  {
    id: 'sanghol-stupa', year: 150, date: 'c. first–second century CE',
    title: 'Sanghol’s Buddhist stonework', place: 'Sanghol • eastern Punjab',
    coordinates: [76.381, 30.790], era: 'crossroads', category: 'faith',
    summary: 'Carved railing pillars and stupa remains bring Buddhist patronage into view on the eastern plains.',
    body: [
      'Excavations at Sanghol uncovered a Buddhist stupa and a deposit of carved architectural pieces. Figures on the railing pillars reflect styles associated with the Kushan era and Mathura.',
      'Sanghol is one example of Buddhist building and exchange well east of the best-known Gandharan monuments.',
    ],
    sources: [
      { title: 'Archaeological Survey of India, Ancient Site and Buddhist Stupa (Sanghol)', url: 'https://ignca.gov.in/Asi_data/84884.pdf' },
      { title: 'National Monuments Authority, Site Plan and Heritage Assessment of Sanghol', url: 'https://nma.gov.in/showfile.php?lang=1&level=2&lid=1659&ls_id=1367&nma_type=0' },
    ],
  },
  {
    id: 'khura-toramana', year: 500, date: 'around 500 CE',
    title: 'An inscription records a monastery at Khura', place: 'Khura · Salt Range',
    coordinates: [72.221, 32.527], era: 'crossroads', category: 'faith',
    summary: 'A Sanskrit inscription records a donation to Buddhist teachers during the reign of Toramana.',
    body: [
      'The damaged inscription names a local donor and records his gift of a monastery for teachers of the Mahishasaka Buddhist school. Its dedicatory formula names Toramana, a ruler associated with the Alchon Huns.',
      'The stone gives an unusually local record of patronage in the Salt Range. The surviving text ties the dedication to Toramana’s reign, with the exact year uncertain.',
    ],
    mapNote: 'The marker identifies the modern village associated with the inscription’s findspot.',
    sources: [
      { title: 'Siddham Asian Inscription Database · Khura Inscription of Toramana', url: 'https://siddham.network/inscription/in00101/' },
      { title: 'Khura inscription · Sanskrit text and translation', url: 'https://indike.org/pramana/inp.epigraphy.northwest.alcon-hun.kura-inscription-of-toramana-shaha' },
    ],
  },
  {
    id: 'xuanzang-taxila', year: 631, date: 'c. 631 CE',
    title: 'Xuanzang visits Taxila', place: 'Taxila • Potwar Plateau',
    coordinates: [72.823, 33.748], era: 'crossroads', category: 'faith',
    summary: 'A Chinese Buddhist pilgrim records sacred sites in a landscape of old cities and monasteries.',
    body: [
      'Xuanzang traveled through the northwest in the seventh century and described several stupas associated with Buddhist stories. His record provides a view of the devotional landscape centuries after the Kushan period.',
      'Matching a place in his itinerary with a surviving mound or monument remains a subject of research. Several prominent ruins have been proposed for parts of his account.',
    ],
    mapNote: 'Xuanzang describes Taxila as a dependency of Kashmir and Multan as a dependency of Ṭakka. The territory key marks both locations.',
    sources: [
      { title: 'Uchikawa, The City and Stūpas in Taxila in the Time of Xuanzang', url: 'https://doi.org/10.5356/jorient.64.2_217' },
      taxila,
    ],
  },
  {
    id: 'qasim-multan', year: 714, date: 'c. 713–714 CE',
    title: 'Umayyad rule reaches Multan', place: 'Multan • lower Punjab',
    coordinates: [71.470, 30.198], era: 'crossroads', category: 'power',
    summary: 'Muhammad ibn Qasim takes Multan following the Umayyad conquest of Sindh.',
    body: [
      'The conquerors brought Multan into a political network centered farther west. The city’s position where routes through the lower Indus met those into Punjab helped sustain its importance.',
      'Later Arabic geographers describe Muslim authorities and a prominent Hindu temple in the same city. Multan’s religious and political history continued to change long after the conquest.',
    ],
    sources: [
      multan,
      { title: 'Ahmad Nabi Khan, Multan: Its Brief History and Persian and Arabic Inscriptions', url: 'https://www.ignca.gov.in/Asi_data/75096.pdf' },
    ],
  },
  {
    id: 'salt-range-temples', year: 900, date: 'c. ninth–tenth centuries',
    title: 'Temple builders of the Salt Range', place: 'Amb temples • Salt Range',
    coordinates: [71.937, 32.508], era: 'crossroads', category: 'faith',
    summary: 'Stone temples in the Salt Range preserve an architectural tradition associated with Shahi-era kingdoms.',
    body: [
      'At Amb and neighboring sites, builders constructed temples in a regional form with features shared across northwestern South Asia. Their masonry preserves evidence of local workshops and connections with other temple-building regions.',
      'Several sites remained active through political transitions. Architectural evidence usually provides a range for construction, with individual dates and attributions still debated.',
    ],
    sources: [
      { title: 'Adam Hardy, Sourcebook for the Shahi Kingdoms: Salt Range Temples', url: 'https://shahimaterialculture.univie.ac.at/fileadmin/user_upload/p_shahimaterialculture/sourcebook_entries/Hardy_2023_Sourcebook_Salt_Range_Temples.pdf' },
    ],
  },
  {
    id: 'ismaili-multan', year: 980, date: 'late tenth century',
    title: 'An Ismaili center in Multan', place: 'Multan • lower Punjab',
    coordinates: [71.470, 30.198], era: 'crossroads', category: 'faith',
    summary: 'Ismaili missionary networks connect Multan with the Fatimid world.',
    body: [
      'By the later tenth century, Ismaili rulers in Multan acknowledged the Fatimid caliphs. In the eastern Islamic world, the city became an important center of the movement outside direct Fatimid territorial rule.',
      'Merchant journeys and scholarly and religious contacts linked the city to the lower Indus and to places far beyond it. The Ghaznavid campaigns of the early eleventh century broke the political power of the Ismaili rulers.',
    ],
    sources: [
      { title: 'Encyclopaedia Iranica, Fatimids', url: 'https://www.iranicaonline.org/articles/fatimids/' },
      multan,
    ],
  },
  {
    id: 'nagarkot-ghaznavids', year: 1009, date: 'c. 1009 CE',
    title: 'Mahmud raids the Kangra hills', place: 'Kangra Fort (Nagarkot) • outer Himalaya',
    coordinates: [76.264, 32.087], era: 'sultanates', category: 'power',
    summary: 'A Ghaznavid campaign reaches the fortified stronghold above the Punjab plains.',
    body: [
      'Mahmud of Ghazni’s forces took Nagarkot, the fort overlooking the meeting of rivers in the Kangra hills. The capture drew attention to the wealth and strategic position of the region’s hill strongholds.',
      'The fort’s long history continued across changes of power. Its surviving walls and structures reflect several later phases of building.',
    ],
    sources: [
      { title: 'Archaeological Survey of India, Ruined Fort (Kangra)', url: 'https://ignca.gov.in/Asi_data/84884.pdf' },
      { title: 'District Kangra, History', url: 'https://hpkangra.nic.in/history/' },
    ],
  },
  {
    id: 'biruni-nandana', year: 1020, date: 'early eleventh century',
    title: 'Al-Biruni measures the Earth', place: 'Nandana • Salt Range',
    coordinates: [73.236, 32.728], era: 'sultanates', category: 'culture',
    summary: 'The scholar describes how a mountain near Nandana could serve as a surveying instrument.',
    body: [
      'Al-Biruni described measuring the height of a mountain and then observing how far below the horizontal its distant horizon lay. Geometry turned those two observations into an estimate of Earth’s radius.',
      'He reported doing the work at Nandana in the Salt Range. His broader writing on South Asia also drew on study of Sanskrit learning and conversations with people he encountered.',
    ],
    sources: [
      { title: 'University of Chicago Press, Geodesy in The History of Cartography', url: 'https://press.uchicago.edu/books/hoc/HOC_V2_B1/HOC_VOLUME2_Book1_chapter8.pdf' },
      { title: 'Columbia University Libraries, Alberuni’s India', url: 'https://www.columbia.edu/cu/lweb/digital/collections/cul/texts/ldpd_5949073_001/pages/ldpd_5949073_001_00000373.html' },
    ],
  },
  {
    id: 'hujwiri-lahore', year: 1075, date: 'eleventh century',
    title: 'Ali Hujwiri writes in Lahore', place: 'Lahore • Ravi',
    coordinates: [74.307, 31.578], era: 'sultanates', category: 'faith',
    summary: 'The Sufi teacher remembered as Data Ganj Bakhsh leaves an influential Persian work.',
    body: [
      'After traveling widely, Ali Hujwiri settled in Lahore and wrote the Kashf al-Mahjub. Its discussion of practices, ideas, and earlier teachers makes it an important surviving Persian account of Sufism.',
      'Hujwiri probably died between 1073 and 1077. His Lahore shrine became a lasting center of pilgrimage and devotion.',
    ],
    sources: [
      { title: 'Encyclopaedia Iranica, Ali Hujwiri', url: 'https://www.iranicaonline.org/articles/hojviri-abul-hasan-ali/' },
      { title: 'Encyclopaedia Iranica, Kashf al-Mahjub', url: 'https://www.iranicaonline.org/articles/kasf_al_mahjub_hojviri/' },
    ],
  },
  {
    id: 'ghurids-lahore', year: 1186, date: '1186',
    title: 'The Ghurids take Lahore', place: 'Lahore • Ravi',
    coordinates: [74.315, 31.588], era: 'sultanates', category: 'power',
    summary: 'The fall of Khusraw Malik ends the Ghaznavid dynasty in its last capital.',
    body: [
      'After losing its former center in Ghazna, the dynasty held on in Punjab. Khusraw Malik’s Lahore court still patronized Persian letters while the Ghurids expanded into the region.',
      'Khusraw Malik surrendered Lahore in 1186. Ghurid power in Punjab helped prepare the ground for new centers of rule in northern India in the early thirteenth century.',
    ],
    sources: [ghaznavids, sultanate],
  },
  {
    id: 'iltutmish-uch', year: 1228, date: '1228',
    title: 'Delhi takes Uch and Multan', place: 'Uch Sharif • lower Punjab',
    coordinates: [71.065, 29.232], era: 'sultanates', category: 'power',
    summary: 'Iltutmish displaces Nasir al-Din Qabacha from key centers on the lower rivers.',
    body: [
      'After the Ghurid empire fragmented, Qabacha held strongpoints in the lower Indus and Punjab. His authority competed with that of Iltutmish, the ruler at Delhi.',
      'In 1228 Iltutmish took Qabacha’s major centers, drawing Multan and Uch into the Delhi Sultanate. Control of that frontier would continue to shift amid local rivalry and Mongol pressure.',
    ],
    sources: [
      multan,
      sultanate,
      { title: 'Islam Museum, Iltutmish Takes Multan from Qabacha', url: 'https://www.islam.museum/en/event/iltutmish-multan-625/' },
    ],
  },
  {
    id: 'mongols-lahore', year: 1241, date: '1241',
    title: 'The Mongol sack of Lahore', place: 'Lahore • Ravi',
    coordinates: [74.315, 31.588], era: 'sultanates', category: 'power',
    summary: 'Lahore suffers a devastating siege as Central Asian campaigns reach the Punjab frontier.',
    body: [
      'A Mongol army entered the Punjab and sacked Lahore. Medieval chroniclers record the destruction of a city whose commercial and strategic links also left it exposed to attack.',
      'Further raids and repeated changes of control affected the routes and rural districts around Lahore, Dipalpur, and Multan for generations.',
    ],
    sources: [
      sultanate,
      { title: 'Pratyay Nath, War, Strategy, and Environment on South Asia’s Northwestern Frontier', url: 'https://usnwc.edu/_images/portals/0/FacultyMembers/Stone-David-R/Jeremy_Black_Ed_The_Practice_of_Strategy1d81.pdf' },
    ],
  },
  {
    id: 'farid-pakpattan', year: 1265, date: 'c. 1265',
    title: 'Baba Farid and the voices of Pakpattan', place: 'Ajodhan (Pakpattan) • near the Sutlej',
    coordinates: [73.387, 30.347], era: 'sultanates', category: 'faith', featured: true,
    summary: 'A Chishti teaching center anchors a Punjabi devotional tradition that later enters Sikh scripture.',
    body: [
      'Farid al-Din Masud, known as Baba Farid, taught at Ajodhan, a stopping place on the route between Multan and Delhi. Disciples traveled from his communal lodge and extended the Chishti network across northern India.',
      'Guru Arjan’s 1604 compilation of the Adi Granth includes verses under Farid’s name. Scholars have proposed that some or all may come from a later Chishti teacher called Farid Sani. The collection preserves the verses as part of the sacred poetry received in Sikh tradition.',
      'Farid’s shrine remains at the center of Pakpattan’s civic and devotional life.',
    ],
    sources: [
      { title: 'Gerhard Böwering, Farid al-Din Masud, Encyclopaedia Iranica', url: 'https://www.iranicaonline.org/articles/ganj-e-sakar-farid-al-din-masud/' },
      { title: 'Punjab Auqaf & Religious Affairs Department, Baba Farid’s shrine', url: 'https://auqaf.punjab.gov.pk/shrine-baba-farid' },
    ],
  },
  {
    id: 'dipalpur-tughluq', year: 1320, date: '1320',
    title: 'A frontier governor founds the Tughluq dynasty', place: 'Dipalpur · Bari Doab',
    coordinates: [73.654, 30.669], era: 'sultanates', category: 'power',
    summary: 'Ghazi Malik, governor of Dipalpur, takes Delhi and becomes Sultan Ghiyas al-Din Tughluq.',
    body: [
      'As Khalji rule unravelled in Delhi, Ghazi Malik moved against the new ruler Khusrau Khan from his base in Punjab. His victory in 1320 brought him to the throne as Ghiyas al-Din Tughluq.',
      'Dipalpur was one of the northwestern posts through which the sultanate defended approaches to its capital. The governor’s rise shows how frontier soldiers and officials could reshape the politics of Delhi.',
    ],
    mapNote: 'Dipalpur marks Ghazi Malik’s provincial base. The succession took place in Delhi later that year.',
    sources: [
      { title: 'UNESCO · History of Civilizations of Central Asia, Volume IV, Part I, The Delhi Sultanate', url: 'https://unesdoc.unesco.org/ark:/48223/pf0000111664' },
      sultanate,
    ],
  },
  {
    id: 'rukn-alam', year: 1322, date: '1320–1324',
    title: 'Glazed brick above Multan', place: 'Shah Rukn-e-Alam’s tomb • Multan',
    coordinates: [71.471, 30.199], era: 'sultanates', category: 'culture', featured: true,
    summary: 'A monumental mausoleum joins regional craftsmanship with a powerful Sufi tradition.',
    body: [
      'An octagonal brick base, a smaller upper tier, and a dome rise over the old fort. Bands of blue, turquoise, and white tiles mark the exterior, showing the work of craftspeople who adapted glazed ornament to the city’s brick architecture.',
      'The building is generally credited to Ghiyas al-Din Tughluq, who rose to power from the Punjab frontier. It became the burial place of Shah Rukn-e-Alam, a prominent Suhrawardi Sufi and grandson of the Multan teacher Baha al-Din Zakariya.',
      'The 1320–1324 range dates the building campaign. The saint died later, in 1335.',
    ],
    sources: [
      { title: 'UNESCO World Heritage Centre, Tomb of Shah Rukn-e-Alam', url: 'https://whc.unesco.org/en/tentativelists/1884/' },
      { title: 'Archnet, Shah Rukn-e Alam ka Maqbara', url: 'https://next.archnet.org/sites/5013' },
    ],
  },
  {
    id: 'uch-shrines', year: 1350, date: 'fourteenth century',
    title: 'The shrines of Uch', place: 'Uch Sharif • lower Punjab',
    coordinates: [71.065, 29.232], era: 'sultanates', category: 'faith',
    summary: 'Tombs and a mosque record generations of Sufi teaching and patronage near the lower rivers.',
    body: [
      'The group of monuments in Uch includes the tomb and mosque of Jalaluddin Bukhari. Glazed floral and geometric patterns and carved wood survive alongside brickwork.',
      'Patrons and craftspeople continued building in the following centuries. The mausoleum of Bibi Jawindi, a descendant in the Bukhari family, was added around the end of the fifteenth century.',
    ],
    sources: [
      { title: 'UNESCO World Heritage Centre, Tombs and Mosque of Uch Sharif', url: 'https://whc.unesco.org/en/tentativelists/1883/' },
    ],
  },
  {
    id: 'timur-punjab', year: 1398, date: '1398',
    title: 'Timur crosses Punjab', place: 'Tulamba • lower Ravi',
    coordinates: [72.240, 30.525], era: 'sultanates', category: 'power',
    summary: 'The invasion that culminates at Delhi first brings destruction to settlements across Punjab.',
    body: [
      'Timur’s invading army crossed the Indus and advanced through Punjab toward Delhi. Towns on the route, including Tulamba, suffered demands for payment, plunder, and violence.',
      'The campaign further weakened Tughluq control. In its aftermath Khizr Khan, a ruler with a base at Multan, eventually took Delhi and established the Sayyid dynasty in 1414.',
    ],
    sources: [
      sultanate,
      { title: 'Elliot and Dowson, The History of India, Volume III, Persian Texts in Translation', url: 'https://persian.packhum.org/text/080201013/4' },
    ],
  },
  {
    id: 'langah-multan', year: 1445, date: 'c. 1445',
    title: 'A Langah sultanate at Multan', place: 'Multan • lower Punjab',
    coordinates: [71.470, 30.198], era: 'sultanates', category: 'power',
    summary: 'Rai Sahra Langah establishes a regional dynasty centered on Multan.',
    body: [
      'A struggle over control of Multan brought Rai Sahra to power under the regnal name Qutb al-Din. The Langah rulers governed independently while Delhi’s authority in the region weakened.',
      'This regional court grew at an old trading junction with its own literary and shrine networks. Its rise is one example of the political reorganization of northwestern South Asia in the fifteenth century.',
    ],
    sources: [
      { title: 'Azmi Özcan, Lengâhlar, TDV İslâm Ansiklopedisi', url: 'https://islamansiklopedisi.org.tr/lengahlar' },
      { title: 'Ahmad Nabi Khan, Multan: Its Brief History and Persian and Arabic Inscriptions', url: 'https://www.ignca.gov.in/Asi_data/75096.pdf' },
    ],
  },
  {
    id: 'lodi-sirhind', year: 1451, date: '1451',
    title: 'A Punjab governor takes Delhi', place: 'Sirhind • eastern Punjab',
    coordinates: [76.391, 30.635], era: 'sultanates', category: 'power',
    summary: 'Bahlul Lodi rises from the Punjab frontier to found the last dynasty of the Delhi Sultanate.',
    body: [
      'Bahlul Lodi built a regional power base in Punjab, where he had held Sirhind and Lahore. When the last Sayyid ruler withdrew from Delhi, Bahlul took the throne in 1451.',
      'The Lodis ruled until Babur’s victory at Panipat in 1526. Their rise followed a period of movement and settlement by Afghan families on the Punjab and Ganges plains.',
    ],
    mapNote: 'The pin marks Sirhind, part of Bahlul’s political base. His accession took place in Delhi.',
    sources: [
      sultanate,
      { title: 'Gazetteer of India, History of Punjab', url: 'https://cdnbbsr.s3waas.gov.in/s3d79c6256b9bdac53a55801a066b70da3/uploads/2020/10/2020102647.pdf' },
    ],
  },
];
