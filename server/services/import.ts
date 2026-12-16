import sharp from 'sharp'
import { noteSchema } from '../../shared/model.js'
import { noteURL } from '../../shared/url.js'
import { remote, PublicError } from '../security/remote.js'
import { browser } from './chromium.js'
import { parsePreview, readEmbed, type ImportData } from '../../shared/preview.js'

function merge(first: ImportData, extra: ImportData): ImportData {
  const a = first.note,
    b = extra.note
  const useExtra =
    !!b.text && (!a.text || (first.partial && (!extra.partial || b.text.length > a.text.length)))
  return {
    note: {
      ...a,
      name: a.name || b.name,
      handle: a.handle || b.handle,
      time: a.time || b.time,
      text: useExtra ? b.text : a.text,
      links: [...new Set([...a.links, ...b.links])].slice(0, 80),
      likes: a.likes ?? b.likes,
      comments: a.comments ?? b.comments,
      restacks: a.restacks ?? b.restacks,
      quote: a.quote || b.quote,
    },
    partial: useExtra ? extra.partial : first.partial,
    portrait: first.portrait || extra.portrait,
    photos: first.photos.length ? first.photos : extra.photos,
    quotePortrait: first.quotePortrait || extra.quotePortrait,
    quotePhoto: first.quotePhoto || extra.quotePhoto,
  }
}

// Only the fixed embed integration runs, never script tags provided by a user.
async function renderEmbed(url: string, signal: AbortSignal) {
  const context = await (
    await browser()
  ).newContext({
    serviceWorkers: 'block',
    acceptDownloads: false,
    viewport: { width: 640, height: 900 },
    deviceScaleFactor: 2,
  })
  let requests = 0
  const cancel = () => {
    void context.close().catch(() => {})
  }
  signal.addEventListener('abort', cancel, { once: true })
  try {
    await context.routeWebSocket('**/*', (ws) => ws.close())
    await context.route('**/*', async (route) => {
      const req = route.request()
      if (
        req.method() !== 'GET' ||
        ++requests > 45 ||
        signal.aborted ||
        !['script', 'document', 'image', 'stylesheet', 'font', 'xhr', 'fetch'].includes(
          req.resourceType(),
        )
      )
        return route.abort()
      try {
        const resource = await remote(
          req.url(),
          req.resourceType() === 'image' ? 'asset' : 'embed',
          signal,
        )
        await route.fulfill({
          status: resource.status,
          body: resource.data,
          contentType: resource.type,
          headers: { 'Access-Control-Allow-Origin': '*' },
        })
      } catch {
        await route.abort().catch(() => {})
      }
    })
    const page = await context.newPage()
    page.setDefaultTimeout(7500)
    // URL is reconstructed from the strictly validated handle and numeric note ID.
    await page.setContent(
      `<html><body style="margin:0"><div class="substack-post-embed"><a data-comment-link href="${url}">Substack</a></div><script async src="https://substack.com/embedjs/embed.js"></script></body></html>`,
    )
    await page.waitForSelector('iframe, article, .substack-post-embed p, .substack-note-embed p', {
      timeout: 4500,
    })
    const frame = page.frames().find((f) => f.parentFrame() === page.mainFrame()) || page.mainFrame()
    await frame.waitForFunction(() => document.body?.innerText.trim().length > 0)
    await frame.evaluate(async () => {
      // Work only inside the public embed. Keep the note, quoted content and attribution.
      document
        .querySelectorAll(
          'nav, aside, [role="navigation"], [role="menu"], [role="dialog"], [data-testid="ad"], .subscribe-form, .ad-container',
        )
        .forEach((element) => element.remove())
      for (const img of document.images) img.loading = 'eager'
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode().catch(() => {})))
    })
    const content = await frame.content()
    const extracted = parsePreview(content, url, true)
    const article = frame.locator('article,[itemtype*="Posting"]').first()
    const target = (await article.isVisible())
      ? article
      : frame
          .locator(frame === page.mainFrame() ? '.substack-note-embed,.substack-post-embed' : 'body')
          .first()
    if (
      (await target.isVisible()) &&
      extracted.note.text &&
      !extracted.partial &&
      (await target
        .locator('img')
        .evaluateAll((imgs) => imgs.every((img) => (img as HTMLImageElement).naturalWidth > 0)))
    ) {
      const bounds = await target.boundingBox()
      if (bounds && bounds.width >= 200 && bounds.height > 55 && bounds.height < 6000) {
        const file = await target.screenshot({
          type: 'png',
          animations: 'disabled',
          omitBackground: true,
        })
        if (file.length < 6_000_000)
          extracted.note.originalImage = 'data:image/png;base64,' + file.toString('base64')
      }
    }
    return extracted
  } finally {
    signal.removeEventListener('abort', cancel)
    await context.close()
  }
}

async function downloadAssets(data: ImportData, signal: AbortSignal, warnings: Set<string>) {
  let bytes = 0
  async function asset(raw: string, max: number) {
    if (!raw) return
    try {
      const r = await remote(new URL(raw, 'https://substack.com').href, 'asset', signal)
      if (r.status !== 200 || !/^image\/(png|jpe?g|webp|gif|avif)\b/i.test(r.type)) throw new Error()
      const out = await sharp(r.data, { limitInputPixels: 48_000_000 })
        .rotate()
        .resize(max, max, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 94 })
        .toBuffer()
      if (bytes + out.length > 14_000_000) throw new Error()
      bytes += out.length
      return 'data:image/webp;base64,' + out.toString('base64')
    } catch {
      warnings.add('Falta alguna imagen. Puedes añadirla desde el editor.')
    }
  }
  const n = data.note
  n.avatar = await asset(data.portrait, 512)
  n.images = []
  for (const raw of data.photos) {
    const photo = await asset(raw, 3000)
    if (photo) n.images.push(photo)
  }
  if (n.quote) {
    n.quote.avatar = await asset(data.quotePortrait, 300)
    n.quote.image = await asset(data.quotePhoto, 1800)
  }
}

export async function importNote(input: string) {
  const html = input.startsWith('<')
  let url: string
  try {
    url = html ? readEmbed(input) : noteURL(input).url
  } catch (e) {
    throw new PublicError((e as Error).message)
  }
  let data = parsePreview(html ? input : '', url, html)
  const warnings = new Set<string>()
  const signal = AbortSignal.timeout(26000)
  // A complete snippet supplied by the user can be processed locally, even offline.
  const pasted = html && data.note.text && !data.partial
  let connected = false
  if (!pasted)
    try {
      const result = await remote(url, 'preview', AbortSignal.timeout(9000))
      if (result.status !== 200 || !result.type.includes('text/html'))
        throw new PublicError('Substack no permite ver esta nota o el enlace ya no está disponible.')
      const body = result.data.toString('utf8')
      if (/"isAccessibleForFree"\s*:\s*false/i.test(body))
        throw new PublicError('El contenido de esta nota tiene acceso restringido.')
      connected = true
      data = merge(data, parsePreview(body, url))
    } catch (err) {
      if (!html || !data.note.text)
        throw err instanceof PublicError
          ? err
          : new PublicError(
              'No se pudo consultar Substack. Prueba a pegar el código de inserción o usa el modo manual.',
            )
      warnings.add('Solo se ha usado el contenido del código pegado.')
    }
  if (connected) {
    try {
      const embedded = await renderEmbed(url, signal)
      data = merge(data, embedded)
      if (data.note.text === embedded.note.text) data.note.originalImage = embedded.note.originalImage
    } catch {
      /* The shared preview remains usable if the official embed is unavailable. */
    }
  }
  if (!data.note.text && !data.photos.length && !data.note.quote)
    throw new PublicError(
      'La vista pública no incluye el contenido. Pega el código de inserción o edita la nota manualmente.',
    )
  if (data.partial)
    warnings.add('La vista pública puede estar incompleta. Revisa el contenido antes de exportar.')
  await downloadAssets(data, signal, warnings)
  if (!data.note.text && !data.note.images.length && !data.note.quote)
    throw new PublicError('No se pudo cargar el contenido de la nota. Prueba con la edición manual.')
  const valid = noteSchema.safeParse(data.note)
  if (!valid.success)
    throw new PublicError('La nota excede el tamaño admitido. Prueba con la edición manual.')
  return { note: valid.data, warnings: [...warnings] }
}
