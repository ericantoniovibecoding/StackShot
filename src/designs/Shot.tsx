import { useLayoutEffect, useRef, useState } from 'react'
import { layout, type Scene } from '../../shared/model'
import { paint, texture } from './backgrounds'
import { NoteCard } from './NoteCard'
import './shot.css'
export type Dimensions = ReturnType<typeof layout>

export function Shot({ scene, onLayout }: { scene: Scene; onLayout?: (bounds: Dimensions) => void }) {
  const card = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(440)
  const s = scene.style,
    bounds = layout(s, height)
  const { w, h, x, y, factor } = bounds
  useLayoutEffect(() => {
    const el = card.current!
    const measure = () => setHeight(el.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    onLayout?.(layout(s, height))
  }, [s, height, onLayout])
  return (
    <div id="shot" style={{ width: w, height: h }}>
      <div
        className="shot-background"
        style={{
          background: paint(s),
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          inset: s.blur ? -2 * s.blur : 0,
          filter: s.blur ? `blur(${s.blur}px)` : undefined,
        }}
      />
      {!!s.noise && s.background !== 'clear' && (
        <div className="shot-background" style={{ backgroundImage: texture, opacity: s.noise / 130 }} />
      )}
      <div
        ref={card}
        style={{
          position: 'absolute',
          top: y,
          left: x,
          width: s.width,
          transform: `scale(${factor})`,
          transformOrigin: '0 0',
        }}
      >
        <NoteCard scene={scene} />
      </div>
    </div>
  )
}
