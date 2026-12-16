import { webOnly } from '../../lib/runtime'
import { useState, type FormEvent } from 'react'
import { FileDown, FileUp, Trash2 } from 'lucide-react'
import { styleSchema } from '../../../shared/model'
import { saveFile } from '../../lib/utils'
import { archive } from '../../lib/archive'
import { erase, get, patch, report, useEditor } from '../../stores/editor'
import { Switch } from '../../components/ui/switch'
import { Button } from '../../components/ui/button'
import { Dialog } from '../../components/ui/dialog'

const close = () => get().open(null)
export function Save() {
  const [template, setTemplate] = useState(true)
  const [fav, setFav] = useState(false)
  const [name, update] = useState('')
  const { p, notify } = useEditor()
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      notify('Escribe un nombre.')
      return
    }
    try {
      await archive.add(name.trim(), p.style, template ? undefined : p, fav)
      close()
      notify(template ? 'Plantilla guardada.' : 'Captura guardada en el historial.')
    } catch (err) {
      report(err)
    }
  }
  return (
    <Dialog title="Guardar diseño" onClose={close}>
      <form className="dialog-form" onSubmit={submit}>
        <div className="form-content">
          <label>
            Nombre
            <input
              autoFocus
              required
              value={name}
              maxLength={88}
              onChange={(e) => update(e.target.value)}
              placeholder="Mi diseño"
            />
          </label>
          <Switch label="Guardar como plantilla" checked={template} onChange={setTemplate} />
          <p className="hint">
            {template
              ? 'Guarda el estilo para aplicarlo a otras notas.'
              : 'Guarda el diseño y todo el contenido en el historial.'}
          </p>
          <Switch label="Añadir a favoritos" checked={fav} onChange={setFav} />
        </div>
        <div className="dialog-footer">
          <Button onClick={close}>Cancelar</Button>
          <Button type="submit" variant="default">
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

export function Preferences() {
  const { light, record, quick, open, style, notify, p } = useEditor()
  async function restore(file: File) {
    try {
      if (file.size > 15_000_000) throw new Error()
      const data = JSON.parse(await file.text())
      if (data.version !== 1) throw new Error()
      const restored = styleSchema.parse(data.style)
      if (restored.photo) {
        const img = new Image()
        img.src = restored.photo
        await img.decode()
      }
      style({ ...restored, photo: restored.photo })
      close()
      notify('Configuración importada.')
    } catch {
      notify('Selecciona un JSON válido exportado por StackShot.')
    }
  }
  return (
    <Dialog title="Configuración" onClose={close}>
      <div className="dialog-scroll form-content">
        <Switch label="Modo oscuro" checked={!light} onChange={(dark) => patch({ light: !dark })} />
        <Switch
          label="Guardar historial automáticamente"
          checked={record}
          onChange={(record) => patch({ record })}
        />
        {webOnly ? (
          <p className="hint">
            Versión web. Las imágenes se generan en este navegador. Para usar Chromium y la importación
            por URL, consulta la{' '}
            <a
              className="underline"
              href="https://github.com/ericantoniovibecoding/StackShot/blob/main/USO_LOCAL.md"
              target="_blank"
              rel="noopener noreferrer"
            >
              guía de uso local
            </a>
            .
          </p>
        ) : (
          <Switch
            label="Exportación rápida en el navegador"
            checked={quick}
            onChange={(quick) => patch({ quick })}
          />
        )}
        <p className="hint">
          La sesión actual se guarda en este navegador. Las configuraciones JSON incluyen el fondo
          personalizado, sin el contenido de la nota.
        </p>
        <Button
          variant="outline"
          onClick={() =>
            saveFile(
              new Blob([JSON.stringify({ version: 1, style: p.style }, null, 2)], {
                type: 'application/json',
              }),
              'StackShot.json',
            )
          }
        >
          <FileDown size={16} />
          Exportar configuración JSON
        </Button>
        <label className="upload-button">
          <FileUp size={16} />
          Importar configuración JSON
          <input
            type="file"
            className="sr-only"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void restore(f)
              e.target.value = ''
            }}
          />
        </label>
        <Button onClick={() => open('keys')}>Atajos de teclado</Button>
        <Button className="remove" onClick={() => open('erase')}>
          <Trash2 size={16} />
          Borrar todos los datos locales
        </Button>
      </div>
    </Dialog>
  )
}
export function Erase() {
  return (
    <Dialog title="¿Borrar todos los datos locales?" onClose={close}>
      <div className="form-content">
        <p>
          Se eliminarán los diseños, el historial, la sesión actual y las preferencias de este
          navegador. Esta acción es irreversible.
        </p>
      </div>
      <div className="dialog-footer">
        <Button onClick={close}>Cancelar</Button>
        <Button variant="danger" onClick={erase}>
          Borrar todo
        </Button>
      </div>
    </Dialog>
  )
}
export function Keys() {
  return (
    <Dialog title="Atajos de teclado" onClose={close}>
      <div className="dialog-scroll form-content">
        {Object.entries({
          'Ctrl + Z': 'Deshacer',
          'Ctrl + Mayús + Z': 'Rehacer',
          'Ctrl + S': 'Guardar diseño',
          'Ctrl + Intro': 'Descargar',
          'Ctrl + Mayús + C': 'Copiar imagen',
          'Ctrl + K': 'Ir al campo de enlace',
          E: 'Editar contenido',
          '+ / −': 'Acercar o alejar',
          '0': 'Ajustar a pantalla',
          '?': 'Ver atajos',
        }).map(([key, label]) => (
          <div key={key} className="pair">
            {label}
            <kbd>{key}</kbd>
          </div>
        ))}
        <p className="hint">En macOS, usa ⌘ en lugar de Ctrl.</p>
      </div>
    </Dialog>
  )
}
