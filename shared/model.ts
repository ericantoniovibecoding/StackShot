import { z } from 'zod'
const hex = z.string().regex(/^#[a-fA-F0-9]{6}$/)
const range = (min: number, max: number) => z.number().gte(min).lte(max)
const asset = z
  .string()
  .max(12000000)
  .regex(/^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/)
const count = z.int().nonnegative().nullable()
const source = z
  .string()
  .max(300)
  .regex(/^https:\/\/substack\.com\/(?:@[\w.-]+\/)?note\/c-\d+$/)
const date = z.iso.datetime({ offset: true }).nullable()
const quoted = z.object({
  name: z.string().max(200),
  handle: z.string().max(100),
  text: z.string().max(20000),
  avatar: asset.optional(),
  image: asset.optional(),
  url: source.optional(),
})
export const noteSchema = z.object({
  name: z.string().max(200),
  handle: z.string().max(100),
  avatar: asset.optional(),
  text: z.string().max(50000),
  time: date,
  url: source.optional(),
  images: z.array(asset).max(10),
  links: z.array(z.url({ protocol: /^https?$/ }).max(2048)).max(80),
  likes: count,
  comments: count,
  restacks: count,
  quote: quoted.optional(),
  originalImage: asset.optional(),
  warnings: z.array(z.string().max(250)).max(8).optional(),
  origin: z.enum(['manual', 'import', 'example']),
})
export type Note = z.infer<typeof noteSchema>
export const sizes = {
  auto: ['Automático', 0, 0],
  square: ['Cuadrado', 1080, 1080],
  wide: ['Horizontal', 1920, 1080],
  portrait: ['Vertical', 1080, 1350],
  story: ['Historias', 1080, 1920],
  twitter: ['Twitter / X', 1600, 800],
  custom: ['Personalizado', 0, 0],
} as const
export const themes = {
  light: { paper: '#ffffff', ink: '#15171c' },
  dark: { paper: '#15202b', ink: '#f5f7fa' },
  black: { paper: '#000000', ink: '#f5f5f5' },
}
export const labels = {
  avatar: 'Avatar',
  handle: 'Nombre de usuario',
  date: 'Fecha',
  time: 'Hora',
  stats: 'Estadísticas',
  images: 'Imágenes',
  links: 'Enlaces',
  icons: 'Iconos de interacción',
}
export const styleSchema = z.object({
  mode: z.enum(['x', 'substack']),
  logoColor: z.enum(['black', 'orange']).optional(),
  faithful: z.boolean(),
  theme: z.enum(['light', 'dark', 'black']),
  background: z.enum(['preset', 'solid', 'linear', 'radial', 'multi', 'image', 'clear']),
  preset: z.int().min(0).max(19),
  color: hex,
  color2: hex,
  color3: hex,
  angle: range(0, 360),
  photo: asset.optional(),
  blur: range(0, 60),
  noise: range(0, 100),
  margin: range(0, 360),
  padding: range(8, 100),
  radius: range(0, 90),
  shadow: range(0, 100),
  softness: range(0, 140),
  paper: hex,
  width: range(360, 1600),
  scale: range(40, 160),
  posX: z.enum(['left', 'center', 'right']),
  posY: z.enum(['top', 'center', 'bottom']),
  font: z.enum(['Inter', 'Lora', 'JetBrains Mono', 'Georgia', 'Arial']),
  size: range(12, 72),
  weight: range(300, 800),
  leading: range(1, 2.4),
  tracking: range(-2, 6),
  ink: hex,
  align: z.enum(['left', 'center', 'right', 'justify']),
  visible: z.object({
    avatar: z.boolean(),
    handle: z.boolean(),
    date: z.boolean(),
    time: z.boolean(),
    stats: z.boolean(),
    images: z.boolean(),
    links: z.boolean(),
    icons: z.boolean(),
  }),
  ratio: z.enum(['auto', 'square', 'wide', 'portrait', 'story', 'twitter', 'custom']),
  customW: z.int().min(160).max(8000),
  customH: z.int().min(160).max(8000),
  format: z.enum(['png', 'jpeg', 'webp']),
  quality: range(10, 100),
  resolution: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
})
export type Style = z.infer<typeof styleSchema>
export const defaults: Style = {
  mode: 'x',
  logoColor: undefined,
  theme: 'light',
  faithful: true,
  background: 'preset',
  preset: 0,
  color: '#ff8a50',
  color2: '#8253eb',
  color3: '#ffb2dc',
  angle: 135,
  blur: 0,
  noise: 8,
  margin: 108,
  padding: 40,
  radius: 28,
  shadow: 28,
  softness: 52,
  ...themes.light,
  width: 864,
  scale: 100,
  posX: 'center',
  posY: 'center',
  font: 'Inter',
  size: 32,
  weight: 400,
  leading: 1.39,
  tracking: -0.55,
  align: 'left',
  visible: {
    avatar: true,
    handle: true,
    date: true,
    time: true,
    stats: true,
    images: true,
    links: true,
    icons: true,
  },
  ratio: 'auto',
  customW: 1200,
  customH: 900,
  format: 'png',
  quality: 94,
  resolution: 2,
}
export const blankNote: Note = {
  origin: 'manual',
  name: '',
  handle: '',
  text: '',
  images: [],
  links: [],
  time: null,
  likes: null,
  comments: null,
  restacks: null,
}
export const sceneSchema = z.object({ note: noteSchema, style: styleSchema, edited: z.boolean() })
export type Scene = z.infer<typeof sceneSchema>
export interface Project {
  note: Note
  original: Note
  style: Style
}
export function toScene(p: Project): Scene {
  const edited =
    p.original.origin === 'import' &&
    p.note !== p.original &&
    (Object.keys(noteSchema.shape) as (keyof Note)[]).some((k) => {
      const a = p.note[k],
        b = p.original[k]
      if (a === b || k === 'warnings' || k === 'originalImage') return false
      if (Array.isArray(a) && Array.isArray(b))
        return a.length !== b.length || a.some((item, i) => item !== b[i])
      if (k === 'quote') return JSON.stringify(a) !== JSON.stringify(b)
      return true
    })
  return { note: p.note, style: p.style, edited }
}
export function layout(s: Style, height: number) {
  const [, fixedW, fixedH] = sizes[s.ratio]
  const isAuto = s.ratio === 'auto'
  const w = isAuto ? Math.round((s.width * s.scale) / 100 + 2 * s.margin) : fixedW || s.customW
  const h = isAuto ? Math.ceil((height * s.scale) / 100 + 2 * s.margin) : fixedH || s.customH
  const gap = Math.min(s.margin, Math.min(w, h) * 0.35)
  const factor = isAuto
    ? s.scale / 100
    : Math.min(s.scale / 100, (w - 2 * gap) / s.width, (h - 2 * gap) / Math.max(height, 1))
  const x =
    s.posX === 'center'
      ? (w - s.width * factor) / 2
      : s.posX === 'left'
        ? gap
        : w - s.width * factor - gap
  const y =
    s.posY === 'center' ? (h - height * factor) / 2 : s.posY === 'top' ? gap : h - height * factor - gap
  return { w, h, x, y, factor }
}
export const maxBytes = 48 * 1024 * 1024
export function checkSize(w: number, h: number, multiplier: number) {
  if (Math.max(w, h) * multiplier > 16000 || w * h * multiplier ** 2 > 48000000)
    throw new Error('Imagen demasiado grande. Reduce la resolución o las dimensiones del lienzo.')
}
