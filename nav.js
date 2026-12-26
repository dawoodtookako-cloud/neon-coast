// Turns the router's steps into a line, a list of turns, and words to show and say.
const rad = d => d * Math.PI / 180;
export function metres(a, b) {
  const x = rad(b[0] - a[0]) * Math.cos(rad((a[1] + b[1]) / 2)), y = rad(b[1] - a[1]);
  return Math.hypot(x, y) * 6371000;
}
export function bearing(a, b) {
  return (Math.atan2((b[0] - a[0]) * Math.cos(rad(a[1])), b[1] - a[1]) * 180 / Math.PI + 360) % 360;
}

export function readRoute(r) {
  const line = [], steps = r.legs.flatMap(l => l.steps), marks = [];
  for (const s of steps) {
    const c = s.geometry.coordinates;
    const joined = line.length && metres(line[line.length - 1], c[0]) < 0.5;
    marks.push(joined ? line.length - 1 : line.length);
    line.push(...(joined ? c.slice(1) : c));
  }
  if (line.length === 1) line.push([...line[0]]);
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + metres(line[i - 1], line[i]));
  const at = i => cum[Math.min(marks[i], cum.length - 1)];
  const total = cum[cum.length - 1];
  return {
    line, cum, total, along: 0, i: 0, left: total,
    legs: steps.map((s, i) => ({ from: at(i), to: i + 1 < steps.length ? at(i + 1) : total, time: s.duration })),
    turns: steps.map((s, i) => ({ ...s.maneuver, at: at(i), road: s.name || s.ref || '', toward: s.destinations || '' })).filter(needed)
  };
}
// Skip steps where the driver does nothing
function needed(m) {
  if (['depart', 'notification', 'exit roundabout', 'exit rotary'].includes(m.type)) return false;
  if (['new name', 'continue'].includes(m.type)) return !!m.modifier && m.modifier !== 'straight' && !(m.type === 'new name' && m.modifier.startsWith('slight'));
  return true;
}
export function timeLeft(route) {
  return route.legs.reduce((s, l) => {
    if (l.to <= route.along) return s;
    return s + l.time * (l.from >= route.along ? 1 : (l.to - route.along) / (l.to - l.from || 1));
  }, 0);
}

const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
export function instruction(m, place) {
  const mod = m.modifier || 'straight', side = mod.includes('left') ? 'left' : mod.includes('right') ? 'right' : '';
  const toward = m.toward.split(/[,:;]/).map(x => x.trim()).filter(Boolean).slice(0, 2).join(', ');
  const onto = m.road ? ` onto ${m.road}` : toward ? ` toward ${toward}` : '';
  switch (m.type) {
    case 'arrive': return `Arrive at ${place}${side ? `, on your ${side}` : ''}`;
    case 'roundabout': case 'rotary': return `At the roundabout, take the ${m.exit ? nth(m.exit) + ' ' : ''}exit${onto}`;
    case 'merge': return `Merge${side ? ' ' + side : ''}${onto}`;
    case 'on ramp': return `Take the ramp${side ? ` on the ${side}` : ''}${onto}`;
    case 'off ramp': return `Take the exit${side ? ` on the ${side}` : ''}${onto}`;
    case 'fork': return `Keep ${side || 'straight'}${onto}`;
  }
  if (mod === 'uturn') return `Make a U-turn${onto}`;
  if (mod === 'straight') return `Continue straight${onto}`;
  if (mod.startsWith('slight')) return `Bear ${side}${onto}`;
  if (mod.startsWith('sharp')) return `Turn sharp ${side}${onto}`;
  return `Turn ${side}${onto}`;
}

export function icon(m) {
  const wrap = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  if (m.type === 'arrive') return wrap('<path d="M12 22C7 15.500 5 12.500 5 9a7 7 0 0 1 14 0c0 3.500-2 6.500-7 13z"/><circle cx="12" cy="9" r="2"/>');
  if (m.type === 'roundabout' || m.type === 'rotary') return wrap(`<circle cx="12" cy="12" r="9"/><text x="12" y="16.500" text-anchor="middle">${Number(m.exit) || ''}</text>`);
  if (m.modifier === 'uturn') return wrap('<path d="M17 21V9a5 5 0 0 0-10 0v8M3.500 13.500L7 17l3.500-3.500"/>');
  const mod = m.modifier || 'straight';
  const deg = (mod.startsWith('slight') ? 40 : mod.startsWith('sharp') ? 135 : mod === 'straight' ? 0 : 90) * (mod.includes('left') ? -1 : 1);
  const p = (a, len, from) => [from[0] + Math.sin(rad(a)) * len, from[1] - Math.cos(rad(a)) * len];
  const mid = [12 - Math.sin(rad(deg)) * 4, 12], tip = p(deg, 9, mid), f = q => q.map(n => n.toFixed(1)).join(' ');
  return wrap(`<path d="M${f([mid[0], 21])}L${f(mid)}L${f(tip)}M${f(p(deg + 140, 5.5, tip))}L${f(tip)}L${f(p(deg - 140, 5.5, tip))}"/>`);
}

export function sayDistance(m, miles) {
  if (miles) {
    const mi = m / 1609.34;
    if (mi < 0.19) return `${Math.max(50, Math.round(m * 3.281 / 50) * 50)} feet`;
    if (mi < 0.38) return 'a quarter of a mile';
    if (mi < 0.63) return 'half a mile';
    if (mi < 0.88) return 'three quarters of a mile';
    const n = mi < 10 ? Math.round(mi * 2) / 2 : Math.round(mi);
    return n === 1 ? '1 mile' : `${n} miles`;
  }
  if (m < 950) return `${Math.max(50, Math.round(m / 50) * 50)} metres`;
  const n = m < 10000 ? Math.round(m / 500) / 2 : Math.round(m / 1000);
  return n === 1 ? '1 kilometre' : `${n} kilometres`;
}
