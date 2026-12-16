import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
export async function post(path: string, body: unknown, signal?: AbortSignal) {
  let response: Response
  try {
    response = await fetch('/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-StackShot': '1' },
      body: JSON.stringify(body),
      signal,
    })
  } catch {
    throw new Error('No hay conexión con el servidor local. Vuelve a abrir StackShot.')
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.error || 'No se pudo completar la operación.')
  }
  return response
}
export async function readPhoto(file: File, max = 3200): Promise<string> {
  if (!/^image\/(jpg|jpeg|webp|gif|png|avif)$/i.test(file.type) || file.size > 20_000_000)
    throw new Error('Elige una imagen PNG, JPG, WebP, GIF o AVIF de hasta 20 MB.')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('El archivo de imagen está dañado.')
  })
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const url = canvas.toDataURL('image/webp', 0.94)
  if (url.length > 12000000)
    throw new Error('La imagen es demasiado grande. Prueba con otra resolución.')
  return url
}
export function localDate(value: string | null) {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
