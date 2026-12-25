// Map look. Edit the colours in THEMES to restyle everything.
export const THEMES = {
  night: {
    land: '#1b1036', built: '#21143f', park: '#143f41', wood: '#113538', sand: '#5a3a55',
    water: '#07394b', coast: '#1fe0d0', waterText: '#5fd6d8',
    building: '#352158', buildingTop: '#46296f', aero: '#2b1c4d',
    casing: '#120926', minor: '#46346f', mid: '#6a51a0', major: '#9474cf',
    motorway: '#ffa566', glow: '#ff6a5c', rail: '#4d3b73', border: '#ff7ab8',
    text: '#f4e9ff', textDim: '#bda9e0', halo: '#160b2c', place: '#ffd1a6'
  },
  sunset: {
    land: '#ffdccb', built: '#ffd2c0', park: '#a5d9ac', wood: '#8ccb9d', sand: '#ffe9b8',
    water: '#43c0cc', coast: '#ffffff', waterText: '#0b5f6d',
    building: '#f5b5a6', buildingTop: '#f9c2b2', aero: '#eec3cb',
    casing: '#e7a497', minor: '#fff6ef', mid: '#ffffff', major: '#ffffff',
    motorway: '#ff9450', glow: '#ff9450', rail: '#c990a0', border: '#a3307f',
    text: '#43195a', textDim: '#74457f', halo: '#fff0e6', place: '#8a1766'
  }
};
export const ROUTE = '#ff2e93';

// class -> [colour, 24x24 glyph path, or a letter]
const BLIPS = {
  food: ['#ff8a3d', 'M7 3h1.5v6H10V3h1.5v7l-1.5 2v9H8v-9l-2-2V3zM14 3c3 0 4 4 4 9h-2v9h-2z'],
  drinks: ['#ff4fa3', 'M4 4h16l-7 9v5h4v2H7v-2h4v-5z'],
  coffee: ['#c98a5b', 'M4 7h12v2h4v6h-4a5 5 0 0 1-5 4H9a5 5 0 0 1-5-5zM16 11v2h2v-2z'],
  fuel: ['#f2c230', 'M5 4h9v7h2v6h1V10l-2-2 1-2 4 4v9h-6v-6v7H5zM7 6v4h5V6z'],
  hospital: ['#ff4b55', 'M9.5 4h5v5.500h5.500v5h-5.500V20h-5v-5.500H4v-5h5.500z'],
  police: ['#4b8dff', 'M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300 7.600 14 3 9.600l6.300-.8z'],
  shop: ['#35cfa0', 'M5 9h3V8a4 4 0 0 1 8 0v1h3l1 12H4zM10 9h4V8a2 2 0 0 0-4 0z'],
  clothes: ['#35cfa0', 'M8 4l4 2 4-2 6 4-3 4-2-1v10H7V11l-2 1-3-4z'],
  bank: ['#59d36a', '$'],
  parking: ['#5f7cff', 'P'],
  hotel: ['#b06bff', 'M3 6h2v7h16v6h-2v-3H5v3H3zM7 8h11a3 3 0 0 1 3 3v1H7z'],
  garage: ['#38c6e8', 'M4 12l2.500-6h11L20 12v7h-3v-2H7v2H4zM7 11h10l-1.200-3H8.200z'],
  fun: ['#ffcf3f', 'M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z'],
  park: ['#3fbf78', 'M12 3l6 8h-3l4 6h-6v4h-2v-4H5l4-6H6z'],
  harbor: ['#38c6e8', 'M11 8V3h2v5h3v2h-3v8c3 0 5-2 5-4h2c0 4-4 7-8 7s-8-3-8-7h2c0 2 2 4 5 4v-8H8V8z'],
  plane: ['#f4e9ff', 'M11 3h2l1 7 7 4v2l-7-2-.500 5 2 2h-7l2-2-.500-5-7 2v-2l7-4z'],
  transit: ['#8fa4ff', 'M6 4h12v13h-1l2 4h-2l-1-2H8l-1 2H5l2-4H6zM8 6v5h8V6z']
};
const POI_MATCH = ['match', ['get', 'class'],
  ['restaurant', 'fast_food', 'food_court', 'ice_cream'], 'blip-food',
  ['bar', 'beer', 'pub', 'alcohol_shop'], 'blip-drinks',
  ['cafe', 'bakery'], 'blip-coffee',
  ['fuel'], 'blip-fuel',
  ['hospital', 'pharmacy', 'doctors', 'dentist'], 'blip-hospital',
  ['police'], 'blip-police',
  ['shop', 'grocery'], 'blip-shop',
  ['clothing_store'], 'blip-clothes',
  ['bank', 'atm'], 'blip-bank',
  ['parking'], 'blip-parking',
  ['lodging'], 'blip-hotel',
  ['car'], 'blip-garage',
  ['attraction', 'museum', 'theatre', 'cinema', 'stadium', 'zoo', 'aquarium', 'music', 'art_gallery', 'castle', 'monument'], 'blip-fun',
  ['park', 'golf', 'garden', 'campsite'], 'blip-park',
  ['harbor', 'ferry_terminal'], 'blip-harbor',
  ['airport'], 'blip-plane',
  ['rail', 'bus'], 'blip-transit',
  ''];

export function drawBlip(id) {
  const spec = BLIPS[id.replace('blip-', '')];
  if (!spec) return null;
  const S = 78, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(S / 2, S / 2, 33, 0, 7); g.fillStyle = '#160b2c'; g.fill();
  g.beginPath(); g.arc(S / 2, S / 2, 29, 0, 7); g.fillStyle = spec[0]; g.fill();
  g.fillStyle = '#160b2c';
  if (spec[1].length === 1) {
    g.font = '800 42px -apple-system, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(spec[1], S / 2, S / 2 + 2);
  } else {
    g.translate(S / 2 - 20.4, S / 2 - 20.4); g.scale(1.7, 1.7);
    g.fill(new Path2D(spec[1]), 'evenodd');
  }
  return g.getImageData(0, 0, S, S);
}

const src = (layer, extra) => ({ source: 'omt', 'source-layer': layer, ...extra });
const cls = (...c) => ['match', ['get', 'class'], c, true, false];
const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const w = (...s) => ['interpolate', ['exponential', 1.6], ['zoom'], ...s];
const name = ['coalesce', ['get', 'name:latin'], ['get', 'name']];
const REG = ['Noto Sans Regular'], BOLD = ['Noto Sans Bold'], ITAL = ['Noto Sans Italic'];

const ROADS = [
  { id: 'path', c: ['path', 'pedestrian'], col: 'minor', min: 15, w: [15, 0.8, 20, 6] },
  { id: 'service', c: ['service', 'track'], col: 'minor', min: 14, w: [14, 0.6, 20, 13] },
  { id: 'minor', c: ['minor'], col: 'minor', min: 12, w: [12, 0.5, 15, 3.5, 20, 26] },
  { id: 'mid', c: ['secondary', 'tertiary'], col: 'mid', min: 9, w: [9, 0.6, 14, 3.5, 20, 34] },
  { id: 'major', c: ['primary', 'trunk'], col: 'major', min: 6, w: [6, 0.6, 13, 3.2, 20, 40] },
  { id: 'motorway', c: ['motorway'], col: 'motorway', min: 5, w: [5, 0.7, 12, 3, 20, 42] }
];

export function buildStyle(themeName, routeData) {
  const t = THEMES[themeName], night = themeName === 'night';
  const label = (color, extra) => ({ 'text-color': color, 'text-halo-color': t.halo, 'text-halo-width': 1.4, ...extra });
  const fill = (id, layer, filter, color, opacity = 1) =>
    ({ id, type: 'fill', ...src(layer, filter ? { filter } : {}), paint: { 'fill-color': color, 'fill-opacity': opacity } });
  const cap = { 'line-cap': 'round', 'line-join': 'round' };
  const layers = [
    { id: 'bg', type: 'background', paint: { 'background-color': t.land } },
    fill('residential', 'landuse', cls('residential', 'commercial', 'industrial', 'retail'), t.built),
    fill('wood', 'landcover', cls('wood'), t.wood),
    fill('grass', 'landcover', cls('grass', 'wetland'), t.park, 0.8),
    fill('sand', 'landcover', cls('sand'), t.sand),
    fill('park', 'park', null, t.park, 0.7),
    fill('pitch', 'landuse', cls('pitch', 'cemetery', 'track'), t.park),
    { id: 'coast-glow', type: 'line', ...src('water'), layout: cap,
      paint: { 'line-color': t.coast, 'line-width': w(6, 1, 12, 5, 18, 22), 'line-blur': w(6, 1, 12, 5, 18, 20), 'line-opacity': night ? 0.55 : 0.8 } },
    { id: 'river', type: 'line', ...src('waterway', { filter: ['!=', ['get', 'brunnel'], 'tunnel'] }), layout: cap,
      paint: { 'line-color': t.water, 'line-width': w(9, 0.8, 20, 12) } },
    fill('water', 'water', ['!=', ['get', 'brunnel'], 'tunnel'], t.water),
    fill('aero', 'aeroway', ['!', isLine], t.aero),
    { id: 'runway', type: 'line', ...src('aeroway', { filter: isLine }), minzoom: 11,
      paint: { 'line-color': t.mid, 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, ['match', ['get', 'class'], 'runway', 3, 1], 18, ['match', ['get', 'class'], 'runway', 60, 14]], 'line-opacity': 0.6 } },
    { id: 'building', type: 'fill', ...src('building'), minzoom: 13, maxzoom: 15, paint: { 'fill-color': t.building, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 0.8] } },
    { id: 'rail', type: 'line', ...src('transportation', { filter: ['all', isLine, cls('rail', 'transit')] }), minzoom: 11,
      paint: { 'line-color': t.rail, 'line-width': w(11, 0.6, 18, 4), 'line-dasharray': [3, 1.5] } },
    { id: 'motorway-glow', type: 'line', ...src('transportation', { filter: ['all', isLine, cls('motorway')] }), minzoom: 7, layout: cap,
      paint: { 'line-color': t.glow, 'line-width': w(7, 3, 12, 12, 18, 50), 'line-blur': w(7, 3, 12, 10, 18, 36), 'line-opacity': night ? 0.45 : 0.2 } }
  ];
  const roadFilter = r => ['all', isLine, cls(...r.c)];
  for (const r of ROADS) {
    if (r.id === 'path') continue;
    layers.push({ id: `case-${r.id}`, type: 'line', ...src('transportation', { filter: roadFilter(r) }), minzoom: Math.max(r.min, 11), layout: cap,
      paint: { 'line-color': t.casing, 'line-width': w(...r.w.map((v, i) => i % 2 ? v * 1.12 + 1.6 : v)) } });
  }
  for (const r of ROADS) {
    layers.push({ id: `road-${r.id}`, type: 'line', ...src('transportation', { filter: roadFilter(r) }), minzoom: r.min, layout: cap,
      paint: { 'line-color': t[r.col], 'line-width': w(...r.w), 'line-opacity': ['match', ['get', 'brunnel'], 'tunnel', 0.45, 1] } });
  }
  layers.push(
    { id: 'route-glow', type: 'line', source: 'route', layout: cap, paint: { 'line-color': ROUTE, 'line-width': w(8, 10, 14, 20, 19, 56), 'line-blur': w(8, 8, 14, 14, 19, 34), 'line-opacity': 0.6 } },
    { id: 'route-line', type: 'line', source: 'route', layout: cap, paint: { 'line-color': ROUTE, 'line-width': w(8, 3.5, 14, 6.5, 19, 24) } },
    { id: 'route-core', type: 'line', source: 'route', layout: cap, paint: { 'line-color': '#ffd3e8', 'line-width': w(8, 0.8, 14, 1.6, 19, 5), 'line-opacity': 0.85 } },
    { id: 'building-3d', type: 'fill-extrusion', ...src('building', { filter: ['!', ['has', 'hide_3d']] }), minzoom: 15,
      paint: { 'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5], 0, t.building, 90, t.buildingTop],
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.72 } },
    { id: 'border', type: 'line', ...src('boundary', { filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]] }),
      paint: { 'line-color': t.border, 'line-width': w(1, 0.6, 8, 2), 'line-opacity': 0.7 } },
    { id: 'border-state', type: 'line', ...src('boundary', { filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]] }), minzoom: 3,
      paint: { 'line-color': t.border, 'line-width': 0.8, 'line-opacity': 0.35, 'line-dasharray': [3, 2] } },
    { id: 'water-name', type: 'symbol', ...src('water_name'), layout: { 'text-field': name, 'text-font': ITAL, 'text-size': 13, 'text-letter-spacing': 0.12, 'text-max-width': 6 }, paint: { 'text-color': t.waterText } },
    { id: 'road-name', type: 'symbol', ...src('transportation_name', { filter: ['all', isLine, ['!', cls('path', 'motorway')]] }), minzoom: 13,
      layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': REG, 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10.5, 18, 14], 'symbol-spacing': 320 }, paint: label(t.text) },
    { id: 'road-ref', type: 'symbol', ...src('transportation_name', { filter: ['all', isLine, ['has', 'ref'], cls('motorway', 'trunk', 'primary')] }), minzoom: 9,
      layout: { 'symbol-placement': 'line', 'text-field': ['get', 'ref'], 'text-font': BOLD, 'text-size': 11, 'symbol-spacing': 420, 'text-rotation-alignment': 'viewport' },
      paint: { 'text-color': t.halo, 'text-halo-color': t.motorway, 'text-halo-width': 3 } },
    { id: 'poi', type: 'symbol', ...src('poi', { filter: ['all', ['has', 'name'], ['!=', POI_MATCH, ''], ['any', ['!=', ['get', 'class'], 'bus'], ['step', ['zoom'], false, 17, true]], ['step', ['zoom'], ['<=', ['get', 'rank'], 3], 15, ['<=', ['get', 'rank'], 12], 16, ['<=', ['get', 'rank'], 30], 17, true]] }), minzoom: 14,
      layout: { 'icon-image': POI_MATCH, 'icon-size': ['interpolate', ['linear'], ['zoom'], 14, 0.7, 17, 0.95], 'icon-padding': 6, 'symbol-sort-key': ['get', 'rank'],
        'text-field': ['step', ['zoom'], '', 15.5, name], 'text-font': REG, 'text-size': 11, 'text-anchor': 'top', 'text-offset': [0, 1.15], 'text-optional': true, 'text-max-width': 8 },
      paint: label(t.textDim) },
    { id: 'airport', type: 'symbol', ...src('aerodrome_label', { filter: ['has', 'iata'] }), minzoom: 9,
      layout: { 'icon-image': 'blip-plane', 'icon-size': 0.9, 'text-field': ['get', 'iata'], 'text-font': BOLD, 'text-size': 12, 'text-anchor': 'top', 'text-offset': [0, 1.2] }, paint: label(t.text) },
    { id: 'place-small', type: 'symbol', ...src('place', { filter: cls('suburb', 'quarter', 'neighbourhood', 'village', 'island') }), minzoom: 11, maxzoom: 16,
      layout: { 'text-field': name, 'text-font': BOLD, 'text-size': 12, 'text-transform': 'uppercase', 'text-letter-spacing': 0.14, 'text-max-width': 7 }, paint: label(t.textDim) },
    { id: 'place-city', type: 'symbol', ...src('place', { filter: cls('city', 'town') }), minzoom: 4, maxzoom: 15,
      layout: { 'text-field': name, 'text-font': BOLD, 'text-size': ['interpolate', ['linear'], ['zoom'], 4, ['match', ['get', 'class'], 'city', 11, 9], 12, ['match', ['get', 'class'], 'city', 22, 15]], 'symbol-sort-key': ['get', 'rank'], 'text-max-width': 7 }, paint: label(t.place) },
    { id: 'country', type: 'symbol', ...src('place', { filter: cls('country') }), maxzoom: 7,
      layout: { 'text-field': name, 'text-font': BOLD, 'text-size': 13, 'text-transform': 'uppercase', 'text-letter-spacing': 0.15, 'text-max-width': 6 }, paint: label(t.text) }
  );
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      route: { type: 'geojson', data: routeData }
    },
    layers
  };
}
