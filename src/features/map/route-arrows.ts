import type { SymbolLayerSpecification } from '@maplibre/maplibre-gl-style-spec';

/** Nombre con el que se registra la flecha en `Images`. */
export const ROUTE_ARROW_IMAGE = 'route-arrow';

/**
 * Flechas a lo largo de una línea: la separación en píxeles crece al alejar
 * para que no se apilen cuando el recorrido entero cabe en pantalla.
 */
export const routeArrowLayout: SymbolLayerSpecification['layout'] = {
  'symbol-placement': 'line',
  'symbol-spacing': ['interpolate', ['linear'], ['zoom'], 11, 360, 14, 220, 17, 130, 19, 90],
  'icon-image': ROUTE_ARROW_IMAGE,
  'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.32, 16, 0.44, 19, 0.56],
  'icon-rotation-alignment': 'map',
  'icon-allow-overlap': true,
  'icon-ignore-placement': true,
};

export function routeArrowPaint(color: string): SymbolLayerSpecification['paint'] {
  return { 'icon-color': color, 'icon-halo-color': '#FFFFFF', 'icon-halo-width': 1.3 };
}
