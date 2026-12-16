import { useEffect, useState, type ReactNode } from 'react'
import { get, useEditor } from '../stores/editor'
import type { Style } from '../../shared/model'
import { readPhoto } from '../lib/utils'
import { report } from '../stores/editor'
import { Upload } from 'lucide-react'

type Field<T> = { [K in keyof Style]: Style[K] extends T ? K : never }[keyof Style] & string
export function Slider({
  label,
  field,
  min,
  max,
  step = 1,
  unit = 'px',
}: {
  label: string
  field: Field<number>
  min: number
  max: number
  step?: number
  unit?: string
}) {
  const value = useEditor((i) => i.p.style[field]) as number
  return (
    <label className="slider">
      <span>
        {label}
        <output>
          {value}
          {unit && <small> {unit}</small>}
        </output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          background: `linear-gradient(to right, var(--accent) ${((value - min) / (max - min)) * 100}%,var(--track) 0)`,
        }}
        onChange={(e) => get().style({ [field]: Number(e.target.value) }, field)}
      />
    </label>
  )
}
export function Color({
  label,
  field,
}: {
  label: string
  field: 'ink' | 'paper' | 'color' | 'color2' | 'color3'
}) {
  const value = useEditor((i) => i.p.style[field])
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  return (
    <div className="pair">
      <span>{label}</span>
      <div className="color-box">
        <input
          aria-label={label}
          type="color"
          value={value}
          onChange={(e) => get().style({ [field]: e.target.value }, field)}
        />
        <input
          aria-label={label + ' HEX'}
          value={draft}
          maxLength={7}
          onBlur={() => setDraft(value)}
          onChange={(e) => {
            const v = e.target.value
            setDraft(v)
            if (/^#?[0-9a-f]{6}$/i.test(v)) get().style({ [field]: '#' + v.replace('#', '') }, field)
          }}
        />
      </div>
    </div>
  )
}
export function Options<T extends string | number>({
  items,
  active,
  choose,
  className = '',
}: {
  items: readonly (readonly [T, ReactNode])[]
  active: T
  choose: (v: T) => void
  className?: string
}) {
  return (
    <div className={'options ' + className}>
      {items.map(([v, label]) => (
        <button type="button" aria-pressed={active === v} key={v} onClick={() => choose(v)}>
          {label}
        </button>
      ))}
    </div>
  )
}
export function FileButton({
  label,
  onSelect,
  multi = false,
}: {
  label: string
  onSelect: (photos: string[]) => void
  multi?: boolean
}) {
  return (
    <label className="upload-button">
      <Upload size={15} />
      {label}
      <input
        aria-label={label}
        className="sr-only"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        multiple={multi}
        onChange={async (e) => {
          const files = Array.from(e.target.files || [])
          e.target.value = ''
          if (!files.length) return
          try {
            if (files.length > 10) throw new Error('Selecciona hasta 10 imágenes.')
            const photos: string[] = []
            for (const file of files)
              photos.push(await readPhoto(file, multi ? 3200 : label.includes('avatar') ? 600 : 3200))
            onSelect(photos)
          } catch (err) {
            report(err)
          }
        }}
      />
    </label>
  )
}
