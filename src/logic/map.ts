import type { Place } from './occupancy';
export const initial = { x: 0, y: 450, zoom: 1 };
export type Camera = typeof initial;
export type Point = { x: number; y: number };

// Sidro v koordinatah SVG ostane pod sredino prstov tudi ob hkratnem premiku.
export function move(camera: Camera, from: Point, to: Point, factor: number) {
  'worklet';
  const zoom = Math.max(1, Math.min(16, camera.zoom * factor));
  const x = camera.x + from.x / camera.zoom - to.x / zoom;
  const y = camera.y + from.y / camera.zoom - to.y / zoom;
  return {
    zoom,
    x: Math.max(0, Math.min(1200 - 1200 / zoom, x)),
    y: Math.max(450, Math.min(2050 - 1600 / zoom, y)),
  };
}
export function contains(
  place: Pick<Place, 'x' | 'y' | 'radius' | 'points'>,
  x: number,
  y: number,
) {
  if (place.radius) return Math.hypot(x - place.x, y - place.y) <= place.radius;
  // Presečišča vodoravnega poltraka z robovi nepravilnega izpusta.
  const vertices = place.points!.split(' ').map((p) => p.split(',').map(Number));
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const [a, b] = vertices[i],
      [c, d] = vertices[j];
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) inside = !inside;
  }
  return inside;
}

// Položaj prstov v osnovnem merilu tlorisa. Vedno merimo na mirujočem okvirju.
export function focus(touches: readonly Point[], width: number) {
  'worklet';
  const [a, b] = touches;
  const dx = b ? b.x - a.x : 0;
  const dy = b ? b.y - a.y : 0;
  const scale = 1200 / width;
  return {
    x: (a.x + dx / 2) * scale,
    y: (a.y + dy / 2) * scale,
    distance: Math.hypot(dx, dy),
    count: touches.length,
  };
}

// Premik že izrisane plasti glede na njen zadnji ostri izris.
export function layerTransform(base: Camera, camera: Camera, width: number) {
  'worklet';
  const pixels = (width * camera.zoom) / 1200;
  return [
    { translateX: (base.x - camera.x) * pixels },
    { translateY: (base.y - camera.y) * pixels },
    { scale: camera.zoom / base.zoom },
  ];
}
