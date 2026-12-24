import { MathUtils } from 'three'
import { parts } from './data/parts.js'
import { views } from './data/views.js'
import { AssemblyEngine } from './logic/assemblyEngine.js'
import { exploration } from './logic/exploration.js'
import { transition } from './logic/motion.js'
import { assemblyScene } from './scene/assembly.js'
import { cameraRig } from './scene/camera.js'
import { explodedView } from './scene/explode.js'
import { enablePicking } from './scene/picking.js'

const busy = { ok: false, message: 'Parçanın yerine oturmasını bekle.' }

export function createController(computer, camera, canvas, reduced) {
  const { pc, door, components } = computer
  const engine = new AssemblyEngine()
  const spread = explodedView(pc, reduced)
  const assembly = assemblyScene(computer, reduced)
  const listeners = new Set()
  let view = 'general'
  let open = false
  let swing
  let pending = null
  let feedback = null
  let changed = true

  function state() {
    return {
      ...engine.state, ...exploration.state, camera: view, doorOpen: open,
      installing: pending?.id ?? null, feedback,
    }
  }

  function notify() {
    const snapshot = state()
    for (const listener of listeners) listener(snapshot)
  }

  function report(result) {
    feedback = result
    notify()
    return result
  }

  const rig = cameraRig(camera, canvas, reduced, id => {
    view = id
    notify()
  })
  exploration.addEventListener('hoverchange', notify)

  function setCamera(id) {
    if (!Object.hasOwn(views, id)) throw new RangeError('Bilinmeyen kamera açısı.')
    rig.select(id)
  }

  function setDoor(value) {
    if (open === value) return
    open = value
    const from = door.rotation.y
    const to = open ? MathUtils.degToRad(-112) : 0
    swing = transition(reduced.matches ? 0 : 0.75, t => {
      door.rotation.y = MathUtils.lerp(from, to, t)
    })
    notify()
  }

  function setExploded(value) {
    if (engine.mode !== 'explore') return false
    exploration.setExploded(Boolean(value))
    assembly.target(null, false, !value && exploration.state.selectedId === 'psu')
    notify()
    return true
  }

  function sync() {
    // Mod değişikliği veya sıfırlama, devam eden işlemi eski oturuma yazmaz.
    if (pending) pending.resolve({ ok: false, message: 'Montaj iptal edildi.' })
    pending = null
    feedback = null
    exploration.select(null)
    exploration.hover(null)
    exploration.setExploded(false)
    spread(0, false, rig, true)
    assembly.sync(engine.state.installed)
    changed = true
    setDoor(engine.mode !== 'explore')
    setCamera('general')
  }

  function focus(id) {
    const preset = id === 'gpu' || id === 'psu' ? id : 'board'
    if (view !== preset) setCamera(preset)
  }

  function selectPart(id) {
    if (pending) return busy
    if (id != null && !Object.hasOwn(parts, id)) return report({ ok: false, message: 'Geçersiz parça.' })
    const { mode, installed } = engine.state
    const onShelf = id && !installed.includes(id)
    const check = onShelf ? engine.canInstall(id) : { ok: true }
    exploration.select(check.ok ? id : null)
    const target = onShelf && check.ok ? id : null
    assembly.target(target, mode === 'guided', id === 'psu' && !exploration.state.exploded)
    if (target) {
      setDoor(true)
      if (mode === 'guided') focus(target)
    }
    return report(check)
  }

  // Promise tam yerleşmede sonuçlanır. Bekleyen parçalar POST'a dahil edilmez.
  async function install(id = exploration.state.selectedId) {
    if (pending) return busy
    const check = engine.canInstall(id)
    if (!check.ok) return report(check)
    return new Promise(resolve => {
      pending = { id, resolve }
      feedback = null
      engine.powerOff()
      exploration.select(null)
      setDoor(true)
      focus(id)
      assembly.insert(id)
      notify()
    })
  }

  function powerOff() {
    engine.powerOff()
    assembly.power(false)
    feedback = null
    notify()
  }

  function runPost() {
    if (pending) return report(busy)
    const result = engine.runPost()
    assembly.power(result.ok)
    if (result.ok && !exploration.state.exploded) setCamera('general')
    return report(result)
  }

  function onPick(hit) {
    if (hit === 'power-button') return runPost()
    if (pending) return
    if (hit === 'slot') return install()
    const id = exploration.state.selectedId
    if (id && !engine.state.installed.includes(id) && hit) {
      return report({ ok: false, message: 'Bu yuva seçtiğin parçaya uygun değil.' })
    }
    selectPart(hit)
  }

  const updatePicking = enablePicking(canvas, camera, pc, components, onPick)
  assembly.sync(engine.state.installed)

  function update(delta) {
    if (swing && !swing(delta)) swing = null
    const moving = engine.mode === 'explore' && spread(delta, exploration.state.exploded, rig)
    const assembling = assembly.update(delta, moving)
    if (pending && !assembly.inserting) {
      const { id, resolve } = pending
      pending = null
      const result = engine.install(id)
      assembly.target(null)
      resolve(result)
      report(result)
    }
    const shadowDirty = moving || assembling || changed
    changed = false
    const cameraMoved = rig.update(delta)
    return { shadowDirty, pickingDirty: shadowDirty || cameraMoved || Boolean(swing) }
  }

  const api = {
    get state() { return state() },
    subscribe(listener) {
      listeners.add(listener)
      listener(state())
      return () => listeners.delete(listener)
    },
    setMode(mode) { engine.setMode(mode); sync() },
    reset(options) { engine.reset(options); sync() },
    canInstall: id => engine.canInstall(id),
    selectPart, install, runPost, powerOff, setCamera, setExploded,
    toggleDoor() {
      if (!exploration.state.exploded && !pending) setDoor(!open)
    },
  }
  return { api, resize: rig.resize, update, updatePicking }
}
