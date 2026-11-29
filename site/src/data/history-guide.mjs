// The selected events supply the maps, images, dates and sources for each chapter.
export const chapters = [
  {
    id: 'origins',
    title: 'From camps to river cities',
    intro: 'A scatter of stone tools in the Potwar foothills, furrows at Kalibangan and brick drains at Harappa tell different parts of the story of early settlement.',
    paragraphs: [
      'Begin above the Soan, where flakes of quartzite mark an open-air occupation. Thousands of years later, on the Ghaggar plain, intersecting furrows preserve a moment in the work of a farming settlement. The visits are separated by millennia, and each kind of evidence tells us something different about how people used the land.',
      'Harappa on an old Ravi channel and Rakhigarhi farther east both grew into cities. Their workshops, houses and burials give us a way to compare urban life across the Indus world. The changing pottery at Bhagwanpura helps bring the story forward to the settlements that followed.',
    ],
    cover: 'harappa-city',
    stops: ['riwat-tools', 'kalibangan-field', 'harappa-city', 'rakhigarhi-settlement', 'bhagwanpura-pottery'],
  },
  {
    id: 'crossroads',
    title: 'Across the Indus',
    intro: 'From the Jhelum crossing to the Buddhist stonework of Sanghol, the northwestern approaches connect the Punjab plains with nearby hills and valleys.',
    paragraphs: [
      'Persian inscriptions name Gandāra and Hinduš at the eastern reaches of the Achaemenid Empire. Later Greek accounts follow a Macedonian army through Taxila to the Jhelum, where it encountered Porus. At Sirkap, the grid of streets and the remains of homes and temples offer a view of urban life after the campaigns.',
      'The monastery at Takht-i-Bahi sits on a ridge above the plain west of the Indus. At Sanghol, far to the east, carved pillars once stood around a stupa. Put the two on the same map to see the reach of Buddhist institutions across very different settings.',
    ],
    cover: 'sirkap',
    stops: ['darius-indus', 'hydaspes', 'sirkap', 'takht-i-bahi', 'sanghol-stupa'],
  },
  {
    id: 'sultanates',
    title: 'Shrines, forts and sultanates',
    intro: 'A survey from a Salt Range mountain and a Sufi lodge at a stopping place on the Multan–Delhi route reveal two ways of reading the same landscape.',
    paragraphs: [
      'At Nandana, al-Biruni used the height of a mountain and the angle of the horizon in his account of measuring Earth. At Ajodhan, now Pakpattan, people gathered around the Chishti teacher Baba Farid. In Multan, glazed tiles on the tomb of Shah Rukn-e-Alam show how craftspeople worked with the brick architecture of the lower plains.',
      'Looking north to the Kashmir Valley and east to Sirhind brings two more centres into view. Shah Mir established a sultanate in the valley. A century later, Bahlul Lodi drew on his position in Punjab to take Delhi. Both stories come into focus when the plains, foothills and mountain valleys appear together.',
    ],
    cover: 'rukn-alam',
    stops: ['biruni-nandana', 'farid-pakpattan', 'rukn-alam', 'shah-mir-kashmir', 'lodi-sirhind'],
  },
  {
    id: 'gurus',
    title: 'The Gurus and Mughal Panjab',
    intro: 'Congregations, a frontier fort, a scripture and a city mosque record lives unfolding across the same rivers and roads.',
    paragraphs: [
      'At Kartarpur, Guru Nanak made a settlement on the Ravi a place of worship, work and shared meals. Near Jhelum, Sher Shah Suri built Rohtas Fort where the hills meet the plains. The two sites show how the same river country could sustain a new community and give a ruler control over a crossing.',
      'The Ādi Granth was installed in Amritsar in 1604, bringing hymns by the Gurus and other devotional poets into a single scripture. In Lahore, the Wazir Khan Mosque took shape along a street to the fort. Farther east, Chakk Nanaki began in the Shivalik foothills and grew into part of Anandpur Sahib.',
    ],
    cover: 'adi-granth',
    stops: ['kartarpur-community', 'rohtas-suri', 'adi-granth', 'wazir-khan-mosque', 'anandpur-founded'],
  },
  {
    id: 'khalsa',
    title: 'From Anandpur to Lahore',
    intro: 'The founding of the Khalsa, the rise of the Sikh misls and the villages of Waris Shah’s Heer offer three views of eighteenth-century Panjab.',
    paragraphs: [
      'Sikh tradition remembers Guru Gobind Singh initiating the Panj Piare at Anandpur and receiving initiation in turn. At Muktsar, the story of Mai Bhago and the Forty gives the movement between the foothills and the plains a human scale.',
      'Across the Indus, Ahmad Shah Durrani’s rise brought new campaigns into Punjab. Lahore and Multan came under Durrani authority in 1752. Sikh chiefs took Lahore in 1765. Around the same time, Waris Shah wrote his version of Heer, with ferries, fields and households that evoke life in the Chenab country.',
    ],
    cover: 'khalsa-founded',
    stops: ['khalsa-founded', 'mai-bhago-muktsar', 'durrani-punjab', 'misls-take-lahore', 'heer-waris-shah'],
  },
  {
    id: 'empire',
    title: 'A kingdom centred on Lahore',
    intro: 'The Indus crossing at Attock, the trading centre of Multan and a treaty over the Sutlej show how the Lahore kingdom took shape.',
    paragraphs: [
      'Ranjit Singh entered Lahore in 1799 with support from Sada Kaur and assumed the title of maharaja in 1801. The city gave him a political centre. The Treaty of Amritsar later constrained his claims east of the Sutlej, where princely houses retained separate administrations under Company protection.',
      'Attock controlled an important Indus crossing on the road toward Peshawar. Multan connected the plains with Sindh and country west of the Indus. At Sobraon, the Sutlej became a battlefield and the crossing linked the Sikh army’s positions to its retreat.',
    ],
    cover: 'ranjit-singh-lahore',
    stops: ['ranjit-singh-lahore', 'treaty-amritsar', 'attock-indus-crossing', 'multan-sikh-empire', 'sobraon-sutlej'],
  },
  {
    id: 'colonial',
    title: 'Rails, canals and resistance',
    intro: 'British rule changed who could travel, settle and farm across the plains. Panjabis organized in response, from village meetings to the Pacific coast.',
    paragraphs: [
      'Rail service between Amritsar and Lahore began in 1862. Decades later, the canal colonies brought irrigated fields and planned market towns to western Punjab. Colonial officials allocated the new farmland, while restrictions narrowed the use of land by pastoral communities already living there.',
      'In Vancouver, passengers of the Komagata Maru contested Canadian immigration rules. In Amritsar, British troops fired on a Vaisakhi gathering at Jallianwala Bagh. At Mugowal in the Hoshiarpur district, the Ad Dharm movement began organizing for dignity and political recognition in the face of caste exclusion.',
    ],
    cover: 'canal-colonies',
    stops: ['amritsar-lahore-railway', 'canal-colonies', 'komagata-maru', 'jallianwala-bagh', 'ad-dharm-mugowal'],
  },
  {
    id: 'modern',
    title: 'A border through the plains',
    intro: 'Partition placed Lahore and Amritsar in different countries. Camps, new state boundaries and a pilgrim corridor show how people lived with the division.',
    paragraphs: [
      'Refugees arriving from India found shelter and relief at Walton, outside Lahore. At Kurukshetra, families arriving from Pakistan waited for resettlement. The two stops bring the border into view from both directions and give a sense of the work that began after a family reached safety.',
      'Indian Punjab was reorganized in 1966, with Chandigarh as a shared capital of Punjab and Haryana. The opening of the Kartarpur Corridor in 2019 made a regulated crossing possible for registered pilgrims travelling from India to the shrine beside the Ravi.',
    ],
    cover: 'partition-punjab',
    stops: ['partition-punjab', 'walton-refugee-camp', 'kurukshetra-refugee-camp', 'punjabi-suba', 'kartarpur-corridor'],
  },
];

// Journeys pair dated map scenes. The order links the stories editorially.
export const journeys = [
  {
    id: 'water',
    title: 'Water and the making of Panjab',
    span: 'c. 2600 BCE–2010 CE',
    intro: 'An old Ravi channel, the canals of the Chenab Colony and a dam on the Sutlej show how people have lived with and redirected the rivers.',
    paragraphs: [
      'Harappa opens a view of early urban life on a floodplain. The canal colonies show a later state remaking the land between rivers. After Partition, a treaty set rules for sharing the basin, and the Bhakra Dam changed irrigation far downstream from its reservoir.',
      'End where floodwater spread across southern Punjab in 2010. These are dated views of a shared river system. The physical rivers on the globe provide a present-day reference, and historical channels could follow different courses.',
    ],
    cover: 'bhakra-dam',
    stops: ['harappa-city', 'canal-colonies', 'indus-waters-treaty', 'bhakra-dam', 'indus-floods-2010'],
    captions: {
      'harappa-city': 'Find Harappa on the Ravi floodplain. The city grew beside an old channel of the river.',
      'canal-colonies': 'Find Lyallpur, now Faisalabad, in the country where canals carried Chenab water between rivers.',
      'indus-waters-treaty': 'Trace the Ravi, Beas and Sutlej east of the Jhelum and Chenab. The treaty treats the eastern and western rivers differently.',
      'bhakra-dam': 'Look upstream from the plain to the Sutlej gorge, where the dam created the Gobind Sagar reservoir.',
      'indus-floods-2010': 'Look to Muzaffargarh on the lower Indus plain, where floodwater spread across fields and settlements.',
    },
  },
  {
    id: 'lahore',
    title: 'Lahore through the centuries',
    span: 'eleventh century–1999',
    intro: 'Return to the Ravi and watch Lahore become a centre of Sufi teaching, a Mughal city, a Sikh capital and a destination across an international border.',
    paragraphs: [
      'The places to look for are close together. Ali Hujwiri’s life in Lahore and the tilework of the Wazir Khan Mosque offer different ways into the city. The political map then changes around the fort, from the Sikh chiefs of 1765 to Ranjit Singh’s capital.',
      'The railway to Amritsar puts Lahore into a wider network of cities. Partition divided that network. The inaugural Delhi–Lahore bus journey in 1999 brought the crossing back into public view for a meeting between the two prime ministers.',
    ],
    cover: 'wazir-khan-mosque',
    stops: ['hujwiri-lahore', 'wazir-khan-mosque', 'misls-take-lahore', 'ranjit-singh-lahore', 'amritsar-lahore-railway', 'partition-punjab', 'lahore-declaration'],
    captions: {
      'hujwiri-lahore': 'Start with the city on the Ravi, where Ali Hujwiri taught and wrote.',
      'wazir-khan-mosque': 'Look inside the Walled City. The mosque stands on the historic approach from Delhi Gate toward Lahore Fort.',
      'misls-take-lahore': 'Keep Lahore in view and look around it at the territories in 1765.',
      'ranjit-singh-lahore': 'Return to the fort as Lahore becomes the centre of Ranjit Singh’s kingdom.',
      'amritsar-lahore-railway': 'Look east to Amritsar. Its railway to Lahore opened in 1862.',
      'partition-punjab': 'Find Attari–Wagah between the two cities. This stop marks one crossing of the boundary drawn in 1947.',
      'lahore-declaration': 'Return to Lahore, the destination of the inaugural bus journey from Delhi.',
    },
  },
  {
    id: 'sikh-places',
    title: 'Places of Sikh community',
    span: 'early 1520s–2019',
    intro: 'Follow institutions over time through river settlements, the scripture at Amritsar and the gathering at Anandpur.',
    paragraphs: [
      'Start beside the Ravi at Kartarpur and then move to Goindwal on the Beas, where Guru Amar Das made his centre. At Amritsar, hymns were gathered into scripture and installed at Harmandir Sahib. Anandpur in the foothills gives the Khalsa’s founding its setting.',
      'Nankana Sahib became a focus of the gurdwara reform campaign during British rule. The final scene brings us back to Kartarpur, where Partition placed the settlement and its nearest Indian crossing on opposite sides of the border.',
    ],
    cover: 'kartarpur-community',
    stops: ['kartarpur-community', 'guru-amar-das-goindwal', 'adi-granth', 'khalsa-founded', 'gurdwara-reform', 'kartarpur-corridor'],
    captions: {
      'kartarpur-community': 'Find Guru Nanak’s settlement beside the Ravi.',
      'guru-amar-das-goindwal': 'Move east to the Beas, where Guru Amar Das led the community from Goindwal.',
      'adi-granth': 'Find Harmandir Sahib in Amritsar, where the Ādi Granth was installed.',
      'khalsa-founded': 'Look east to Anandpur in the Shivalik foothills near the Sutlej.',
      'gurdwara-reform': 'Locate Nankana Sahib, west of Lahore. Its shrines were a focus of the reform campaign.',
      'kartarpur-corridor': 'Return to Kartarpur across the Ravi from Dera Baba Nanak and look for the boundary between the two places.',
    },
  },
  {
    id: 'border',
    title: 'Life across the border',
    span: '1862–2019',
    intro: 'Put the old Amritsar–Lahore railway beside the new border, then visit camps and crossing points on both sides.',
    paragraphs: [
      'Start with two cities linked by rail. In 1947 the line drawn between them divided the province. The paired stops at Walton and Kurukshetra look at the months after the award through the experience of Muslim refugees from India and Hindu and Sikh refugees from Pakistan.',
      'Later stops show two forms of regulated travel. The Delhi–Lahore bus used the crossing between the old rail cities. The Kartarpur Corridor created a separate passage for registered pilgrims to a shrine on the Ravi.',
    ],
    cover: 'partition-punjab',
    stops: ['amritsar-lahore-railway', 'partition-punjab', 'walton-refugee-camp', 'kurukshetra-refugee-camp', 'lahore-declaration', 'kartarpur-corridor'],
    captions: {
      'amritsar-lahore-railway': 'Read the distance between Amritsar and Lahore before the international border was drawn.',
      'partition-punjab': 'Attari–Wagah marks the divide between the two cities. Displacement extended far beyond this crossing.',
      'walton-refugee-camp': 'Look southeast of central Lahore, where Walton received some of the people arriving from India.',
      'kurukshetra-refugee-camp': 'Move into the former East Punjab. Families arriving from Pakistan found temporary shelter at Kurukshetra.',
      'lahore-declaration': 'Lahore was the destination of the inaugural bus from Delhi in 1999.',
      'kartarpur-corridor': 'Move north of Attari–Wagah to the distinct pilgrimage crossing near Dera Baba Nanak.',
    },
  },
  {
    id: 'punjabi-words',
    title: 'Words across Panjab',
    span: 'c. 1265–1975',
    intro: 'A lodge at Pakpattan, a poem set in the Chenab country and modern print networks trace the region through its languages.',
    paragraphs: [
      'Begin with the lines attributed to Baba Farid, which survive in Sikh scripture among other places. Waris Shah gave Heer and Ranjha a detailed landscape of ferries and village life. Centuries later, Amrita Pritam addressed Waris Shah in a poem about the suffering of Partition.',
      'A Lahore journal printed plays, stories and verse in Shahmukhi Punjabi. A gathering of Saraiki writers in Multan organized around a distinct language identity in the south. Together these stops show the places where a work was written, printed or heard, or where its author lived.',
    ],
    cover: 'farid-pakpattan',
    stops: ['farid-pakpattan', 'heer-waris-shah', 'punjabi-journal-lahore', 'amrita-pritam', 'saraiki-literary-conference'],
    captions: {
      'farid-pakpattan': 'Find Pakpattan near the Sutlej, on the route between Multan and Delhi where Baba Farid taught.',
      'heer-waris-shah': 'The pin locates Malka Hans, associated with Waris Shah’s writing. The poem’s lovers belong to the Chenab country.',
      'punjabi-journal-lahore': 'Find Lahore, home of the Shahmukhi literary journal Punjabi.',
      'amrita-pritam': 'The marker is Gujranwala, Pritam’s birthplace. She also lived in Lahore before moving to India during Partition.',
      'saraiki-literary-conference': 'End in Multan, where Saraiki writers gathered to discuss a language and literary identity.',
    },
  },
];
