import { chromium, type Browser } from 'playwright'
import { PublicError } from '../security/remote.js'
let running: Promise<Browser> | undefined
export async function browser() {
  if (!running) {
    running = chromium
      .launch({ executablePath: process.env.STACKSHOT_CHROMIUM || undefined, headless: true })
      .then((b) => {
        b.once('disconnected', () => {
          running = undefined
        })
        return b
      })
      .catch((e) => {
        running = undefined
        console.error('Chromium:', e.message.split('\n')[0])
        throw new PublicError(
          'Chromium no está disponible. Ejecuta npm run setup o usa la exportación rápida.',
        )
      })
  }
  return running
}
export async function closeBrowser() {
  if (running) await (await running).close()
}
