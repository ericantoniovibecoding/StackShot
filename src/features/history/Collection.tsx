import { useEffect, useState } from 'react'
import { Copy, Star, Trash2 } from 'lucide-react'
import { archive, type Collection as Kind, type Entry } from '../../lib/archive'
import { Dialog } from '../../components/ui/dialog'
import { Button, IconButton } from '../../components/ui/button'
import { get, report } from '../../stores/editor'
import { paint } from '../../designs/backgrounds'
import { XMark, SubMark } from '../../designs/Marks'
export function Collection({ kind }: { kind: Kind }) {
  const [entries, update] = useState<Entry[]>()
  const [remove, askRemove] = useState('')
  const [fav, favorites] = useState(false)
  const saved = kind === 'templates'
  const close = () => get().open(null)
  useEffect(() => {
    archive.list(kind).then(update).catch(report)
  }, [kind])
  async function perform(task: () => Promise<unknown>) {
    try {
      await task()
      update(await archive.list(kind))
      askRemove('')
    } catch (e) {
      report(e)
    }
  }
  return (
    <Dialog title={saved ? 'Plantillas' : 'Historial de capturas'} onClose={close} wide>
      <div className="dialog-scroll">
        <div className="flex justify-between gap-2">
          <Button
            size="sm"
            variant={fav ? 'subtle' : 'ghost'}
            onClick={() => favorites(!fav)}
            aria-pressed={fav}
          >
            <Star size={15} fill={fav ? 'currentColor' : 'none'} />
            Favoritos
          </Button>
          <Button variant="outline" size="sm" onClick={() => get().open('save')}>
            Guardar actual
          </Button>
        </div>
        {!entries ? (
          <p className="empty">Cargando…</p>
        ) : !entries.some((e) => !fav || e.favorite) ? (
          <p className="empty">
            {fav
              ? 'Todavía no tienes favoritos.'
              : saved
                ? 'Guarda tu primer diseño para aplicarlo a otras notas.'
                : 'Las notas importadas y las imágenes exportadas aparecerán aquí.'}
          </p>
        ) : (
          <div className="collection">
            {entries
              .filter((entry) => !fav || entry.favorite)
              .map((item) => (
                <div key={item.id} className="library-item">
                  <button
                    className="restore"
                    title={saved ? 'Aplicar plantilla' : 'Abrir captura'}
                    onClick={() => {
                      if (item.project) get().change(item.project)
                      else get().style({ ...item.style, photo: item.style.photo })
                      close()
                    }}
                  >
                    <span
                      className="thumb-preview"
                      style={{ background: paint(item.style), backgroundSize: 'cover' }}
                    >
                      <i style={{ background: item.style.paper, color: item.style.ink }}>
                        {item.style.mode === 'x' ? <XMark size={14} /> : <SubMark size={14} />}
                      </i>
                    </span>
                    <span>
                      <strong>{item.title}</strong>
                      <small>
                        {new Date(item.stamp).toLocaleString('es-ES', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </small>
                    </span>
                  </button>
                  {remove === item.id ? (
                    <>
                      <Button size="sm" onClick={() => askRemove('')}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => perform(() => archive.remove(kind, item.id))}
                      >
                        Eliminar
                      </Button>
                    </>
                  ) : (
                    <>
                      <IconButton
                        title={item.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                        onClick={() =>
                          perform(() => archive.put(kind, { ...item, favorite: !item.favorite }))
                        }
                      >
                        <Star
                          size={16}
                          color={item.favorite ? 'var(--accent)' : undefined}
                          fill={item.favorite ? 'var(--accent)' : 'none'}
                        />
                      </IconButton>
                      <IconButton
                        title="Duplicar"
                        onClick={() =>
                          perform(() => archive.add(item.title + ' (copia)', item.style, item.project))
                        }
                      >
                        <Copy size={16} />
                      </IconButton>
                      <IconButton title="Eliminar" onClick={() => askRemove(item.id)}>
                        <Trash2 size={16} />
                      </IconButton>
                    </>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    </Dialog>
  )
}
