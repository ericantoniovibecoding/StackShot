import { useEffect, useState } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import {
  ChevronDown,
  Download,
  History,
  LayoutTemplate,
  LoaderCircle,
  Moon,
  Settings2,
  Sun,
  X,
} from 'lucide-react'
import type { Note } from '../shared/model'
import { patch, useEditor } from './stores/editor'
import { Button, IconButton } from './components/ui/button'
import { Workspace } from './features/editor/Workspace'
import { selectPanel, Sidebar } from './features/editor/Sidebar'
import { ImportBar } from './features/import/ImportBar'
import { Manual } from './features/import/Manual'
import { Collection } from './features/history/Collection'
import { Erase, Keys, Preferences, Save } from './features/templates/Preferences'
import { download } from './features/export/download'

export function App() {
  const { light, modal, busy, toast, ready, open } = useEditor()
  const [fresh, setFresh] = useState(false)
  const [seed, setSeed] = useState<Note>()
  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
  }, [light])
  if (!ready)
    return (
      <div className="loader">
        <LoaderCircle className="animate-spin" />
      </div>
    )
  function manual(empty: boolean, initial?: Note) {
    setSeed(initial)
    setFresh(empty)
    open('manual')
  }
  return (
    <MotionConfig reducedMotion="user">
      <div
        className="app-shell"
        inert={!!busy}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => e.preventDefault()}
      >
        <header className="header">
          <div className="brand">
            <img src={import.meta.env.BASE_URL + 'stackshot.svg'} alt="" width={32} />
            StackShot
          </div>
          <div className="header-actions">
            <Button className="header-link" title="Historial" onClick={() => open('captures')}>
              <History size={17} />
              <span>Historial</span>
            </Button>
            <Button className="header-link" title="Plantillas" onClick={() => open('templates')}>
              <LayoutTemplate size={17} />
              <span>Plantillas</span>
            </Button>
            <i className="divider" />
            <IconButton title="Configuración" onClick={() => open('settings')}>
              <Settings2 size={18} />
            </IconButton>
            <IconButton
              title={light ? 'Modo oscuro' : 'Modo claro'}
              onClick={() => patch({ light: !light })}
            >
              {light ? <Moon size={18} /> : <Sun size={18} />}
            </IconButton>
            <div className="download-group">
              <Button variant="default" onClick={() => download()} title="Descargar">
                <Download size={17} />
                <span>Descargar</span>
              </Button>
              <Button
                variant="default"
                title="Opciones de descarga"
                aria-label="Opciones de descarga"
                onClick={() => selectPanel('Exportación')}
              >
                <ChevronDown size={15} />
              </Button>
            </div>
          </div>
        </header>
        <ImportBar manual={(note) => manual(true, note)} />
        <div className="editor-row">
          <Sidebar />
          <Workspace edit={() => manual(false)} />
        </div>
      </div>
      {modal === 'manual' && <Manual fresh={fresh} seed={seed} />}
      {(modal === 'templates' || modal === 'captures') && <Collection kind={modal} />}
      {modal === 'settings' && <Preferences />}
      {modal === 'save' && <Save />}
      {modal === 'erase' && <Erase />}
      {modal === 'keys' && <Keys />}
      <AnimatePresence>
        {(busy || toast) && (
          <motion.div
            role="status"
            key="message"
            className="toast"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
          >
            {busy && <LoaderCircle className="animate-spin" size={17} />}
            <span>{busy || toast}</span>
            {!busy && (
              <IconButton title="Cerrar aviso" onClick={() => patch({ toast: '' })}>
                <X size={14} />
              </IconButton>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  )
}
