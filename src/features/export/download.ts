import { webOnly } from '../../lib/runtime'
import { toCanvas } from 'html-to-image'
import { checkSize, maxBytes, toScene } from '../../../shared/model'
import { addHistory, get, patch, report } from '../../stores/editor'
import { post, saveFile } from '../../lib/utils'

async function localRender(node: HTMLElement, ratio: number, format: string, quality: number) {
  await Promise.all([...node.querySelectorAll('img')].map((img) => img.decode()))
  await document.fonts.ready
  // The zoom transform lives outside #shot. Keep the shot at its logical size.
  const canvas = await toCanvas(node, {
    pixelRatio: ratio,
    cacheBust: false,
    skipAutoScale: true,
    type: 'image/' + format,
    quality: quality / 100,
    preferredFontFormat: 'woff2',
    backgroundColor: format === 'jpeg' ? '#ffffff' : undefined,
  })
  const file = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/' + format, quality / 100),
  )
  if (!file || file.type !== 'image/' + format)
    throw new Error(
      webOnly
        ? 'El navegador no admite este formato. Prueba con PNG.'
        : 'El navegador no admite este formato. Prueba la exportación de alta calidad.',
    )
  return file
}
export async function download(copy = false) {
  const { p, notify, busy, quick } = get()
  if (busy) return
  const node = document.getElementById('shot')
  if (!node) return
  if (
    p.note.warnings?.length &&
    !window.confirm(p.note.warnings.join(' ') + ' ¿Quieres continuar con la imagen actual?')
  )
    return
  const scene = toScene(p)
  if (copy) {
    const flat = scene.style.format === 'jpeg' && scene.style.background === 'clear'
    scene.style = {
      ...scene.style,
      ...(flat ? { background: 'solid' as const, color: '#ffffff' } : {}),
      format: 'png',
    }
  }
  const { format, resolution, quality } = scene.style
  patch({ busy: copy ? 'Copiando imagen…' : 'Preparando descarga…' })
  try {
    checkSize(node.offsetWidth, node.offsetHeight, resolution)
    if (new Blob([JSON.stringify(scene)]).size > maxBytes)
      throw new Error('El proyecto supera 48 MB. Reduce el tamaño de las imágenes.')
    if (copy && (!window.ClipboardItem || !navigator.clipboard?.write))
      throw new Error('El navegador no admite copiar imágenes. Utiliza Descargar.')
    const createFile = async () =>
      webOnly || quick
        ? localRender(node, resolution, format, quality)
        : (await post('export', scene)).blob()
    if (copy) {
      const data = createFile()
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': data })])
      notify('Imagen copiada al portapapeles.')
    } else {
      const file = await createFile()
      const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
      saveFile(file, `StackShot-${stamp}.${format === 'jpeg' ? 'jpg' : format}`)
      if (get().screen !== 'guide') notify('Imagen descargada.')
    }
    await addHistory(p)
    if (!copy && get().screen === 'guide') patch({ modal: 'downloaded' })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'NotAllowedError')
      notify('Permite el acceso al portapapeles o descarga la imagen.')
    else report(err)
  } finally {
    patch({ busy: '' })
  }
}
