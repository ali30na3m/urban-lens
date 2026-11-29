# Urban Lens

An English-language city explorer for Tehran. Search sixteen parks, cultural sites, libraries and metro stations, pick a place on the map or in the directory, and share the exact view.

[Explore the live map](https://urban-lens-tehran.excellentangel7.chatgpt.site)

![Tehran street map and searchable place directory](docs/tehran.png)

## Explore Tehran

- Search by place or neighborhood. Category filters can be combined.
- Select a map pin or directory entry to see its neighborhood, description and reference. The mobile map and list share the same selection.
- Copy a view link to preserve search, categories, selection, basemap, center, zoom, bearing and pitch.
- Switch between streets and Sentinel-2 imagery. Use the crosshair to return to Tehran or the globe control to zoom out.
- Measure distance or area by placing points on the map. Undo removes the last point. Finish keeps the result visible. Escape clears the measurement.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

For a production build and local preview:

```sh
npm run build
npm run preview -- --port 4173
```

Run `npm run lint` and `npm run typecheck` for static checks. With the preview running on port 4173, run `npm run test:e2e` in a second terminal. GitHub Actions installs from the lockfile, lints, type-checks, builds and runs Cypress in Chrome on pushes and pull requests.

## Implementation

React and TypeScript manage search, filters and selection. Both the directory and MapLibre markers consume the same filtered array. Vite loads the map component on demand. The URL model validates camera ranges and discards unknown selections. It uses replaceState while interacting so dragging the map does not fill browser history.

The small, curated place directory ships as a GeoJSON FeatureCollection. At this scale, local filtering keeps search immediate and a button per location gives the map keyboard-accessible pins. A larger directory would benefit from viewport queries and clustered map layers.

The core street view uses bundled vector tiles for a portion of Tehran between 51.27° and 51.53° east and 35.64° and 35.84° north. Tiles cover zooms 9–12 and scale at closer zoom levels. Global context and satellite imagery use online providers. If WebGL is unavailable, the directory still supports search and place details.

## Data and credits

- Place descriptions are original summaries. Coordinates indicate approximate points of interest. Each entry links to a reference, and the directory is a curated sample. [GeoJSON directory](src/places.json)
- Bundled vector tiles contain OpenStreetMap data, © OpenStreetMap contributors, available under the Open Database License. The snapshot uses OpenFreeMap's OpenMapTiles schema and the 2026-11-22 tile release. [OpenStreetMap license](https://www.openstreetmap.org/copyright) · [OpenFreeMap](https://openfreemap.org/) · [OpenMapTiles](https://openmaptiles.org/)
- The global street context uses CARTO basemaps with OpenStreetMap data. [CARTO attribution](https://carto.com/attributions)
- Satellite imagery is Sentinel-2 cloudless by EOX IT Services GmbH and contains modified Copernicus Sentinel data 2017. [EOX](https://cloudless.eox.at/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Azadi Tower photograph by Blondinrikard Fröberg, cropped for the directory header. [Original photograph](https://commons.wikimedia.org/wiki/File:Azadi_Tower_(29358497718).jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
