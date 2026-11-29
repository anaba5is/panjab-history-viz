import { prepareLine, grow } from './scene-line.mjs';

const sequence = ['Jhelum', 'Chenab', 'Ravi', 'Beas', 'Sutlej'];
const interval = 1010;
const duration = 6000;
const minimumPhaseTime = 700;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const empty = { type: 'FeatureCollection', features: [] };

export function openingRiverSequence(map, host, rivers, refresh, announce) {
  const atlas = host.parentElement;
  const panel = atlas.querySelector('#river-opening');
  const caption = panel.querySelector('#river-opening-caption');
  const skip = panel.querySelector('button');
  const controls = atlas.querySelectorAll('#chronology, #event-panel, .masthead-actions, #map-tools');
  const paths = new Map(rivers.filter(record => sequence.includes(record.name))
    .map(record => [record.name, record.lines.filter(line => line.length > 1).map(prepareLine)]));
  const source = () => map.getSource('opening-water');

  let animation = 0;
  let started = 0;
  let phaseStarted = 0;
  let phase = 0;
  let painted = 0;
  let introduced = [];
  let running = false;
  let settledZoom;

  function stop({ settle = true } = {}) {
    if (!running) return;
    running = false;
    cancelAnimationFrame(animation);
    const restoreFocus = panel.contains(document.activeElement);
    map.stop();
    if (settle) map.jumpTo({ zoom: settledZoom });
    panel.hidden = true;
    atlas.removeAttribute('data-river-opening');
    atlas.removeAttribute('data-river-phase');
    for (const control of controls) control.inert = false;
    source().setData(empty);
    introduced = [];
    refresh();
    announce('Atlas ready. Follow the timeline or open the current story.');
    if (restoreFocus) atlas.querySelector('#read').focus({ preventScroll: true });
    return true;
  }

  function paint(phase, elapsed) {
    introduced = sequence.slice(0, phase + 1);
    if (atlas.dataset.riverPhase !== String(phase)) {
      atlas.dataset.riverPhase = String(phase);
      caption.textContent = sequence[phase] ?? 'Panj-āb · five waters';
    }
    const features = introduced.map((name, index) => ({
      type: 'Feature',
      properties: { name },
      geometry: {
        type: 'MultiLineString',
        coordinates: (paths.get(name) ?? []).map(line => grow(line, Math.max(.002, (elapsed - index * interval) / (interval * .84)))),
      },
    }));
    source().setData({ type: 'FeatureCollection', features });
    refresh();
  }

  function tick(now) {
    if (!running) return;
    const elapsed = now - started;
    if (reduced()) {
      map.stop();
      map.jumpTo({ zoom: settledZoom });
      skip.textContent = 'Continue to atlas';
      paint(sequence.length, duration);
      return;
    }
    if (phase === sequence.length && elapsed > duration && now - phaseStarted >= minimumPhaseTime) {
      stop();
      return;
    }
    if (now - painted >= 38) {
      painted = now;
      if (phase < sequence.length && elapsed >= (phase + 1) * interval && now - phaseStarted >= minimumPhaseTime) {
        phase += 1;
        phaseStarted = now;
      }
      paint(phase, phase * interval + now - phaseStarted);
    }
    animation = requestAnimationFrame(tick);
  }

  function start() {
    if (running) return;
    running = true;
    started = performance.now();
    phaseStarted = started;
    phase = 0;
    painted = 0;
    atlas.dataset.riverOpening = '';
    panel.hidden = false;
    for (const control of controls) control.inert = true;
    settledZoom = map.getZoom();
    const staticScene = reduced();
    skip.textContent = staticScene ? 'Continue to atlas' : 'Skip opening';
    announce('Panj-āb. The five rivers are Jhelum, Chenab, Ravi, Beas and Sutlej.');
    if (staticScene) {
      paint(sequence.length, duration);
      return;
    }
    map.jumpTo({ zoom: settledZoom - .66 });
    map.easeTo({ zoom: settledZoom, duration: duration - 260, easing: t => t * t * (3 - 2 * t) });
    paint(0, 0);
    animation = requestAnimationFrame(tick);
  }

  skip.addEventListener('click', () => stop());
  return { start, stop, get active() { return running; }, get names() { return introduced; } };
}
