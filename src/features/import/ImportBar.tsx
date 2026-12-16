import { useState, type FormEvent } from 'react'
import { Clipboard, Link2, LoaderCircle, PenLine, Sparkles, X } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/button'
import { addHistory, get, patch, report, useEditor } from '../../stores/editor'
import { post } from '../../lib/utils'
import { webOnly } from '../../lib/runtime'
import { blankNote, type Note, noteSchema } from '../../../shared/model'
import { noteURL } from '../../../shared/url'

interface ImportProps {
  manual: (note?: Note) => void
  start?: () => void
  resume?: () => void
}
export function ImportBar({ manual, start, resume }: ImportProps) {
  const [input, update] = useState(() => (start ? '' : get().p.note.url || ''))
  const { busy, notify, change, light, open } = useEditor()
  async function paste() {
    try {
      update(await navigator.clipboard.readText())
    } catch {
      notify('Permite leer el portapapeles o pega el enlace con Ctrl + V.')
      document.getElementById('note-url')?.focus()
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    try {
      const value = input.trim()
      if (value.length > 150000)
        throw new Error('El código es demasiado largo. Usa el modo manual.')
      if (start && !/^<|^https?:\/\/\S+$/i.test(value)) {
        if (!value) throw new Error('Escribe tu post o pega una nota de Substack.')
        if (value.length > 50000) throw new Error('Acorta el post a 50 000 caracteres.')
        const note = noteSchema.parse({ ...blankNote, text: value })
        change({ note, original: note })
        start()
        return
      }
      if (!value.startsWith('<')) {
        if (webOnly && !value)
          throw new Error('Pega el código de Embeber Note de Substack o usa el modo manual.')
        const { url, handle } = noteURL(value)
        if (webOnly) {
          manual({ ...blankNote, url, handle })
          return
        }
      }
      patch({ busy: webOnly ? 'Leyendo la nota…' : 'Consultando Substack…' })
      const result = webOnly
        ? (await import('./browser')).readSharedNote(value)
        : await (await post('import', { input: value })).json()
      const note = noteSchema.parse({ ...result.note, warnings: result.warnings })
      change({ note, original: note })
      start?.()
      update(note.url || '')
      notify(result.warnings.join(' ') || 'Captura generada.')
      await addHistory(get().p)
    } catch (e) {
      report(e)
    } finally {
      patch({ busy: '' })
    }
  }
  if (start)
    return (
      <main className="welcome">
        <form className="intro" onSubmit={submit}>
          <h1 className="brand">
            <img src={import.meta.env.BASE_URL + 'stackshot.svg'} alt="" width={24} />
            StackShot
          </h1>
          <p>Convierte tu post en una imagen</p>
          <div className="composer">
            <textarea
              id="note-url"
              aria-label="Contenido del post"
              value={input}
              placeholder="Escribe un post o pega un enlace o código de inserción de Substack…"
              maxLength={150000}
              onChange={(e) => update(e.target.value)}
            />
            <div className="compose-actions">
              <Button onClick={paste}>Pegar</Button>
              <Button type="submit" disabled={!input.trim() || !!busy}>
                Continuar
              </Button>
            </div>
          </div>
          <nav className="links" aria-label="Acciones">
            <Button onClick={() => manual()}>Modo manual</Button>
            <Button onClick={resume}>Abrir editor</Button>
            <Button onClick={() => open('settings')}>Configuración</Button>
            <Button onClick={() => patch({ light: !light })}>
              {light ? 'Modo oscuro' : 'Modo claro'}
            </Button>
          </nav>
          <p className="privacy">Tus diseños se guardan en este navegador.</p>
        </form>
        <footer className="welcome-footer">
          <p>StackShot · Editor de capturas</p>
          <div className="links">
            <a
              href="https://github.com/ericantoniovibecoding/StackShot#readme"
              target="_blank"
              rel="noreferrer"
            >
              Documentación
            </a>
            <a
              href="https://github.com/ericantoniovibecoding/StackShot/issues/new"
              target="_blank"
              rel="noreferrer"
            >
              Informar de un error
            </a>
          </div>
        </footer>
      </main>
    )
  return (
    <form className="import-bar" onSubmit={submit}>
      <div className="link-field">
        <Link2 size={18} />
        <input
          autoComplete="off"
          spellCheck={false}
          aria-label="Enlace o código de Embeber Note"
          title="Pega el enlace o el código de Embeber Note de una nota pública"
          id="note-url"
          value={input}
          onChange={(e) => update(e.target.value)}
          placeholder={
            webOnly ? 'Pega el código de Embeber Note' : 'Pega el enlace de una nota de Substack…'
          }
          maxLength={150000}
        />
        {input && (
          <IconButton className="size-7" title="Borrar enlace" onClick={() => update('')}>
            <X size={14} />
          </IconButton>
        )}
        <Button
          onClick={paste}
          className="paste"
          size="sm"
          variant="subtle"
          title="Pegar desde el portapapeles"
        >
          <Clipboard size={14} />
          <span>Pegar</span>
        </Button>
      </div>
      <Button className="generate" variant="default" size="lg" type="submit" disabled={!!busy}>
        {busy.startsWith('Consultando') || busy.startsWith('Leyendo') ? (
          <LoaderCircle className="animate-spin" size={17} />
        ) : (
          <Sparkles size={16} />
        )}
        Generar captura
      </Button>
      <Button size="lg" variant="outline" className="manual" onClick={() => manual()}>
        <PenLine size={16} />
        Modo manual
      </Button>
    </form>
  )
}
