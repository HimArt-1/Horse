// Metres, clockwise from north (-Z). Keep the existing B6 footprint fixed.
const ring = ['B1','A5','B2','A1','B3','A6','B4','A2','B5','A3','B6','A7','B7','A4'];
const step = 2 * Math.PI / ring.length;
const first = 250 * Math.PI / 180 - ring.indexOf('B6') * step;
export const boothIds = [...ring].sort();
export function locationOf(id) {
  const a = first + ring.indexOf(id) * step;
  const size = id.startsWith('A') ? 3 : 2;
  const radius = 14.2 - size / 2;
  return { x: radius * Math.sin(a), z: -radius * Math.cos(a), a, size };
}

// Centre the gate in the clear gap, allowing for the wider A5 facade.
export const entrance = first + step / 2 - Math.asin(.25 / (14.5 * Math.cos(step / 2)));
