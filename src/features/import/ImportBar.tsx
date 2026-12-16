import { useState, type FormEvent } from 'react'
import { Clipboard, Link2, LoaderCircle, PenLine, Sparkles, X } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/button'
import { addHistory, get, patch, report, useEditor } from '../../stores/editor'
import { post } from '../../lib/utils'
import { webOnly } from '../../lib/runtime'
import { blankNote, type Note, noteSchema } from '../../../shared/model'
import { noteURL } from '../../../shared/url'

export function ImportBar({ manual }: { manual: (note?: Note) => void }) {
  const [input, update] = useState(() => get().p.note.url || '')
  const { busy, notify, change } = useEditor()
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
      if (value.length > 150000) throw new Error('El código es demasiado largo. Usa el modo manual.')
      if (!value.startsWith('<')) {
        if (webOnly && !value)
          throw new Error('Pega el código de inserción de Substack o usa el modo manual.')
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
      update(note.url || '')
      notify(result.warnings.join(' ') || 'Captura generada.')
      await addHistory(get().p)
    } catch (e) {
      report(e)
    } finally {
      patch({ busy: '' })
    }
  }
  return (
    <form className="import-bar" onSubmit={submit}>
      <div className="link-field">
        <Link2 size={18} />
        <input
          autoComplete="off"
          spellCheck={false}
          aria-label="Enlace o código de inserción"
          title="Pega el enlace o el código de inserción de una nota pública"
          id="note-url"
          value={input}
          onChange={(e) => update(e.target.value)}
          placeholder={
            webOnly
              ? 'Pega el código de inserción de Substack o el enlace de la nota…'
              : 'Pega el enlace de una nota de Substack…'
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
