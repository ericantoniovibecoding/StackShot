import { openDB, type DBSchema } from 'idb'
import type { Project, Style } from '../../shared/model'

export interface Entry {
  id: string
  title: string
  stamp: number
  favorite: boolean
  style: Style
  project?: Project
}
interface Archive extends DBSchema {
  captures: { key: string; value: Entry }
  templates: { key: string; value: Entry }
  draft: { key: string; value: Project }
}
export type Collection = 'captures' | 'templates'
function connection() {
  return openDB<Archive>('stackshot', 1, {
    upgrade(db) {
      db.createObjectStore('captures', { keyPath: 'id' })
      db.createObjectStore('templates', { keyPath: 'id' })
      db.createObjectStore('draft')
    },
  })
}
let pending: ReturnType<typeof connection> | undefined
function db() {
  return (pending ??= connection())
}
export const archive = {
  async read() {
    return (await db()).get('draft', 'current')
  },
  async save(p: Project) {
    await (await db()).put('draft', p, 'current')
  },
  async put(collection: Collection, item: Entry) {
    await (await db()).put(collection, item)
  },
  async add(title: string, style: Style, project?: Project, favorite = false) {
    await archive.put(project ? 'captures' : 'templates', {
      title,
      style,
      project,
      id: crypto.randomUUID(),
      stamp: Date.now(),
      favorite,
    })
  },
  async list(collection: Collection) {
    return (await (await db()).getAll(collection)).sort(
      (a, b) => Number(b.favorite) - Number(a.favorite) || b.stamp - a.stamp,
    )
  },
  async remove(collection: Collection, id: string) {
    await (await db()).delete(collection, id)
  },
  async clear() {
    const tx = (await db()).transaction(['captures', 'templates', 'draft'], 'readwrite')
    await Promise.all([
      tx.objectStore('captures').clear(),
      tx.objectStore('templates').clear(),
      tx.objectStore('draft').clear(),
      tx.done,
    ])
  },
}
