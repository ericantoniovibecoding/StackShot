/* global AbortSignal, process, fetch, console */
import { spawn } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

const origin = 'http://127.0.0.1:4317'
const options = () => ({ signal: AbortSignal.timeout(1400), redirect: 'error' })
async function healthy() {
  try {
    const result = await fetch(origin + '/api/health', options())
    if (!result.ok || (await result.json()).app !== 'StackShot') return false
    const page = await fetch(origin, options())
    return page.ok && (await page.text()).includes('StackShot')
  } catch {
    return false
  }
}
function open() {
  if (process.platform === 'win32')
    spawn('rundll32.exe', ['url.dll,FileProtocolHandler', origin], {
      detached: true,
      stdio: 'ignore',
    }).unref()
  console.log('StackShot disponible en ' + origin)
}
async function start() {
  if (await healthy()) {
    open()
    return
  }
  if (!existsSync('dist-server/server/index.js') || !existsSync('dist/index.html'))
    throw Error('Ejecuta instalar.bat antes de iniciar.')
  const server = spawn(process.execPath, ['dist-server/server/index.js'], { stdio: 'inherit' })
  const closed = new Promise((resolve) => server.once('exit', (code) => resolve(code ?? 1)))
  for (let i = 0; i < 45; i++) {
    if (server.exitCode !== null || server.signalCode)
      throw Error('No se pudo iniciar StackShot. Revisa los mensajes anteriores.')
    if (await healthy()) {
      open()
      process.exitCode = await closed
      return
    }
    await delay(350)
  }
  server.kill()
  throw Error('Se agoto el tiempo de inicio.')
}
async function stop() {
  if (!(await healthy())) {
    console.log('StackShot no esta en ejecucion.')
    return
  }
  if (!existsSync('.stackshot/instance')) throw Error('Esta instancia pertenece a otra carpeta.')
  const token = readFileSync('.stackshot/instance', 'utf8')
  const r = await fetch(origin + '/api/stop', {
    ...options(),
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/json', 'X-StackShot': '1', 'X-Local-Token': token },
    body: '{}',
  })
  if (!r.ok) throw Error('No se puede detener una instancia de otra instalacion.')
  console.log('StackShot detenido.')
}
try {
  if (process.argv[2] === 'stop') await stop()
  else if (process.argv[2] === 'start') await start()
  else {
    const [major, minor] = process.versions.node.split('.').map(Number)
    if (!(major >= 24 || (major === 22 && minor >= 13)))
      throw Error('Instala Node.js 22.13 o una version LTS posterior compatible (24 o superior).')
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
