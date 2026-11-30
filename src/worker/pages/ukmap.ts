/**
 * Coarse UK outline rasterised to a 1-bit bitmap for the P401 mosaic map.
 * Coastline points are a hand-simplified approximation (lon, lat), good enough at 30x54 px.
 */
const GB: Array<[number, number]> = [
  [-5.0, 58.6], [-3.0, 58.65], [-3.1, 58.4], [-4.0, 57.9], [-3.5, 57.65], [-1.8, 57.6], [-1.8, 57.45],
  [-2.1, 57.1], [-2.5, 56.6], [-2.6, 56.3], [-3.2, 56.1], [-2.0, 55.8], [-1.6, 55.3], [-1.4, 54.9],
  [-1.1, 54.6], [-0.4, 54.3], [0.1, 53.6], [0.3, 53.1], [0.4, 52.85], [1.0, 52.95], [1.75, 52.6],
  [1.6, 52.1], [1.0, 51.8], [0.6, 51.5], [1.4, 51.35], [1.0, 51.0], [0.2, 50.75], [-1.0, 50.75],
  [-2.0, 50.6], [-3.4, 50.6], [-3.6, 50.2], [-5.0, 50.0], [-5.7, 50.05], [-5.0, 50.5], [-4.2, 51.1],
  [-3.0, 51.2], [-3.2, 51.4], [-4.3, 51.6], [-5.2, 51.7], [-4.6, 52.1], [-4.1, 52.5], [-4.6, 52.8],
  [-4.4, 53.3], [-3.1, 53.3], [-3.0, 53.7], [-3.0, 54.2], [-3.6, 54.6], [-3.1, 54.95], [-4.4, 54.7],
  [-5.1, 54.8], [-4.9, 55.5], [-5.0, 55.9], [-5.6, 55.4], [-5.7, 56.3], [-6.2, 56.7], [-5.7, 57.3],
  [-5.8, 57.9],
];
const NI: Array<[number, number]> = [
  [-6.2, 55.2], [-5.5, 54.7], [-5.5, 54.3], [-6.3, 54.05], [-7.4, 54.15], [-8.1, 54.45], [-7.3, 55.15],
];

export const MAP = { lonMin: -8.2, latMax: 58.8, pxPerLon: 2.97, pxPerLat: 6.14, width: 30, height: 54 };

export function project(lon: number, lat: number): { x: number; y: number } {
  return { x: (lon - MAP.lonMin) * MAP.pxPerLon, y: (MAP.latMax - lat) * MAP.pxPerLat };
}

function inside(px: number, py: number, poly: Array<[number, number]>): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = project(...poly[i]);
    const b = project(...poly[j]);
    if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

export function ukBitmap(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < MAP.height; y++) {
    let r = "";
    for (let x = 0; x < MAP.width; x++) r += inside(x + 0.5, y + 0.5, GB) || inside(x + 0.5, y + 0.5, NI) ? "#" : ".";
    rows.push(r);
  }
  return rows;
}
