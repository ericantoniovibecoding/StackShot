import { useState, type FormEvent, type DragEvent } from 'react'
import { RotateCcw, X, Plus, Trash2 } from 'lucide-react'
import { blankNote, noteSchema, type Note } from '../../../shared/model'
import { noteURL } from '../../../shared/url'
import { localDate, readPhoto } from '../../lib/utils'
import { get, report, useEditor } from '../../stores/editor'
import { FileButton } from '../../components/Controls'
import { Button, IconButton } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'

export function Manual({
  fresh,
  seed,
  onApply,
}: {
  fresh: boolean
  seed?: Note
  onApply?: () => void
}) {
  const { p, open, change } = useEditor()
  const close = () => open(null)
  const [n, setNote] = useState<Note>(seed ?? (fresh ? blankNote : p.note))
  const [url, setURL] = useState(n.url || '')
  const [links, setLinks] = useState(n.links.join('\n'))
  const update = (patch: Partial<Note>) => setNote((old) => ({ ...old, ...patch }))
  function addImages(images: string[]) {
    if (images.length + n.images.length > 10) {
      get().notify('Se admiten hasta 10 imágenes por nota.')
      return
    }
    update({ images: [...n.images, ...images] })
  }
  async function drop(e: DragEvent) {
    e.preventDefault()
    e.stopPropagation()
    try {
      addImages(
        await Promise.all(
          Array.from(e.dataTransfer.files)
            .slice(0, 10)
            .map((f) => readPhoto(f)),
        ),
      )
    } catch (err) {
      report(err)
    }
  }
  function restore() {
    setNote(p.original)
    setURL(p.original.url || '')
    setLinks(p.original.links.join('\n'))
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    try {
      if (!n.text.trim() && !n.images.length && !n.quote?.text.trim())
        throw new Error('Escribe una nota o añade una imagen.')
      const next = {
        ...n,
        handle: n.handle.trim().replace(/^@/, ''),
        links: links.split(/\s+/).filter(Boolean),
        url: url.trim() ? noteURL(url).url : undefined,
        origin: n.origin === 'example' ? 'manual' : n.origin,
      }
      const result = noteSchema.safeParse(next)
      if (!result.success)
        throw new Error(
          'Revisa los enlaces, las imágenes y los contadores. Los enlaces deben empezar por https:// o http://.',
        )
      const note = { ...result.data, warnings: undefined }
      const original = fresh ? note : p.original
      change({ note, original })
      close()
      onApply?.()
    } catch (err) {
      report(err)
    }
  }
  return (
    <Dialog
      title={seed ? 'Completar nota de Substack' : fresh ? 'Crear nota manual' : 'Editar contenido'}
      wide
      onClose={close}
    >
      <form
        onSubmit={submit}
        className="dialog-form"
        onDragOver={(e) => e.preventDefault()}
        onDrop={drop}
      >
        <div className="form-content">
          {seed && (
            <p className="hint">
              Hemos rellenado los datos del enlace. Pega el texto y añade las imágenes. Para
              importar el texto automáticamente, copia el código «Embed note» desde Compartir en
              Substack y pégalo en la barra superior.
            </p>
          )}
          {n.warnings?.map((w) => (
            <p className="import-warning" key={w}>
              {w}
            </p>
          ))}
          {n.origin === 'import' && (
            <p className="hint">
              Las modificaciones se marcarán como «Versión editada» en la imagen.
            </p>
          )}
          <div className="fields">
            <label>
              Nombre del autor
              <input
                maxLength={200}
                value={n.name}
                placeholder="Nombre"
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Nombre de usuario
              <input
                maxLength={100}
                value={n.handle}
                placeholder="@usuario"
                onChange={(e) => update({ handle: e.target.value })}
              />
            </label>
          </div>
          <div className="flex items-center gap-3">
            {n.avatar && (
              <img src={n.avatar} alt="Avatar" className="size-10 rounded-full object-cover" />
            )}
            <FileButton
              label={n.avatar ? 'Cambiar avatar' : 'Subir avatar'}
              onSelect={([avatar]) => update({ avatar })}
            />
            {n.avatar && (
              <IconButton title="Quitar avatar" onClick={() => update({ avatar: undefined })}>
                <Trash2 size={16} />
              </IconButton>
            )}
          </div>
          <label>
            Texto de la nota
            <textarea
              placeholder="Escribe o pega aquí tu nota…"
              value={n.text}
              rows={5}
              maxLength={50000}
              onChange={(e) => update({ text: e.target.value })}
            />
          </label>
          <div className="file-grid">
            {n.images.map((image, i) => (
              <div key={i}>
                <img alt={`Imagen ${i + 1}`} src={image} />
                <IconButton
                  title={`Quitar imagen ${i + 1}`}
                  onClick={() => update({ images: n.images.filter((_, k) => k !== i) })}
                >
                  <X size={14} />
                </IconButton>
              </div>
            ))}
            <FileButton label="Añadir imágenes" multi onSelect={addImages} />
          </div>
          <div className="fields">
            <label>
              Fecha y hora
              <input
                type="datetime-local"
                value={localDate(n.time)}
                onChange={(e) =>
                  update({ time: e.target.value ? new Date(e.target.value).toISOString() : null })
                }
              />
            </label>
            <label>
              Enlace original
              <input
                value={url}
                placeholder="https://substack.com/…"
                onChange={(e) => setURL(e.target.value)}
              />
            </label>
          </div>
          <details open={!!n.quote || undefined}>
            <summary>Estadísticas, enlaces y nota citada</summary>
            <div className="form-content">
              <div className="fields three">
                {(
                  [
                    ['likes', 'Me gusta'],
                    ['comments', 'Comentarios'],
                    ['restacks', 'Restacks'],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <input
                      type="number"
                      placeholder="Sin dato"
                      min={0}
                      value={n[field] ?? ''}
                      onChange={(e) =>
                        update({ [field]: e.target.value === '' ? null : Number(e.target.value) })
                      }
                    />
                  </label>
                ))}
              </div>
              <label>
                Enlaces adicionales, uno por línea
                <textarea
                  value={links}
                  rows={2}
                  placeholder="https://…"
                  onChange={(e) => setLinks(e.target.value)}
                />
              </label>
              {n.quote ? (
                <>
                  <div className="fields">
                    <label>
                      Autor de la cita
                      <input
                        maxLength={200}
                        value={n.quote.name}
                        onChange={(e) => update({ quote: { ...n.quote!, name: e.target.value } })}
                      />
                    </label>
                    <label>
                      Usuario de la cita
                      <input
                        maxLength={100}
                        value={n.quote.handle}
                        onChange={(e) =>
                          update({
                            quote: { ...n.quote!, handle: e.target.value.replace(/^@/, '') },
                          })
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Nota citada
                    <textarea
                      required
                      value={n.quote.text}
                      maxLength={20000}
                      onChange={(e) => update({ quote: { ...n.quote!, text: e.target.value } })}
                    />
                  </label>
                  <Button onClick={() => update({ quote: undefined })}>
                    <Trash2 size={15} />
                    Quitar cita
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => update({ quote: { name: '', handle: '', text: '' } })}
                >
                  <Plus size={16} />
                  Añadir cita
                </Button>
              )}
            </div>
          </details>
        </div>
        <div className="dialog-footer">
          {!fresh && (
            <Button className="mr-auto" onClick={restore}>
              <RotateCcw size={15} />
              Restaurar original
            </Button>
          )}
          <Button onClick={close}>Cancelar</Button>
          <Button type="submit" variant="default">
            Aplicar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
