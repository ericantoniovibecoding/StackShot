import { Bookmark, Heart, MessageCircle, Repeat2, Upload } from 'lucide-react'
import type { Scene, Style } from '../../shared/model'
import { SubMark } from './Marks'

const urlPattern = /https?:\/\/[^\s<>]+/g
function Body({ text, showLinks }: { text: string; showLinks: boolean }) {
  return (
    <>
      {text.split(/(https?:\/\/[^\s<>]+)/g).map((part, i) =>
        i % 2 ? (
          showLinks ? (
            <span key={i} style={{ color: '#3487db' }}>
              {part}
            </span>
          ) : null
        ) : (
          part
        ),
      )}
    </>
  )
}

export const logoColors = { black: '#000000', orange: '#ff6719' } as const
export function selectedLogo(style: Style) {
  return style.logoColor ?? (style.mode === 'substack' ? 'orange' : 'black')
}

export function faithful({ note, style, edited }: Scene) {
  return !!note.originalImage && style.mode === 'substack' && style.faithful && !edited
}
export function NoteCard({ scene }: { scene: Scene }) {
  const { note: n, style: s, edited } = scene
  const v = s.visible,
    sub = s.mode === 'substack'
  const original = faithful(scene)
  const logo = selectedLogo(s)
  const stamp = n.time ? new Date(n.time) : null
  const date = stamp?.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
  const time = stamp?.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })
  const metadata = [v.time && time, v.date && date].filter(Boolean).join('  ·  ')
  const inline = (n.text.match(urlPattern) || []).map((link) => link.replace(/[),.!?:;]+$/, ''))
  const extra = [...new Set(n.links)].filter(
    (link) => !inline.includes(link) && !inline.includes(link.replace(/\/$/, '')),
  )
  const interactions = sub
    ? ([
        [Heart, n.likes, 'Me gusta'],
        [MessageCircle, n.comments, 'Comentarios'],
        [Repeat2, n.restacks, 'Restacks'],
        [Upload, null, 'Compartir'],
      ] as const)
    : ([
        [MessageCircle, n.comments, 'Comentarios'],
        [Repeat2, n.restacks, 'Restacks'],
        [Heart, n.likes, 'Me gusta'],
        [Bookmark, null, 'Guardar'],
        [Upload, null, 'Compartir'],
      ] as const)
  const icons = v.icons || (v.stats && [n.comments, n.likes, n.restacks].some((x) => x != null))
  const font = ['Georgia', 'Arial'].includes(s.font) ? s.font : s.font + ' Variable'
  const avatar = v.avatar && n.avatar && <img className="portrait" src={n.avatar} alt="" />
  return (
    <article
      className={'note-card ' + (sub ? 'sub-card' : 'x-card')}
      style={{
        width: s.width,
        background: s.paper,
        color: s.ink,
        borderRadius: s.radius,
        paddingBlock: original ? 0 : s.padding,
        paddingInline: original ? 0 : Math.min(s.padding, (s.width - 248) / 2),
        boxShadow: s.shadow
          ? `0 ${Math.round(s.softness * 0.48)}px ${s.softness}px rgba(19,12,35,${s.shadow / 100})`
          : 'none',
      }}
    >
      {original ? (
        <img src={n.originalImage} alt="Captura original de la nota" style={{ width: '100%' }} />
      ) : (
        <>
          <div className="card-top">
            {avatar}
            <div className="who">
              <div className="author-line">
                <strong>{n.name}</strong>
                {sub && metadata && <span className="muted text-meta">{metadata}</span>}
              </div>
              {v.handle && n.handle && (
                <div className="muted username">@{n.handle.replace(/^@/, '')}</div>
              )}
              {n.origin === 'example' && <div className="muted username">Nota de ejemplo</div>}
            </div>
            <div className="card-symbol" data-logo={logo} style={{ color: logoColors[logo] }}>
              <SubMark size={32} />
            </div>
          </div>
          <div style={{ marginLeft: sub && avatar && s.width > 535 ? 82 : 0 }}>
            {n.text && (
              <div
                className="message"
                dir="auto"
                style={{
                  fontFamily: `"${font}", "Noto Color Emoji", sans-serif`,
                  fontSize: s.size,
                  fontWeight: s.weight,
                  lineHeight: s.leading,
                  letterSpacing: s.tracking,
                  textAlign: s.align,
                }}
              >
                <Body text={n.text} showLinks={v.links} />
              </div>
            )}
            {v.links &&
              extra.map((link) => (
                <div key={link} className="extra-link">
                  {link}
                </div>
              ))}
            {v.images && n.images.length > 0 && (
              <div className={'attachments ' + (n.images.length > 1 ? 'multiple' : '')}>
                {n.images.map((image, i) => (
                  <img src={image} alt="" key={i} />
                ))}
              </div>
            )}
            {n.quote && (
              <section className="quoted">
                <div className="flex items-center gap-3">
                  {v.avatar && n.quote.avatar && (
                    <img src={n.quote.avatar} className="size-10 rounded-full" alt="" />
                  )}
                  <strong>{n.quote.name}</strong>
                  {v.handle && n.quote.handle && <span className="muted">@{n.quote.handle}</span>}
                </div>
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  <Body text={n.quote.text} showLinks={v.links} />
                </div>
                {v.images && n.quote.image && (
                  <img className="mt-3 rounded-xl" src={n.quote.image} alt="" />
                )}
                {v.links && n.quote.url && <div className="extra-link">{n.quote.url}</div>}
              </section>
            )}
            {((!sub && metadata) || edited) && (
              <div className="card-meta">
                {!sub && metadata && <span className="muted">{metadata}</span>}
                {edited && <span className="edited">Versión editada</span>}
              </div>
            )}
            {icons && (
              <div className="interactions">
                {interactions.map(
                  ([Icon, count, label]) =>
                    (v.icons || (v.stats && count != null)) && (
                      <span key={label}>
                        {v.icons && <Icon size={sub ? 25 : 26} strokeWidth={1.8} />}
                        {v.stats && count != null && (
                          <>
                            {count.toLocaleString('es-ES')}
                            {!v.icons ? ' ' + label : ''}
                          </>
                        )}
                      </span>
                    ),
                )}
              </div>
            )}
          </div>
        </>
      )}
    </article>
  )
}
