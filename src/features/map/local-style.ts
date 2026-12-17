import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { onlineStyle } from './map-style';

export function mapStyle(dark: boolean, dir?: string): StyleSpecification {
  if (!dir) return onlineStyle(dark);
  const label = dark ? '#D4D6DC' : '#555459';
  const halo = dark ? '#191B20' : '#FCFBF8';
  const water = dark ? '#122E48' : '#AAD3DF';
  const source = 'tacna';
  return {
    version: 8,
    glyphs: dir + '{fontstack}/{range}.pbf',
    sources: {
      tacna: {
        type: 'vector',
        url: 'pmtiles://' + dir + 'tacna.pmtiles',
        attribution: '© OpenStreetMap contributors · Protomaps',
      },
    },
    layers: [
      {
        id: 'base',
        type: 'background',
        paint: { 'background-color': dark ? '#191B20' : '#F3F0EA' },
      },
      {
        id: 'areas',
        source,
        type: 'fill',
        'source-layer': 'landuse',
        paint: {
          'fill-color': [
            'match',
            ['get', 'kind'],
            ['park', 'garden', 'forest', 'grass', 'nature_reserve'],
            dark ? '#203D33' : '#CDE6C5',
            ['hospital', 'school', 'university'],
            dark ? '#353140' : '#E7DFEB',
            dark ? '#22252B' : '#EBE7DF',
          ],
        },
      },
      {
        // La capa water mezcla polígonos (lagos) con líneas (ríos, canales): el
        // fill debe filtrar por geometría o MapLibre rellena los ríos como áreas.
        id: 'water',
        source,
        type: 'fill',
        'source-layer': 'water',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'fill-color': water },
      },
      {
        id: 'water-river',
        source,
        type: 'line',
        'source-layer': 'water',
        minzoom: 9,
        filter: ['in', ['get', 'kind'], ['literal', ['river']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': water,
          'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 9, 0, 9.5, 1, 18, 12],
        },
      },
      {
        id: 'water-stream',
        source,
        type: 'line',
        'source-layer': 'water',
        minzoom: 14,
        filter: ['in', ['get', 'kind'], ['literal', ['stream']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': water, 'line-width': 0.8 },
      },
      {
        id: 'blocks',
        source,
        type: 'fill',
        'source-layer': 'buildings',
        minzoom: 14,
        paint: {
          'fill-color': dark ? '#31343D' : '#E1DCD4',
          'fill-outline-color': dark ? '#3D414C' : '#D3CDC4',
        },
      },
      {
        id: 'streets',
        source,
        type: 'line',
        'source-layer': 'roads',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': [
            'match',
            ['get', 'kind'],
            ['highway', 'major_road'],
            dark ? '#A28148' : '#F6D37D',
            dark ? '#515560' : '#FFFFFF',
          ],
          'line-width': [
            'interpolate',
            ['exponential', 1.45],
            ['zoom'],
            8,
            0.4,
            13,
            ['match', ['get', 'kind'], ['major_road', 'highway'], 3, 1],
            18,
            ['match', ['get', 'kind'], ['major_road', 'highway'], 17, 7],
          ],
        },
      },
      {
        id: 'street-names',
        source,
        type: 'symbol',
        'source-layer': 'roads',
        minzoom: 14,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'symbol-spacing': 350,
        },
        paint: { 'text-color': label, 'text-halo-color': halo, 'text-halo-width': 1.4 },
      },
      {
        id: 'towns',
        source,
        type: 'symbol',
        'source-layer': 'places',
        maxzoom: 15,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 14,
          'text-padding': 12,
        },
        paint: { 'text-color': label, 'text-halo-color': halo, 'text-halo-width': 1.5 },
      },
    ],
  };
}
