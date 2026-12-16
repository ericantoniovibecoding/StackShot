import { webOnly } from '../../lib/runtime'
import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  Check,
  ChevronRight,
  Circle,
  Copy,
  Crop,
  Download,
  Eye,
  Image as ImageIcon,
  LayoutGrid,
  Moon,
  PanelTop,
  RotateCcw,
  Sun,
  Type,
  X,
} from 'lucide-react'
import { defaults, labels, sizes, themes, toScene, type Style } from '../../../shared/model'
import { get, patch, useEditor, type Panel } from '../../stores/editor'
import { Button, IconButton } from '../../components/ui/button'
import { Switch } from '../../components/ui/switch'
import { Color, FileButton, Options, Slider } from '../../components/Controls'
import { SubMark, XMark } from '../../designs/Marks'
import { backgrounds } from '../../designs/backgrounds'
import { faithful, logoColors, selectedLogo } from '../../designs/NoteCard'
import { download } from '../export/download'

const panels = [
  ['Diseño', LayoutGrid],
  ['Fondo', ImageIcon],
  ['Tarjeta', PanelTop],
  ['Tipografía', Type],
  ['Elementos', Eye],
  ['Formato', Crop],
  ['Exportación', ArrowDownToLine],
] as const
const set = get().style
export const selectPanel = (panel: Panel) => patch({ panel, drawer: true })
function Group({
  title,
  children,
  more,
}: {
  title?: string
  children: ReactNode
  more?: ReactNode
}) {
  return (
    <section className="control-group">
      {title && (
        <div className="group-heading">
          <h3>{title}</h3>
          {more}
        </div>
      )}
      {children}
    </section>
  )
}
function Swatches({ all = false }: { all?: boolean }) {
  const s = useEditor((i) => i.p.style)
  return (
    <div className="swatches">
      {backgrounds.slice(0, all ? 20 : 10).map(([name, bg], i) => (
        <button
          type="button"
          key={name}
          aria-label={name}
          title={name}
          aria-pressed={s.background === 'preset' && s.preset === i}
          style={{ background: bg, backgroundSize: 'cover' }}
          onClick={() => set({ background: 'preset', preset: i })}
        >
          {s.background === 'preset' && s.preset === i && <Check size={17} strokeWidth={2.8} />}
        </button>
      ))}
    </div>
  )
}
function Themes() {
  const theme = useEditor((i) => i.p.style.theme)
  return (
    <Group title="Tema de la tarjeta">
      <Options
        active={theme}
        items={
          [
            [
              'light',
              <>
                <Sun />
                Claro
              </>,
            ],
            [
              'dark',
              <>
                <Moon />
                Oscuro
              </>,
            ],
            [
              'black',
              <>
                <Circle fill="black" color="#777" />
                Negro
              </>,
            ],
          ] as const
        }
        choose={(v) => set({ theme: v, ...themes[v], faithful: false })}
      />
    </Group>
  )
}
function Design({ guided = false }: { guided?: boolean }) {
  const { p } = useEditor()
  const s = p.style
  return (
    <>
      <Group title="Estilo de nota">
        <Options
          className="design-choice"
          active={s.mode}
          items={
            [
              [
                'x',
                <>
                  <XMark />
                  Twitter / X
                </>,
              ],
              [
                'substack',
                <>
                  <SubMark />
                  Substack
                </>,
              ],
            ] as const
          }
          choose={(mode) => set({ mode })}
        />
      </Group>
      {s.mode === 'substack' &&
        (p.note.originalImage && !toScene(p).edited ? (
          <Group>
            <Switch
              label="Captura original"
              checked={s.faithful}
              onChange={(faithful) => set({ faithful })}
            />
          </Group>
        ) : (
          <p className="hint">Recreación editable de Substack.</p>
        ))}
      <Group title="Color del logo de Substack">
        <Options
          active={faithful(toScene(p)) ? 'original' : selectedLogo(s)}
          items={
            [
              [
                'black',
                <>
                  <Circle fill={logoColors.black} color="#888" />
                  Logo negro
                </>,
              ],
              [
                'orange',
                <>
                  <Circle fill={logoColors.orange} color={logoColors.orange} />
                  Naranja (original)
                </>,
              ],
            ] as const
          }
          choose={(logoColor) => {
            if (logoColor !== 'original') set({ logoColor, faithful: false })
          }}
        />
        {faithful(toScene(p)) && (
          <p className="hint">Al elegir un color se activa el diseño editable.</p>
        )}
      </Group>
      {!faithful(toScene(p)) && <Themes />}
      {!guided && (
        <>
          <Group
            title="Fondo"
            more={
              <button className="text-action" onClick={() => selectPanel('Fondo')}>
                Ver todos <ChevronRight size={14} />
              </button>
            }
          >
            <Swatches />
          </Group>
          <Group title="Ajustes rápidos">
            <Slider label="Margen exterior" field="margin" min={0} max={360} />
            <Slider label="Redondeo" field="radius" min={0} max={90} />
            <Slider label="Sombra" field="shadow" min={0} max={100} unit="%" />
          </Group>
        </>
      )}
    </>
  )
}
function Background() {
  const s = useEditor((i) => i.p.style)
  return (
    <>
      <Group title="Tipo de fondo">
        <select
          aria-label="Tipo de fondo"
          value={s.background}
          onChange={(e) => set({ background: e.target.value as Style['background'] })}
        >
          {Object.entries({
            preset: 'Prediseñados',
            solid: 'Color sólido',
            linear: 'Degradado lineal',
            radial: 'Degradado radial',
            multi: 'Multicolor',
            image: 'Imagen personalizada',
            clear: 'Transparente',
          }).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        {s.background === 'image' ? (
          <>
            {s.photo && <img className="cover-preview" src={s.photo} alt="Fondo" />}
            <FileButton label="Subir imagen" onSelect={([photo]) => set({ photo })} />
            {s.photo && (
              <Button size="sm" onClick={() => set({ photo: undefined, background: 'preset' })}>
                Quitar imagen
              </Button>
            )}
            <p className="hint">También puedes arrastrar una imagen al lienzo.</p>
          </>
        ) : s.background === 'clear' ? (
          <p className="hint">
            {s.format === 'jpeg'
              ? 'JPG requiere un fondo opaco. Se usará blanco.'
              : 'La cuadrícula no se incluye en la imagen.'}
          </p>
        ) : (
          s.background !== 'preset' && (
            <>
              <Color field="color" label="Color base" />
              {s.background !== 'solid' && <Color field="color2" label="Segundo color" />}
              {s.background === 'linear' && (
                <Slider field="angle" label="Ángulo" min={0} max={360} unit="°" />
              )}
              {s.background === 'multi' && <Color field="color3" label="Tercer color" />}
            </>
          )
        )}
      </Group>
      <Group title="Prediseñados">
        <Swatches all />
      </Group>
      {s.background !== 'clear' && (
        <Group title="Efectos">
          <Slider field="blur" label="Desenfoque" min={0} max={60} />
          <Slider field="noise" label="Ruido" min={0} max={100} unit="%" />
        </Group>
      )}
    </>
  )
}
function Card() {
  const s = useEditor((i) => i.p.style)
  return (
    <>
      <Group title="Dimensiones">
        <Slider label="Ancho" field="width" min={360} max={1600} />
        <Slider label="Escala" field="scale" min={40} max={160} unit="%" />
        <Slider label="Margen exterior" field="margin" min={0} max={360} />
        <Slider label="Margen interior" field="padding" min={8} max={100} />
      </Group>
      <Group title="Aspecto">
        <Color label="Color de tarjeta" field="paper" />
        <Slider label="Redondeo" field="radius" min={0} max={90} />
        <Slider label="Sombra" field="shadow" min={0} max={100} unit="%" />
        <Slider label="Difuminado" field="softness" min={0} max={140} />
      </Group>
      <Group title="Posición">
        {s.ratio === 'auto' ? (
          <button className="text-action" onClick={() => selectPanel('Formato')}>
            Elige un formato fijo para alinear <ChevronRight size={14} />
          </button>
        ) : (
          <>
            <Options
              items={
                [
                  ['left', 'Izquierda'],
                  ['center', 'Centro'],
                  ['right', 'Derecha'],
                ] as const
              }
              active={s.posX}
              choose={(posX) => set({ posX })}
            />
            <Options
              items={
                [
                  ['top', 'Arriba'],
                  ['center', 'Centro'],
                  ['bottom', 'Abajo'],
                ] as const
              }
              active={s.posY}
              choose={(posY) => set({ posY })}
            />
          </>
        )}
      </Group>
    </>
  )
}
function TextStyle() {
  const s = useEditor((i) => i.p.style)
  return (
    <>
      <Group title="Familia tipográfica">
        <select
          aria-label="Familia tipográfica"
          value={s.font}
          onChange={(e) => set({ font: e.target.value as Style['font'] })}
        >
          {['Inter', 'Lora', 'JetBrains Mono', 'Georgia', 'Arial'].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <Slider label="Tamaño" field="size" min={12} max={72} />
        <Slider label="Grosor" field="weight" min={300} max={800} step={100} unit="" />
        <Slider label="Interlineado" field="leading" min={1} max={2.4} step={0.05} unit="" />
        <Slider label="Espaciado" field="tracking" min={-2} max={6} step={0.05} />
        <Color label="Color del texto" field="ink" />
      </Group>
      <Group title="Alineación">
        <Options
          active={s.align}
          items={
            [
              ['left', <AlignLeft aria-label="Izquierda" />],
              ['center', <AlignCenter aria-label="Centro" />],
              ['right', <AlignRight aria-label="Derecha" />],
              ['justify', <AlignJustify aria-label="Justificar" />],
            ] as const
          }
          choose={(align) => set({ align })}
        />
      </Group>
    </>
  )
}
function Elements() {
  const visible = useEditor((i) => i.p.style.visible)
  return (
    <Group title="Mostrar en la nota">
      {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
        <Switch
          key={key}
          label={labels[key]}
          checked={visible[key]}
          onChange={(value) => set({ visible: { ...visible, [key]: value } })}
        />
      ))}
      <p className="hint">
        Solo se muestran los datos disponibles. La atribución a Substack se conserva.
      </p>
    </Group>
  )
}
function InputSize({ field, label }: { field: 'customW' | 'customH'; label: string }) {
  const value = useEditor((i) => i.p.style[field])
  const [draft, update] = useState('')
  const [focused, focus] = useState(false)
  return (
    <label>
      {label}
      <input
        type="number"
        min={160}
        max={8000}
        value={focused ? draft : value}
        onFocus={() => {
          focus(true)
          update(String(value))
        }}
        onBlur={() => {
          focus(false)
          set({ [field]: Math.round(Math.max(160, Math.min(8000, +draft))) }, field)
        }}
        onChange={(e) => {
          update(e.target.value)
          if (+e.target.value >= 160 && +e.target.value <= 8000)
            set({ [field]: Math.round(+e.target.value) }, field)
        }}
      />
    </label>
  )
}
function Format() {
  const s = useEditor((i) => i.p.style)
  return (
    <Group title="Proporción del lienzo">
      <div className="formats">
        {(Object.keys(sizes) as Style['ratio'][]).map((id, i) => {
          const [name, w, h] = sizes[id]
          return (
            <button aria-pressed={s.ratio === id} key={id} onClick={() => set({ ratio: id })}>
              <span>
                <i
                  style={{
                    aspectRatio: w ? w / h : 1.28,
                    width: w >= h ? 22 : 'auto',
                    height: h > w ? 22 : 'auto',
                  }}
                />
              </span>
              {name}
              <small>{['Auto', '1:1', '16:9', '4:5', '9:16', '2:1', 'px'][i]}</small>
            </button>
          )
        })}
      </div>
      {s.ratio === 'custom' && (
        <div className="fields">
          <InputSize field="customW" label="Ancho" />
          <InputSize field="customH" label="Alto" />
        </div>
      )}
      <p className="hint">
        En automático la altura sigue al contenido. En un formato fijo, la tarjeta se reduce para
        caber completa.
      </p>
    </Group>
  )
}
export function ExportControls() {
  const {
    p: { style: s },
    busy,
    quick,
  } = useEditor()
  return (
    <>
      <Group title="Tipo de archivo">
        <Options
          active={s.format}
          items={
            [
              ['png', 'PNG'],
              ['jpeg', 'JPG'],
              ['webp', 'WebP'],
            ] as const
          }
          choose={(format) => set({ format })}
        />
        {s.format !== 'png' && (
          <Slider field="quality" label="Calidad" min={10} max={100} unit="%" />
        )}
        {s.format === 'jpeg' && s.background === 'clear' && (
          <p className="hint">JPG se exportará sobre blanco.</p>
        )}
      </Group>
      <Group title="Resolución">
        <Options
          active={s.resolution}
          items={
            [
              [1, '1x'],
              [2, '2x'],
              [3, '3x'],
              [4, '4x'],
            ] as const
          }
          choose={(resolution) => set({ resolution })}
        />
        {!webOnly && (
          <Switch
            label="Exportación rápida"
            checked={quick}
            onChange={(quick) => patch({ quick })}
          />
        )}
        <p className="hint">
          {webOnly
            ? 'El navegador genera la imagen en tu dispositivo. El zoom de la vista previa no afecta al resultado.'
            : quick
              ? 'Usa el navegador actual. Algunos efectos pueden variar.'
              : 'Alta calidad con Chromium local. El zoom de la vista previa no afecta al resultado.'}
        </p>
      </Group>
      <Group>
        <Button variant="default" disabled={!!busy} onClick={() => download()}>
          <Download size={16} />
          Descargar imagen
        </Button>
        <Button variant="outline" disabled={!!busy} onClick={() => download(true)}>
          <Copy size={15} />
          Copiar imagen
        </Button>
      </Group>
    </>
  )
}
const sections = {
  Diseño: Design,
  Fondo: Background,
  Tarjeta: Card,
  Tipografía: TextStyle,
  Elementos: Elements,
  Formato: Format,
  Exportación: ExportControls,
}
export function Sidebar() {
  const { p, panel, drawer, open, notify } = useEditor()
  const Component = sections[panel]
  const needsEditing =
    faithful(toScene(p)) && ['Tarjeta', 'Tipografía', 'Elementos'].includes(panel)
  return (
    <>
      <nav className="rail" aria-label="Herramientas">
        {panels.map(([name, Icon]) => (
          <button
            key={name}
            className={'tool ' + (panel === name ? 'active' : '')}
            aria-pressed={panel === name}
            onClick={() => selectPanel(name)}
          >
            <Icon strokeWidth={1.7} size={20} />
            {name}
          </button>
        ))}
      </nav>

      <aside className={'side-panel ' + (drawer ? 'expanded' : '')}>
        <div className="side-heading">
          <h2>{panel}</h2>
          <IconButton
            title="Restablecer ajustes"
            onClick={() => {
              set(defaults)
              notify('Ajustes restablecidos. Puedes deshacer el cambio.')
            }}
          >
            <RotateCcw size={16} />
          </IconButton>
          <IconButton
            title="Cerrar panel"
            className="mobile-only"
            onClick={() => patch({ drawer: false })}
          >
            <X size={17} />
          </IconButton>
        </div>
        <div className="side-content" key={panel}>
          <AnimatePresence mode="wait">
            <motion.div
              key={panel}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
            >
              {needsEditing ? (
                <Group>
                  <p className="hint">
                    La captura original es una imagen. Pasa al diseño editable para cambiar estos
                    elementos.
                  </p>
                  <Button variant="outline" onClick={() => set({ faithful: false })}>
                    Usar diseño editable
                  </Button>
                </Group>
              ) : (
                <Component />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <button className="panel-bottom" onClick={() => open('keys')}>
          Atajos de teclado <kbd>?</kbd>
        </button>
      </aside>
    </>
  )
}

export const steps = ['Fondo', 'Diseño', 'Formato', 'Exportación'] as const
export type Step = (typeof steps)[number]

export function Guide({
  step,
  go,
  back,
}: {
  step: Step
  go: (step: Step) => void
  back: () => void
}) {
  const index = steps.indexOf(step)
  const next = steps[index + 1]
  return (
    <aside className="guide" aria-label="Modo guía">
      <div className="guide-nav">
        <Button size="sm" onClick={() => (index ? go(steps[index - 1]) : back())}>
          Atrás
        </Button>
        <strong aria-live="polite">
          {index + 1} de {steps.length} · {step}
        </strong>
        {next ? (
          <Button size="sm" variant="default" onClick={() => go(next)}>
            Siguiente
          </Button>
        ) : (
          <Button size="sm" variant="default" onClick={() => download()}>
            Descargar
          </Button>
        )}
      </div>
      <div className="side-content" key={step}>
        {step === 'Fondo' && (
          <Group title="Elige un fondo">
            <Swatches all />
            <FileButton
              label="Subir imagen"
              onSelect={([photo]) => set({ background: 'image', photo })}
            />
          </Group>
        )}
        {step === 'Diseño' && <Design guided />}
        {step === 'Formato' && <Format />}
        {step === 'Exportación' && <ExportControls />}
      </div>
    </aside>
  )
}
