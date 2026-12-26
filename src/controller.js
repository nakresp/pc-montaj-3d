import { MathUtils } from 'three'
import { createSoundEngine } from './audio/soundEngine.js'
import { coolers, frontPorts, isMounted, parts, peripherals, rearPorts } from './data/parts.js'
import { createDesk } from './scene/desk.js'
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
  const desk = createDesk(pc)
  const connections = () => engine.connections
  const isDevice = id => Object.hasOwn(peripherals, id)
  let deskMode = false
  let renderedLinks
  let highlightedDevice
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
    const partId = exploration.state.selectedId
    const actions = snapshot.fault && partId && !pending ? engine.getFaultPartActions(partId) : []
    return {
      ...snapshot, ...exploration.state, camera: view, focusedId, doorOpen: open,
      faultSelection: actions.length ? { partId, actions } : null,
      phase: powerTransition?.phase ?? snapshot.phase, shutdownPrompt,
      installing: pending?.id ?? null, feedback, muted: sound.isMuted(),
      deskMode, peripherals: connections().links, monitorStatus: desk.screen.status,
      targetingPort: deskMode && !desk.visible && isDevice(exploration.state.selectedId),
    }
  }

  function notify() {
    const snapshot = state()
    const links = snapshot.peripherals
    const device = isDevice(snapshot.selectedId) ? snapshot.selectedId : null
    if (links !== renderedLinks || device !== highlightedDevice) {
      picking.highlightPorts(device ? connections().available(device, snapshot.installed) : [])
      highlightedDevice = device
      if (links !== renderedLinks) {
        desk.sync(links)
        renderedLinks = links
        changed = true
      }
    }
    desk.screen.sync(snapshot, links)
    snapshot.monitorStatus = desk.screen.status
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
    const external = id === 'desk' || id === 'rearIO'
    if (external && engine.mode === 'explore') {
      exploration.setExploded(false)
      spread(0, false, rig, true)
    }
    const panel = id === 'rear' || id === 'front' || id === 'rearIO'
    deskMode = external || (panel && deskMode)
    const selected = exploration.state.selectedId
    if ((isDevice(selected) && !deskMode) || (external && selected && !isDevice(selected))) {
      exploration.select(null)
      assembly.target(null)
    }
    desk.show(id === 'desk', id === 'desk' || (panel && !exploration.state.exploded))
    changed = true
    rig.select(id)
  }

  function focusPart(id, instance) {
    if (pending || !Object.hasOwn(parts, id)) return false
    if (isDevice(id) && !desk.visible) setCamera('desk')
    const object = instance ?? pc.getObjectByName(id)
    if (!object) return false
    for (let item = object; item; item = item.parent) if (!item.visible) return false
    return rig.focus(id, object)
  }

  function projectPartToScreen(id = exploration.state.selectedId) {
    if (!id) return null
    let object = pc.getObjectByName(id)
    if (id === 'monitor') object = pc.getObjectByName(desk.visible ? 'monitor-screen' : 'monitor-plug')
    // Disk merkezi sac kapağın arkasında kalır. İki ön vidanın ortası açıktadır.
    if (id === 'sata_hdd') object = object.getObjectByName('mounting-screws')
    if (id === 'psu' && view === 'rear') object = pc.getObjectByName('psu-switch')
    if ((id === 'ram1' || id === 'ram2') && !object.visible) object = pc.getObjectByName(id + '-slot')
    return rig.projectToScreen(object)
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
    if (value) {
      if (deskMode) setCamera('general')
      desk.show(false, false)
    }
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
    if (isDevice(id) && !deskMode) setCamera('desk')
    if (mode !== 'explore' && Object.hasOwn(frontPorts, id)) {
      return report({ ok: false, message: 'Ön panel portlarını Keşif modunda inceleyebilirsin.' })
    }
    const onShelf = mode !== 'explore' && id && !isMounted(id, installed)
    const check = onShelf ? engine.canInstall(id) : { ok: true }
    if (check.ok && id !== exploration.state.selectedId) sound.effect('click')
    if (id === 'thermal_paste' || exploration.state.selectedId === 'thermal_paste') changed = true
    exploration.select(check.ok ? id : null)
    const target = onShelf && check.ok && mode !== 'troubleshoot' ? id : null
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
    // CR2032 anakartın parçasıdır, bağımsız bir raf animasyonu yoktur.
    if (id === 'cmos_battery' && engine.mode === 'troubleshoot') return changeHardware(() => engine.install(id))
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

  function changeHardware(action) {
    if (powerTransition || shutdownPrompt) return switching
    if (pending) return busy
    const result = action()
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

  function uninstall(id = exploration.state.selectedId) {
    return changeHardware(() => engine.uninstall(id))
  }

  function startFaultScenario(id) {
    const result = engine.startFaultScenario(id)
    sync()
    return result
  }

  function revealFaultHint() {
    const hint = engine.revealFaultHint()
    if (hint) notify()
    return hint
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
    if (selectedId && engine.mode !== 'explore' &&
        (engine.mode === 'troubleshoot' || !isMounted(selectedId, engine.state.installed))) {
      exploration.select(null)
      assembly.target(null)
      changed = true
    }
    const result = engine.runPost()
    sound.post(result, engine.state.installed)
    assembly.power(result.fansSpin ?? result.ok, result.hasStorage, result.autoShutdownMs)
    if (result.monitorScreen && result.monitorScreen !== 'off') {
      if (!desk.visible) setCamera('desk')
    } else if (result.ok && !exploration.state.exploded) {
      if (deskMode && !desk.visible) setCamera('desk')
      else if (!deskMode && view !== 'front') setCamera('general')
    }
    return report(result)
  }

  function triggerPower() {
    if (powerTransition) return switching
    if (engine.mode === 'troubleshoot' || engine.state.phase !== 'running') return runPost()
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
    const { phase, post } = engine.state
    if (phase !== 'running' && !post?.fansSpin) {
      return report({ ok: false, message: 'Sistem kapalıyken Reset düğmesi çalışmaz.' })
    }
    engine.powerOff()
    sound.stop(0.12)
    assembly.power(false)
    powerTransition = { phase: 'resetting', advance: transition(0.45, () => {}) }
    return report({ ok: true, message: 'Sistem yeniden başlatılıyor…' })
  }

  function changePeripheral(action) {
    if (pending) return busy
    if (powerTransition || shutdownPrompt) return switching
    const result = action(connections(), engine.state.installed)
    if (result.ok) {
      if (engine.mode === 'troubleshoot' && engine.state.post) {
        engine.powerOff()
        sound.stop()
        assembly.power(false)
      }
      sound.effect('click')
      exploration.select(null)
      assembly.target(null)
      if (view !== 'desk') setCamera('desk')
    }
    return report(result)
  }

  function connectPeripheral(id, port) {
    return changePeripheral((session, installed) => session.connect(id, port, installed))
  }

  function onPick(hit, port) {
    if (hit === 'power-button') return triggerPower()
    if (hit === 'reset-button') return triggerReset()
    if (hit === 'psu-switch') return changeSupply('togglePsuSwitch')
    if (hit === 'psu-inlet') {
      if (isDevice(exploration.state.selectedId)) return report({ ok: false, message: 'Bu giriş yalnızca kasa güç kablosu içindir.' })
      return changeSupply(engine.state.ac_power_cable ? 'disconnectPowerCable' : 'connectPowerCable')
    }
    if (pending) return
    if (hit === 'slot') return install()
    const id = exploration.state.selectedId
    if (port && isDevice(id)) return connectPeripheral(id, port)
    if (engine.mode !== 'explore' && engine.mode !== 'troubleshoot' && id && !isMounted(id, engine.state.installed) && hit) {
      return report({ ok: false, message: 'Bu yuva seçtiğin parçaya uygun değil.' })
    }
    selectPart(hit)
  }

  function pickId(id) {
    const diagnosing = engine.mode === 'troubleshoot'
    if (id === 'ram1-slot' || id === 'ram2-slot') return diagnosing ? id.slice(0, 4) : 'motherboard'
    if (diagnosing) {
      if (id === 'cmos_battery' || id === 'motherboard_hdmi' || id === 'motherboard_dp') return id
      if (id === 'psu-switch' && !engine.state.psuSwitchOn) return 'psu'
      if (id === 'thermal_paste') return 'cpu'
    }
    const owner = parts[id]?.detailOf
    if (!owner) return id
    if (owner === 'desk' || (isDevice(exploration.state.selectedId) && (owner === 'chassis' || Object.hasOwn(rearPorts, id)))) return id
    if (owner === 'chassis') return engine.mode === 'explore' ? id : null
    if (Object.hasOwn(rearPorts, id)) return engine.mode === 'explore' || view === 'rear' || Object.hasOwn(rearPorts, focusedId) ? id : owner
    return engine.mode === 'explore' ? id : owner
  }

  const picking = enablePicking(canvas, camera, computer, exploration, onPick, pickId, (id, instance) => {
    if (engine.mode === 'explore') focusPart(id, instance)
  }, desk.devices, id => engine.getFaultPartActions(id).length > 0)
  assembly.sync(engine.state)
  desk.screen.sync(engine.state, connections().links)

  function update(delta, elapsed = delta) {
    if (engine.advanceFault(elapsed * 1000)) {
      sound.stop(0)
      sound.effect('shutdown')
      assembly.power(false)
      feedback = { autoShutdown: true, reason: 'thermal-overheat', message: 'Sistem aşırı ısınma nedeniyle kapandı.' }
      notify()
    }
    if (desk.screen.update(delta)) notify()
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
    const assembling = assembly.update(delta, moving, elapsed)
    if (pending && !assembly.inserting) {
      const { id, resolve } = pending
      pending = null
      const result = engine.install(id, exploration.state.coolerType)
      if (result.ok) {
        assembly.syncHardware(engine.state)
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
    startFaultScenario, revealFaultHint, projectPartToScreen,
    getFaultPartActions: id => engine.getFaultPartActions(id),
    performFaultAction: (id, action) => changeHardware(() => engine.performFaultAction(id, action, exploration.state.coolerType)),
    canInstall: id => engine.canInstall(id),
    selectPart, install, uninstall, runPost, powerOff, triggerPower, confirmShutdown, triggerReset,
    togglePsuSwitch: () => changeSupply('togglePsuSwitch'),
    connectPowerCable: () => changeSupply('connectPowerCable'),
    disconnectPowerCable: () => changeSupply('disconnectPowerCable'),
    isPowerCableConnected: () => engine.state.ac_power_cable,
    isPsuSwitchOn: () => engine.state.psuSwitchOn,
    connectPeripheral,
    disconnectPeripheral: id => changePeripheral(session => session.disconnect(id)),
    connectAllPeripherals: () => changePeripheral(() => engine.connectAllPeripherals()),
    getPeripheralState: () => ({ connections: connections().links, monitorStatus: desk.screen.status }),
    getAvailablePorts: id => connections().available(id, engine.state.installed),
    focusDeskView: () => setCamera('desk'),
    focusRearIO: () => setCamera('rearIO'),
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
  return { api, resize: rig.resize, update, updatePicking: picking.update }
}
