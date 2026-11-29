import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  Aperture,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  List,
  Map,
  MapPin,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import {
  categories,
  readView,
  results,
  viewUrl,
  type Camera,
  type Category,
  type Place,
  type View,
} from './model'
import { PlaceIcon } from './PlaceIcon'
const CityMap = lazy(() => import('./CityMap'))

export default function App() {
  const [view, setView] = useState(() =>
    readView(new URL(window.location.href)),
  )
  const [mobileMap, setMobileMap] = useState(false)
  const [share, setShare] = useState(false)
  const [copied, setCopied] = useState(false)
  const shareDialog = useRef<HTMLDialogElement>(null)
  const selectedRow = useRef<HTMLButtonElement>(null)
  const linkField = useRef<HTMLInputElement>(null)
  const { query, categories: activeCategories } = view
  const items = useMemo(
    () => results({ query, categories: activeCategories }),
    [query, activeCategories],
  )
  const selected = items.find((p) => p.id === view.selected)
  useEffect(() => {
    const restore = () => setView(readView(new URL(window.location.href)))
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])
  useEffect(() => {
    selectedRow.current?.scrollIntoView({ block: 'nearest' })
  }, [view.selected])
  useEffect(() => {
    window.history.replaceState(null, '', viewUrl(view))
  }, [view])
  useEffect(() => {
    if (share) shareDialog.current?.showModal()
    else shareDialog.current?.close()
  }, [share])
  const onCamera = useCallback(
    (camera: Camera) => setView((v) => ({ ...v, camera })),
    [],
  )
  function select(place: Place) {
    setView((v) => ({
      ...v,
      selected: place.id,
      camera: {
        ...v.camera,
        lon: place.point[0],
        lat: place.point[1],
        zoom: Math.max(13, v.camera.zoom),
      },
    }))
  }
  function filter(change: Partial<Pick<View, 'query' | 'categories'>>) {
    setView((v) => {
      const next = { ...v, ...change }
      return results(next).some((p) => p.id === v.selected)
        ? next
        : { ...next, selected: null }
    })
  }
  function toggle(c: Category) {
    filter({
      categories: view.categories.includes(c)
        ? view.categories.filter((x) => c !== x)
        : [...view.categories, c],
    })
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(viewUrl(view).href)
      setCopied(true)
    } catch {
      linkField.current?.focus()
      linkField.current?.select()
    }
  }
  return (
    <div className={'app ' + (mobileMap ? 'mobile-map' : '')}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Aperture size={25} />
          </span>
          Urban Lens
        </div>
        <div className="header-location">
          <MapPin size={16} /> Tehran, Iran
        </div>
        <button
          className="share-button"
          onClick={() => {
            setCopied(false)
            setShare(true)
          }}
        >
          <Share2 size={16} /> Share view
        </button>
      </header>
      <main className="workspace">
        <aside className="directory" aria-label="Place directory">
          <div className="city-hero">
            <span className="hero-tag">
              <Map size={14} /> City explorer
            </span>
            <h1>
              Tehran<span>.</span>
            </h1>
            <p>Iran</p>
            <a
              className="photo-credit"
              aria-label="Azadi Tower photograph by Blondinrikard Fröberg, Creative Commons Attribution 2.0"
              href="https://commons.wikimedia.org/wiki/File:Azadi_Tower_(29358497718).jpg"
              target="_blank"
              rel="noreferrer"
            >
              Photo credit
            </a>
          </div>
          <div className="filters">
            <label className="search">
              <Search size={19} />
              <input
                type="search"
                aria-label="Search places or neighborhoods"
                placeholder="Search places or neighborhoods"
                value={view.query}
                onChange={(e) => filter({ query: e.target.value })}
              />
            </label>
            <div className="filter-label">
              <SlidersHorizontal size={14} /> Categories
            </div>
            <div className="chips">
              {categories.map((c) => (
                <button
                  key={c}
                  className={c.toLowerCase()}
                  aria-pressed={view.categories.includes(c)}
                  onClick={() => toggle(c)}
                >
                  <PlaceIcon category={c} size={15} />
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="results-heading">
            <h2>
              Places <span aria-live="polite">{items.length}</span>
            </h2>
            {(view.query || view.categories.length > 0) && (
              <button onClick={() => filter({ query: '', categories: [] })}>
                Clear filters
              </button>
            )}
          </div>
          <div className="place-list" aria-label="Results">
            {items.map((p) => (
              <button
                key={p.id}
                ref={selected?.id === p.id ? selectedRow : undefined}
                aria-pressed={selected?.id === p.id}
                className="place-row"
                onClick={() => select(p)}
              >
                <span className={'place-icon ' + p.category.toLowerCase()}>
                  <PlaceIcon category={p.category} size={21} />
                </span>
                <span className="row-copy">
                  <strong>{p.name}</strong>
                  <small>
                    {p.category} <span>·</span> {p.district}
                  </small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!items.length && (
              <div className="empty">
                <Search />
                <h3>No matching places</h3>
                <p>Try another name or neighborhood.</p>
                <button onClick={() => filter({ query: '', categories: [] })}>
                  Reset search and filters
                </button>
              </div>
            )}
          </div>
        </aside>
        <div className="map-space">
          <Suspense
            fallback={
              <div className="loading" role="status">
                Loading map…
              </div>
            }
          >
            <CityMap
              places={items}
              selected={view.selected}
              camera={view.camera}
              satellite={view.satellite}
              onSelect={select}
              onCamera={onCamera}
              onBase={(satellite) => setView((v) => ({ ...v, satellite }))}
            />
          </Suspense>
        </div>
        {selected && (
          <section className="detail" aria-label="Place details">
            <button
              className="close-detail"
              aria-label="Close place details"
              onClick={() => setView((v) => ({ ...v, selected: null }))}
            >
              <X size={18} />
            </button>
            <div className={'detail-type ' + selected.category.toLowerCase()}>
              <PlaceIcon category={selected.category} size={16} />
              {selected.category}
            </div>
            <h2>{selected.name}</h2>
            <p className="detail-location">
              <MapPin size={14} />
              {selected.district}, Tehran
            </p>
            <p>{selected.description}</p>
            <a href={selected.article} target="_blank" rel="noreferrer">
              Read about this place <ExternalLink size={14} />
            </a>
          </section>
        )}
      </main>
      <nav className="mobile-tabs" aria-label="Explorer view">
        <button aria-pressed={!mobileMap} onClick={() => setMobileMap(false)}>
          <List size={17} />
          List
        </button>
        <button aria-pressed={mobileMap} onClick={() => setMobileMap(true)}>
          <Map size={17} />
          Map
        </button>
      </nav>
      <dialog
        className="share-dialog"
        ref={shareDialog}
        onClose={() => setShare(false)}
      >
        <h2>Share this view</h2>
        <p>Open this link to restore the map, filters and selected place.</p>
        <label>
          View link
          <input
            ref={linkField}
            readOnly
            value={viewUrl(view).href}
            onFocus={(e) => e.target.select()}
          />
        </label>
        <div>
          <button onClick={() => setShare(false)}>Close</button>
          <button className="copy" onClick={copy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </dialog>
    </div>
  )
}
