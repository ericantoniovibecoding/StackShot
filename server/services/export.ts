import sharp from 'sharp'
import { checkSize, type Scene } from '../../shared/model.js'
import { PublicError } from '../security/remote.js'
import { browser } from './chromium.js'

export async function render(scene: Scene, origin: string) {
  const { resolution, format, quality } = scene.style
  const context = await (
    await browser()
  ).newContext({
    viewport: { width: 1080, height: 800 },
    deviceScaleFactor: resolution,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    acceptDownloads: false,
  })
  const timer = setTimeout(() => {
    void context.close().catch(() => {})
  }, 55000)
  try {
    await context.route('**/*', (r) => {
      const url = new URL(r.request().url())
      return url.origin === origin &&
        r.request().method() === 'GET' &&
        !url.pathname.startsWith('/api/')
        ? r.continue()
        : r.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(25000)
    await page.goto(origin + '/?render', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => typeof Reflect.get(window, 'renderStackShot') === 'function')
    await page.evaluate((data) => Reflect.get(window, 'renderStackShot')(data), scene)
    const canvas = page.locator('#shot')
    await canvas.waitFor({ state: 'attached' })
    const size = await page.evaluate(async () => {
      await Promise.all([...document.images].map((img) => img.decode()))
      await document.fonts.ready
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
      const el = document.getElementById('shot')!
      return { w: el.offsetWidth, h: el.offsetHeight }
    })
    try {
      checkSize(size.w, size.h, resolution)
    } catch (err) {
      throw new PublicError((err as Error).message)
    }
    const data = await canvas.screenshot({
      omitBackground: true,
      animations: 'disabled',
      scale: 'device',
    })
    if (format === 'png') return data
    const result = sharp(data)
    return format === 'jpeg'
      ? result
          .flatten({ background: '#ffffff' })
          .jpeg({ quality: Math.round(quality), chromaSubsampling: '4:4:4' })
          .toBuffer()
      : result.webp({ quality: Math.round(quality), smartSubsample: true }).toBuffer()
  } catch (err) {
    if (err instanceof PublicError) throw err
    console.error('Error de renderizado:', (err as Error).message.slice(0, 160))
    throw new PublicError('No se pudo renderizar. Revisa las imágenes o reduce la resolución.')
  } finally {
    clearTimeout(timer)
    await context.close()
  }
}
