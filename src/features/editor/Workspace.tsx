import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DragEvent } from 'react'
import {
  AlertCircle,
  BookmarkPlus,
  ChevronDown,
  Maximize,
  Minus,
  PenLine,
  Plus,
  Redo2,
  Scan,
  Undo2,
} from 'lucide-react'
import { layout, toScene } from '../../../shared/model'
import { Button, IconButton } from '../../components/ui/button'
import { Shot } from '../../designs/Shot'
import { get, patch, report, useEditor } from '../../stores/editor'
import { readPhoto } from '../../lib/utils'
import { download } from '../export/download'
import { selectPanel } from './Sidebar'

export function Workspace({
  edit,
  showPanel = selectPanel,
}: {
  edit: () => void
  showPanel?: typeof selectPanel
}) {
  const { p, past, future, undo, redo, open, style } = useEditor()
  const s = p.style
  const area = useRef<HTMLDivElement>(null)
  const [space, resize] = useState({ w: 0, h: 0 })
  const [box, measure] = useState(() => layout(s, 440))
  const [zoom, setZoom] = useState<number | null>(null)
  const [drag, dragging] = useState(false)
  const fit = Math.min((space.w - 32) / box.w, (space.h - 24) / box.h, 1)
  const scale = zoom ?? Math.max(0.001, fit)
  const adjust = useCallback(
    (n: number) =>
      setZoom(n ? Math.max(0.025, Math.min(3, Number((scale + n * 0.1).toFixed(3)))) : null),
    [scale],
  )
  useLayoutEffect(() => {
    const el = area.current!
    const observer = new ResizeObserver(([entry]) =>
      resize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      const { modal, busy, drawer } = get()
      if (modal || busy || /input|textarea|select/i.test((e.target as HTMLElement)?.tagName)) return
      const cmd = e.ctrlKey || e.metaKey,
        k = e.key.toLowerCase()
      if (cmd && k === 'z') {
        if (e.shiftKey) redo()
        else undo()
      } else if (cmd && k === 'y') redo()
      else if (cmd && k === 's') open('save')
      else if (cmd && k === 'enter') void download()
      else if (cmd && k === 'c' && e.shiftKey) void download(true)
      else if (cmd && k === 'k') document.getElementById('note-url')?.focus()
      else if (!cmd && k === 'e') edit()
      else if (k === '?') open('keys')
      else if (k === 'escape' && drawer) patch({ drawer: false })
      else if (!cmd && (k === '+' || k === '=')) adjust(1)
      else if (!cmd && k === '-') adjust(-1)
      else if (!cmd && k === '0') adjust(0)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [adjust, edit, open, redo, undo])
  async function drop(e: DragEvent) {
    dragging(false)
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (!file) return
    try {
      style({ photo: await readPhoto(file), background: 'image' })
    } catch (err) {
      report(err)
    }
  }
  return (
    <main className="workspace">
      <div className="canvas-head">
        <div className="tool-cluster">
          <IconButton title="Deshacer" disabled={!past.length} onClick={undo}>
            <Undo2 size={17} />
          </IconButton>
          <IconButton title="Rehacer" disabled={!future.length} onClick={redo}>
            <Redo2 size={17} />
          </IconButton>
          <i className="divider" />
          <Button onClick={edit} title="Editar contenido">
            {p.note.warnings?.length ? (
              <AlertCircle color="var(--orange)" size={15} />
            ) : (
              <PenLine size={15} />
            )}
            <span>{p.note.warnings?.length ? 'Revisar contenido' : 'Editar contenido'}</span>
          </Button>
        </div>
        <Button className="save" onClick={() => open('save')} title="Guardar diseño">
          <BookmarkPlus size={16} /> <span>Guardar diseño</span>
        </Button>
      </div>
      <div
        ref={area}
        className={'view ' + (drag ? 'dragging' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          dragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) dragging(false)
        }}
        onDrop={drop}
      >
        <div
          className="viewport"
          style={{
            width: box.w * scale,
            height: box.h * scale,
            visibility: space.w ? 'visible' : 'hidden',
          }}
        >
          <div
            className={'display-shot ' + (s.background === 'clear' ? 'checker' : '')}
            onDoubleClick={edit}
            style={{ width: box.w, height: box.h, transform: `scale(${scale})` }}
          >
            <Shot scene={toScene(p)} onLayout={measure} />
          </div>
        </div>
        {drag && <div className="drop-tip">Suelta la imagen para cambiar el fondo</div>}
      </div>
      <div className="canvas-foot">
        <Button
          size="sm"
          title="Formato del lienzo"
          className="dimensions"
          onClick={() => showPanel('Formato')}
        >
          <Scan size={15} />
          {box.w} × {box.h} px
        </Button>
        <div className="zoom tool-cluster">
          <IconButton title="Alejar" onClick={() => adjust(-1)}>
            <Minus size={16} />
          </IconButton>
          <button className="percent" title="Zoom al 100 %" onClick={() => setZoom(1)}>
            {Math.round(scale * 100)}%
          </button>
          <IconButton title="Acercar" onClick={() => adjust(1)}>
            <Plus size={16} />
          </IconButton>
          <i className="divider" />
          <IconButton title="Ajustar a pantalla" onClick={() => adjust(0)}>
            <Maximize size={16} />
          </IconButton>
        </div>
        <Button
          className="output-hint"
          size="sm"
          title={`Salida de ${box.w * s.resolution} × ${box.h * s.resolution} px`}
          onClick={() => showPanel('Exportación')}
        >
          {s.format === 'jpeg' ? 'JPG' : s.format === 'webp' ? 'WebP' : 'PNG'} · {s.resolution}x{' '}
          <ChevronDown size={14} />
        </Button>
      </div>
      {box.factor < 0.44 && (
        <button className="scale-alert" onClick={() => showPanel('Formato')}>
          La nota se ha reducido. Selecciona Automático para mejorar la lectura.
        </button>
      )}
    </main>
  )
}
