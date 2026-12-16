import { create } from 'zustand'
import { defaults, blankNote, type Note, type Project, type Style } from '../../shared/model'
import { archive } from '../lib/archive'

export type Panel =
  'Diseño' | 'Fondo' | 'Tarjeta' | 'Tipografía' | 'Elementos' | 'Formato' | 'Exportación'
export type Screen = 'home' | 'choose' | 'guide' | 'expert'
export type Modal =
  'downloaded' | 'manual' | 'settings' | 'captures' | 'templates' | 'save' | 'erase' | 'keys' | null

// A local, editable composition. It carries no social handle or engagement figures.
function sampleAvatar() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const sky = ctx.createLinearGradient(0, 0, 0, 205)
  sky.addColorStop(0, '#383258')
  sky.addColorStop(0.4, '#de7264')
  sky.addColorStop(0.74, '#ffb160')
  sky.addColorStop(1, '#ffcf85')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 256, 256)
  ctx.beginPath()
  ctx.fillStyle = '#ffefb5'
  ctx.arc(153, 115, 40, 0, Math.PI * 2)
  ctx.fill()
  for (const [color, path] of [
    ['#b34e4d', 'M0 128 L20 121 51 142 75 132 121 166 161 141 182 151 232 117 256 120 V256 H0Z'],
    ['#622e46', 'M0 102 L40 124 90 164 112 157 137 176 184 154 256 92 V256 H0Z'],
    ['#211d34', 'M0 141 L61 175 119 197 164 177 191 152 222 143 256 120 V256 H0Z'],
  ]) {
    ctx.fillStyle = color
    ctx.fill(new Path2D(path))
  }
  return canvas.toDataURL()
}
function initial(): Project {
  const note: Note = {
    ...blankNote,
    name: 'StackShot',
    origin: 'example',
    avatar: sampleAvatar(),
    time: new Date().toISOString(),
    text: 'A veces, la mejor forma de encontrar una idea es alejarse un rato de la pantalla.\n\nSal a caminar. Lleva una libreta.',
  }
  return { note, original: note, style: defaults }
}
interface State {
  p: Project
  past: Project[]
  future: Project[]
  panel: Panel
  screen: Screen
  modal: Modal
  light: boolean
  quick: boolean
  record: boolean
  ready: boolean
  toast: string
  busy: string
  drawer: boolean
  change: (next: Partial<Project>, group?: string) => void
  style: (patch: Partial<Style>, group?: string) => void
  open: (modal: Modal) => void
  undo: () => void
  redo: () => void
  notify: (msg: string) => void
}
let timer: ReturnType<typeof setTimeout>,
  lastKey = '',
  lastTime = 0
const append = (list: Project[], p: Project) => [...list.slice(-49), p]
export const useEditor = create<State>((set, get) => ({
  p: initial(),
  past: [],
  future: [],
  panel: 'Diseño',
  screen: 'home',
  modal: null,
  light: true,
  quick: false,
  record: true,
  ready: false,
  toast: '',
  busy: '',
  drawer: false,
  change: (next, group) => {
    const { p, past } = get()
    const merge = group && lastKey === group && Date.now() - lastTime < 500
    lastKey = group || ''
    lastTime = Date.now()
    set({ p: { ...p, ...next }, past: merge ? past : append(past, p), future: [] })
  },
  style: (patch, group) => {
    const current = get().p.style
    const next = { ...current, ...patch }
    if (patch === defaults) delete next.photo
    get().change({ style: next }, group)
  },
  open: (modal) => set({ modal, toast: '' }),
  undo: () => {
    const { p, past, future } = get()
    if (past.length) {
      lastKey = ''
      set({ p: past.at(-1), past: past.slice(0, -1), future: append(future, p) })
    }
  },
  redo: () => {
    const { p, past, future } = get()
    if (future.length) {
      lastKey = ''
      set({ p: future.at(-1), past: append(past, p), future: future.slice(0, -1) })
    }
  },
  notify: (toast) => {
    clearTimeout(timer)
    set({ toast })
    timer = setTimeout(() => set({ toast: '' }), 4700)
  },
}))
export const patch = useEditor.setState
export const get = useEditor.getState
export function report(err: unknown) {
  get().notify(err instanceof Error ? err.message : 'No se pudo completar la operación.')
}
let autosave: ReturnType<typeof setTimeout>
let erasing = false
const prefKey = 'stackshot.preferences.v1'
export async function initialize() {
  try {
    const prefs = JSON.parse(localStorage.getItem(prefKey) || '{}')
    const project = await archive.read()
    patch({
      light: prefs.light !== false,
      quick: prefs.quick === true,
      record: prefs.record !== false,
      p: project || get().p,
    })
  } catch {
    get().notify('El almacenamiento local no está disponible en este navegador.')
  }
  patch({ ready: true })
  const save = () => {
    if (!erasing)
      void archive.save(get().p).catch(() => get().notify('No hay espacio para guardar la sesión.'))
  }
  useEditor.subscribe((state, prev) => {
    if (erasing) return
    if (state.light !== prev.light || state.quick !== prev.quick || state.record !== prev.record) {
      const { light, quick, record } = state
      try {
        localStorage.setItem(prefKey, JSON.stringify({ light, quick, record }))
      } catch {
        get().notify('No se guardaron las preferencias.')
      }
    }
    if (state.p !== prev.p) {
      clearTimeout(autosave)
      autosave = setTimeout(save, 350)
    }
  })
  window.addEventListener('pagehide', save)
}
export async function erase() {
  erasing = true
  clearTimeout(autosave)
  try {
    await archive.clear()
    localStorage.removeItem(prefKey)
    location.reload()
  } catch (err) {
    erasing = false
    report(err)
  }
}
export async function addHistory(p: Project, force = false) {
  if (!force && !get().record) return
  const title = p.note.name || p.note.text.slice(0, 46) || 'Captura'
  try {
    await archive.add(title, p.style, p)
    if (force) get().notify('Captura guardada en el historial.')
  } catch {
    get().notify('No se ha podido guardar en el historial. Comprueba el espacio disponible.')
  }
}
