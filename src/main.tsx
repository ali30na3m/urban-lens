import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/space-grotesk/wght.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './style.css'
import App from './App'

createRoot(document.getElementById('root')!).render(<App />)
