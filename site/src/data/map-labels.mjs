// Settlement locations are generalized reference points. Date ranges control when
// the atlas introduces a name, using the chronology's dated stories and the local
// histories cited below. They do not represent precise foundation dates.
// Natural Earth populated places: https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/
// Amritsar: https://amritsar.nic.in/history/
// Chandigarh: https://chandigarh.gov.in/about-us/home.html
// Lyallpur/Faisalabad: https://ctpfsd.gop.pk/public/index.php/AboutFaisalabad
// Talwandi/Nankana Sahib: https://nankana.punjab.gov.pk/our_history
export const settlements = [
  // Name, longitude, latitude, detail level, first map year, optional last year.
  ['Lahore', 74.32, 31.59, 1, 1075],
  ['Amritsar', 74.88, 31.62, 1, 1604],
  ['Multan', 71.47, 30.20, 1, 714],
  ['Peshawar', 71.52, 34.02, 1, 1000],
  ['Delhi', 77.23, 28.66, 1, 1200],
  ['Srinagar', 74.80, 34.08, 1, 1339],
  ['Taxila', 72.83, 33.74, 1, -600, 650],
  ['Harappa', 72.87, 30.63, 1, -3300, -1700],
  ['Mohenjo-daro', 68.14, 27.33, 1, -2600, -1900],
  ['Kabul', 69.21, 34.56, 2, 1200],
  ['Jammu', 74.86, 32.73, 2, 1500],
  ['Rawalpindi', 73.05, 33.60, 2, 1800],
  ['Sialkot', 74.54, 32.50, 2, 1200],
  ['Anandpur Sahib', 76.50, 31.24, 2, 1665],
  ['Jalandhar', 75.58, 31.33, 2, 600],
  ['Ludhiana', 75.85, 30.90, 2, 1500],
  ['Bahawalpur', 71.68, 29.39, 2, 1750],
  ['Chandigarh', 76.80, 30.74, 2, 1952],
  ['Lyallpur', 73.08, 31.42, 2, 1892, 1976],
  ['Faisalabad', 73.08, 31.42, 2, 1977],
  ['Ramdaspur', 74.88, 31.62, 2, 1577, 1603],
  ['Nankana Sahib', 73.70, 31.45, 2, 1600],
  ['Talwandi', 73.70, 31.45, 2, 1469, 1599],
  ['Patiala', 76.40, 30.33, 2, 1763],
  ['Sirhind', 76.39, 30.64, 2, 1451],
  ['Kangra', 76.26, 32.09, 2, 1009],
  ['Kalibangan', 74.13, 29.47, 2, -3000, -1800],
  ['Ganweriwala', 71.15, 28.60, 2, -2600, -1900],
  ['Rakhigarhi', 76.11, 29.29, 2, -2600, -1900],
  ['Takht-i-Bahi', 71.947, 34.320, 2, 1, 700],
  ['Sanghol', 76.381, 30.790, 2, 1, 200],
  ['Uch Sharif', 71.06, 29.23, 2, 1228],
  ['Dera Ismail Khan', 70.90, 31.83, 2, 1838],
  ['Leh', 77.58, 34.17, 2, 1700],
  ['Gujranwala', 74.19, 32.16, 3, 1760],
  ['Kasur', 74.45, 31.12, 3, 1500],
  ['Dipalpur', 73.654, 30.669, 3, 1320],
  ['Chiniot', 72.98, 31.72, 3, 1650],
  ['Kartarpur Sahib', 74.96, 32.09, 3, 1521],
  ['Batala', 75.20, 31.82, 3, 1500],
  ['Gurdaspur', 75.40, 32.04, 3, 1700],
  ['Kiratpur Sahib', 76.57, 31.19, 3, 1627],
  ['Goindwal Sahib', 75.15, 31.37, 3, 1552],
  ['Jhelum', 73.73, 32.94, 3, 1500],
  ['Gujrat', 74.08, 32.57, 3, 1600],
  ['Malerkotla', 75.88, 30.53, 3, 1660],
  ['Ajodhan', 73.39, 30.35, 3, 1265, 1550],
  ['Pakpattan', 73.39, 30.35, 3, 1551],
  ['Attock Fort', 72.234, 33.892, 3, 1581],
  // The original town was destroyed by the Indus in the 1909 flood.
  ['Dera Ghazi Khan', 70.783, 30.050, 3, 1500, 1909],
  ['Dera Ghazi Khan', 70.64, 30.05, 3, 1910],
  ['Rohtas Fort', 73.59, 32.97, 3, 1541],
  ['Faridkot', 74.76, 30.67, 3, 1808],
  ['Ferozepur', 74.60, 30.93, 3, 1838],
  ['Bhatinda', 74.95, 30.21, 3, 1951, 2010],
  ['Bathinda', 74.95, 30.21, 3, 2011],
  ['Kurukshetra', 76.834, 29.963, 3, 1947],
  ['Sunet', 75.806, 30.884, 3, -1000, -600],
  ['Ambala', 76.78, 30.38, 3, 1500],
  ['Panipat', 76.97, 29.39, 3, 1526],
  ['Bikaner', 73.31, 28.02, 3, 1490],
];

// Regional relief labels denote physical areas rather than historical borders.
// Punjab Spatial Strategy physical geography: https://urbanunit.gov.pk/Download/publications/Files/12/2021/SEA%20of%20PSS_FD.pdf
export const landforms = [
  // Name, longitude, latitude, angle, minimum detail level.
  ['Kashmir Valley', 74.85, 34.46, -13, 1],
  ['Hindu Kush', 69.30, 36.20, -17, 1],
  ['Himalaya', 78.67, 33.90, -14, 1],
  ['Thar Desert', 72.90, 27.90, -10, 1],
  ['Indus Plain', 68.78, 25.70, 18, 2],
  ['Sulaiman Range', 69.48, 31.16, -63, 2],
  ['Karakoram', 76.47, 36.15, -13, 2],
  ['Pir Panjal Range', 74.37, 33.53, -24, 2],
  ['Pothohar Plateau', 72.82, 33.36, -12, 2],
  ['Salt Range', 72.17, 32.67, -6, 2],
  ['Shivalik Hills', 77.85, 31.32, -22, 2],
  ['Cholistan', 71.77, 28.63, 2, 2],
  ['Khyber Pass', 71.10, 34.11, 0, 3],
  ['Kangra Valley', 76.46, 32.32, -15, 3],
  ['Thal Desert', 71.36, 31.41, -64, 3],
];

export const panjabPlainAnchors = [[73.65, 29.30, -9], [74.75, 30.15, -9], [72.57, 30.65, -12], [74.45, 30.05, -9]];

// The doabs label the country between rivers during the periods in which the
// atlas uses these historical names. The points are representative, not extents.
// Grewal and Banga, Journal of Punjab Studies 11: https://punjab.global.ucsb.edu/research/journal/volume-11
export const doabs = [
  ['Sindh Sagar Doab', 71.53, 31.85, -60],
  ['Chaj Doab', 72.96, 32.28, -35],
  ['Rechna Doab', 72.75, 31.40, -34],
  ['Bari Doab', 73.93, 31.02, -29],
  ['Bist Doab', 75.69, 31.37, 9],
];

// Candidate anchors along the bundled modern river centerlines.
export const riverNames = [
  ['Jhelum', 1, [[73.601, 33.310], [72.781, 32.459], [72.140, 31.250], [74.897, 34.018]]],
  ['Chenab', 1, [[74.469, 32.701], [73.320, 32.130], [71.662, 30.575], [75.700, 33.170], [76.840, 32.649], [75.833, 33.377]]],
  ['Ravi', 1, [[74.552, 31.829], [73.061, 30.818], [72.590, 30.595], [75.260, 32.151], [76.557, 32.326]]],
  ['Beas', 1, [[76.935, 31.720], [75.779, 32.018], [75.241, 31.468], [77.195, 32.259]]],
  ['Sutlej', 1, [[75.571, 30.976], [73.990, 30.490], [77.951, 31.573], [72.181, 29.699], [78.931, 31.671], [80.050, 31.270], [81.289, 30.800]]],
  ['Indus', 1, [[70.768, 30.689], [71.279, 32.320], [69.879, 28.541], [74.723, 35.799], [69.396, 28.176], [67.664, 24.106]]],
  ['Panjnad', 2, [[70.848, 29.228], [70.746, 29.136], [70.949, 29.266]]],
  ['Yamuna', 2, [[77.580, 30.430], [77.530, 28.239], [78.435, 26.996]]],
  ['Ganges', 3, [[78.696, 27.972], [80.554, 26.251]]],
  ['Chambal', 3, [[78.371, 26.851], [76.284, 25.627]]],
];

// Name, surface kind, and representative anchors for the rotating overview.
export const worldLabels = [
  ['Asia', 'land', [[94, 48], [104, 47], [66, 46], [124, 49]]],
  ['Europe', 'land', [[19, 50], [25, 54], [12, 48]]],
  ['Africa', 'land', [[18, 8], [24, 0], [14, 11]]],
  ['North America', 'land', [[-106, 47], [-95, 47], [-120, 49], [-104, 35]]],
  ['South America', 'land', [[-61, -16], [-67, -14], [-51, -13]]],
  ['Australia', 'land', [[134, -25], [140, -26], [122, -25]]],
  ['Antarctica', 'land', [[32, -79], [-115, -81], [128, -79]]],
  ['Pacific Ocean', 'water', [[-157, 12], [166, 24], [-112, -18], [158, -31]]],
  ['Atlantic Ocean', 'water', [[-36, 22], [-25, -19], [-45, 44]]],
  ['Indian Ocean', 'water', [[79, -16], [66, 0], [92, -27]]],
  ['Southern Ocean', 'water', [[23, -63], [-103, -64], [133, -64]]],
  ['Arctic Ocean', 'water', [[24, 83], [-128, 79], [169, 79]]],
  ['Arabian Sea', 'water', [[65, 17], [62, 19]]],
  ['Bay of Bengal', 'water', [[88, 15], [88, 18]]],
];
