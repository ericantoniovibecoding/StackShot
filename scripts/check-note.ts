import { importNote } from '../server/services/import.js'
import { closeBrowser } from '../server/services/chromium.js'
try {
  const { note, warnings } = await importNote(process.argv[2] || '')
  console.log({
    url: note.url,
    autor: !!note.name,
    caracteres: note.text.length,
    imagenes: note.images.length,
    enlaces: note.links.length,
    fecha: !!note.time,
    original: !!note.originalImage,
    avisos: warnings,
  })
  if (warnings.length) process.exitCode = 2
} catch (err) {
  console.error((err as Error).message)
  process.exitCode = 1
} finally {
  await closeBrowser()
}
