import { load } from 'cheerio'
import { blankNote, type Note } from './model.js'
import { noteURL } from './url.js'

type RecordData = Record<string, unknown>
function record(data: unknown): RecordData {
  return data && typeof data === 'object' && !Array.isArray(data) ? (data as RecordData) : {}
}
function string(data: unknown) {
  return typeof data === 'string' ? data.trim() : ''
}
function values(data: unknown): unknown[] {
  return Array.isArray(data) ? data : [data]
}
function imageURL(data: unknown) {
  return string(record(data).url) || string(record(data).contentUrl) || string(data)
}
function hasType(entry: RecordData, pattern: RegExp) {
  return values(entry['@type']).some((t) => pattern.test(string(t)))
}
function safeLink(raw: string, base: string) {
  try {
    const u = new URL(raw, base)
    if (/^https?:$/.test(u.protocol) && !u.username && !u.password && u.href.length <= 2048)
      return u.href
  } catch {
    /* invalid links are omitted */
  }
}
function normalTime(value: string) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d.*(Z|[+-]\d\d:?\d\d)$/.test(value)) return null
  const time = new Date(value)
  return Number.isNaN(time.getTime()) ? null : time.toISOString()
}
export interface ImportData {
  note: Note
  portrait: string
  photos: string[]
  quotePortrait: string
  quotePhoto: string
  partial: boolean
}
export function parsePreview(content: string, url: string, embedded = false): ImportData {
  const $ = load(content)
  const source = noteURL(url)
  const meta = (key: string) =>
    string($(`meta[property="${key}"],meta[name="${key}"]`).first().attr('content'))
  const schemas: RecordData[] = []
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      for (const raw of values(JSON.parse($(s).text()))) {
        const obj = record(raw)
        schemas.push(obj, ...values(obj['@graph']).map(record))
      }
    } catch {
      /* ignore malformed optional metadata */
    }
  })
  const post =
    schemas.find((s) => hasType(s, /SocialMediaPosting|DiscussionForumPosting|Comment|BlogPosting/)) ||
    {}
  const author = record(values(post.author)[0])
  const root = $('article,[itemtype*="Posting"],.substack-note-embed,.substack-post-embed').first()
  const box = root.length ? root : $('body')
  const profile = box
    .find('a[href*="/@"]')
    .filter((_, el) =>
      /^https?:\/\/(?:www\.)?substack\.com\/@[\w.-]+\/?$/.test(
        safeLink($(el).attr('href') || '', source.url) || '',
      ),
    )
    .first()
  const signature = box.find('a[data-comment-link]').first().prev('p')
  const signed = signature
    .text()
    .trim()
    .match(/^[-–—]\s+(.+)$/)
  if (signed) signature.remove()
  const avatar = box
    .find('img[alt*="avatar" i],img[class*="avatar" i],[class*="avatar" i] img,[itemprop=author] img')
    .first()
  const note: Note = { ...blankNote, origin: 'import', url: source.url }
  const title = (meta('og:title') || $('title').first().text())
    .replace(/\s*(?:\||·|[-–])\s*Substack.*$/i, '')
    .replace(/\s+on Substack:?.*$/i, '')
  const titled = /^(.+?)\s*\(@([\w.-]+)\)\s*:\s*["“]([\s\S]+?)["”]$/.exec(title)
  const titleName =
    titled?.[1] ||
    /^(?:Note by |Nota de )(.+)$/i.exec(title)?.[1] ||
    (/ on Substack/i.test(meta('og:title')) ? title : '')
  note.name = (
    string(author.name) ||
    string(post.author) ||
    signed?.[1] ||
    titleName ||
    meta('author') ||
    box
      .find('[itemprop="author"] [itemprop="name"],[data-author-name],.author-name')
      .first()
      .text()
      .trim() ||
    profile
      .text()
      .trim()
      .replace(/^@[\w.-]+$/, '')
  ).slice(0, 200)
  note.handle = (
    string(author.alternateName) ||
    titled?.[2] ||
    source.handle ||
    profile.attr('href')?.match(/@([\w.-]+)/)?.[1] ||
    ''
  )
    .replace(/^@/, '')
    .slice(0, 100)
  const body = box
    .find(
      '[itemprop="articleBody"],[itemprop="text"],[data-note-body],.note-body,.note-content,.body.markup,.post-content,.note-text',
    )
    .first()
  const bodyCopy = (body.length ? body : box).clone()
  bodyCopy.find('blockquote,[data-quoted-note],script,style,footer,button,nav,header').remove()
  bodyCopy.find('br').replaceWith('\n')
  bodyCopy.find('p,li').each((_, p) => {
    $(p).append('\n')
  })
  const structured = string(post.articleBody) || string(post.text)
  const paragraphs = embedded ? bodyCopy.find('p').text().trim() : ''
  const full = structured || (body.length ? bodyCopy.text().trim() : paragraphs)
  const description = meta('og:description') || meta('twitter:description') || string(post.description)
  note.text = full || description || titled?.[3] || ''
  if (
    /^Substack is |^Discover and discuss|^A place for independent|^Read more on Substack/i.test(
      note.text,
    )
  )
    note.text = ''
  note.time = normalTime(
    string(post.datePublished) ||
      meta('article:published_time') ||
      box.find('time[datetime]').first().attr('datetime') ||
      '',
  )
  const links = new Set<string>()
  const addLink = (raw: string) => {
    const href = raw && safeLink(raw, url)
    if (href && href !== source.url) links.add(href)
  }
  bodyCopy.find('a[href]').each((_, el) => {
    if (body.length || $(el).closest('p').length) addLink($(el).attr('href') || '')
  })
  for (const link of note.text.match(/https?:\/\/[^\s<>]+/g) || [])
    addLink(link.replace(/[),.!?:;]+$/, ''))
  note.links = [...links].slice(0, 80)
  const number = (v: unknown) =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
      ? v
      : typeof v === 'string' && /^\d{1,12}$/.test(v)
        ? Number(v)
        : null
  note.comments = number(post.commentCount)
  for (const raw of values(post.interactionStatistic)) {
    const stat = record(raw)
    const kind = string(stat.interactionType) || string(record(stat.interactionType)['@type'])
    const n = number(stat.userInteractionCount)
    if (/LikeAction/.test(kind)) note.likes = n
    if (/CommentAction|ReplyAction/.test(kind)) note.comments = n
    if (/RepostAction|RestackAction/.test(kind)) note.restacks = n
  }
  for (const key of ['likes', 'comments', 'restacks'] as const) {
    const item = box
      .find(`[data-${key}],[data-count][aria-label*="${key}" i],[aria-label*="${key}" i]`)
      .first()
    note[key] ??= number(
      item.attr('data-' + key) ||
        item.attr('data-count') ||
        item.text().trim() ||
        item.attr('aria-label')?.match(/^(\d+) /)?.[1],
    )
  }
  const portrait = imageURL(author.image) || avatar.attr('src') || profile.find('img').attr('src') || ''
  const photos = new Set(values(post.image).map(imageURL).filter(Boolean))
  box
    .find(
      '[itemprop=image] img,img[itemprop=image],figure img,.attachment img,[data-note-body] img,.note-body img,.note-content img, .post-content img',
    )
    .each((_, el) => {
      const img = $(el).attr('src')
      if (img && img !== portrait && !$(el).closest('blockquote').length) photos.add(img)
    })
  // Read only explicitly labelled counts, never infer them from position.
  const summary = box.clone()
  summary.find('blockquote,p,script,style,[data-quoted-note]').remove()
  summary.find('span,a,button').each((_, e) => {
    const m = /^(\d{1,12})\s+(likes?|me gusta|replies|respuestas?|restacks?)$/i.exec($(e).text().trim())
    if (!m) return
    const key = /^restack/i.test(m[2]) ? 'restacks' : /^repl|^respu/i.test(m[2]) ? 'comments' : 'likes'
    note[key] ??= Number(m[1])
  })
  const quote = record(post.sharedContent || post.citation)
  const quoted = box.find('blockquote,[data-quoted-note]').first()
  const quoteText = string(quote.text) || string(quote.articleBody) || quoted.find('p').text().trim()
  if (quoteText) {
    const qa = record(quote.author)
    note.quote = {
      name: string(qa.name) || quoted.find('cite,[itemprop=author]').first().text().trim(),
      handle: string(qa.alternateName).replace(/^@/, ''),
      text: quoteText,
    }
    try {
      note.quote.url = noteURL(
        string(quote.url) || quoted.find('a[href*="/note/"]').attr('href') || '',
      ).url
    } catch {
      /* optional */
    }
  }
  return {
    note,
    portrait,
    photos: [...photos].filter((p) => p !== portrait).slice(0, 10),
    quotePortrait: imageURL(record(quote.author).image),
    quotePhoto: imageURL(quote.image) || quoted.find('img').attr('src') || '',
    partial: !full || /(…|\.{3})$/.test(note.text),
  }
}
export function readEmbed(content: string) {
  const $ = load(content)
  const candidates = [
    ...$('a[data-comment-link]').toArray(),
    ...$('[data-note-link],[data-post-link],a[href],iframe[src]').toArray(),
  ]
  for (const element of candidates) {
    const el = $(element)
    const link =
      el.attr('data-note-link') || el.attr('data-post-link') || el.attr('href') || el.attr('src') || ''
    try {
      return noteURL(link.replace('/embed/note/', '/note/')).url
    } catch {
      /* try the next link */
    }
  }
  throw new Error('El código de inserción no incluye un enlace de nota válido.')
}
