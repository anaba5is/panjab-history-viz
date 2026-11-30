import { awardExcerpt } from './data/award-excerpt.mjs';
import { grow, prepareLine } from './scene-line.mjs';

const path = prepareLine(awardExcerpt);
const duration = 1900;
const empty = { type: 'FeatureCollection', features: [] };
const lineFeature = coordinates => ({
  type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates },
});

// The outer edge tapers into the relief. The visible award uses the archival points.
const shadeGuide = awardExcerpt.filter((point, index) => index % 3 === 0 || point === awardExcerpt.at(-1));
const tintWidths = [.23, .42, .64];
const shade = {
  type: 'FeatureCollection',
  features: [[-1, '#688f82'], [1, '#aa7d62']].flatMap(([side, color]) => tintWidths.map(width => {
    const outer = shadeGuide.map(([lon, lat], index) => {
      const remaining = shadeGuide.length - 1 - index;
      const taper = Math.min(1, index / 2, remaining / 2);
      return [lon + width * side * taper, lat];
    }).reverse();
    return {
      type: 'Feature', properties: { color },
      geometry: { type: 'Polygon', coordinates: [[...shadeGuide, ...outer, shadeGuide[0]]] },
    };
  })),
};

export function createPartitionScene(map, atlas, refresh, announce) {
  const note = atlas.querySelector('#partition-note');
  const skip = note.querySelector('button');
  let frameId;
  let active = false;

  function draw(fraction) {
    map.getSource('partition-award').setData(lineFeature(grow(path, fraction)));
  }

  function finish({ restoreFocus = true } = {}) {
    const wasPlaying = !skip.hidden;
    cancelAnimationFrame(frameId);
    if (active) {
      draw(1);
      if (wasPlaying) announce('The 1947 award line is shown between Lahore and Amritsar.');
    }
    if (restoreFocus && active && skip === document.activeElement) note.querySelector('a').focus({ preventScroll:true });
    skip.hidden = true;
    refresh();
  }

  function render(enabled) {
    if (enabled === active) return;
    active = enabled;
    note.hidden = !enabled;
    cancelAnimationFrame(frameId);
    skip.hidden = true;
    map.getSource('partition-shade').setData(enabled ? shade : empty);
    if (!enabled) {
      map.getSource('partition-award').setData(empty);
      refresh();
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }
    skip.hidden = false;
    const start = performance.now();
    draw(.005);
    function tick(now) {
      if (now - start >= duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
      }
      draw(Math.max(.005, (now - start) / duration));
      frameId = requestAnimationFrame(tick);
    }
    frameId = requestAnimationFrame(tick);
  }
  skip.addEventListener('click', event => finish({ restoreFocus: !event.detail }));
  return {
    render,
    skip() {
      if (skip.hidden || !active) return false;
      finish();
      return true;
    },
  };
}
