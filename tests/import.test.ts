import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parsePreview, readEmbed } from '../shared/preview.js'

const url = 'https://substack.com/@autor/note/c-42'
test('datos estructurados y HTML, sin rellenar estadísticas ausentes', () => {
  const data = parsePreview(
    `<meta property="og:description" content="Resumen…"/>
 <script type="application/ld+json">{"@type":"SocialMediaPosting","author":{"name":"Autor","image":"https://substackcdn.com/avatar.jpg"},"datePublished":"2025-01-03T19:50:00-03:00","articleBody":"Una nota completa 💡 https://example.com/","image":["https://substackcdn.com/imagen.jpg"],"interactionStatistic":{"interactionType":"https://schema.org/LikeAction","userInteractionCount":0},"sharedContent":{"author":{"name":"Otra persona"},"text":"Cita"}}</script>`,
    url,
  )
  assert.equal(data.note.name, 'Autor')
  assert.equal(data.note.handle, 'autor')
  assert.equal(data.note.likes, 0)
  assert.equal(data.note.restacks, null)
  assert.equal(data.note.comments, null)
  assert.equal(data.note.time, '2025-01-03T22:50:00.000Z')
  assert.equal(data.note.text, 'Una nota completa 💡 https://example.com/')
  assert.equal(data.note.quote?.text, 'Cita')
  assert.deepEqual(data.note.links, ['https://example.com/'])
  assert.equal(data.photos.length, 1)
  assert.equal(data.partial, false)
})
test('el cuerpo de la nota conserva líneas y excluye botones, scripts y citas', () => {
  const html = `<article><div data-note-body><p>Comienzo</p><p>Dos<br/>líneas <a href="https://example.org/a">aquí</a><script>alert()</script></p></div><blockquote><cite>El autor</cite><p>Otra nota</p></blockquote><button>Ignorar</button><a>7 Replies</a><span>3 Restacks</span></article>`
  const { note } = parsePreview(html, url)
  assert.equal(note.text, 'Comienzo\nDos\nlíneas aquí')
  assert.equal(note.quote?.name, 'El autor')
  assert.deepEqual(note.links, ['https://example.org/a'])
  assert.equal(note.comments, 7)
  assert.equal(note.restacks, 3)
  assert.equal(note.likes, null)
})
test('la vista previa truncada queda señalada y no se toma la imagen social como adjunto', () => {
  const data = parsePreview(
    '<meta property="og:title" content="Persona (@autor): &quot;Texto de ejemplo&quot;"/><meta property="og:description" content="Texto…"/><meta property="og:image" content="https://substackcdn.com/tarjeta.jpg"/>',
    url,
  )
  assert.equal(data.note.name, 'Persona')
  assert.equal(data.partial, true)
  assert.equal(data.photos.length, 0)
})
test('el código de inserción se interpreta sin ejecutar su JavaScript', () => {
  const html = `<div class="substack-post-embed"><p>Nota con énfasis</p><a data-post-link="${url}?utm=x">Ver</a></div><script src="https://example.org/no.js"></script>`
  assert.equal(readEmbed(html), url)
  assert.equal(parsePreview(html, url, true).note.text, 'Nota con énfasis')
  assert.throws(() => readEmbed('<a href="http://localhost/">Enlace</a>'))
})
