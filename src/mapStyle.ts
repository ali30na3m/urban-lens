import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'

const cityLayers: LayerSpecification[] = [
  { id: 'land', type: 'background', paint: { 'background-color': '#1b2a30' } },
  {
    id: 'landcover',
    type: 'fill',
    source: 'streets',
    'source-layer': 'landcover',
    paint: { 'fill-color': '#283d39', 'fill-opacity': 0.68 },
  },
  {
    id: 'parks',
    type: 'fill',
    source: 'streets',
    'source-layer': 'park',
    paint: { 'fill-color': '#304d40', 'fill-opacity': 0.85 },
  },
  {
    id: 'water',
    type: 'fill',
    source: 'streets',
    'source-layer': 'water',
    paint: { 'fill-color': '#224d63' },
  },
  {
    id: 'road-case',
    type: 'line',
    source: 'streets',
    'source-layer': 'transportation',
    paint: {
      'line-color': '#142127',
      'line-width': [
        'interpolate',
        ['linear'],
        ['zoom'],
        9,
        0.8,
        13,
        4.5,
        17,
        12,
      ],
    },
  },
  {
    id: 'roads',
    type: 'line',
    source: 'streets',
    'source-layer': 'transportation',
    paint: {
      'line-color': [
        'match',
        ['get', 'class'],
        ['motorway', 'trunk'],
        '#839191',
        ['primary', 'secondary'],
        '#5f7479',
        '#41565d',
      ],
      'line-width': [
        'interpolate',
        ['linear'],
        ['zoom'],
        9,
        0.45,
        13,
        ['match', ['get', 'class'], ['motorway', 'trunk'], 3.1, 1.5],
        17,
        7,
      ],
    },
  },
]
const empty = { type: 'FeatureCollection' as const, features: [] }
export function style(): StyleSpecification {
  return {
    version: 8,
    projection: { type: 'globe' },
    sources: {
      streets: {
        type: 'vector',
        tiles: [
          new URL('streets/{z}/{x}/{y}.pbf', document.baseURI).href
            .replaceAll('%7B', '{')
            .replaceAll('%7D', '}'),
        ],
        minzoom: 9,
        maxzoom: 12,
        bounds: [51.27, 35.64, 51.53, 35.84],
        attribution:
          '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="https://openfreemap.org/">OpenFreeMap</a>',
      },
      world: {
        type: 'raster',
        tiles: [
          'https://a.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        attribution: '© <a href="https://carto.com/attributions">CARTO</a>',
      },
      imagery: {
        type: 'raster',
        tiles: [
          'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2017_3857/default/g/{z}/{y}/{x}.jpg',
        ],
        tileSize: 256,
        maxzoom: 14,
        attribution:
          '<a href="https://cloudless.eox.at/">EOX Sentinel-2 cloudless</a> · Modified Copernicus Sentinel data 2017 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>',
      },
      footprint: {
        type: 'geojson',
        data: {
          type: 'Polygon',
          coordinates: [
            [
              [51.27, 35.64],
              [51.53, 35.64],
              [51.53, 35.84],
              [51.27, 35.84],
              [51.27, 35.64],
            ],
          ],
        },
      },
      measure: { type: 'geojson', data: empty },
    },
    layers: [
      cityLayers[0],
      { id: 'world', type: 'raster', source: 'world' },
      {
        id: 'local-land',
        type: 'fill',
        source: 'footprint',
        minzoom: 9,
        paint: { 'fill-color': '#1b2a30' },
      },
      ...cityLayers.slice(1),
      {
        id: 'satellite',
        type: 'raster',
        source: 'imagery',
        layout: { visibility: 'none' },
      },
      {
        id: 'measure-area',
        type: 'fill',
        source: 'measure',
        filter: ['==', '$type', 'Polygon'],
        paint: { 'fill-color': '#ffe28c', 'fill-opacity': 0.23 },
      },
      {
        id: 'measure-line',
        type: 'line',
        source: 'measure',
        filter: ['!=', '$type', 'Point'],
        paint: { 'line-color': '#ffe28c', 'line-width': 3 },
      },
      {
        id: 'measure-point',
        type: 'circle',
        source: 'measure',
        filter: ['==', '$type', 'Point'],
        paint: {
          'circle-color': '#ffe28c',
          'circle-radius': 4,
          'circle-stroke-color': '#413917',
          'circle-stroke-width': 1,
        },
      },
    ],
  }
}
