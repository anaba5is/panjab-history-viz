export function journeyBounds(stops) {
  const longitudes = stops.map(({ coordinates }) => coordinates[0]);
  const latitudes = stops.map(({ coordinates }) => coordinates[1]);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}
