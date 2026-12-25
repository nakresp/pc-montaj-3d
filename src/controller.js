import { MathUtils } from 'three'
import { coolers, isMounted, parts, rearPorts } from './data/parts.js'
import { views } from './data/views.js'
import { AssemblyEngine } from './logic/assemblyEngine.js'
import { Exploration } from './logic/exploration.js'
import { transition } from './logic/motion.js'
import { assemblyScene } from './scene/assembly.js'
import { cameraRig } from './scene/camera.js'
import { explodedView } from './scene/explode.js'
import { enablePicking } from './scene/picking.js'

const busy = { ok: false, message: 'Parçanın yerine oturmasını bekle.' }

export function createController(computer, camera, canvas, reduced) {
  const { pc, door } = computer
  const engine = new AssemblyEngine()
  const exploration = new Exploration()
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

  function setCooler(type) {
    if (!Object.hasOwn(coolers, type)) throw new RangeError('Bilinmeyen soğutma tipi.')
    if (pending) return busy
    if (type !== exploration.state.coolerType) {
      assembly.setCooler(type)
      exploration.setCooler(type)
      changed = true
      notify()
    }
    return { ok: true }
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
    assembly.sync(engine.state.installed, engine.mode)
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
    const onShelf = mode !== 'explore' && id && !isMounted(id, installed)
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
    if (engine.mode !== 'explore' && id && !isMounted(id, engine.state.installed) && hit) {
      return report({ ok: false, message: 'Bu yuva seçtiğin parçaya uygun değil.' })
    }
    selectPart(hit)
  }

  function pickId(id) {
    const owner = parts[id]?.detailOf
    if (!owner) return id
    if (Object.hasOwn(rearPorts, id)) return view === 'rear' ? id : owner
    return engine.mode === 'explore' ? id : owner
  }

  const updatePicking = enablePicking(canvas, camera, computer, exploration, onPick, pickId)
  assembly.sync(engine.state.installed, engine.mode)

  function update(delta) {
    if (swing && !swing(delta)) swing = null
    const moving = engine.mode === 'explore' && spread(delta, exploration.state.exploded, rig)
    const assembling = assembly.update(delta, moving)
    if (pending && !assembly.inserting) {
      const { id, resolve } = pending
      pending = null
      const result = engine.install(id, exploration.state.coolerType)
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
    selectPart, install, runPost, powerOff, setCamera, setExploded, setCooler,
    toggleDoor() {
      if (!exploration.state.exploded && !pending) setDoor(!open)
    },
  }
  return { api, resize: rig.resize, update, updatePicking }
}
