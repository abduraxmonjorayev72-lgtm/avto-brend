import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Подключает серверные функции из папки api/ к `npm run dev` и `npm run preview`,
// чтобы AI, заявки в Telegram и общий каталог работали и локально. На Vercel они работают сами.
function serverApi() {
  // /api/chat → api/chat.js, /api/notify → api/notify.js и т.д. (как на Vercel)
  const attach = (middlewares, load) => {
    middlewares.use(async (req, res, next) => {
      const m = req.url.match(/^\/api\/([a-z]+)(?:[?/]|$)/)
      if (!m) return next()
      try {
        const mod = await load(m[1])
        await mod.default(req, res)
      } catch (e) {
        if (e?.code === 'ERR_MODULE_NOT_FOUND' || /Failed to load|does not exist/.test(e?.message)) { res.statusCode = 404; return res.end('{"error":"not_found"}') }
        console.error(e)
        res.statusCode = 500
        res.end(JSON.stringify({ error: 'server' }))
      }
    })
  }
  return {
    name: 'avtobrend-api',
    configureServer(server) { attach(server.middlewares, (n) => server.ssrLoadModule(`/api/${n}.js`)) },
    configurePreviewServer(server) { attach(server.middlewares, (n) => import(`./api/${n}.js`)) },
  }
}

// Полный адрес сайта для превью ссылок в Telegram (og:image должен быть абсолютным).
// На Vercel берётся сам; можно задать вручную: SITE_URL=https://avtobrend.uz
function siteUrl() {
  return {
    name: 'avtobrend-site-url',
    transformIndexHtml(html) {
      const env = process.env
      let url = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '')
      if (url && !url.endsWith('/')) url += '/'
      return html.replaceAll('__SITE_URL__', url)
    },
  }
}

export default defineConfig(({ mode }) => {
  // Секреты из файла .env (ключи, пароли) — только для сервера, в браузер не попадают
  const env = loadEnv(mode, process.cwd(), '')
  for (const [k, v] of Object.entries(env)) if (!k.startsWith('VITE_') && !(k in process.env)) process.env[k] = v
  return {
    plugins: [react(), serverApi(), siteUrl()],
    // base: './' — чтобы собранный сайт открывался из любой папки / хостинга
    base: './',
    // Старые телефоны (iPhone с iOS 13+, Android с Chrome 80+): по умолчанию Vite собирает только
    // под новые браузеры (Safari 16.4+), и на старых телефонах сайт открывается пустым экраном
    build: {
      target: ['es2019', 'chrome80', 'safari13', 'firefox78', 'edge88'],
      cssTarget: ['chrome80', 'safari13', 'firefox78', 'edge88'],
    },
  }
})
