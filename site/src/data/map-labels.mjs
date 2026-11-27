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
  ['Rakhigarhi', 76.11, 29.29, 2, -2600, -1900],
  ['Uch Sharif', 71.06, 29.23, 2, 1228],
  ['Gujranwala', 74.19, 32.16, 3, 1760],
  ['Kasur', 74.45, 31.12, 3, 1500],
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
  ['Attock', 72.24, 33.89, 3, 1580],
  ['Dera Ghazi Khan', 70.64, 30.05, 3, 1500],
  ['Rohtas Fort', 73.59, 32.97, 3, 1541],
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
  ['Pothohar Plateau', 72.82, 33.36, -12, 2],
  ['Salt Range', 72.17, 32.67, -6, 2],
  ['Shivalik Hills', 77.85, 31.32, -22, 2],
  ['Cholistan', 71.77, 28.63, 2, 2],
  ['Khyber Pass', 71.10, 34.11, 0, 3],
  ['Kangra Valley', 76.46, 32.32, -15, 3],
];

export const panjabPlainAnchors = [[73.65, 29.30, -9], [74.75, 30.15, -9], [72.57, 30.65, -12]];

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

// Candidate anchors along the bundled Natural Earth river centerlines.
export const riverNames = [
  ['Jhelum', 1, [[73.60, 33.31, 65], [72.78, 32.46, -33], [72.14, 31.25, 82], [74.90, 34.02, -19]]],
  ['Chenab', 1, [[74.47, 32.70, -29], [73.32, 32.13, -32], [71.66, 30.58, -54], [75.70, 33.17, -10], [76.84, 32.65, 32]]],
  ['Ravi', 1, [[74.55, 31.83, -22], [73.06, 30.82, -32], [72.59, 30.60, -19], [75.26, 32.15, -27], [76.55, 32.32, 8]]],
  ['Beas', 1, [[76.93, 31.72, 0], [75.78, 32.02, 6], [75.24, 31.47, -49], [77.19, 32.26, 71]]],
  ['Sutlej', 1, [[75.57, 30.98, -8], [73.99, 30.49, -37], [77.95, 31.55, -9], [72.18, 29.70, -19], [78.93, 31.67, -19], [80.05, 31.27, 20]]],
  ['Indus', 1, [[70.77, 30.69, 76], [71.28, 32.32, 75], [69.88, 28.54, -29], [74.72, 35.80, 2]]],
  ['Yamuna', 2, [[77.58, 30.43, 62], [77.53, 28.24, 64], [78.43, 26.99, 15]]],
  ['Ganges', 3, [[78.70, 27.99, 39], [80.55, 26.25, 38]]],
];

export const worldLabels = [
  ['Arabian Sea', 66.30, 16.00, 0, 1],
  ['Bay of Bengal', 88.90, 16.40, 0, 1],
  ['Indian Ocean', 78.00, 0.00, 0, 1],
];
