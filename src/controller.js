import { MathUtils } from 'three'
import { createSoundEngine } from './audio/soundEngine.js'
import { coolers, frontPorts, isMounted, parts, rearPorts } from './data/parts.js'
import { views } from './data/views.js'
import { AssemblyEngine } from './logic/assemblyEngine.js'
import { Exploration } from './logic/exploration.js'
import { transition } from './logic/motion.js'
import { assemblyScene } from './scene/assembly.js'
import { cameraRig } from './scene/camera.js'
import { explodedView } from './scene/explode.js'
import { enablePicking } from './scene/picking.js'

const busy = { ok: false, message: 'Parçanın yerine oturmasını bekle.' }
const switching = { ok: false, message: 'Güç işleminin tamamlanmasını bekle.' }
const shutdownQuestion = 'Sistem şu an çalışıyor. Bilgisayarı kapatmak istiyor musun?'

export function createController(computer, camera, canvas, reduced) {
  const { pc, door } = computer
  const engine = new AssemblyEngine()
  const sound = createSoundEngine(canvas.ownerDocument)
  const exploration = new Exploration()
  const spread = explodedView(pc, reduced)
  const assembly = assemblyScene(computer, reduced)
  const listeners = new Set()
  let view = 'general'
  let focusedId = null
  let open = false
  let swing
  let pending = null
  let shutdownPrompt = null
  let powerTransition = null
  let feedback = null
  let changed = true

  function state() {
    const snapshot = engine.state
    return {
      ...snapshot, ...exploration.state, camera: view, focusedId, doorOpen: open,
      phase: powerTransition?.phase ?? snapshot.phase, shutdownPrompt,
      installing: pending?.id ?? null, feedback, muted: sound.isMuted(),
    }
  }

  function notify() {
    const snapshot = state()
    for (const listener of listeners) listener(snapshot)
  }

  function report(result) {
    if (result?.ok === false && !result.status && !result.noPower) sound.effect('warning')
    feedback = result
    notify()
    return result
  }

  const rig = cameraRig(camera, canvas, reduced, (id, focused = null) => {
    view = id
    focusedId = focused
    notify()
  }, pc)
  exploration.addEventListener('hoverchange', notify)

  function setMuted(value) {
    const muted = sound.setMuted(value)
    notify()
    return muted
  }

  function setCamera(id) {
    if (!Object.hasOwn(views, id)) throw new RangeError('Bilinmeyen kamera açısı.')
    rig.select(id)
  }

  function focusPart(id, instance) {
    if (pending || !Object.hasOwn(parts, id)) return false
    const object = instance ?? pc.getObjectByName(id)
    if (!object) return false
    for (let item = object; item; item = item.parent) if (!item.visible) return false
    return rig.focus(id, object)
  }

  function setCooler(type) {
    if (!Object.hasOwn(coolers, type)) throw new RangeError('Bilinmeyen soğutma tipi.')
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return busy
    if (type !== exploration.state.coolerType) {
      sound.effect('click')
      assembly.setCooler(type)
      exploration.setCooler(type)
      changed = true
      notify()
    }
    return { ok: true }
  }

  function setDoor(value) {
    if (open === value) return
    sound.effect('slide')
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
    if (exploration.state.exploded !== Boolean(value)) sound.effect('slide')
    exploration.setExploded(Boolean(value))
    assembly.target(null, false, !value && exploration.state.selectedId === 'psu')
    notify()
    return true
  }

  function sync() {
    sound.stop()
    // Mod değişikliği veya sıfırlama, devam eden işlemi eski oturuma yazmaz.
    if (pending) pending.resolve({ ok: false, message: 'Montaj iptal edildi.' })
    pending = null
    shutdownPrompt = null
    powerTransition = null
    feedback = null
    exploration.select(null)
    exploration.hover(null)
    exploration.setExploded(false)
    spread(0, false, rig, true)
    assembly.sync(engine.state)
    changed = true
    setDoor(engine.mode !== 'explore')
    setCamera('general')
  }

  function focus(id) {
    const preset = id === 'sata_hdd' ? 'general' : id === 'gpu' || id === 'psu' ? id : 'board'
    if (view !== preset) setCamera(preset)
  }

  function selectPart(id) {
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return busy
    if (id != null && !Object.hasOwn(parts, id)) return report({ ok: false, message: 'Geçersiz parça.' })
    const { mode, installed } = engine.state
    if (mode !== 'explore' && Object.hasOwn(frontPorts, id)) {
      return report({ ok: false, message: 'Ön panel portlarını Keşif modunda inceleyebilirsin.' })
    }
    const onShelf = mode !== 'explore' && id && !isMounted(id, installed)
    const check = onShelf ? engine.canInstall(id) : { ok: true }
    if (check.ok && id !== exploration.state.selectedId) sound.effect('click')
    if (id === 'thermal_paste' || exploration.state.selectedId === 'thermal_paste') changed = true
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
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return busy
    const check = engine.canInstall(id)
    if (!check.ok) return report(check)
    return new Promise(resolve => {
      pending = { id, resolve }
      feedback = null
      engine.powerOff()
      sound.stop()
      exploration.select(null)
      setDoor(true)
      focus(id)
      assembly.insert(id)
      notify()
    })
  }

  function uninstall(id = exploration.state.selectedId) {
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return busy
    const result = engine.uninstall(id)
    if (result.ok) {
      sound.stop()
      sound.effect('click')
      exploration.select(null)
      exploration.hover(null)
      assembly.sync(engine.state)
      changed = true
      if (focusedId) setCamera('general')
    }
    return report(result)
  }

  function powerOff() {
    if (powerTransition) return switching
    const running = engine.state.phase === 'running'
    sound.stop(running && !reduced.matches ? 0.85 : 0.1)
    shutdownPrompt = null
    engine.powerOff()
    if (running && !reduced.matches) {
      powerTransition = {
        phase: 'shuttingDown',
        advance: transition(0.9, t => assembly.setPowerLevel(1 - t)),
      }
    } else {
      assembly.power(false)
    }
    feedback = null
    notify()
    return { ok: true }
  }

  function changeSupply(action) {
    if (pending) return busy
    const result = engine[action]()
    if (!result.ok) return report(result)
    const snapshot = engine.state
    if (!snapshot.ac_power_cable || !snapshot.psuSwitchOn) {
      // Şebeke kesilirse bekleyen Reset veya kapanış sistemi tekrar çalıştıramaz.
      powerTransition = null
      shutdownPrompt = null
      sound.stop()
      assembly.power(false)
    }
    assembly.syncSupply(snapshot)
    sound.effect(action === 'connectPowerCable' ? 'snap' : 'click')
    changed = true
    return report(result)
  }

  function runPost() {
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return report(busy)
    const { selectedId } = exploration.state
    if (selectedId && engine.mode !== 'explore' && !isMounted(selectedId, engine.state.installed)) {
      exploration.select(null)
      assembly.target(null)
      changed = true
    }
    const result = engine.runPost()
    sound.post(result, engine.state.installed)
    assembly.power(result.ok, result.hasStorage)
    if (result.ok && !exploration.state.exploded && view !== 'front') setCamera('general')
    return report(result)
  }

  function triggerPower() {
    if (powerTransition) return switching
    if (engine.state.phase !== 'running') return runPost()
    sound.effect('click')
    shutdownPrompt = shutdownQuestion
    notify()
    return { ok: true, requiresConfirmation: true, message: shutdownQuestion }
  }

  function confirmShutdown(approved = true) {
    if (!shutdownPrompt) return { ok: false, message: 'Bekleyen kapatma isteği yok.' }
    shutdownPrompt = null
    if (approved) return powerOff()
    notify()
    return { ok: true, cancelled: true }
  }

  function triggerReset() {
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return busy
    if (engine.state.phase !== 'running') {
      return report({ ok: false, message: 'Sistem kapalıyken Reset düğmesi çalışmaz.' })
    }
    engine.powerOff()
    sound.stop(0.12)
    assembly.power(false)
    powerTransition = { phase: 'resetting', advance: transition(0.45, () => {}) }
    return report({ ok: true, message: 'Sistem yeniden başlatılıyor…' })
  }

  function onPick(hit) {
    if (hit === 'power-button') return triggerPower()
    if (hit === 'reset-button') return triggerReset()
    if (hit === 'psu-switch') return changeSupply('togglePsuSwitch')
    if (hit === 'psu-inlet') return changeSupply(engine.state.ac_power_cable ? 'disconnectPowerCable' : 'connectPowerCable')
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
    if (owner === 'chassis') return engine.mode === 'explore' ? id : null
    if (Object.hasOwn(rearPorts, id)) return engine.mode === 'explore' || view === 'rear' || Object.hasOwn(rearPorts, focusedId) ? id : owner
    return engine.mode === 'explore' ? id : owner
  }

  const updatePicking = enablePicking(canvas, camera, computer, exploration, onPick, pickId, (id, instance) => {
    if (engine.mode === 'explore') focusPart(id, instance)
  })
  assembly.sync(engine.state)

  function update(delta) {
    const doorMoving = Boolean(swing)
    if (powerTransition && !powerTransition.advance(delta)) {
      const restart = powerTransition.phase === 'resetting'
      powerTransition = null
      if (restart) runPost()
      else {
        assembly.power(false)
        notify()
      }
    }
    if (swing && !swing(delta)) swing = null
    const moving = engine.mode === 'explore' && spread(delta, exploration.state.exploded, rig)
    const assembling = assembly.update(delta, moving)
    if (pending && !assembly.inserting) {
      const { id, resolve } = pending
      pending = null
      const result = engine.install(id, exploration.state.coolerType)
      if (result.ok) {
        computer.syncCables(engine.state.installed)
        sound.effect(id === 'thermal_paste' ? 'paste' : 'snap')
      }
      assembly.target(null)
      resolve(result)
      report(result)
    }
    const shadowDirty = moving || assembling || changed
    changed = false
    const cameraMoved = rig.update(delta, shadowDirty || doorMoving)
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
    selectPart, install, uninstall, runPost, powerOff, triggerPower, confirmShutdown, triggerReset,
    togglePsuSwitch: () => changeSupply('togglePsuSwitch'),
    connectPowerCable: () => changeSupply('connectPowerCable'),
    disconnectPowerCable: () => changeSupply('disconnectPowerCable'),
    isPowerCableConnected: () => engine.state.ac_power_cable,
    isPsuSwitchOn: () => engine.state.psuSwitchOn,
    setCamera, setExploded, setCooler,
    zoomIn() { rig.zoom(1.3) },
    zoomOut() { rig.zoom(1 / 1.3) },
    focusPart: id => focusPart(id),
    resetCamera() { setCamera('general') },
    setMuted, isMuted: sound.isMuted,
    toggleMute() { return setMuted(!sound.isMuted()) },
    toggleDoor() {
      if (!exploration.state.exploded && !pending) setDoor(!open)
    },
  }
  return { api, resize: rig.resize, update, updatePicking }
}
