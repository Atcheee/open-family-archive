import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftIcon,
  BookOpenIcon,
  CalendarBlankIcon,
  CaretDownIcon,
  CaretRightIcon,
  CornersOutIcon,
  FileTextIcon,
  MapPinIcon,
  MapPinLineIcon,
  MinusIcon,
  PlusIcon,
  XIcon,
} from '@phosphor-icons/react'
import { ListIcon } from './load';
import { geoMercator } from 'd3-geo';
import { cmp, loc, named, place, showDate, t, useLang } from './i18n';
import { heldBack, mayLive } from './bookroute';
import { Peek } from './pictures';
import { Asks, Name, weakWord } from './Status';
import { ChapterHead } from './StoryLines';
import { Fold, Face, Untranslated } from './parts';
import { code, keep, kept, useLater } from './route';
import { guardTouches } from './touchguard';
import { Land } from './Land';
import { markerName } from './geography';
import './places.css';

const projection = geoMercator().scale(256).translate([0, 0]);
const WORLD_EDGE = Math.PI * projection.scale();
const MAX_ZOOM = 280;
const CLUSTER_DISTANCE = 58;
const ALL_YEARS = { from: '', to: '' };
const ALL_PLACES = { type: 'list' };
function getYear(date) {
  const digits = String(date ?? '').match(/\d{4}/);
  return digits ? Number(digits[0]) : null;
}

function dateSpan(events) {
  const years = events.map(event => getYear(event.date)).filter(year => year !== null);
  if (!years.length) return t('Dates unknown');
  const first = Math.min(...years);
  const last = Math.max(...years);
  return first === last ? String(first) : `${first}–${last}`;
}

function countLabel(count, singular, plural = `${singular}s`) {
  return t(`{n} ${count === 1 ? singular : plural}`, { n: count });
}

function projectPlace({ lon, lat }) {
  if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    return null;
  }
  return projection([lon, Math.max(-85, Math.min(85, lat))]);
}

const emptyPlace = (name, point = null) => ({ name, point, events: [], people: new Set(), homes: [], living: [] });

// homes = {id, place, now}: who lived at a place without any date that is known, or (now) who lives there today. They count among the people of the place, never as an event.
export function collectPlaces(places, events, homes = []) {
  const groups = new Map(places.map(place => [
    place.name, emptyPlace(place.name, projectPlace(place)),
  ]));
  for (const event of events) {
    const name = event.place || '';
    if (!groups.has(name)) groups.set(name, emptyPlace(name));
    const group = groups.get(name);
    group.events.push(event);
    for (const id of event.people ?? []) group.people.add(id);
  }
  for (const { id, place: name, now } of homes) {
    if (!groups.has(name)) groups.set(name, emptyPlace(name));
    const group = groups.get(name);
    // Who lives here today is always said, also of somebody who was born here.
    if (now) {
      group.people.add(id);
      if (!group.living.includes(id)) group.living.push(id);
      continue;
    }
    // Somebody who is already there through an event needs no line of their own.
    if (group.people.has(id)) continue;
    group.people.add(id);
    group.homes.push(id);
  }
  return groups;
}

const onlyPeople = group => !group.events.length && group.homes.length + group.living.length > 0;
const inUse = group => group.events.length > 0 || onlyPeople(group);
// Where people live today and nothing else is known, there is no date to miss.
const onlyToday = group => onlyPeople(group) && !group.homes.length;

function clamp(value, lower, upper) {
  return Math.min(upper, Math.max(lower, value));
}

function fitCamera(points, width, height, minZoom, maxZoom) {
  if (!points.length) return { x: 0, y: -85, zoom: Math.min(width / 1450, height / 680) };
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const zoom = clamp(Math.min(
    (width - Math.min(210, width * 0.4)) / Math.max(1, right - left),
    (height - Math.min(200, height * 0.42)) / Math.max(1, bottom - top),
  ), minZoom, maxZoom);
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2 + 12 / zoom,
    zoom,
  };
}

function screenPoint([x, y], camera, width, height) {
  return [(x - camera.x) * camera.zoom + width / 2, (y - camera.y) * camera.zoom + height / 2];
}

function clusterMarkers(groups, camera, width, height) {
  const clusters = [];
  for (const group of groups) {
    const [x, y] = screenPoint(group.point, camera, width, height);
    if (x < -60 || x > width + 60 || y < -60 || y > height + 60) continue;

    const cluster = { x, y, groups: [group], people: new Set(group.people) };
    for (let i = 0; i < clusters.length;) {
      const neighbor = clusters[i];
      if (Math.hypot(neighbor.x - cluster.x, neighbor.y - cluster.y) >= CLUSTER_DISTANCE) {
        i += 1;
        continue;
      }

      const size = cluster.groups.length + neighbor.groups.length;
      cluster.x = (cluster.x * cluster.groups.length + neighbor.x * neighbor.groups.length) / size;
      cluster.y = (cluster.y * cluster.groups.length + neighbor.y * neighbor.groups.length) / size;
      cluster.groups.push(...neighbor.groups);
      for (const id of neighbor.people) cluster.people.add(id);
      clusters.splice(i, 1);
      i = 0;
    }
    clusters.push(cluster);
  }
  return clusters;
}

function markerLabels(markers, width, height) {
  const occupied = markers.map(({ x, y }) => [x - 26, y - 26, x + 26, y + 26]);
  return markers.map(marker => {
    const { x, y, groups } = marker;
    const name = groups.length === 1 ? place(groups[0].name) : countLabel(groups.length, 'place');
    const labelWidth = markerName(name);
    const choices = [
      [x + 29, y - 9],
      [x - 29 - labelWidth, y - 9],
      [x - labelWidth / 2, y + 29],
      [x - labelWidth / 2, y - 47],
    ];
    const label = choices.find(([left, top]) => (
      left >= 8 && left + labelWidth <= width - 8 && top >= 75 && top + 18 <= height - 79 &&
      !occupied.some(([a, b, c, d]) => left < c && top < d && left + labelWidth > a && top + 18 > b)
    ));
    if (label) occupied.push([label[0], label[1], label[0] + labelWidth, label[1] + 18]);
    return { ...marker, name, label, labelWidth };
  });
}

function localImage(source) {
  if (typeof source !== 'string') return undefined;
  const url = source.trim();
  if (/^(data:image\/|blob:)/i.test(url)) return url;
  return url && !/^(?:[a-z][a-z\d+.-]*:|[\\/]{2})/i.test(url) && !url.includes('\\') ? url : undefined;
}

function MapButton({ icon: Icon, label, children, ...props }) {
  return (
    <button type="button" className="places-control" title={t(label)} aria-label={children?t(label)+' · '+children:t(label)} {...props}>
      <Icon size={18} aria-hidden="true" />
      {children && <span>{children}</span>}
    </button>
  );
}

function YearFilter({ limit, years, setLimit }) {
  return (
    <div className="places-year-panel" id="places-year-panel">
      <div className="places-year-title">
        <strong>{t('Year range')}</strong>
        <button type="button" disabled={!limit.from && !limit.to} onClick={() => setLimit(ALL_YEARS)}>
          {t('Clear')}
        </button>
      </div>
      <div className="places-year-fields">
        <label>
          {t('From')}
          <select value={limit.from} onChange={event => setLimit({ ...limit, from: event.target.value })}>
            <option value="">{t('Earliest')}</option>
            {years.filter(year => !limit.to || year <= Number(limit.to)).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </label>
        <label>
          {t('To')}
          <select value={limit.to} onChange={event => setLimit({ ...limit, to: event.target.value })}>
            <option value="">{t('Latest')}</option>
            {years.filter(year => !limit.from || year >= Number(limit.from)).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

function PlaceDirectory({ groups, onPlace, onLocate }) {
  if (!groups.length) return <p className="places-empty">{t('No places for this year range.')}</p>;
  return (
    <ul className="places-directory">
      {groups.map(group => (
        <li key={group.name}>
          <button type="button" className="places-directory-place" onClick={() => onPlace(group)}>
            <span className="places-directory-copy">
              <strong>{place(group.name) || t('Unknown place')}</strong>
              <small>{onlyPeople(group) ? countLabel(group.people.size, 'person', 'people') : countLabel(group.events.length, 'event')}{!onlyToday(group) && ' · ' + dateSpan(group.events)}</small>
            </span>
            <CaretRightIcon size={15} aria-hidden="true" />
          </button>
          {onLocate && !group.point && group.name && (
            <button type="button" className="places-inline-action" onClick={() => onLocate(group.name)}>
              {t('Add location')}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

// Two of the sets ask to be named when the app is shared; The names of the sets are the same in both languages.
function MapSources() {
  return (
    <div className="places-credit"><Fold when label={t('Sources of the map')}>
      <p>{t('Parishes in 1900 and the borders of Sweden: swehist 1.1.1 by Johan Junkka (2026), CC BY 4.0, based on Riksarkivet, Historiska GIS-kartor. Simplified here.')}</p>
      <p>{t('Coast, lakes and rivers: GSHHG 2.3.7 by P. Wessel and W. H. F. Smith, LGPL 3 or later.')}</p>
      <p>{t('Countries, regions abroad and cities: Natural Earth, public domain.')}</p>
      <p>{t('Swedish towns and today’s counties: Statistics Sweden, CC0.')}</p>
    </Fold></div>
  );
}

function RecordTile({ record, onRecord }) {
  const source = localImage(record.thumb || record.image);
  return (
    <Peek r={record} className="place-tile"><button type="button" className="places-record-tile" onClick={() => onRecord(record.id)}>
      <span className="places-record-image">
        <FileTextIcon size={26} weight="thin" aria-hidden="true" />
        {source && <img src={source} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
      </span>
      <span>{loc('records', record, 'title')}</span>
    </button></Peek>
  );
}

function PersonRow({ person, undated, onPerson }) {
  return (
    <li><Peek p={person}>
      <button type="button" onClick={() => onPerson(person.id)}>
        <Face p={person} />
        <span className="places-person-name">
          <strong><Name as="span" bare p={person} /></strong>
          {(person.birth || person.death) && (
            <small>{getYear(person.birth) ?? t('Unknown')} – {getYear(person.death) ?? ''}{weakWord(person) && ' · ' + weakWord(person)}</small>
          )}
          {!person.birth && !person.death && undated && <small>{[t('Lived here'), weakWord(person)].filter(Boolean).join(' · ')}</small>}
        </span>
        <CaretRightIcon size={15} aria-hidden="true" />
      </button></Peek>
    </li>
  );
}

function PlaceDetail({ db, compact, group, peopleById, recordsById, onPerson, onRecord, onBook, tab, setTab }) {
  const people = [...group.people].map(id => peopleById.get(id)).filter(Boolean);
  const recordIds = new Set(group.events.flatMap(event => event.records ?? []));
  const records = [...recordIds].map(id => recordsById.get(id)).filter(Boolean);
  const events = [...group.events].sort((a, b) => (getYear(a.date) ?? Infinity) - (getYear(b.date) ?? Infinity));
  const homes = group.homes.map(id => peopleById.get(id)).filter(Boolean), undated = new Set(group.homes);
  const living = group.living.map(id => peopleById.get(id)).filter(Boolean), today = new Set(group.living);
  // What follows under those who live here needs a heading of its own, or it would seem to belong to them.
  const rest = tab === 'events' ? events.length + homes.length > 0 && 'Events' : people.length > living.length && 'Others##place';
  return (
    <>
      {records.length > 0 && (
        <Fold when={compact} label={t('Records')+' ('+records.length+')'}><section className="places-records" aria-label={t('Attached records')}>
          {!compact&&<h3>{t('Records')} <span>{records.length}</span></h3>}
          <div className="places-record-strip">
            {records.map(record => <RecordTile key={record.id} record={record} onRecord={onRecord} />)}
          </div>
        </section></Fold>
      )}
      <div className="places-detail-filter" role="group" aria-label={t('Filter place details')}>
        <button type="button" aria-pressed={tab === 'events'} onClick={() => setTab('events')}>
          {t('Events')} <span>{events.length}</span>
        </button>
        <button type="button" aria-pressed={tab === 'people'} onClick={() => setTab('people')}>
          {t('People')} <span>{people.length}</span>
        </button>
      </div>
      {living.length > 0 && (
        <section className="places-living" aria-labelledby="places-living-title">
          <h3 id="places-living-title">{t('Lives here')}</h3>
          <ul className="places-people">
            {living.map(person => <PersonRow key={person.id} person={person} onPerson={onPerson} />)}
          </ul>
        </section>
      )}
      {living.length > 0 && rest && <h3 className="places-rest">{t(rest)}</h3>}
      {tab === 'events' ? (
        <div className="places-events">
          {!events.length && !homes.length && !living.length && <p className="places-empty">{t('No events for this year range.')}</p>}
          {events.map(event => (
            <details key={event.id} className="places-event">
              <summary>
                <EventLine event={event} people={(event.people ?? []).map(id => peopleById.get(id)).filter(Boolean)} />
                <CaretDownIcon size={15} aria-hidden="true" />
              </summary>
              <div className="places-event-body">
                {/\D/.test(event.date || '') && <small className="places-event-date">{showDate(event.date)}</small>}
                {event.story && <ChapterHead db={db} e={event} />}
                {event.story && <p>{loc('events', event, 'story')}</p>}
                <Untranslated kind="events" item={event} field="story" />
                <div className="places-event-links">
                  {(event.people ?? []).map(id => peopleById.get(id)).filter(Boolean).map(person => (
                    <button type="button" key={person.id} onClick={() => onPerson(person.id)}>
                      <Name as="span" p={person} />
                    </button>
                  ))}
                  {(event.records ?? []).map(id => recordsById.get(id)).filter(Boolean).map(record => (
                    <button type="button" key={record.id} onClick={() => onRecord(record.id)}>
                      <FileTextIcon size={15} aria-hidden="true" /> {loc('records', record, 'title')}
                    </button>
                  ))}
                </div>
                {!event.story && !(event.people ?? []).some(id => peopleById.has(id)) &&
                  !(event.records ?? []).some(id => recordsById.has(id)) && <p>{t('No additional details.')}</p>}
              </div>
            </details>
          ))}
          {homes.length > 0 && (
            <details className="places-event places-homes">
              <summary>
                <strong><Few people={homes} /></strong><small>{t('Lived here')}</small>
                <CaretDownIcon size={15} aria-hidden="true" />
              </summary>
              <div className="places-event-body"><div className="places-event-links">
                {homes.map(person => (
                  <button type="button" key={person.id} onClick={() => onPerson(person.id)}><Name as="span" p={person} /></button>
                ))}
              </div></div>
            </details>
          )}
        </div>
      ) : (
        <ul className="places-people">
          {!people.length && <li className="places-empty">{t('No people linked to these events.')}</li>}
          {people.filter(person => !today.has(person.id)).map(person => <PersonRow key={person.id} person={person} undated={undated.has(person.id)} onPerson={onPerson} />)}
          {people.length > 0 && <li className="places-asks"><Asks people={people} /></li>}
        </ul>
      )}
      {onBook && <button type="button" className="link book-link" onClick={onBook}><BookOpenIcon aria-hidden="true" />{t('Open as a booklet')}</button>}
      
    </>
  );
}

// The panel as it stands in the address: the whole list, places near each other, or one place. A place has no id, only a name, so a short code stands for it.
const codeOf = sheet => !sheet ? null : sheet.type === 'place' ? code(sheet.name) : sheet.type === 'cluster' ? 'flera' : 'lista';
function openedAs(panel, db, last) {
  if (!panel) return null;
  if (last && codeOf(last) === panel) return last;
  if (panel === 'lista') return ALL_PLACES;
  const names = [...db.places.map(place => place.name), ...db.events.map(event => event.place), ...(db.homes ?? []).map(home => home.place)], name = names.find(name => name && code(name) === panel);
  return name ? { type: 'place', name } : null;
}

export function Places({ panel, setPanel, db, shown, onPerson, onRecord, onLocate, onBook }) {
  const lang = useLang();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const sheetRef = useRef(null);
  const closeRef = useRef(null);
  const returnFocus = useRef(null);
  // Fingers on the map, where the first one began, and whether they have moved the map: then it was no tap.
  const pointers = useRef(new Map());
  const pressed = useRef({ from: [0, 0], moved: false });
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  // What was kept before a reload, or before the reader went to another view (route.js).
  const was = useState(() => kept('Places') || {})[0];
  const [cameraOverride, setCamera] = useState(was.camera || null);
  const [dragging, setDragging] = useState(false);
  const [limit, setLimit] = useState(was.limit || ALL_YEARS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sheet, setSheet] = useState(() => openedAs(panel, db, was.sheet));
  const [tab, setTab] = useState(was.tab || 'events');
  useEffect(() => { keep('Places', { camera: cameraOverride, limit, sheet, tab }); }, [cameraOverride, limit, sheet, tab]);
  // The open panel is a step of its own in the browser's history; the app keeps its code (panel) in the address.
  const sheetNow = useRef(sheet);
  sheetNow.current = sheet;
  useEffect(() => { setPanel(codeOf(sheet)); }, [sheet]);
  useLater(() => { if (panel !== codeOf(sheetNow.current)) setSheet(openedAs(panel, db, was.sheet)); }, [panel]);

  const { width, height } = dimensions;
  const compact = width < 720;
  const minZoom = Math.min(Math.max(1, width) / 1450, Math.max(1, height) / 680) * 0.8;
  const byYear = Boolean(limit.from || limit.to);
  // With one side of the family chosen, only the places of its events are shown.
  const filtered = byYear || shown !== db;
  const peopleById = useMemo(() => new Map(db.people.map(person => [person.id, person])), [db.people]);
  const recordsById = useMemo(() => new Map(db.records.map(record => [record.id, record])), [db.records]);
  const years = useMemo(() => [...new Set(shown.events.map(event => getYear(event.date))
    .filter(year => year !== null))].sort((a, b) => a - b), [shown.events]);
  // Who lives somewhere today belongs to this year: they stay while the range reaches it. Without a date nobody else can be placed in a range of years.
  // One side of the family has its own people only.
  const untilToday = !limit.to || Number(limit.to) >= new Date().getFullYear();
  const homes = useMemo(() => {
    const ids = new Set(shown.people.map(person => person.id));
    return (db.homes ?? []).filter(home => ids.has(home.id))
      .map(home => ({ ...home, now: mayLive(db, peopleById.get(home.id)) }))
      .filter(home => home.now ? untilToday : !byYear);
  }, [db, shown.people, peopleById, byYear, untilToday]);
  const groups = useMemo(() => collectPlaces(db.places, shown.events.filter(event => {
    if (!byYear) return true;
    const year = getYear(event.date);
    return year !== null && (!limit.from || year >= Number(limit.from)) && (!limit.to || year <= Number(limit.to));
  }), homes), [db.places, shown.events, homes, byYear, limit]);
  const directory = useMemo(() => [...groups.values()].filter(group => inUse(group) || group.point)
    .sort((a, b) => Number(Boolean(b.point)) - Number(Boolean(a.point)) || cmp(place(a.name), place(b.name))), [groups, lang]);
  const located = useMemo(() => directory.filter(group => group.point && (!filtered || inUse(group))), [directory, filtered]);
  const visibleDirectory = filtered ? directory.filter(inUse) : directory;
  const defaultCamera = useMemo(() => fitCamera(located.map(group => group.point), Math.max(width, 1),
    Math.max(height, 1), minZoom, located.length === 1 ? 16 : 17), [located, width, height, minZoom]);
  const camera = cameraOverride ?? defaultCamera;
  useLater(() => { setCamera(null); }, [shown]);
  const markers = useMemo(() => width > 0 && height > 0
    ? markerLabels(clusterMarkers(located, camera, width, height), width, height)
    : [],
    [located, camera, width, height, lang]);
  const selected = sheet?.type === 'place' && (groups.get(sheet.name) ?? emptyPlace(sheet.name));
  const listed = sheet?.type === 'cluster'
    ? visibleDirectory.filter(group => sheet.names.includes(group.name))
    : visibleDirectory;
  const sheetOpen = Boolean(sheet);
  // On a phone the panel lies over the map. The part above it can still be moved with the fingers; the keyboard and screen readers stay in the panel.
  const covered = compact && sheetOpen;
  useEffect(() => guardTouches(containerRef.current), []);
  useEffect(() => { pointers.current.clear(); setDragging(false); }, [sheetOpen]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    function handleWheel(event) {
      event.preventDefault();
      const bounds = map.getBoundingClientRect();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const factor = Math.exp(clamp(-event.deltaY * unit * 0.002, -1, 1));
      const point = [event.clientX - bounds.left, event.clientY - bounds.top];
      setCamera(current => moveCamera(current ?? defaultCamera, factor, point, point, width, height, minZoom));
    }
    map.addEventListener('wheel', handleWheel, { passive: false });
    return () => map.removeEventListener('wheel', handleWheel);
  }, [defaultCamera, width, height, minZoom]);

  useEffect(() => {
    if (!sheetOpen) return;
    return () => {
      const trigger = returnFocus.current;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      else if (mapRef.current) mapRef.current.focus({ preventScroll: true });
    };
  }, [sheetOpen]);

  useEffect(() => {
    if (!sheet) return;
    sheetRef.current.scrollTop = 0;
    closeRef.current?.focus({ preventScroll: true });
  }, [sheet]);

  function closeSheet() {
    setFilterOpen(false);
    setSheet(null);
  }

  function showSheet(next) {
    if (!sheet && document.activeElement instanceof HTMLElement) {
      returnFocus.current = document.activeElement;
    }
    setFilterOpen(false);
    setSheet(next);
  }

  function showPlace(group, from = sheet) {
    setTab(onlyPeople(group) ? 'people' : 'events');
    showSheet({ type: 'place', name: group.name, from: from?.type === 'place' ? from.from : from });
    if (!group.point) return;
    const sheetOffset = compact ? 0 : Math.min(440, width * 0.47) / 2;
    setCamera({
      x: group.point[0] + sheetOffset / camera.zoom,
      y: group.point[1] + (compact ? height * 0.31 : 0) / camera.zoom,
      zoom: camera.zoom,
    });
  }

  function activateMarker(marker) {
    if (marker.groups.length === 1) {
      showPlace(marker.groups[0], null);
      return;
    }
    const points = marker.groups.map(group => group.point);
    const magnification = fitCamera(points, width, height, minZoom, MAX_ZOOM);
    const canSplit = points.some(point => (
      Math.hypot(point[0] - points[0][0], point[1] - points[0][1]) * MAX_ZOOM >= CLUSTER_DISTANCE
    ));
    if (camera.zoom >= MAX_ZOOM || !canSplit) {
      showSheet({ type: 'cluster', names: marker.groups.map(group => group.name) });
      return;
    }
    closeSheet();
    setCamera({ ...magnification, zoom: Math.min(MAX_ZOOM, Math.max(camera.zoom * 2.2, magnification.zoom)) });
  }

  function zoomBy(factor) {
    const point = [width / 2, height / 2];
    setCamera(current => moveCamera(current ?? defaultCamera, factor, point, point, width, height, minZoom));
  }

  function getPointer(event) {
    const { left, top } = mapRef.current.getBoundingClientRect();
    return [event.clientX - left, event.clientY - top];
  }

  function startPan(event) {
    if (event.button !== 0) return;
    const active = pointers.current;
    // The first finger of a touch: whoever is still on the list has left without a word, and would turn this drag into a pinch.
    if (event.isPrimary) active.clear();
    const at = getPointer(event);
    if (!active.size) pressed.current = { from: at, moved: false };
    active.set(event.pointerId, at);
  }

  function pan(event) {
    const active = pointers.current;
    if (!active.has(event.pointerId)) return;
    const now = getPointer(event), { from, moved } = pressed.current;
    if (!moved) {
      // A finger is never quite still. Up to 8 pixels is a tap, on a marker or beside it.
      if (active.size < 2 && Math.hypot(now[0] - from[0], now[1] - from[1]) < (event.pointerType === 'mouse' ? 4 : 8)) return;
      pressed.current.moved = true;
      setDragging(true);
    }
    // From here the map gets every movement, also when the finger began on a marker or goes over the panel.
    if (!mapRef.current.hasPointerCapture(event.pointerId)) try { mapRef.current.setPointerCapture(event.pointerId); } catch { /* the finger is already lifted */ }
    const before = gesture([...active.values()]);
    active.set(event.pointerId, now);
    const after = gesture([...active.values()]);
    if (!before || !after) return;
    setCamera(current => moveCamera(current ?? defaultCamera, after.distance / before.distance,
      before.point, after.point, width, height, minZoom));
  }

  function endPan(event) {
    // A marker hands its finger over to the map when a drag begins; that is no end.
    if (event.type === 'lostpointercapture' && event.target !== mapRef.current) return;
    pointers.current.delete(event.pointerId);
    if (!pointers.current.size) setDragging(false);
  }

  // The end of a drag is not a tap. A click from the keyboard or a screen reader has no detail.
  function notAfterDrag(event) {
    if (event.detail === 0 || !pressed.current.moved) return;
    event.stopPropagation();
    event.preventDefault();
  }

  function mapKey(event) {
    if (event.target !== mapRef.current) return;
    const arrows = { ArrowLeft: [-70, 0], ArrowRight: [70, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] };
    const offset = arrows[event.key];
    if (offset) {
      event.preventDefault();
      setCamera(current => moveCamera(current ?? defaultCamera, 1, offset, [0, 0], width, height, minZoom));
    } else if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      zoomBy(event.key === '-' ? 1 / 1.7 : 1.7);
    }
  }

  const yearLabel = byYear ? `${limit.from || t('Earliest')}–${limit.to || t('Latest')}` : t('All years');
  return (
    <section
      ref={containerRef}
      className={`places-root${compact ? ' places-compact' : ''}`}
      aria-label={t('Family places')}
      onKeyDown={event => {
        if (event.key !== 'Escape') return;
        if (filterOpen || sheet) event.stopPropagation();
        if (filterOpen) setFilterOpen(false);
        else if (sheet) closeSheet();
      }}
    >
      <div
        ref={mapRef}
        aria-hidden={covered || undefined}
        className={`places-map${dragging ? ' places-dragging' : ''}`}
        tabIndex={covered ? -1 : 0}
        role="region"
        aria-label={t('Map of family places. Use arrow keys to pan and plus or minus to zoom.')}
        onKeyDown={mapKey}
        onPointerDown={startPan}
        onPointerMove={pan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onLostPointerCapture={endPan}
        onClickCapture={notAfterDrag}
        onMouseDown={covered ? event => event.preventDefault() : undefined}
      >
        <h1 className="sr">{t('Family places')}</h1>
        <Land camera={camera} width={width} height={height} markers={markers} compact={compact} lang={lang} />
        {markers.map(marker => {
          const cluster = marker.groups.length > 1;
          const active = selected && marker.groups.some(group => group.name === selected.name);
          return (
            <button
              type="button"
              key={JSON.stringify(marker.groups.map(group => group.name))}
              className={`places-marker${cluster ? ' places-marker-cluster' : ''}`}
              style={{ left: marker.x, top: marker.y }}
              aria-description={countLabel(marker.people.size,'person','people')}
              aria-current={active ? 'location' : undefined}
              tabIndex={covered ? -1 : undefined}
              title={marker.name}
              onClick={() => activateMarker(marker)}
            >
              <span className="places-marker-count">{marker.people.size || <MapPinIcon size={16}/>}</span>
              {!marker.label&&<span className="sr">{marker.name}</span>}
              {marker.label && (
                <span
                  className="places-marker-name"
                  style={{
                    left: `calc(50% + ${marker.label[0] - marker.x}px)`,
                    top: `calc(50% + ${marker.label[1] - marker.y}px)`,
                    maxWidth: marker.labelWidth,
                  }}
                >
                  {marker.name}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="places-toolbar" role="group" inert={compact&&sheetOpen} aria-label={t('Map controls')}>
        {filterOpen && !sheet && <YearFilter limit={limit} years={years} setLimit={setLimit} />}
        <div className="places-pill">
          <MapButton icon={CalendarBlankIcon} label="Filter by year" aria-expanded={filterOpen && !sheet}
            aria-controls={filterOpen && !sheet ? 'places-year-panel' : undefined}
            onClick={() => setFilterOpen(open => !open)}>
            {compact&&!byYear ? null : yearLabel}
          </MapButton>
          <MapButton icon={ListIcon} label="List places" aria-pressed={sheet?.type === 'list'}
            onClick={() => sheet?.type === 'list' ? closeSheet() : showSheet(ALL_PLACES)}>{compact?t('Places##list'):null}</MapButton>
        </div>
        <div className="places-pill">
          <MapButton icon={MinusIcon} label="Zoom out" disabled={camera.zoom <= minZoom * 1.001} onClick={() => zoomBy(1 / 1.7)} />
          <MapButton icon={PlusIcon} label="Zoom in" disabled={camera.zoom >= MAX_ZOOM} onClick={() => zoomBy(1.7)} />
          <MapButton icon={CornersOutIcon} label="Fit places in view" onClick={() => { setCamera(null); closeSheet(); }} />
        </div>
      </div>

      {sheet && (
        <aside className="places-sheet" aria-labelledby="places-sheet-title">
          <div className="places-sheet-top">
            {selected && (
              <button type="button" className="places-sheet-back" onClick={() => setSheet(sheet.from ?? ALL_PLACES)}>
                <ArrowLeftIcon size={17} aria-hidden="true" /> {t('Places##list')}
              </button>
            )}
            <button ref={closeRef} type="button" className="places-sheet-close"
              aria-label={t('Close places panel')} onClick={closeSheet}>
              <XIcon size={18} aria-hidden="true" />
            </button>
          </div>
          <div ref={sheetRef} className="places-sheet-scroll">
            <header className="places-sheet-heading">
              <h2 id="places-sheet-title">{selected ? place(selected.name) || t('Unknown place') : sheet.type === 'cluster' ? t('Nearby places') : t('Places##list')}</h2>
              <p>{selected
                ? onlyToday(selected) ? countLabel(selected.people.size, 'person', 'people') : dateSpan(selected.events)
                : countLabel(listed.length, 'place')}</p>
              <div className="places-sheet-actions">
                <button type="button" className="places-inline-action" aria-expanded={filterOpen}
                  aria-controls={filterOpen ? 'places-year-panel' : undefined}
                  onClick={() => setFilterOpen(open => !open)}>
                  <CalendarBlankIcon size={16} aria-hidden="true" /> {yearLabel}
                </button>
                {onLocate && selected?.name && (
                  <button type="button" className="places-inline-action" onClick={() => onLocate(selected.name)}>
                    <MapPinLineIcon size={17} aria-hidden="true" /> {t(selected.point ? 'Edit location' : 'Add location')}
                  </button>
                )}
              </div>
              {filterOpen && <YearFilter limit={limit} years={years} setLimit={setLimit} />}
            </header>
            {selected ? (
              <PlaceDetail db={db} compact={compact} key={selected.name} group={selected} peopleById={peopleById} recordsById={recordsById}
                tab={tab} setTab={setTab} onPerson={onPerson} onRecord={onRecord}
                onBook={selected.name && selected.events.some(event => !event.people.some(id => heldBack(db, peopleById.get(id)))) ? () => onBook('plats:' + selected.name) : undefined} />
            ) : (
              <>
                <PlaceDirectory groups={listed} onPlace={showPlace} onLocate={onLocate} />
                {sheet.type === 'list' && <MapSources />}
              </>
            )}
          </div>
        </aside>
      )}
    </section>
  );
}

function gesture(points) {
  if (points.length === 1) return { point: points[0], distance: 1 };
  if (points.length < 2) return null;
  const [[ax, ay], [bx, by]] = points;
  return { point: [(ax + bx) / 2, (ay + by) / 2], distance: Math.max(1, Math.hypot(ax - bx, ay - by)) };
}

function moveCamera(camera, factor, [fromX, fromY], [toX, toY], width, height, minZoom) {
  const zoom = clamp(camera.zoom * factor, minZoom, MAX_ZOOM);
  return {
    x: clamp(camera.x + (fromX - width / 2) / camera.zoom - (toX - width / 2) / zoom, -WORLD_EDGE, WORLD_EDGE),
    y: clamp(camera.y + (fromY - height / 2) / camera.zoom - (toY - height / 2) / zoom, -WORLD_EDGE, WORLD_EDGE),
    zoom,
  };
}

// One row of a place, as in a register: who it was about, what happened, and the year at the edge. An event with a title of its own is known by that.
const PLAIN = /^(Birth|Death|Marriage|Burial|Baptism|Christening|Confirmation)$/;
function Few({ people }) {
  return <>{people.slice(0, 2).map(p => <span className="places-few" key={p.id}>{named(p)}</span>)}{people.length > 2 && <small>+{people.length - 2}</small>}</>;
}
function EventLine({ event, people }) {
  const plain = PLAIN.test(event.title) && people.length > 0, title = loc('events', event, 'title');
  return <><strong>{plain ? <Few people={people} /> : title}</strong>{plain ? <small>{title}</small> : people.length > 0 && <small><Few people={people} /></small>}<em>{getYear(event.date) ? showDate((/^c\. /.test(event.date) ? 'c. ' : '') + getYear(event.date)) : ''}</em></>;
}
