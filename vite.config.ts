import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import fs from 'fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

// The handlers in api/ are Vercel serverless functions, which the Vite dev
// server knows nothing about – every /api/* call would 404. This runs them
// in-process instead, so `npm run dev` serves the frontend and the API
// together without needing the Vercel CLI.
function vercelApiDevPlugin(): Plugin {
  return {
    name: 'vercel-api-dev',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      for (const [key, value] of Object.entries(loadEnv('development', process.cwd(), ''))) {
        if (process.env[key] === undefined) process.env[key] = value;
      }
      // Thmanyah for `npm run dev` only; never part of a build (local-fonts/README.md).
      server.middlewares.use('/_local-fonts', (req, res, next) => {
        const file = path.resolve(__dirname, 'local-fonts/thmanyah', path.basename(new URL(req.url ?? '/', 'http://localhost').pathname))
        if (!file.endsWith('.woff2') || !fs.existsSync(file)) return next()
        res.setHeader('Content-Type', 'font/woff2')
        fs.createReadStream(file).pipe(res)
      })
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')

        if (!url.pathname.startsWith('/api/')) {
          return next()
        }

        const route = url.pathname.slice('/api/'.length).replace(/\/$/, '')
        const segments = route.split('/')

        // api/_lib holds shared helpers, not routes – never serve them.
        if (!route || segments.some((segment) => !segment || segment.startsWith('_') || segment === '..')) {
          return next()
        }

        const modulePath = path.resolve(__dirname, 'api', `${route}.ts`)

        if (!fs.existsSync(modulePath)) {
          return next()
        }

        // Vercel hands the handler a parsed query and an Express-style
        // response; a bare Node response has neither.
        ;(req as any).query = Object.fromEntries(url.searchParams)
        ;(res as any).status = (statusCode: number) => {
          res.statusCode = statusCode
          return res
        }
        ;(res as any).send = (body: string) => res.end(body)

        try {
          const module = await server.ssrLoadModule(modulePath)
          await module.default(req, res)
        } catch (error) {
          server.ssrFixStacktrace(error as Error)
          console.error(`[api] ${req.method} ${url.pathname}`, error)

          if (!res.writableEnded) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ error: (error as Error).message }))
          }
        }
      })
    },
  }
}

// The shop's own page (store-app.html): at /store on a dev host, as the Worker does.
const storeDevPage: Plugin = {
  name: 'store-dev-page',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost')
      if ((pathname === '/store' || pathname.startsWith('/store/')) && !path.extname(pathname)) req.url = '/store-app.html'
      next()
    })
  },
}

export default defineConfig({
  build: { rollupOptions: { input: { index: path.resolve(__dirname, 'index.html'), store: path.resolve(__dirname, 'store-app.html') } } },
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    vercelApiDevPlugin(),
    storeDevPage,
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // Plain Vite has no R2: stored files (/media/...) come from the live site.
  server: {
    proxy: { '/media': { target: 'https://onwan.link', changeOrigin: true } },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
})
