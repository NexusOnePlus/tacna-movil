import type { ExpressionSpecification, StyleSpecification } from '@maplibre/maplibre-gl-style-spec';

const SOURCE = 'openmaptiles';
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const FONT = ['Noto Sans Regular'];
const FONT_BOLD = ['Noto Sans Bold'];

// MapLibre solo admite una expresión de `zoom` por propiedad y debe estar en la raíz,
// así que el ancho por clase se resuelve con un `match` dentro de cada parada de zoom.
const ROAD_STOPS = [
  { zoom: 14, motorway: 5.6, trunk: 5.6, primary: 4.6, secondary: 4, tertiary: 3, service: 1.9 },
  { zoom: 16, motorway: 11, trunk: 11, primary: 9.2, secondary: 8, tertiary: 6, service: 3.6 },
  { zoom: 18, motorway: 20, trunk: 20, primary: 17, secondary: 15, tertiary: 11, service: 7 },
] as const;

function roadWidth(extra = 0): ExpressionSpecification {
  const expression: unknown[] = ['interpolate', ['exponential', 1.35], ['zoom']];

  for (const stop of ROAD_STOPS) {
    const match: unknown[] = ['match', ['get', 'class']];
    for (const [roadClass, value] of Object.entries(stop)) {
      if (roadClass !== 'zoom') {
        match.push(roadClass, Number((value + extra).toFixed(2)));
      }
    }
    match.push(Number((1.9 + extra).toFixed(2)));
    expression.push(stop.zoom, match);
  }

  return expression as unknown as ExpressionSpecification;
}

const width = (z12: number, z16: number, z18: number): ExpressionSpecification => [
  'interpolate',
  ['linear'],
  ['zoom'],
  12,
  z12,
  16,
  z16,
  18,
  z18,
];

export function onlineStyle(dark: boolean): StyleSpecification {
  const PALETTE = dark
    ? {
        land: '#191B20',
        wood: '#203B31',
        grass: '#263C32',
        sand: '#423B33',
        water: '#122E48',
        park: '#203D33',
        residential: '#22252B',
        industrial: '#2B2B33',
        commercial: '#312D34',
        building: '#31343D',
        buildingOutline: '#3D414C',
        roadCasing: '#2A2D32',
        roadFill: '#515560',
        arterialCasing: '#735E40',
        arterialFill: '#A28148',
        highwayFill: '#AF8951',
        highwayCasing: '#7B5E36',
        rail: '#676972',
        label: '#D4D6DC',
        labelHalo: '#191B20',
        busStop: '#409CFF',
      }
    : ({
        land: '#F3F0EA',
        wood: '#CFE1BC',
        grass: '#DCE8C7',
        sand: '#F0E7D2',
        water: '#AAD3DF',
        park: '#D6E7C4',
        residential: '#EAE6DE',
        industrial: '#E6E2DB',
        commercial: '#EFE7E3',
        building: '#E1DCD4',
        buildingOutline: '#D3CDC4',
        roadCasing: '#D8D3CA',
        roadFill: '#FFFFFF',
        arterialCasing: '#D9B457',
        arterialFill: '#F7DC8A',
        highwayFill: '#F3C86B',
        highwayCasing: '#D3A64A',
        rail: '#BDB8AF',
        label: '#5F5B54',
        labelHalo: '#FFFFFF',
        busStop: '#1B63D6',
      } as const);

  return {
    version: 8,
    name: 'Tacna Móvil',
    glyphs: GLYPHS,
    sources: {
      [SOURCE]: {
        type: 'vector',
        url: 'https://tiles.openfreemap.org/planet',
      },
    },
    layers: [
      {
        id: 'background',
        type: 'background',
        paint: { 'background-color': PALETTE.land },
      },

      {
        id: 'landcover',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landcover',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
          'fill-color': [
            'match',
            ['get', 'class'],
            'wood',
            PALETTE.wood,
            'grass',
            PALETTE.grass,
            'sand',
            PALETTE.sand,
            PALETTE.grass,
          ],
          'fill-opacity': 0.85,
        },
      },
      {
        id: 'park',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'park',
        paint: { 'fill-color': PALETTE.park, 'fill-opacity': 0.9 },
      },
      {
        id: 'landuse-residential',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landuse',
        filter: ['==', ['get', 'class'], 'residential'],
        paint: { 'fill-color': PALETTE.residential, 'fill-opacity': 0.6 },
      },
      {
        id: 'landuse-commercial',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['commercial', 'retail']]],
        paint: { 'fill-color': PALETTE.commercial, 'fill-opacity': 0.7 },
      },
      {
        id: 'landuse-industrial',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['industrial', 'railway', 'garages']]],
        paint: { 'fill-color': PALETTE.industrial, 'fill-opacity': 0.8 },
      },

      {
        id: 'water',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'water',
        filter: ['!=', ['get', 'brunnel'], 'tunnel'],
        paint: { 'fill-color': PALETTE.water },
      },
      {
        id: 'waterway',
        type: 'line',
        source: SOURCE,
        'source-layer': 'waterway',
        minzoom: 12,
        paint: {
          'line-color': PALETTE.water,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 18, 4],
        },
      },

      {
        id: 'building',
        type: 'fill',
        source: SOURCE,
        'source-layer': 'building',
        minzoom: 14,
        paint: {
          'fill-color': PALETTE.building,
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 15.5, 1],
        },
      },
      {
        id: 'building-outline',
        type: 'line',
        source: SOURCE,
        'source-layer': 'building',
        minzoom: 15.5,
        paint: {
          'line-color': PALETTE.buildingOutline,
          'line-width': 0.4,
          'line-opacity': 0.7,
        },
      },

      {
        id: 'road-casing',
        type: 'line',
        source: SOURCE,
        'source-layer': 'transportation',
        filter: [
          'all',
          ['!=', ['get', 'brunnel'], 'tunnel'],
          [
            'in',
            ['get', 'class'],
            [
              'literal',
              ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service'],
            ],
          ],
        ],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': PALETTE.roadCasing,
          'line-width': roadWidth(2.4),
        },
      },
      {
        id: 'road-arterial',
        type: 'line',
        source: SOURCE,
        'source-layer': 'transportation',
        filter: [
          'all',
          ['!=', ['get', 'brunnel'], 'tunnel'],
          ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]],
        ],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': [
            'match',
            ['get', 'class'],
            'motorway',
            PALETTE.highwayFill,
            'trunk',
            PALETTE.highwayFill,
            PALETTE.arterialFill,
          ],
          'line-width': roadWidth(),
        },
      },
      {
        id: 'road-minor',
        type: 'line',
        source: SOURCE,
        'source-layer': 'transportation',
        filter: [
          'all',
          ['!=', ['get', 'brunnel'], 'tunnel'],
          ['in', ['get', 'class'], ['literal', ['tertiary', 'minor', 'service', 'track']]],
        ],
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': PALETTE.roadFill,
          'line-width': roadWidth(),
        },
      },
      {
        id: 'road-rail',
        type: 'line',
        source: SOURCE,
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'rail'],
        minzoom: 12,
        paint: {
          'line-color': PALETTE.rail,
          'line-width': width(1, 1.6, 2.4),
          'line-dasharray': [3, 2],
        },
      },

      {
        id: 'road-label',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'transportation_name',
        minzoom: 14,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name'], ['get', 'ref']],
          'text-font': FONT,
          'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 18, 13],
          'text-letter-spacing': 0.04,
          'symbol-spacing': 320,
          'text-padding': 4,
        },
        paint: {
          'text-color': PALETTE.label,
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.4,
        },
      },

      {
        id: 'place-suburb',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
        minzoom: 13,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT,
          'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10.5, 17, 13],
          'text-letter-spacing': 0.12,
          'text-transform': 'uppercase',
          'text-max-width': 8,
        },
        paint: {
          'text-color': PALETTE.label,
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.2,
          'text-opacity': 0.85,
        },
      },
      {
        id: 'place-city',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['city', 'town']]],
        minzoom: 8,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT_BOLD,
          'text-size': ['interpolate', ['linear'], ['zoom'], 8, 12, 14, 16],
          'text-max-width': 9,
        },
        paint: {
          'text-color': PALETTE.label,
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.6,
        },
      },
      {
        id: 'water-label',
        type: 'symbol',
        source: SOURCE,
        'source-layer': 'water_name',
        minzoom: 13,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Italic'],
          'text-size': 12,
          'text-letter-spacing': 0.05,
        },
        paint: {
          'text-color': '#5A8A9B',
          'text-halo-color': PALETTE.labelHalo,
          'text-halo-width': 1.2,
        },
      },

      {
        id: 'boundary',
        type: 'line',
        source: SOURCE,
        'source-layer': 'boundary',
        filter: ['<=', ['get', 'admin_level'], 6],
        paint: {
          'line-color': '#9C9488',
          'line-width': 1,
          'line-dasharray': [3, 2],
          'line-opacity': 0.55,
        },
      },
    ],
  };
}
