import express, { type ErrorRequestHandler } from 'express'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { api } from './routes/api.js'
import { closeBrowser } from './services/chromium.js'
import { PublicError } from './security/remote.js'

const host = '127.0.0.1'
const port = 4317
const origin = 'http://' + host + ':' + port
const app = express()
const dev = process.argv.includes('--dev')
const server = createServer(app)
const token = randomBytes(32).toString('hex')
const file = resolve('.stackshot', 'instance')
let shuttingDown = false
function stop() {
  if (shuttingDown) return
  shuttingDown = true
  rmSync(file, { force: true })
  server.close()
  server.closeAllConnections()
  const timeout = setTimeout(() => process.exit(0), 4500)
  timeout.unref()
  void closeBrowser().finally(() => process.exit(0))
}
app.disable('x-powered-by')
app.use((req, res, next) => {
  if (req.headers.host !== host + ':' + port) {
    res.sendStatus(403)
    return
  }
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': `default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'; object-src 'none'; script-src 'self' ${dev ? "'unsafe-inline'" : ''}; connect-src 'self' data: ${dev ? 'ws://127.0.0.1:4317' : ''}; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:`,
  })
  next()
})
app.use('/api', api(origin, token, stop))
if (dev) {
  const vite = await import('vite')
  const frontend = await vite.createServer({
    server: {
      middlewareMode: true,
      hmr: { server },
      fs: { deny: ['.env', '.env.*', '**/*.{crt,pem}', '**/.git/**', '**/.stackshot/**'] },
    },
  })
  app.use(frontend.middlewares)
} else {
  if (!existsSync('dist/index.html')) throw new Error('Falta la interfaz. Ejecuta npm run build.')
  app.use(express.static(resolve('dist')))
}
const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  void _next
  const big = err.status === 413
  const message =
    err instanceof PublicError
      ? err.message
      : big
        ? 'El proyecto supera 48 MB. Reduce el tamaño de las imágenes.'
        : 'No se pudo procesar la solicitud.'
  res.status(big ? 413 : 400).json({ error: message })
}
app.use(errors)
server.on('error', (e: NodeJS.ErrnoException) => {
  console.error(
    e.code === 'EADDRINUSE'
      ? 'El puerto 4317 está ocupado. Comprueba si StackShot ya está abierto.'
      : e.message,
  )
  process.exit(1)
})
server.listen(port, host, () => {
  mkdirSync('.stackshot', { recursive: true })
  writeFileSync(file, token, { mode: 0o600 })
  console.log('StackShot disponible en ' + origin)
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
})
