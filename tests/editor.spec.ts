import { test, expect, type Page } from '@playwright/test'
import sharp from 'sharp'

const problems = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  problems.set(page, errors)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Abrir editor' }).click()
  await expect(page.locator('#shot')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
test.afterEach(async ({ page }) => expect(problems.get(page)).toEqual([]))
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
async function save(page: Page) {
  const result = page.waitForEvent('download', { timeout: 35000 })
  await click(page, 'Descargar')
  const file = await result
  return sharp(await file.path())
}

test('descargas reales de alta calidad en los tres formatos y de 1x a 4x', async ({ page }) => {
  await click(page, 'Formato')
  await page.getByRole('button', { name: /Personalizado px/ }).click()
  await page.getByLabel('Ancho', { exact: true }).fill('720')
  await page.getByLabel('Alto', { exact: true }).fill('480')
  await click(page, 'Fondo')
  await page.getByLabel('Tipo de fondo').selectOption('clear')
  await click(page, 'Exportación')
  for (const [format, multiplier] of [
    ['PNG', 1],
    ['JPG', 2],
    ['WebP', 3],
    ['PNG', 4],
  ] as const) {
    await click(page, format)
    await click(page, multiplier + 'x')
    const image = await save(page)
    const meta = await image.metadata()
    expect(meta.format).toBe(format === 'JPG' ? 'jpeg' : format.toLowerCase())
    expect([meta.width, meta.height]).toEqual([720 * multiplier, 480 * multiplier])
    if (format !== 'JPG') expect(meta.hasAlpha).toBe(true)
    expect((await image.stats()).channels[0].stdev).toBeGreaterThan(10)
  }
})
test('exportación rápida produce PNG, JPG y WebP con fondo y texto', async ({ page }) => {
  await click(page, 'Exportación')
  await click(page, '1x')
  await page.getByRole('switch', { name: 'Exportación rápida' }).click()
  for (const format of ['PNG', 'JPG', 'WebP']) {
    await click(page, format)
    const image = await save(page)
    const meta = await image.metadata()
    expect(meta.format).toBe(format === 'JPG' ? 'jpeg' : format.toLowerCase())
    expect(meta.width).toBe(1080)
    expect((await image.stats()).channels[0].stdev).toBeGreaterThan(20)
  }
})
test('coincidencia visual entre la captura a 1x y el lienzo sin zoom', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1200 })
  await click(page, 'Exportación')
  await click(page, '1x')
  await page.waitForTimeout(300)
  const shot = await page.locator('#shot').screenshot()
  const actual = await save(page)
  const reference = await sharp(shot).removeAlpha().raw().toBuffer()
  const pixels = await actual.removeAlpha().raw().toBuffer()
  expect(reference.length).toBe(pixels.length)
  let sum = 0
  for (let i = 0; i < reference.length; i++) sum += Math.abs(reference[i] - pixels[i])
  expect(sum / pixels.length).toBeLessThan(2)
})
test('edición manual con foto, caracteres especiales, enlaces, cita, texto largo y ambos estilos', async ({
  page,
}) => {
  await click(page, 'Modo manual')
  await page.getByLabel('Nombre del autor').fill('Lucía')
  await page.getByLabel('Nombre de usuario').fill('@prueba')
  const text =
    'El café ☕, la música y el océano. ¡Qué día! 💡\n'.repeat(26) + 'https://example.org/fin'
  await page.getByLabel('Texto de la nota').fill(text)
  const buffer = await sharp({
    create: { width: 320, height: 170, channels: 3, background: '#2255aa' },
  })
    .png()
    .toBuffer()
  await page
    .locator('input[multiple]')
    .setInputFiles({ name: 'imagen.png', mimeType: 'image/png', buffer })
  await expect(page.getByAltText('Imagen 1')).toBeVisible()
  await page.locator('summary').click()
  await page.getByLabel('Me gusta', { exact: true }).fill('0')
  await click(page, 'Añadir cita')
  await page.getByLabel('Nota citada', { exact: true }).fill('Un texto citado')
  await click(page, 'Aplicar')
  await expect(page.locator('.message')).toHaveText(text)
  await expect(page.locator('.attachments img')).toHaveCount(1)
  await click(page, 'Substack')
  await expect(page.locator('.sub-card')).toBeVisible()
  await click(page, 'Elementos')
  await page.getByRole('switch', { name: 'Enlaces' }).click()
  await expect(page.locator('.message')).not.toContainText('https')
  await click(page, 'Deshacer')
  await expect(page.locator('.message')).toContainText('https')
  await click(page, 'Rehacer')
  await click(page, 'Exportación')
  await click(page, '1x')
  const image = await save(page)
  const meta = await image.metadata()
  expect(meta.height).toBeGreaterThan(1800)
  const pixels = await image.clone().removeAlpha().raw().toBuffer()
  let attachmentPixels = 0
  for (let i = 0; i < pixels.length; i += 3) {
    if (
      Math.abs(pixels[i] - 34) < 6 &&
      Math.abs(pixels[i + 1] - 85) < 6 &&
      Math.abs(pixels[i + 2] - 170) < 6
    )
      attachmentPixels++
  }
  expect(attachmentPixels).toBeGreaterThan(60000)
  await page.reload()
  await click(page, 'Abrir editor')
  await expect(page.locator('.quoted')).toContainText('Un texto citado')
  await expect(page.locator('.attachments img')).toHaveCount(1)
})
test('plantillas, favoritos, historial, modos de la interfaz y borrado', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Modo oscuro' })).toHaveCount(0)
  await click(page, 'Configuración')
  const darkMode = page.getByRole('switch', { name: 'Modo oscuro' })
  await expect(darkMode).not.toBeChecked()
  await darkMode.click()
  await expect(darkMode).toBeChecked()
  await page.keyboard.press('Escape')
  await click(page, 'Menta')
  await click(page, 'Guardar diseño')
  await page.getByLabel('Nombre', { exact: true }).fill('Mi plantilla')
  await page.getByRole('switch', { name: 'Añadir a favoritos' }).click()
  await click(page, 'Guardar')
  await click(page, 'Atardecer')
  await click(page, 'Plantillas')
  await click(page, 'Favoritos')
  await page.getByText('Mi plantilla').click()
  await expect(page.getByRole('button', { name: 'Menta' })).toHaveAttribute('aria-pressed', 'true')
  await click(page, 'Guardar diseño')
  await page.getByRole('switch', { name: 'Guardar como plantilla' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Mi captura')
  await click(page, 'Guardar')
  await click(page, 'Historial')
  await click(page, 'Duplicar')
  await expect(page.locator('.library-item')).toHaveCount(2)
  await page.getByTitle('Eliminar', { exact: true }).first().click()
  await page.locator('.library-item .danger').click()
  await expect(page.locator('.library-item')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await page.reload()
  await click(page, 'Abrir editor')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await click(page, 'Configuración')
  await click(page, 'Borrar todos los datos locales')
  await click(page, 'Borrar todo')
  await click(page, 'Abrir editor')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await click(page, 'Historial')
  await expect(page.locator('.empty')).toBeVisible()
})
test('el móvil ofrece acceso a los paneles sin desbordamiento de la página', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const panel of [
    'Fondo',
    'Tipografía',
    'Tarjeta',
    'Elementos',
    'Diseño',
    'Formato',
    'Exportación',
  ]) {
    await click(page, panel)
    await expect(page.locator('.side-heading h2')).toHaveText(panel)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await click(page, 'Cerrar panel')
  }
})
test('un enlace inválido no provoca una petición al servidor', async ({ page }) => {
  let calls = 0
  page.on('request', (req) => {
    if (req.url().includes('/api/import')) calls++
  })
  await page.locator('#note-url').fill('https://example.org/')
  await click(page, 'Generar captura')
  await expect(page.getByRole('status').last()).toContainText('Pega un enlace')
  expect(calls).toBe(0)
})

test('inserción local, marca de edición y recuperación de la nota', async ({ page }) => {
  const text = 'Una nota que se puede editar.'
  const html =
    '<div class="substack-post-embed"><p lang="es">' +
    text +
    '</p><p> - Autor</p><a data-comment-link href="https://substack.com/@prueba/note/c-4231?utm_medium=ios">Leer</a></div>'
  await page.locator('#note-url').fill(html)
  await click(page, 'Generar captura')
  await expect(page.locator('.message')).toHaveText(text)
  await expect(page.locator('.author-line strong')).toHaveText('Autor')
  await expect(page.locator('#note-url')).toHaveValue('https://substack.com/@prueba/note/c-4231')
  await click(page, 'Editar contenido')
  await page.getByLabel('Texto de la nota').fill('Un cambio')
  await click(page, 'Aplicar')
  await expect(page.locator('.edited')).toBeVisible()
  await click(page, 'Editar contenido')
  await click(page, 'Restaurar original')
  await click(page, 'Aplicar')
  await expect(page.locator('.message')).toHaveText(text)
  await expect(page.locator('.edited')).toHaveCount(0)
})

test('portapapeles de imágenes e importación y exportación de configuración JSON', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => navigator.clipboard.writeText('https://substack.com/@autor/note/c-456'))
  await click(page, 'Pegar')
  await expect(page.locator('#note-url')).toHaveValue('https://substack.com/@autor/note/c-456')
  await click(page, 'Aurora')
  await click(page, 'Configuración')
  const [config] = await Promise.all([
    page.waitForEvent('download'),
    click(page, 'Exportar configuración JSON'),
  ])
  await page.keyboard.press('Escape')
  await click(page, 'Orquídea')
  await click(page, 'Configuración')
  await page.locator('input[accept*="json"]').setInputFiles(await config.path())
  await expect(page.getByRole('button', { name: 'Aurora', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await click(page, 'Exportación')
  await click(page, 'Copiar imagen')
  await expect(page.locator('.toast')).toContainText('Imagen copiada', { timeout: 15000 })
  const mime = await page.evaluate(async () => (await navigator.clipboard.read())[0].types)
  expect(mime).toContain('image/png')
})

test('encuadre y dimensiones exactas de cada proporción preestablecida', async ({ page }) => {
  await click(page, 'Exportación')
  await click(page, '1x')
  await click(page, 'Formato')
  for (const [i, [width, height]] of [
    [1080, 1080],
    [1920, 1080],
    [1080, 1350],
    [1080, 1920],
    [1600, 800],
  ].entries()) {
    await page
      .locator('.formats button')
      .nth(i + 1)
      .click()
    const file = await save(page)
    const { width: w, height: h } = await file.metadata()
    expect([w, h]).toEqual([width, height])
    const bounds = await page.locator('#shot').evaluate((canvas) => {
      const rect = canvas.getBoundingClientRect()
      const card = canvas.querySelector('article')!.getBoundingClientRect()
      return (
        card.left >= rect.left - 1 &&
        card.right <= rect.right + 1 &&
        card.top >= rect.top - 1 &&
        card.bottom <= rect.bottom + 1
      )
    })
    expect(bounds).toBe(true)
  }
})

test('el servidor rechaza clientes de otros orígenes y datos ajenos al esquema', async ({
  request,
}) => {
  const origin = 'http://127.0.0.1:4317'
  const headers = { 'X-StackShot': '1', origin }
  expect(
    (
      await request.post('/api/export', {
        data: {},
        headers: { ...headers, origin: 'https://example.org' },
      })
    ).status(),
  ).toBe(403)
  expect((await request.post('/api/stop', { data: {}, headers })).status()).toBe(403)
  expect((await request.post('/api/export', { data: {}, headers })).status()).toBe(400)
  expect(
    (
      await request.post('/api/import', { data: { input: 'http://localhost:3000/' }, headers })
    ).status(),
  ).toBe(400)
})

test('cambios de estilo, arrastre de fondo, zoom y exportación sin llamadas externas', async ({
  page,
}) => {
  const requests: string[] = []
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith('http') && !url.startsWith('http://127.0.0.1:4317/')) {
      requests.push(url)
      return route.abort()
    }
    return route.continue()
  })
  await click(page, 'Negro')
  await expect(page.locator('.note-card')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await click(page, 'Tipografía')
  await page.getByLabel('Familia tipográfica').selectOption('Lora')
  await expect(page.locator('.message')).toHaveCSS('font-family', /Lora/)
  await click(page, 'Tarjeta')
  await page.getByLabel('Color de tarjeta HEX').fill('#13172f')
  await expect(page.locator('.note-card')).toHaveCSS('background-color', 'rgb(19, 23, 47)')
  await page.locator('.view').evaluate(async (el) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#22cc88'
    ctx.fillRect(0, 0, 300, 150)
    const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!)!))
    const dataTransfer = new DataTransfer()
    dataTransfer.items.add(new File([blob], 'fondo.png', { type: 'image/png' }))
    el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }))
  })
  await expect(page.locator('.shot-background').first()).toHaveCSS(
    'background-image',
    /data:image\/webp/,
  )
  const zoom = await page.locator('.percent').textContent()
  await click(page, 'Acercar')
  await expect(page.locator('.percent')).not.toHaveText(zoom!)
  await page.keyboard.press('0')
  await expect(page.locator('.percent')).toHaveText(zoom!)
  const photo = await save(page)
  const first = await photo.extract({ top: 0, left: 0, width: 1, height: 1 }).raw().toBuffer()
  expect(first[1]).toBeGreaterThan(170)
  await click(page, 'Restablecer ajustes')
  await expect(page.locator('.note-card')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  expect(requests).toEqual([])
})
