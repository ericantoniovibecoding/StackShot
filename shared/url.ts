/** Accept only known Notes paths. Never forward a share token, a fragment or a query. */
export function noteURL(input: string) {
  const invalid =
    'Pega un enlace de nota de Substack, por ejemplo https://substack.com/@usuario/note/c-123456789.'
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    throw new Error(invalid)
  }
  if (
    !['substack.com', 'www.substack.com'].includes(url.hostname) ||
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    input.length > 4096
  )
    throw new Error(invalid)
  const match = /^\/(?:(?:@|profile\/\d{1,20}-)([\w.-]{1,80})\/)?(?:note|notes)\/c-(\d{1,20})\/?$/.exec(
    url.pathname.replace(/^\/%40/i, '/@'),
  )
  if (!match) throw new Error(invalid)
  const [, handle, id] = match
  return {
    url: `https://substack.com/${handle ? '@' + handle + '/' : ''}note/c-${id}`,
    handle: handle || '',
    id,
  }
}
