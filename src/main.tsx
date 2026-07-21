import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted fonts (bundled by Vite) — the pit-screen network is usually offline.
// Anton = race headlines (display); Archivo = UI/body. Matches the design system.
import '@fontsource/anton'
import '@fontsource-variable/archivo'

import './theme.css'
import { App } from './App'
import { applyTheme, loadClubConfig } from './data/clubConfig'

// Set the tab icon at runtime so Vite doesn't hash the public favicon into the
// bundle (which conflicts with how FPVTrackside serves static files).
const icon = document.createElement('link')
icon.rel = 'icon'
icon.type = 'image/svg+xml'
icon.href = import.meta.env.BASE_URL + 'favicon.svg'
document.head.appendChild(icon)

// Load per-club branding (httpfiles/club.json) and apply its colours before the
// first render, so there's no flash of the default theme. Falls back silently.
loadClubConfig().then((cfg) => {
  applyTheme(cfg)
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
