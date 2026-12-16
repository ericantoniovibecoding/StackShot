import { Router, json } from 'express'
import { maxBytes, sceneSchema } from '../../shared/model.js'
import { PublicError } from '../security/remote.js'
import { importNote } from '../services/import.js'
import { render } from '../services/export.js'
export function api(origin: string, token: string, stop: () => void) {
  const routes = Router()
  let busy = false
  routes.get('/health', (_req, res) => {
    res.json({ app: 'StackShot', ok: true })
  })
  routes.use((req, res, next) => {
    if (
      req.method !== 'POST' ||
      !req.is('application/json') ||
      req.headers.origin !== origin ||
      req.headers['x-stackshot'] !== '1'
    ) {
      res.status(403).json({ error: 'Petición no autorizada.' })
      return
    }
    next()
  })
  routes.post('/stop', (req, res) => {
    if (req.headers['x-local-token'] !== token) {
      res.sendStatus(403)
      return
    }
    res.once('finish', stop)
    res.json({ ok: true })
  })
  routes.use(json({ limit: maxBytes }))
  routes.post(['/import', '/export'], async (req, res) => {
    if (busy) {
      res.status(429).json({ error: 'Espera a que termine la operación en curso.' })
      return
    }
    busy = true
    try {
      if (req.path === '/import') {
        const input = req.body?.input
        if (typeof input !== 'string' || input.length > 150000)
          throw new PublicError('El enlace o código no es válido.')
        res.json(await importNote(input.trim()))
      } else {
        const scene = sceneSchema.safeParse(req.body)
        if (!scene.success) throw new PublicError('Revisa el contenido y las opciones de exportación.')
        const file = await render(scene.data, origin)
        res.type('image/' + scene.data.style.format).send(file)
      }
    } finally {
      busy = false
    }
  })
  return routes
}
