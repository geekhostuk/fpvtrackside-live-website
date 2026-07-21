import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fixture } from './src/data/__tests__/fixture.ts'

// FPVTrackside's built-in web server (Webb/EventWebServer.cs) serves files from
// the working directory. A request for "/httpfiles/assets/x.js" resolves to
// "<exe dir>/httpfiles/assets/x.js". So we build into ./httpfiles and set the
// public base path to /httpfiles/ — every emitted asset URL then lines up with
// how the server resolves paths, with zero changes to FPVTrackside itself.
//
// The one file served from "/" is httpfiles/index.html, and the server rewrites
// the "%eventDirectory%" token inside it to "events/<current-event-guid>" at
// serve time. We keep that token in index.html (see the inline script there).
//
// Crucial constraint: that server sends NO Content-Type for .js files. Browsers
// refuse ES modules (`<script type="module">`) without a JavaScript MIME type,
// so we emit a single classic IIFE bundle and rewrite the tag to a plain
// `<script defer>` — classic runs regardless of MIME, and `defer` keeps the
// module-like timing (execute after the DOM is parsed, so #root exists). Without
// defer a classic <head> script runs before <body> and createRoot gets null.

/** Turn Vite's `<script type="module" crossorigin>` into `<script defer>`. */
function classicScript(): Plugin {
  return {
    name: 'fpv-classic-script',
    enforce: 'post',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(/ type="module"/g, ' defer').replace(/ crossorigin/g, '')
    },
  }
}

/**
 * Dev-only: serve the sample event so `npm run dev` shows a working pit screen
 * without a running FPVTrackside. Mirrors the paths the real server exposes.
 */
function devMock(): Plugin {
  return {
    name: 'fpv-dev-mock',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0].replace(/^\/+/, '')
        if (Object.prototype.hasOwnProperty.call(fixture, path)) {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(fixture[path]))
          return
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), classicScript(), devMock()],
  base: '/httpfiles/',
  build: {
    outDir: 'httpfiles',
    emptyOutDir: true,
    cssCodeSplit: false,
    modulePreload: false,
    target: 'es2018',
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
})
