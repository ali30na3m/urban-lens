import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import maplibregl, { type GeoJSONSource } from 'maplibre-gl'
import type { FeatureCollection, Geometry } from 'geojson'
import area from '@turf/area'
import length from '@turf/length'
import {
  Check,
  Crosshair,
  Globe2,
  Minus,
  Plus,
  Ruler,
  Undo2,
  X,
  Layers,
} from 'lucide-react'
import { home, type Camera, type Place, type Point } from './model'
import { style } from './mapStyle'
import { PlaceIcon } from './PlaceIcon'

type Props = {
  places: Place[]
  selected: string | null
  satellite: boolean
  camera: Camera
  onSelect: (place: Place) => void
  onCamera: (camera: Camera) => void
  onBase: (satellite: boolean) => void
}
type Mode = 'Distance' | 'Area'
const districts: [string, Point][] = [
  ['Tehranpars', [51.53, 35.743]],
  ['Tajrish', [51.427, 35.812]],
  ['Evin', [51.385, 35.801]],
  ['Saadat Abad', [51.373, 35.781]],
  ['Vanak', [51.406, 35.758]],
  ['Yousefabad', [51.395, 35.738]],
  ['Abbasabad', [51.431, 35.742]],
  ['Narmak', [51.492, 35.736]],
  ['Gisha', [51.376, 35.733]],
  ['Sattarkhan', [51.36, 35.714]],
  ['Amirabad', [51.389, 35.717]],
  ['Baharestan', [51.434, 35.694]],
  ['Enghelab', [51.396, 35.697]],
  ['Sanglaj', [51.411, 35.672]],
  ['Ekbatan', [51.309, 35.708]],
  ['Ferdows', [51.315, 35.729]],
  ['Elahiyeh', [51.426, 35.786]],
  ['Darrous', [51.453, 35.772]],
]

function Pin({
  map,
  place,
  selected,
  onSelect,
}: {
  map: maplibregl.Map
  place: Place
  selected: boolean
  onSelect: () => void
}) {
  const [el] = useState(() => document.createElement('div'))
  useEffect(() => {
    const marker = new maplibregl.Marker({ element: el })
      .setLngLat(place.point)
      .addTo(map)
    return () => {
      marker.remove()
    }
  }, [el, map, place])
  useEffect(() => {
    el.style.zIndex = selected ? '2' : '1'
  }, [el, selected])
  return createPortal(
    <button
      className={
        'pin ' + place.category.toLowerCase() + (selected ? ' chosen' : '')
      }
      aria-label={'Show ' + place.name}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      <PlaceIcon category={place.category} size={16} />
      <span>{place.name}</span>
    </button>,
    el,
  )
}

export default function CityMap({
  places,
  selected,
  camera,
  satellite,
  onSelect,
  onCamera,
  onBase,
}: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const [loading, setLoading] = useState(true)
  const [ready, setReady] = useState(false)
  const [failure, setFailure] = useState('')
  const [mode, setMode] = useState<Mode | null>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [finished, setFinished] = useState(false)
  const initial = useRef(camera)
  useEffect(() => {
    let instance: maplibregl.Map
    try {
      const c = initial.current
      instance = new maplibregl.Map({
        container: container.current!,
        style: style(),
        center: [c.lon, c.lat],
        zoom: c.zoom,
        pitch: c.pitch,
        bearing: c.bearing,
        minZoom: 1,
        maxZoom: 19,
        maxPitch: 70,
        attributionControl: false,
      })
    } catch {
      setFailure(
        'The map needs WebGL. You can still explore all locations in the list.',
      )
      return
    }
    instance.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    )
    const labels = districts.map(([name, point]) => {
      const el = document.createElement('div')
      el.className = 'district-label'
      el.textContent = name
      el.setAttribute('aria-hidden', 'true')
      return new maplibregl.Marker({ element: el })
        .setLngLat(point)
        .addTo(instance)
    })
    const resize = new ResizeObserver(() => instance.resize())
    resize.observe(container.current!)
    const showLoaded = () => {
      if (!instance.getLayer('roads')) return
      const center = instance.getCenter()
      const insideCity =
        center.lng >= 51.27 &&
        center.lng <= 51.53 &&
        center.lat >= 35.64 &&
        center.lat <= 35.84 &&
        instance.getZoom() >= 9
      if (
        insideCity &&
        !instance.queryRenderedFeatures({ layers: ['roads'] }).length
      )
        return
      if (!insideCity && !instance.areTilesLoaded()) return
      setLoading(false)
      instance.off('render', showLoaded)
    }
    instance.on('render', showLoaded)
    instance.on('load', () => setReady(true))
    instance.on('styledata', () => {
      if (instance.getLayer('satellite')) setReady(true)
    })
    instance.on('error', (e) => {
      if ('sourceId' in e && e.sourceId === 'imagery')
        setFailure('Satellite imagery is unavailable. Try the street map.')
    })
    setMap(instance)
    return () => {
      resize.disconnect()
      labels.forEach((m) => m.remove())
      instance.remove()
    }
  }, [])

  useEffect(() => {
    if (!map) return
    const sync = () => {
      const center = map.getCenter().wrap()
      onCamera({
        lon: center.lng,
        lat: center.lat,
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      })
    }
    map.on('moveend', sync)
    return () => {
      map.off('moveend', sync)
    }
  }, [map, onCamera])
  useEffect(() => {
    if (!map) return
    const center = map.getCenter().wrap()
    if (
      Math.abs(center.lng - camera.lon) +
        Math.abs(center.lat - camera.lat) +
        Math.abs(map.getZoom() - camera.zoom) +
        Math.abs(map.getBearing() - camera.bearing) +
        Math.abs(map.getPitch() - camera.pitch) >
      0.0001
    ) {
      map.jumpTo({
        center: [camera.lon, camera.lat],
        zoom: camera.zoom,
        pitch: camera.pitch,
        bearing: camera.bearing,
      })
    }
  }, [camera, map])
  useEffect(() => {
    if (ready && map?.getLayer('satellite'))
      map.setLayoutProperty(
        'satellite',
        'visibility',
        satellite ? 'visible' : 'none',
      )
    setFailure((f) => (f.startsWith('Satellite') ? '' : f))
  }, [map, ready, satellite])

  useEffect(() => {
    if (!map || !mode || finished) return
    const add = (e: maplibregl.MapMouseEvent) =>
      setPoints((p) => [...p, [e.lngLat.lng, e.lngLat.lat]])
    map.on('click', add)
    map.getCanvas().style.cursor = 'crosshair'
    return () => {
      map.off('click', add)
      map.getCanvas().style.cursor = ''
    }
  }, [map, mode, finished])
  useEffect(() => {
    const source = ready && map?.getSource<GeoJSONSource>('measure')
    if (!source) return
    const shapes: FeatureCollection<Geometry> = {
      type: 'FeatureCollection',
      features: points.map((coordinates) => ({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Point', coordinates },
      })),
    }
    if (points.length > 1) {
      const geometry: Geometry =
        mode === 'Area' && points.length > 2
          ? { type: 'Polygon', coordinates: [[...points, points[0]]] }
          : { type: 'LineString', coordinates: points }
      shapes.features.push({ type: 'Feature', properties: {}, geometry })
    }
    source.setData(shapes)
  }, [map, mode, points, ready])
  function start(m: Mode | null) {
    setMode(m)
    setPoints([])
    setFinished(false)
  }
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') start(null)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  const enough = points.length >= (mode === 'Area' ? 3 : 2)
  const value = !enough
    ? 'Pick points on the map'
    : mode === 'Area'
      ? (
          area({ type: 'Polygon', coordinates: [[...points, points[0]]] }) / 1e6
        ).toFixed(2) + ' km²'
      : length({
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: points },
        }).toFixed(2) + ' km'
  return (
    <section
      className={
        'map-panel' +
        (mode && !finished ? ' drawing' : '') +
        (camera.zoom < 10.7 ? ' zoomed-out' : '')
      }
      aria-label="Tehran map"
      aria-busy={loading && !failure}
    >
      <div ref={container} className="map-canvas" />
      {map &&
        places.map((p) => (
          <Pin
            key={p.id}
            map={map}
            place={p}
            selected={selected === p.id}
            onSelect={() => onSelect(p)}
          />
        ))}
      <div className="base-control" aria-label="Map style">
        <Layers size={16} />
        <button aria-pressed={!satellite} onClick={() => onBase(false)}>
          Streets
        </button>
        <button aria-pressed={satellite} onClick={() => onBase(true)}>
          Satellite
        </button>
      </div>
      <div className="map-tools">
        <button aria-label="Zoom in" onClick={() => map?.zoomIn()}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => map?.zoomOut()}>
          <Minus />
        </button>
        <button aria-label="Return to Tehran" onClick={() => onCamera(home)}>
          <Crosshair />
        </button>
        <button
          aria-label="World view"
          onClick={() => onCamera({ ...home, zoom: 1.5 })}
        >
          <Globe2 />
        </button>
        <button
          aria-label="Measure on map"
          aria-pressed={!!mode}
          onClick={() => start(mode ? null : 'Distance')}
        >
          <Ruler />
        </button>
      </div>
      {mode && (
        <div className="measure">
          <div>
            <button
              aria-pressed={mode === 'Distance'}
              onClick={() => start('Distance')}
            >
              Distance
            </button>
            <button
              aria-pressed={mode === 'Area'}
              onClick={() => start('Area')}
            >
              Area
            </button>
            <button aria-label="Close measurement" onClick={() => start(null)}>
              <X size={16} />
            </button>
          </div>
          <strong>{value}</strong>
          <div>
            <button
              disabled={!points.length || finished}
              onClick={() => setPoints((p) => p.slice(0, -1))}
            >
              <Undo2 size={14} /> Undo
            </button>
            <button
              disabled={!enough || finished}
              onClick={() => setFinished(true)}
            >
              <Check size={14} /> Finish
            </button>
          </div>
        </div>
      )}
      {failure && (
        <div className="map-error" role="status">
          {failure}
        </div>
      )}
      <div className="coordinates">
        {Math.abs(camera.lat).toFixed(3)}° {camera.lat >= 0 ? 'N' : 'S'} ·{' '}
        {Math.abs(camera.lon).toFixed(3)}° {camera.lon >= 0 ? 'E' : 'W'}
      </div>
    </section>
  )
}
