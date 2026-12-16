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
import { Dialog } from './components/ui/dialog'
import { patch, useEditor, type Screen } from './stores/editor'
import { Button, IconButton } from './components/ui/button'
import { Workspace } from './features/editor/Workspace'
import { Guide, type Step, selectPanel, Sidebar } from './features/editor/Sidebar'
import { ImportBar } from './features/import/ImportBar'
import { Manual } from './features/import/Manual'
import { Collection } from './features/history/Collection'
import { Erase, Keys, Preferences, Save } from './features/templates/Preferences'
import { download } from './features/export/download'

export function App() {
  const { light, modal, busy, toast, ready, open, screen } = useEditor()
  function show(screen: Screen) {
    patch({ screen, drawer: false, modal: null })
  }
  function newImage() {
    show('home')
    requestAnimationFrame(() => document.getElementById('note-url')?.focus())
  }
  const [step, go] = useState<Step>('Fondo')
  const editing = screen === 'expert' || screen === 'guide'
  function choose() {
    go('Fondo')
    show('choose')
  }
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
        {screen !== 'home' && (
          <header className="header">
            <button className="brand" title="Volver al inicio" onClick={() => show('home')}>
              <img src={import.meta.env.BASE_URL + 'stackshot.svg'} alt="" width={32} />
              StackShot
            </button>
            <div className="header-actions">
              {editing && (
                <Button
                  className="mode-toggle"
                  variant="outline"
                  size="sm"
                  onClick={() => show(screen === 'guide' ? 'expert' : 'guide')}
                >
                  {screen === 'guide' ? 'Modo experto' : 'Modo guía'}
                </Button>
              )}
              {screen === 'expert' && (
                <>
                  <Button
                    className="header-link"
                    title="Historial"
                    onClick={() => open('captures')}
                  >
                    <History size={17} />
                    <span>Historial</span>
                  </Button>
                  <Button
                    className="header-link"
                    title="Plantillas"
                    onClick={() => open('templates')}
                  >
                    <LayoutTemplate size={17} />
                    <span>Plantillas</span>
                  </Button>
                  <i className="divider" />
                </>
              )}
              <IconButton title="Configuración" onClick={() => open('settings')}>
                <Settings2 size={18} />
              </IconButton>
              <IconButton
                title={light ? 'Modo oscuro' : 'Modo claro'}
                onClick={() => patch({ light: !light })}
              >
                {light ? <Moon size={18} /> : <Sun size={18} />}
              </IconButton>
              {screen === 'expert' && (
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
              )}
            </div>
          </header>
        )}
        {screen === 'home' && (
          <ImportBar
            start={choose}
            resume={() => show('expert')}
            manual={(note) => manual(true, note)}
          />
        )}
        {screen === 'choose' && (
          <main className="welcome">
            <div className="mode-main">
              <h1>¿Cómo quieres diseñar tu post?</h1>
              <p>Puedes cambiar de modo sin perder tus ajustes.</p>
              <div className="mode-choices">
                <Button aria-describedby="guide-help" onClick={() => show('guide')}>
                  Modo guía
                </Button>
                <span id="guide-help">Elige el fondo, la tarjeta y el formato paso a paso.</span>
                <Button aria-describedby="expert-help" onClick={() => show('expert')}>
                  Modo experto
                </Button>
                <span id="expert-help">
                  Ajusta tipografía, márgenes y efectos con todas las herramientas.
                </span>
              </div>
              <Button className="text-link" onClick={() => manual(false)}>
                Editar contenido
              </Button>
            </div>
          </main>
        )}
        {screen === 'expert' && <ImportBar manual={(note) => manual(true, note)} />}
        {editing && (
          <div className="editor-row">
            {screen === 'guide' ? <Guide step={step} go={go} back={choose} /> : <Sidebar />}
            <Workspace
              edit={() => manual(false)}
              showPanel={
                screen === 'guide'
                  ? (panel) => go(panel === 'Formato' ? 'Formato' : 'Exportación')
                  : selectPanel
              }
            />
          </div>
        )}
      </div>
      {modal === 'downloaded' && (
        <Dialog title="¿Qué quieres hacer?" onClose={() => open(null)}>
          <div className="dialog-scroll flex flex-col gap-3">
            <p>La descarga de tu imagen ha comenzado.</p>
            <Button variant="default" onClick={newImage}>
              Crear otra imagen
            </Button>
            <Button variant="outline" onClick={() => show('home')}>
              Volver al menú
            </Button>
          </div>
        </Dialog>
      )}
      {modal === 'manual' && (
        <Manual fresh={fresh} seed={seed} onApply={screen === 'home' ? choose : undefined} />
      )}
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
