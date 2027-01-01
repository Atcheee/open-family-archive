import { useEffect, useLayoutEffect, useMemo, useReducer, useRef } from 'react';
import { FRAME, LEVELS, closeUp, draw, fetchCloseUp, forgetWidths, placeNames, plainName } from './geography';
import './land.css';

const INK = { water: '--water', land: '--page', shore: '--map-shore', river: '--map-river', country: '--map-country', region: '--map-region', parish: '--map-parish' };

function find(camera, width, height, markers, compact, last = new Map()) {
  if (!width || !height) return { names: [], used: last, markers };
  const taken = [], shown = [];
  for (const { x, y, groups, label, labelWidth, name } of markers) {
    const half = groups.length > 1 ? 21 : 18;
    taken.push([x - half, y - half, x + half, y + half]);
    if (label) { taken.push([label[0] - 2, label[1] - 1, label[0] + labelWidth + 2, label[1] + 19]); if (groups.length === 1) shown.push(plainName(name)); }
  }
  // The controls at the bottom.
  taken.push(compact ? [0, height - 60, width, height] : [width - 470, height - 70, width, height]);
  return { ...placeNames(camera, width, height, taken, shown, last), markers };
}

// The land and its names, under the markers. It is orientation for the eye; the list of places serves a screen reader.
export function Land({ camera, width, height, markers, compact, lang }) {
  const canvas = useRef(null), [rest, rested] = useReducer(n => n + 1, 0), [version, again] = useReducer(n => n + 1, 0);
  const ready = Boolean(closeUp());
  // The names lie on the land and move with it. New places are looked for when the map has moved or changed its size a little, though not more than eight times a second, and once more when it is at rest: then no name touches a marker or another name.
  const placed = useRef(null), was = placed.current;
  const same = was && was.width === width && was.height === height && was.compact === compact && was.lang === lang && was.ready === ready && was.version === version && was.rest === rest;
  const grown = was ? Math.max(was.camera.zoom / camera.zoom, camera.zoom / was.camera.zoom) : 1, gone = was ? Math.hypot(was.camera.x - camera.x, was.camera.y - camera.y) * camera.zoom : 0, now = performance.now();
  if (!same || grown > 1.5 || ((grown > 1.05 || gone > 36) && now - was.at > 120))
    placed.current = { at: now, camera, width, height, compact, lang, ready, version, rest, ...find(camera, width, height, markers, compact, was?.used) };
  const { names, camera: from } = placed.current;
  useEffect(() => {
    if (placed.current.camera === camera && placed.current.markers === markers) return undefined;
    const still = setTimeout(rested, 90);
    return () => clearTimeout(still);
  }, [camera, markers]);

  // Sweden close up is fetched in the quiet once the map is open, or at once when the reader is already near.
  const near = camera.zoom > LEVELS.fetch;
  useEffect(() => {
    if (ready) return undefined;
    let gone = false;
    const later = setTimeout(() => fetchCloseUp().then(() => { if (!gone) again(); }), near ? 0 : 1200);
    return () => { gone = true; clearTimeout(later); };
  }, [ready, near]);
  useEffect(() => {
    const look = matchMedia('(prefers-color-scheme:dark)'), fonts = () => { forgetWidths(); again(); };
    look.addEventListener('change', again);
    document.fonts?.addEventListener('loadingdone', fonts);
    return () => { look.removeEventListener('change', again); document.fonts?.removeEventListener('loadingdone', fonts); };
  }, []);
  const ink = useRef(null);
  useLayoutEffect(() => { const style = getComputedStyle(canvas.current); ink.current = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, style.getPropertyValue(v).trim()])); }, [version]);
  useLayoutEffect(() => {
    if (!width || !height) return;
    const scale = Math.min(3, window.devicePixelRatio || 1), c = canvas.current, w = Math.round(width * scale), h = Math.round(height * scale);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    draw(c.getContext('2d', { alpha: false }), camera, width, height, scale, ink.current);
  }, [camera, width, height, ready, version]);

  // Nothing above a letter may be scaled: the browser would lay out every word again for each step of a pinch. So the names stand at the size of the screen, around the place the map had when they were chosen.
  const { zoom } = camera;
  const written = useMemo(() => names.map(({ kind, key, lines, x, y, step, dot }) => {
    const left = (x - from.x) * zoom, top = (y - from.y) * zoom;
    return (
      <g key={key} className={`land-name land-${kind}`} transform={`translate(${left.toFixed(1)} ${top.toFixed(1)})`}>
        {dot && <circle cx={((dot[0] - x) * from.zoom).toFixed(1)} cy={((dot[1] - y) * from.zoom).toFixed(1)} r="2.6" />}
        <text>{lines.map((line, i) => <tspan key={line} x="0" y={(i - (lines.length - 1) / 2) * step} dy=".34em">{line}</tspan>)}</text>
      </g>
    );
  }), [names, zoom]);
  return (
    <>
      <canvas ref={canvas} className="places-land" aria-hidden="true" />
      <svg className="places-geography" width={width} height={height} aria-hidden="true">
        {width > 0 && height > 0 && (
          <>
            {/* The camera, for the tests: the frame of the detailed land, moved as the drawing is. */}
            <g transform={`translate(${width / 2} ${height / 2}) scale(${zoom}) translate(${-camera.x} ${-camera.y})`}>
              <rect x={FRAME[0]} y={FRAME[1]} width={FRAME[2] - FRAME[0]} height={FRAME[3] - FRAME[1]} fill="none" />
            </g>
            <g transform={`translate(${(width / 2 + (from.x - camera.x) * zoom).toFixed(1)} ${(height / 2 + (from.y - camera.y) * zoom).toFixed(1)})`}>{written}</g>
          </>
        )}
      </svg>
    </>
  );
}
