import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  blankNote,
  defaults,
  layout,
  checkSize,
  styleSchema,
  noteSchema,
  sizes,
  toScene,
  type Style,
} from '../shared/model.js'
import { noteURL } from '../shared/url.js'
import { allowed, isPublic } from '../server/security/remote.js'
import { backgrounds } from '../src/designs/backgrounds.js'

test('normaliza enlaces móviles sin propagar tokens o fragmentos', () => {
  assert.deepEqual(
    noteURL(' https://www.substack.com/@alguien/notes/c-105/?utm_medium=ios&token=secret#reply '),
    { url: 'https://substack.com/@alguien/note/c-105', handle: 'alguien', id: '105' },
  )
  assert.equal(noteURL('https://substack.com/note/c-23').id, '23')
  assert.equal(noteURL('https://substack.com/profile/1234-alguien/note/c-23').handle, 'alguien')
})
test('solo acepta rutas de notas válidas y recursos de los hosts previstos', () => {
  for (const bad of [
    'file:///tmp/x',
    'http://substack.com/note/c-1',
    'https://substack.com.ejemplo.org/note/c-10',
    'https://substack.com@localhost/note/c-10',
    'https://nombre@substack.com/note/c-1',
    'https://substack.com:9443/note/c-1',
    'https://substack.com/notas/c-1',
    'https://substack.com/note/c-1/extra',
    'https://substack.com/@foo%2Fbar/note/c-1',
    'https://localhost/',
    'https://[::1]/note/c-1',
  ])
    assert.throws(() => noteURL(bad))
  for (const bad of [
    'http://substackcdn.com/a',
    'https://substackcdn.com.ejemplo.com/a',
    'https://127.0.0.1/note/c-1',
    'https://ejemplo.com/image.png',
    'https://substack.com/settings',
  ])
    assert.throws(() => allowed(bad, 'asset'))
  assert.equal(allowed('https://substackcdn.com/image.jpg', 'asset').hostname, 'substackcdn.com')
})
test('rechaza redes privadas y reservadas', () => {
  for (const addr of [
    '::1',
    '::ffff:127.0.0.1',
    '169.254.169.254',
    '10.1.1.1',
    '127.0.1.1',
    '172.31.0.1',
    '192.168.3.4',
    '192.0.2.1',
    '0.0.0.0',
    '224.1.1.1',
    '100.64.10.11',
  ])
    assert.equal(isPublic(addr), false)
  assert.ok(isPublic('8.8.8.8'))
})
test('ninguna proporción recorta la tarjeta con una nota larga', () => {
  for (const ratio of Object.keys(sizes) as Style['ratio'][]) {
    for (const height of [89, 701, 3400, 7666]) {
      for (const margin of [0, 104, 360]) {
        const { w, h, x, y, factor } = layout(
          { ...defaults, ratio, margin, scale: 125, posX: 'right', posY: 'bottom' },
          height,
        )
        assert.ok(
          x >= -0.001 &&
            y >= -0.001 &&
            x + factor * defaults.width <= w + 0.001 &&
            y + factor * height <= h + 0.001,
        )
        if (ratio === 'auto') assert.equal(h, Math.ceil(height * 1.25 + margin * 2))
      }
    }
  }
})
test('admite 20 fondos y valida todo el JSON de diseño', () => {
  assert.equal(backgrounds.length, 20)
  assert.deepEqual(styleSchema.parse(defaults), defaults)
  for (const patch of [
    { preset: 20 },
    { margin: -3 },
    { color: 'url(http://example.com)' },
    { photo: 'http://localhost' },
    { resolution: 5 },
  ]) {
    assert.equal(styleSchema.safeParse({ ...defaults, ...patch }).success, false)
  }
  assert.throws(() => checkSize(1080, 18000, 1))
  assert.throws(() => checkSize(8000, 8000, 2))
  checkSize(1080, 1920, 4)
})
test('señala cambios de contenido y permite restaurar el original', () => {
  const original = noteSchema.parse({ ...blankNote, origin: 'import', text: '¿Qué tal? 💡' })
  const p = { note: original, original, style: defaults }
  assert.equal(toScene(p).edited, false)
  assert.equal(toScene({ ...p, note: { ...original, text: 'Nueva versión' } }).edited, true)
  assert.equal(toScene({ ...p, style: { ...defaults, mode: 'substack' } }).edited, false)
})
