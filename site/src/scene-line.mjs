export function prepareLine(points) {
  const distances = [0];
  for (let index = 1; index < points.length; index++) {
    const [a, b] = points[index - 1], [c, d] = points[index];
    distances.push(distances.at(-1) + Math.hypot(c - a, d - b));
  }
  return { points, distances, length: distances.at(-1) };
}

export function grow(line, fraction) {
  const distance = line.length * Math.min(1, fraction);
  const end = line.distances.findIndex(marker => marker > distance);
  if (end < 1) return line.points;
  const [left, right] = [line.points[end - 1], line.points[end]];
  const range = line.distances[end] - line.distances[end - 1];
  const t = range ? (distance - line.distances[end - 1]) / range : 0;
  return [...line.points.slice(0, end), left.map((coordinate, i) => coordinate + (right[i] - coordinate) * t)];
}
