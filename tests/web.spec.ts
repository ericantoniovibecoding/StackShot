import { test, expect, type Page } from '@playwright/test'
import sharp from 'sharp'

const problems = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page, baseURL }) => {
  const issues: string[] = []
  problems.set(page, issues)
  page.on('pageerror', (err) => issues.push(err.message))
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(message.text())
  })
  page.on('response', (response) => {
    if (!response.ok() && response.status() !== 304) issues.push(response.url())
  })
  page.on('request', (req) => {
    const url = req.url()
    if (url.startsWith('http') && (!url.startsWith(baseURL!) || url.includes('/api/'))) {
      issues.push(url)
    }
  })
  await page.goto('./')
  await expect(page.getByLabel('Contenido del post')).toBeVisible()
  await expect(page.locator('.brand img')).toHaveAttribute('src', '/StackShot/stackshot.svg')
})
test.afterEach(async ({ page }) => expect(problems.get(page)).toEqual([]))
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click()
test('inserción de Substack sin ejecutar scripts ni descargar recursos remotos', async ({
  page,
}) => {
  const html =
    '<div class="substack-post-embed"><p lang="es">Texto de prueba en español.</p><p> - Adriana</p><a data-comment-link href="https://substack.com/@autora/note/c-234?utm_source=app">Leer</a><script src="https://example.org/script.js"></script><script>window.injected=true</script></div>'
  await page.locator('#note-url').fill(html)
  await click(page, 'Continuar')
  await click(page, 'Modo experto')
  await expect(page.locator('.message')).toHaveText('Texto de prueba en español.')
  await expect(page.locator('.author-line strong')).toHaveText('Adriana')
  await expect(page.locator('#note-url')).toHaveValue('https://substack.com/@autora/note/c-234')
  expect(await page.evaluate(() => Reflect.get(window, 'injected'))).toBeUndefined()
  await expect(page.locator('.x-card .card-top .card-symbol svg')).toHaveCount(1)
  await expect(page.locator('.x-card .card-meta svg')).toHaveCount(0)
  await click(page, 'Substack')
  await expect(page.locator('.sub-card .card-top .card-symbol svg')).toHaveCount(1)
  await expect(page.locator('.sub-card .card-meta')).toHaveCount(0)
  await page.waitForTimeout(500)
  await page.reload()
  await click(page, 'Abrir editor')
  await expect(page.locator('.sub-card .message')).toHaveText('Texto de prueba en español.')
})
test('un enlace rellena usuario y origen y deja completar la nota en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#note-url').fill('https://substack.com/@autora/note/c-234?utm_source=app')
  await click(page, 'Continuar')
  await expect(page.getByLabel('Nombre de usuario')).toHaveValue('autora')
  await expect(page.getByLabel('Enlace original')).toHaveValue(
    'https://substack.com/@autora/note/c-234',
  )
  await page.getByLabel('Texto de la nota').fill('Música y café')
  await click(page, 'Aplicar')
  await click(page, 'Modo experto')
  await expect(page.locator('.message')).toHaveText('Música y café')
})
test('el editor web descarga los tres formatos sin depender del servidor', async ({ page }) => {
  await click(page, 'Abrir editor')
  await click(page, 'Exportación')
  await expect(page.getByRole('switch', { name: 'Exportación rápida' })).toHaveCount(0)
  await click(page, '1x')
  for (const type of ['PNG', 'JPG', 'WebP']) {
    await click(page, type)
    const [file] = await Promise.all([page.waitForEvent('download'), click(page, 'Descargar')])
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const image = sharp(await file.path())
    const meta = await image.metadata()
    expect(meta.format).toBe(type === 'JPG' ? 'jpeg' : type.toLowerCase())
    expect(meta.width).toBe(1080)
    expect((await image.stats()).channels[0].stdev).toBeGreaterThan(20)
  }
})

test('la guía conserva el contenido y el diseño al cambiar de modo en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel('Contenido del post').fill('Mi primera nota')
  await click(page, 'Continuar')
  await click(page, 'Modo guía')
  await expect(page.locator('.message')).toHaveText('Mi primera nota')
  await click(page, 'Menta')
  await click(page, 'Siguiente')
  await click(page, 'Substack')
  await click(page, 'Siguiente')
  await click(page, 'Atrás')
  await click(page, 'Atrás')
  await expect(page.getByRole('button', { name: 'Menta' })).toHaveAttribute('aria-pressed', 'true')
  await click(page, 'Modo experto')
  await expect(page.locator('.sub-card .message')).toHaveText('Mi primera nota')
  await click(page, 'Modo guía')
  for (let i = 0; i < 3; i++) await click(page, 'Siguiente')
  await click(page, '1x')
  const [file] = await Promise.all([page.waitForEvent('download'), click(page, 'Descargar')])
  expect((await sharp(await file.path()).metadata()).format).toBe('png')
  await expect(page.getByRole('dialog', { name: '¿Qué quieres hacer?' })).toBeVisible()
  await click(page, 'Crear otra imagen')
  const input = page.getByLabel('Contenido del post')
  await expect(input).toHaveValue('')
  await expect(input).toBeFocused()
  await input.fill('Mi segunda nota')
  await click(page, 'Continuar')
  await click(page, 'Modo guía')
  await expect(page.locator('.message')).toHaveText('Mi segunda nota')
  for (let i = 0; i < 3; i++) await click(page, 'Siguiente')
  await Promise.all([page.waitForEvent('download'), click(page, 'Descargar imagen')])
  await click(page, 'Volver al menú')
  await expect(input).toBeVisible()
  await click(page, 'Abrir editor')
  await expect(page.locator('.message')).toHaveText('Mi segunda nota')
})

test('el modo manual también permite elegir la guía', async ({ page }) => {
  await click(page, 'Modo manual')
  await page.getByLabel('Texto de la nota').fill('Post manual')
  await click(page, 'Aplicar')
  await click(page, 'Modo guía')
  await expect(page.locator('.message')).toHaveText('Post manual')
  await click(page, 'Atrás')
  await click(page, 'Modo experto')
  await expect(page.locator('.message')).toHaveText('Post manual')
})

test('el color del logo se conserva entre diseños, modos y sesiones', async ({ page }) => {
  await page.getByLabel('Contenido del post').fill('Prueba de color')
  await click(page, 'Continuar')
  await click(page, 'Modo guía')
  await click(page, 'Siguiente')
  const logo = page.locator('#shot .card-symbol svg')
  await expect(logo).toHaveCSS('fill', 'rgb(0, 0, 0)')
  await click(page, 'Naranja (original)')
  await expect(logo).toHaveCSS('fill', 'rgb(255, 103, 25)')
  await click(page, 'Substack')
  await click(page, 'Logo negro')
  await expect(logo).toHaveCSS('fill', 'rgb(0, 0, 0)')
  await click(page, 'Modo experto')
  await click(page, 'Naranja (original)')
  await click(page, 'Twitter / X')
  await expect(logo).toHaveCSS('fill', 'rgb(255, 103, 25)')
  await page.waitForTimeout(500) // El borrador se guarda tras 350 ms sin cambios.
  await page.reload()
  await click(page, 'Abrir editor')
  await expect(logo).toHaveCSS('fill', 'rgb(255, 103, 25)')
})

test('el inicio clásico cabe en móvil y conserva el tema elegido', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('link', { name: 'Documentación' })).toBeVisible()
  await click(page, 'Modo oscuro')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByLabel('Contenido del post').fill('Prueba')
  await click(page, 'Continuar')
  await expect(page.getByRole('button', { name: 'Modo guía' })).toBeInViewport()
  expect(await page.locator('.welcome').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  )
})
