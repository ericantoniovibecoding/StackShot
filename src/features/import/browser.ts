import { noteSchema } from '../../../shared/model'
import { parsePreview, readEmbed } from '../../../shared/preview'

// HTML is parsed as inert data. No scripts or external image URLs are inserted in the page.
export function readSharedNote(html: string) {
  const url = readEmbed(html)
  const data = parsePreview(html, url, true)
  if (!data.note.text && !data.note.quote)
    throw new Error('La inserción no incluye texto. Usa el modo manual para añadir el contenido.')
  const warnings: string[] = []
  if (data.partial) warnings.push('El texto puede estar incompleto. Revísalo antes de exportar.')
  if (data.portrait || data.photos.length || data.quotePhoto || data.quotePortrait)
    warnings.push('La inserción contiene imágenes externas. Añádelas desde tu dispositivo.')
  const note = noteSchema.safeParse({ ...data.note, warnings })
  if (!note.success) throw new Error('Revisa el código de inserción o usa el modo manual.')
  return { note: note.data, warnings }
}
