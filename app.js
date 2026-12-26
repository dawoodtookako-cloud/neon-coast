import { buildStyle, drawBlip } from './style.js';
import { metres, bearing, readRoute, timeLeft, instruction, icon, sayDistance } from './nav.js';

const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('neon.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('neon.' + k, JSON.stringify(v)); } catch { /* private mode */ } }
};
const root = document.documentElement;
const EMPTY = { type: 'FeatureCollection', features: [] };
const S = {
  theme: store.get('theme', 'night'),
  miles: store.get('miles', /-(US|GB)$/.test(navigator.language)),
  saved: store.get('saved', []),
  me: null, compass: null, follow: false, radar: false,
  voice: store.get('voice', true), nav: false, wantNav: false, snap: null,
  dest: null, route: null, routeData: EMPTY
};
root.dataset.theme = S.theme;

let map;
try {
  map = new maplibregl.Map({
    container: 'map', style: buildStyle(S.theme, EMPTY), attributionControl: false,
    ...store.get('view', { center: [-80.1340, 25.7815], zoom: 14.2 }),
    maxPitch: 70, pitchWithRotate: false
  });
} catch (e) {
  toast('The map could not start. Check your connection and reopen.', 0);
  throw e;
}
map.on('styleimagemissing', e => {
  const img = e.id && drawBlip(e.id);
  if (img && !map.hasImage(e.id)) map.addImage(e.id, img, { pixelRatio: 3 });
});

/* ---------- helpers ---------- */
let toastTimer;
function toast(msg, ms = 4200) {
  $('toast').textContent = msg; $('toast').hidden = false;
  clearTimeout(toastTimer);
  if (ms) toastTimer = setTimeout(() => { $('toast').hidden = true; }, ms);
}
const rad = d => d * Math.PI / 180;
function distance(m) {
  if (S.miles) return m < 160 ? `${Math.round(m * 3.281 / 10) * 10} ft` : `${(m / 1609.34).toFixed(m < 16000 ? 1 : 0)} mi`;
  return m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}
function duration(s) {
  const m = Math.max(1, Math.round(s / 60));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
async function getJSON(url, signal) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
function marker(cls, svg, opts) {
  const el = document.createElement('div');
  el.className = cls; el.innerHTML = svg;
  return new maplibregl.Marker({ element: el, ...opts });
}
const meMarker = marker('me', '<svg viewBox="0 0 24 24"><path d="M12 3l7 17-7-4-7 4z"/></svg>', { rotationAlignment: 'map', pitchAlignment: 'map' });
const pin = marker('pin', '<svg viewBox="0 0 24 24"><path d="M12 22C7 15.500 5 12.500 5 9a7 7 0 0 1 14 0c0 3.500-2 6.500-7 13z"/><circle cx="12" cy="9" r="2.200" fill="#fff"/></svg>', { anchor: 'bottom' });

/* ---------- location ---------- */
let watching = null;
function startLocation() {
  if (!window.isSecureContext) return toast('Location only works when this page is opened over HTTPS.');
  if (!navigator.geolocation) return toast('This browser does not share location.');
  // iOS only shows the compass prompt from a tap
  const D = window.DeviceOrientationEvent;
  if (D?.requestPermission) D.requestPermission().then(r => { if (r === 'granted') listenCompass(); }).catch(() => {});
  else listenCompass();
  if (watching !== null) return;
  toast('Finding you…', 0);
  watching = navigator.geolocation.watchPosition(onPosition, onLocationError, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
}
let compassOn = false;
function listenCompass() {
  if (compassOn) return;
  compassOn = true;
  window.addEventListener('deviceorientation', e => {
    if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassAccuracy >= 0)
      S.compass = (e.webkitCompassHeading + (screen.orientation?.angle ?? 0)) % 360;
  });
}
function onLocationError(e) {
  if (e.code === 1) {
    navigator.geolocation.clearWatch(watching); watching = null;
    setFollow(false); S.wantNav = false; showTrip();
    toast('Location is off. Allow it for this app in iPhone Settings, then try again.', 6000);
  } else if (!S.me) toast('No location signal yet. Still trying…');
}
function onPosition({ coords: c }) {
  const first = !S.me;
  S.me = { at: [c.longitude, c.latitude], speed: c.speed ?? null, accuracy: c.accuracy || 10, course: c.speed > 1.5 && c.heading != null && !isNaN(c.heading) ? c.heading : null };
  if (first) {
    $('toast').hidden = true;
    root.classList.add('live');
    cam.at = [...S.me.at];
    meMarker.setLngLat(S.me.at).addTo(map);
    if (S.follow) map.jumpTo({ center: S.me.at, zoom: Math.max(map.getZoom(), 15.5) });
    if (S.dest) getRoute();
  }
  showSpeed();
  trackRoute();
}
function showSpeed() {
  $('speed-n').textContent = S.me?.speed == null ? '–' : Math.round(Math.max(0, S.me.speed) * (S.miles ? 2.23694 : 3.6));
  $('speed-u').textContent = S.miles ? 'mph' : 'km/h';
}
$('speed').onclick = () => { S.miles = !S.miles; store.set('miles', S.miles); showSpeed(); showTrip(); };

/* ---------- camera: glides toward the latest GPS fix ---------- */
const cam = { at: null, heading: 0 };
let touching = 0;
const canvas = map.getCanvasContainer();
for (const t of ['touchstart', 'touchend', 'touchcancel'])
  canvas.addEventListener(t, e => { touching = e.touches.length; }, { passive: true });
let lastFrame = performance.now();
function frame(now) {
  const k = 1 - Math.exp(-(now - lastFrame) / (S.nav ? 420 : 220)); lastFrame = now;
  if (S.me) {
    const target = S.snap ?? S.me.at;
    // In a car the compass is unreliable, so hold to the road when stopped
    const goal = S.me.course ?? (S.nav ? S.roadBearing : S.compass) ?? cam.heading;
    const turn = ((goal - cam.heading + 540) % 360) - 180;
    const far = metres(cam.at, target);
    if (far > 0.05 || Math.abs(turn) > 0.2) {
      cam.at = far > 2000 ? [...target] : cam.at.map((v, i) => v + (target[i] - v) * k);
      cam.heading = (cam.heading + turn * k + 360) % 360;
      meMarker.setLngLat(cam.at).setRotation(cam.heading);
      if (S.follow && !touching && !map.isEasing() && !map.isZooming())
        map.jumpTo(S.radar || S.nav ? { center: cam.at, bearing: cam.heading } : { center: cam.at });
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function setFollow(on) {
  S.follow = on;
  $('btn-locate').setAttribute('aria-pressed', on);
}
map.on('dragstart', () => setFollow(false));
$('btn-locate').onclick = () => {
  setFollow(true);
  startLocation();
  if (S.me) S.nav || S.radar ? aim() : map.easeTo({ center: S.me.at, zoom: Math.max(map.getZoom(), 15.5), duration: 700 });
};

// Point the camera for the current mode; when navigating, sit low on screen to show more road ahead
function aim() {
  const turning = S.nav || S.radar;
  map.easeTo({
    center: cam.at ?? map.getCenter(), duration: 700,
    zoom: S.nav ? 16.8 : S.radar ? 16.3 : 15, pitch: S.nav && !S.radar ? 55 : S.radar ? 45 : 0,
    bearing: turning && S.me ? cam.heading : 0,
    padding: { left: 0, right: 0, bottom: 0, top: S.nav && !S.radar ? Math.round(innerHeight * 0.22) : 0 }
  });
}

/* ---------- radar mode ---------- */
let lock = null;
async function keepAwake() {
  try { if ((S.radar || S.nav) && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported */ }
}
const letSleep = () => { lock?.release?.().catch(() => {}); lock = null; };
document.addEventListener('visibilitychange', keepAwake);
$('btn-radar').onclick = () => {
  S.radar = !S.radar;
  root.classList.toggle('radar', S.radar);
  $('btn-radar').setAttribute('aria-pressed', S.radar);
  map.resize();
  if (S.radar || S.nav) setFollow(true);
  if (S.radar && !S.me) startLocation();
  S.radar ? map.touchZoomRotate.enable({ around: 'center' }) : map.touchZoomRotate.enable();
  aim();
  S.radar || S.nav ? keepAwake() : letSleep();
};
const spinNorth = () => { $('north').style.transform = `rotate(${-map.getBearing()}deg)`; $('north').firstElementChild.style.transform = `rotate(${map.getBearing()}deg)`; };
map.on('rotate', spinNorth);
window.addEventListener('resize', () => map.resize());

/* ---------- theme ---------- */
$('btn-theme').onclick = () => {
  S.theme = S.theme === 'night' ? 'sunset' : 'night';
  store.set('theme', S.theme);
  root.dataset.theme = S.theme;
  document.querySelector('meta[name=theme-color]').content = S.theme === 'night' ? '#1b1036' : '#ffdccb';
  map.setStyle(buildStyle(S.theme, S.routeData), { diff: false });
};

/* ---------- area and street name ---------- */
function showWhere() {
  const c = map.getCenter(), here = [c.lng, c.lat];
  const nameOf = f => f.properties['name:latin'] || f.properties.name;
  if (map.getLayer('road-minor')) {
    let road = '';
    if (map.getZoom() >= 13) {
      let best = 90;
      for (const f of map.querySourceFeatures('omt', { sourceLayer: 'transportation_name' })) {
        if (!nameOf(f)) continue;
        const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
        for (const line of lines) { const d = toLine(here, line).off; if (d < best) { best = d; road = nameOf(f); } }
      }
    }
    $('street').textContent = road;
  }
  const z = map.getZoom(), reach = { city: 25000, town: 9000, village: 4000, suburb: 3500, quarter: 2000, neighbourhood: 1500 };
  let zone = '', score = 1;
  if (z >= 9 && map.getSource('omt')) for (const f of map.querySourceFeatures('omt', { sourceLayer: 'place' })) {
    const max = reach[f.properties.class];
    if (!max || !nameOf(f) || (z < 13 && !['city', 'town'].includes(f.properties.class))) continue;
    const s = metres(here, f.geometry.coordinates) / max;
    if (s < score) { score = s; zone = nameOf(f); }
  }
  $('zone').textContent = zone;
}
let lastWhere = 0;
map.on('idle', showWhere);
map.on('move', () => { const n = Date.now(); if (n - lastWhere > 1500) { lastWhere = n; showWhere(); } });
map.on('moveend', () => { if (!S.radar && !S.nav) store.set('view', { center: map.getCenter().toArray(), zoom: map.getZoom() }); });

/* ---------- waypoint and route ---------- */
// Nearest point on a line: how far off it we are, and how much of the line is left
function toLine(p, line) {
  const kx = Math.cos(rad(p[1])) * 111320, ky = 110540;
  let best = { off: Infinity, i: 0, at: line[0] };
  for (let i = 0; i < line.length - 1; i++) {
    const ax = (line[i][0] - p[0]) * kx, ay = (line[i][1] - p[1]) * ky;
    const dx = (line[i + 1][0] - line[i][0]) * kx, dy = (line[i + 1][1] - line[i][1]) * ky;
    const u = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    const off = Math.hypot(ax + u * dx, ay + u * dy);
    if (off < best.off) best = { off, i, at: [p[0] + (ax + u * dx) / kx, p[1] + (ay + u * dy) / ky] };
  }
  return best;
}
function drawRoute(line) {
  S.routeData = line?.length > 1 ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } } : EMPTY;
  map.getSource('route')?.setData(S.routeData);
}
let routeCall;
async function fetchRoute(signal, course) {
  // Telling the router which way we face avoids pointless U-turns
  const facing = course == null ? '' : `&bearings=${Math.round(course) % 360},60;`;
  const j = await getJSON(`https://router.project-osrm.org/route/v1/driving/${S.me.at.join(',')};${S.dest.at.join(',')}?overview=false&steps=true&geometries=geojson${facing}`, signal);
  // The router snaps to the nearest road, even across an ocean: reject those
  if (j.waypoints.some(p => p.distance > 3000)) throw new Error('no road nearby');
  return readRoute(j.routes[0]);
}
async function getRoute(reroute = false) {
  routeCall?.abort();
  if (!S.dest) return;
  if (!S.me) { showTrip(); return; }
  const call = routeCall = new AbortController();
  S.lastRoute = Date.now();
  if (!reroute) $('card-trip').textContent = 'Plotting a route…';
  try {
    let r;
    try { r = await fetchRoute(call.signal, S.nav ? S.me.course : null); }
    catch (e) { if (e.name === 'AbortError' || !S.nav || S.me.course == null) throw e; r = await fetchRoute(call.signal); }
    if (routeCall !== call || !S.dest) return;
    S.route = r; S.off = 0;
    drawRoute(r.line);
    showTrip();
    if (S.wantNav) return beginNav();
    if (S.nav) { trackRoute(); return; }
    if (!reroute && !S.radar) {
      setFollow(false);
      const b = r.line.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(S.me.at, S.me.at)).extend(S.dest.at);
      map.fitBounds(b, { padding: { top: 150, left: 50, right: 80, bottom: $('hud').offsetHeight - 30 }, maxZoom: 16, duration: 900 });
    }
  } catch (e) {
    if (e.name === 'AbortError') return;
    if (reroute) { if (S.nav) toast('Could not reroute. Trying again…'); return; }
    S.wantNav = false; S.route = null; drawRoute(null); showTrip();
    $('card-trip').textContent = 'No driving route found. Google Maps may still have one.';
  }
}
// Look just ahead first, so a route that crosses itself does not skip forward
function findOnRoute(r) {
  let end = r.i + 1;
  while (end < r.line.length - 1 && r.cum[end] < r.along + 400) end++;
  const near = toLine(S.me.at, r.line.slice(r.i, end + 1));
  const hit = near.off <= 45 ? near : toLine(S.me.at, r.line.slice(r.i));
  return { ...hit, i: hit.i + r.i };
}
function trackRoute() {
  const r = S.route;
  if (!r || !S.dest) return;
  const n = findOnRoute(r), limit = Math.max(45, Math.min(120, S.me.accuracy * 1.5));
  if (n.off > limit) {
    S.snap = null; S.off = (S.off || 0) + 1;
    if (S.off >= 2 && Date.now() - S.lastRoute > 8000) {
      if (S.nav) { $('turn-text').textContent = 'Rerouting…'; $('turn-then').hidden = true; }
      getRoute(true);
    }
    return;
  }
  S.off = 0;
  r.i = n.i; r.along = Math.max(r.along, r.cum[n.i] + metres(r.line[n.i], n.at)); r.left = r.total - r.along;
  S.snap = S.nav && n.off < 25 ? n.at : null;
  S.roadBearing = bearing(r.line[n.i], r.line[n.i + 1]);
  if (metres(S.me.at, S.dest.at) < 30 || r.left < 20) return arrive();
  drawRoute([n.at, ...r.line.slice(n.i + 1)]);
  showTrip();
  if (S.nav) guide();
}
function arrive() {
  const where = S.dest.name, talk = S.nav;
  clearDest();
  toast(`Arrived: ${where}`, 8000);
  if (talk) say(`You have arrived at ${where}`);
}
function showTrip() {
  if (!S.dest) return;
  $('card-start').textContent = S.wantNav ? 'Starting…' : 'Start';
  $('card-start').hidden = !!S.me && !S.route;
  if (S.route) {
    const time = timeLeft(S.route);
    const eta = new Date(Date.now() + time * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    $('card-trip').textContent = `${duration(time)} · ${distance(S.route.left)} · arrive ${eta}`;
  } else if (!S.me) $('card-trip').textContent = 'Tap Start to use your location.';
}

/* ---------- turn-by-turn ---------- */
const lang = /^en/i.test(navigator.language) ? navigator.language : 'en-US';
function say(text) {
  if (!S.voice || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang }));
}
const lower = t => t[0].toLowerCase() + t.slice(1);
function guide() {
  const r = S.route, k = r.turns.findIndex(t => t.at > r.along + 3);
  if (k < 0) return;
  const turn = r.turns[k], next = r.turns[k + 1], gap = turn.at - r.along, v = S.me.speed || 0;
  const text = instruction(turn, S.dest.name);
  const soon = next && next.type !== 'arrive' && next.at - turn.at < 130 ? next : null;
  $('turn-icon').innerHTML = icon(turn);
  $('turn-dist').textContent = distance(gap);
  $('turn-text').textContent = text;
  $('turn-then').hidden = !soon;
  if (soon) $('turn-then').innerHTML = 'then ' + icon(soon);
  const near = Math.max(40, v * 5), early = Math.max(300, v * 28);
  if (gap <= near) {
    if (turn.said !== 2) { turn.said = 2; say(text + (soon ? `, then ${lower(instruction(soon, S.dest.name))}` : '')); }
  } else if (gap <= early) {
    if (!turn.said) { turn.said = 1; say(`In ${sayDistance(gap, S.miles)}, ${lower(text)}`); }
  } else if (!turn.told && gap > early * 1.5) { turn.told = true; say(`Continue for ${sayDistance(gap, S.miles)}`); }
}
function beginNav() {
  S.wantNav = false; S.nav = true;
  root.classList.add('nav');
  $('banner').hidden = false;
  closeSearch(); setFollow(true); keepAwake();
  if (S.radar) map.resize();
  trackRoute();
  if (S.nav) aim();
}
function endNav() {
  S.wantNav = false;
  if (!S.nav) return;
  S.nav = false; S.snap = null;
  root.classList.remove('nav');
  $('banner').hidden = true;
  window.speechSynthesis?.cancel();
  if (S.radar) map.resize(); else letSleep();
  aim(); showTrip();
}
$('card-start').onclick = () => {
  // iOS only allows speech later if something is spoken during a tap
  if (window.speechSynthesis) speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(' '), { volume: 0 }));
  if (S.me && S.route) return beginNav();
  S.wantNav = true; showTrip(); startLocation();
};
$('nav-end').onclick = endNav;
function showVoice() {
  $('nav-voice').setAttribute('aria-pressed', S.voice);
  $('nav-voice').textContent = S.voice ? 'Voice on' : 'Voice off';
}
$('nav-voice').onclick = () => {
  S.voice = !S.voice; store.set('voice', S.voice); showVoice();
  if (S.voice) say('Voice on'); else window.speechSynthesis?.cancel();
};
showVoice();
const key = p => p.at.map(n => n.toFixed(5)).join();
const isSaved = p => S.saved.some(s => key(s) === key(p));
function setDest(d, fly) {
  endNav();
  S.dest = d; S.route = null; drawRoute(null);
  pin.setLngLat(d.at).addTo(map);
  root.classList.add('trip');
  $('card').hidden = false;
  showCard();
  $('card-go').href = `https://www.google.com/maps/dir/?api=1&destination=${d.at[1]},${d.at[0]}`;
  if (S.radar) map.resize();
  else if (fly) { setFollow(false); map.flyTo({ center: d.at, zoom: 15.5, duration: 1200, padding: { top: 0, left: 0, right: 0, bottom: 0 } }); }
  getRoute();
}
function showCard() {
  $('card-name').textContent = S.dest.name;
  $('card-sub').textContent = S.dest.sub || '';
  $('card-save').setAttribute('aria-pressed', isSaved(S.dest));
}
function clearDest() {
  endNav();
  routeCall?.abort();
  S.dest = S.route = null; drawRoute(null); pin.remove();
  $('card').hidden = true; root.classList.remove('trip');
  if (S.radar) map.resize();
}
$('card-close').onclick = clearDest;
$('card-save').onclick = () => {
  S.saved = isSaved(S.dest) ? S.saved.filter(s => key(s) !== key(S.dest)) : [{ ...S.dest }, ...S.saved];
  store.set('saved', S.saved);
  showCard();
};

function describe(p) {
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const name = p.name || street || p.city || 'Waypoint';
  return { name, sub: [...new Set([street, p.district, p.city, p.state, p.country])].filter(x => x && x !== name).slice(0, 3).join(', ') };
}
async function dropPin(lngLat) {
  const d = { at: [lngLat.lng, lngLat.lat], name: 'Waypoint', sub: '' };
  navigator.vibrate?.(15);
  setDest(d);
  try {
    const j = await getJSON(`https://photon.komoot.io/reverse?lon=${d.at[0]}&lat=${d.at[1]}`);
    if (j.features[0]) {
      const saved = isSaved(d);
      Object.assign(d, describe(j.features[0].properties));
      if (saved) { S.saved = S.saved.map(s => key(s) === key(d) ? { ...d } : s); store.set('saved', S.saved); }
      if (S.dest === d) showCard();
    }
  } catch { /* the pin still works without a name */ }
}
// Hold to drop a waypoint (iOS Safari never fires contextmenu); right-click on desktop
let hold;
const stopHold = () => clearTimeout(hold);
map.on('touchstart', e => {
  stopHold();
  if (e.originalEvent.touches.length === 1 && !S.nav) hold = setTimeout(() => dropPin(e.lngLat), 550);
});
let holdFrom;
map.on('touchstart', e => { holdFrom = e.point; });
map.on('touchmove', e => { if (holdFrom && e.point.dist(holdFrom) > 8) stopHold(); });
for (const t of ['touchend', 'touchcancel', 'dragstart', 'zoomstart']) map.on(t, stopHold);
map.on('contextmenu', e => { stopHold(); if (!S.nav && !e.originalEvent.sourceCapabilities?.firesTouchEvents) dropPin(e.lngLat); });
map.on('click', e => {
  if (!$('results').hidden) return closeSearch();
  if (S.nav) return; // no accidental destination changes while driving
  const r = 12, f = map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ['poi', 'airport'] })[0];
  if (f) setDest({ at: f.geometry.coordinates.slice(0, 2), name: f.properties['name:latin'] || f.properties.name, sub: (f.properties.subclass || 'airport').replaceAll('_', ' ') });
});

/* ---------- search ---------- */
let searchTimer, searchCall;
function list(items, note) {
  $('results').replaceChildren(...(items.length ? items.map(d => {
    const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span');
    n.textContent = d.name; s.textContent = d.sub || ''; b.append(n, s);
    b.onclick = () => { closeSearch(); setDest({ ...d }, true); };
    li.append(b); return li;
  }) : [Object.assign(document.createElement('li'), { innerHTML: '<p></p>' })]));
  if (!items.length) $('results').querySelector('p').textContent = note;
  $('results').hidden = false; $('clear').hidden = false;
}
const showSaved = () => list(S.saved, 'Search, or hold anywhere on the map to drop a waypoint. Starred places show up here.');
function closeSearch() {
  clearTimeout(searchTimer); searchCall?.abort();
  $('q').value = ''; $('q').blur(); $('results').hidden = true; $('clear').hidden = true;
}
async function search() {
  const q = $('q').value.trim();
  searchCall?.abort();
  if (q.length < 2) return showSaved();
  const call = searchCall = new AbortController(), c = map.getCenter();
  try {
    const j = await getJSON(`https://photon.komoot.io/api/?limit=8&q=${encodeURIComponent(q)}&lat=${c.lat.toFixed(2)}&lon=${c.lng.toFixed(2)}`, call.signal);
    if (searchCall === call) list(j.features.map(f => ({ at: f.geometry.coordinates, ...describe(f.properties) })), `Nothing found for “${q}”.`);
  } catch (e) { if (e.name !== 'AbortError') list([], 'Search is not responding. Check your connection and try again.'); }
}
$('q').onfocus = () => { if (!$('q').value) showSaved(); };
$('q').oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(search, 350); };
$('search').onsubmit = e => { e.preventDefault(); clearTimeout(searchTimer); search(); $('q').blur(); };
$('clear').onclick = closeSearch;

showSpeed();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.neon = { map, S }; // for local testing
