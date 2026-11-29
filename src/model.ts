import data from './places.json'

export const categories = ['Culture', 'Parks', 'Libraries', 'Transit'] as const
export type Category = (typeof categories)[number]
export type Point = [number, number]
export type Place = {
  id: string
  name: string
  category: Category
  district: string
  description: string
  article: string
  point: Point
}
export const places = data.features.map((feature) => ({
  ...feature.properties,
  category: feature.properties.category as Category,
  point: feature.geometry.coordinates as Point,
}))
export type Camera = {
  lon: number
  lat: number
  zoom: number
  bearing: number
  pitch: number
}
export const home: Camera = {
  lon: 51.403,
  lat: 35.742,
  zoom: 11.25,
  bearing: 0,
  pitch: 0,
}
export type View = {
  query: string
  categories: Category[]
  selected: string | null
  camera: Camera
  satellite: boolean
}

export function results(view: Pick<View, 'query' | 'categories'>) {
  const term = view.query.trim().toLowerCase()
  return places.filter(
    (p) =>
      (!view.categories.length || view.categories.includes(p.category)) &&
      (p.name + ' ' + p.district).toLowerCase().includes(term),
  )
}

export function readView(url: URL): View {
  const p = url.searchParams
  const camera = { ...home }
  const limits = {
    lon: [-180, 180],
    lat: [-85, 85],
    zoom: [1, 19],
    bearing: [-180, 180],
    pitch: [0, 70],
  }
  for (const key of Object.keys(limits) as (keyof Camera)[]) {
    const raw = p.get(key)
    const n = Number(raw)
    if (
      raw?.trim() &&
      Number.isFinite(n) &&
      n >= limits[key][0] &&
      n <= limits[key][1]
    )
      camera[key] = n
  }
  const view = {
    query: p.get('q') ?? '',
    categories: categories.filter((c) => p.getAll('type').includes(c)),
    selected: p.get('place'),
    camera,
    satellite: p.get('base') === 'satellite',
  }
  if (!results(view).some((place) => place.id === view.selected))
    view.selected = null
  return view
}

export function viewUrl(view: View) {
  const url = new URL(window.location.href)
  for (const key of ['q', 'type', 'place', 'base', ...Object.keys(home)])
    url.searchParams.delete(key)
  if (view.query) url.searchParams.set('q', view.query)
  view.categories.forEach((c) => url.searchParams.append('type', c))
  if (view.selected) url.searchParams.set('place', view.selected)
  if (view.satellite) url.searchParams.set('base', 'satellite')
  for (const key of Object.keys(home) as (keyof Camera)[]) {
    if (view.camera[key] !== home[key])
      url.searchParams.set(key, String(Number(view.camera[key].toFixed(5))))
  }
  return url
}
