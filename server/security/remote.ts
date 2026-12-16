import { lookup } from 'node:dns/promises'
import { request } from 'node:https'
import { BlockList, isIPv4 } from 'node:net'
import { noteURL } from '../../shared/url.js'

export class PublicError extends Error {}
const hosts = new Set([
  'substack.com',
  'www.substack.com',
  'substackcdn.com',
  'substack-post-media.s3.amazonaws.com',
  'substackcdn.substack.com',
  'images.substackcdn.com',
  'substack-post-media.s3.us-east-1.amazonaws.com',
  'substack-media.s3.amazonaws.com',
  'cdn.substack.com',
])
const internal = new BlockList()
for (const item of [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/3',
]) {
  const [ip, bits] = item.split('/')
  internal.addSubnet(ip, Number(bits), 'ipv4')
}
export const isPublic = (ip: string) => isIPv4(ip) && !internal.check(ip, 'ipv4')
type Kind = 'preview' | 'asset' | 'embed'
export function allowed(raw: string, kind: Kind) {
  const url = new URL(raw)
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    !hosts.has(url.hostname) ||
    raw.length > 4096
  )
    throw new PublicError('Recurso fuera de los dominios admitidos.')
  if (kind === 'preview') return new URL(noteURL(raw).url)
  if (
    kind === 'asset' &&
    ['substack.com', 'www.substack.com'].includes(url.hostname) &&
    !/^\/(img|image|cdn-cgi|assets|public)\//.test(url.pathname)
  )
    throw new PublicError('Ruta de imagen no admitida.')
  return url
}
export interface Resource {
  data: Buffer
  type: string
  status: number
  location?: string
}
export async function remote(
  raw: string,
  kind: Kind,
  signal: AbortSignal,
  redirects = 0,
): Promise<Resource> {
  signal.throwIfAborted()
  if (redirects > 3) throw new PublicError('Demasiadas redirecciones.')
  const url = allowed(raw, kind)
  // Resolve once and connect to that same checked address. Verify TLS against the original host.
  const addresses = await lookup(url.hostname, { all: true, family: 4 })
  if (!addresses.length || addresses.some((rec) => !isPublic(rec.address)))
    throw new PublicError('Dirección de red no permitida.')
  const limit = kind === 'asset' ? 8_000_000 : 3_000_000
  const response = await new Promise<Resource>((resolve, reject) => {
    const req = request(
      {
        hostname: addresses[0].address,
        servername: url.hostname,
        port: 443,
        agent: false,
        path: url.pathname + url.search,
        method: 'GET',
        signal,
        timeout: 8500,
        headers: {
          Host: url.hostname,
          'User-Agent': 'StackShot/1.0 (local note preview)',
          Accept:
            kind === 'asset' ? 'image/*' : kind === 'preview' ? 'text/html,application/ld+json' : '*/*',
          'Accept-Encoding': 'identity',
        },
      },
      (res) => {
        const status = res.statusCode || 500
        const location = res.headers.location
        const type = res.headers['content-type'] || 'application/octet-stream'
        if (status !== 200) {
          res.destroy()
          resolve({ data: Buffer.alloc(0), type, status, location })
          return
        }
        const chunks: Buffer[] = []
        let size = 0
        res.on('data', (chunk: Buffer) => {
          size += chunk.length
          if (size > limit) {
            res.destroy(new PublicError('Recurso demasiado grande.'))
            return
          }
          chunks.push(chunk)
        })
        res.on('error', reject)
        res.on('end', () => resolve({ data: Buffer.concat(chunks), type, status }))
      },
    )
    req.on('timeout', () => req.destroy(new Error('Tiempo agotado')))
    req.on('error', reject)
    req.end()
  })
  if (response.status >= 300 && response.status < 400 && response.location) {
    const next = new URL(response.location, url).href
    if (kind === 'preview' && noteURL(next).id !== noteURL(raw).id)
      throw new PublicError('La redirección no corresponde a esta nota.')
    return remote(next, kind, signal, redirects + 1)
  }
  return response
}
