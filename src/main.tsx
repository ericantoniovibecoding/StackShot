import { webOnly } from './lib/runtime'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/lora'
import '@fontsource-variable/jetbrains-mono'
import '@fontsource/noto-color-emoji'
import './styles.css'
import { Shot } from './designs/Shot'
import type { Scene } from '../shared/model'

const root = createRoot(document.getElementById('root')!)
if (!webOnly && new URLSearchParams(location.search).has('render')) {
  document.documentElement.className = 'render-page'
  Reflect.set(window, 'renderStackShot', (scene: Scene) => root.render(<Shot scene={scene} />))
} else {
  void Promise.all([import('./App'), import('./stores/editor')]).then(([{ App }, { initialize }]) => {
    root.render(<App />)
    void initialize()
  })
}
