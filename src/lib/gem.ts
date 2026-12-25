type Point = [number, number];

export interface Facet {
  points: Point[];
  /** Dirección hacia la que mira la faceta, en radianes. */
  angle: number;
  ring: number;
  half: number;
}

/** Octágono de talla esmeralda dentro de un rectángulo. */
export function octagon(w: number, h: number, inset: number, cut: number): Point[] {
  const [r, b] = [w - inset, h - inset];
  return [
    [inset + cut, inset], [r - cut, inset], [r, inset + cut], [r, b - cut],
    [r - cut, b], [inset + cut, b], [inset, b - cut], [inset, inset + cut],
  ];
}

/**
 * Facetas de una talla esmeralda: anillos paralelos alrededor de la tabla,
 * cada lado partido en dos. El chaflán se reduce lo justo para que todas las
 * facetas tengan el mismo ancho, como en la piedra real.
 */
export function emeraldCut(w: number, h: number, cut: number, step: number, rings: number) {
  const level = (i: number) => octagon(w, h, i * step, cut - i * step * (2 - Math.SQRT2));
  const facets: Facet[] = [];
  for (let ring = 0; ring < rings; ring++) {
    const outer = level(ring);
    const inner = level(ring + 1);
    for (let i = 0; i < 8; i++) {
      const next = (i + 1) % 8;
      const angle = -Math.PI / 2 + (i * Math.PI) / 4;
      facets.push(
        { points: [outer[i], outer[next], inner[i]], angle, ring, half: 0 },
        { points: [outer[next], inner[next], inner[i]], angle, ring, half: 1 }
      );
    }
  }
  return { facets, table: level(rings) };
}

/** Brillo de una faceta (0 a 1) según de dónde viene la luz. */
export function shine({ angle, ring, half }: Facet, light: number): number {
  // Los anillos alternan la inclinación: por eso la piedra centellea en vez de degradarse.
  const facing = Math.cos(angle - light + (ring % 2 ? 2.2 : 0));
  return Math.min(1, Math.max(0, 0.5 + 0.4 * facing + (half ? -0.09 : 0.09)));
}
