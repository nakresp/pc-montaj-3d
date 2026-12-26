import { DoubleSide, MeshBasicMaterial, PlaneGeometry } from 'three'
import { mounts } from '../data/layout.js'
import { transition } from '../logic/motion.js'
import { coverFade, group, m, mesh, texture } from './geometry.js'

// Hedef yüzeyleri kasanın yerel koordinatlarında, soketlerin hemen önünde.
// Son iki değer tıklama alanının genişliği ve yüksekliğidir (mm).
const sockets = {
  motherboard: [[...mounts.motherboard, 244, 305]],
  psu: [[-126, -171, 94, 155, 86]],
  cpu: [[...mounts.cpu, 50, 50]],
  thermal_paste: [[-93, 125, -58.5, 34, 34]],
  sata_hdd: [[93, -170, 96, 102, 32]],
  cooler: [[-93, 125, -57, 85, 85]],
  ram1: [[mounts.ram1[0], 121, -55, 13, 145]],
  ram2: [[mounts.ram2[0], 121, -55, 13, 145]],
  ssd: [[-84, 34, -61, 86, 24]],
  gpu: [[-123, -15, -55, 108, 18]],
  power: [[-174, 196, -63, 24, 16], [34, 117, -63, 16, 58]],
}

function socketSurface(parent, [x, y, z, width, height]) {
  const scale = Math.min(5, 384 / Math.max(width, height))
  const map = texture(Math.ceil(width * scale), Math.ceil(height * scale), (ctx, w, h) => {
    const line = Math.max(2, Math.min(6, Math.min(w, h) / 12))
    ctx.shadowColor = '#32ffd0'
    ctx.shadowBlur = line * 3
    ctx.fillStyle = 'rgba(40,240,192,0.28)'
    ctx.strokeStyle = '#98ffdf'
    ctx.lineWidth = line
    ctx.beginPath()
    ctx.roundRect(line, line, w - line * 2, h - line * 2, line)
    ctx.fill()
    ctx.stroke()
  })
  const mat = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide })
  const surface = mesh(parent, new PlaneGeometry(width, height), mat, x, y, z)
  surface.userData.socket = true
  surface.renderOrder = 2
  return surface
}

export function assemblyScene({ pc, components, syncCables }, reduced) {
  const targets = group(pc, 'assembly-targets')
  const surfaces = Object.fromEntries(Object.entries(sockets).map(([id, slots]) =>
    [id, slots.map(slot => socketSurface(targets, slot))],
  ))
  const fadeShroud = coverFade(pc.getObjectByName('shroud'))
  const screws = new Map()
  for (const [id, part] of Object.entries(components)) {
    const heads = part.getObjectByName('mounting-screws')
    if (heads) screws.set(id, heads)
  }
  const rotors = pc.getObjectsByProperty('name', 'rotor')
  const powerLed = pc.getObjectByName('power-led').material
  const hddLed = pc.getObjectByName('hdd-led').material
  const plug = pc.getObjectByName('ac_power_cable')
  const rocker = pc.getObjectByName('psu-rocker')
  const marker = pc.getObjectByName('psu-switch-marker')
  const battery = pc.getObjectByName('cmos-cell')
  let rocking

  function syncSupply(state, instant = false) {
    plug.visible = state.ac_power_cable
    marker.position.x = state.psuSwitchOn ? -6 : 6
    const start = rocker.rotation.y
    const end = state.psuSwitchOn ? -0.23 : 0.23
    if (instant || reduced.matches || start === end) {
      rocking = null
      rocker.rotation.y = end
    } else {
      rocking = transition(0.14, t => { rocker.rotation.y = start + (end - start) * t })
    }
  }
  let spinning = []
  function refreshFans() {
    spinning = []
    pc.traverseVisible(item => {
      if (item.name === 'rotor') spinning.push(item)
    })
  }

  function setCooler(type) {
    for (const variant of components.cooler.children) variant.visible = variant.name === type
    if (powered) refreshFans()
  }

  let active = []
  let guided = false
  let powered = false
  let level = 0
  let hasStorage = false
  let diskLight = false
  let sincePost = 0
  let rampSeconds = 0
  let nextBlink = 0
  let coolerLifted = false
  let time = 0
  let snap
  let shading
  let opacity = 1

  function setPowerLevel(value) {
    level = value
    m.halo.emissiveIntensity = 1.6 * level
    m.status.emissiveIntensity = 2 * level
    powerLed.emissiveIntensity = 2.4 * level
    hddLed.emissiveIntensity = diskLight ? 2.8 * level : 0
  }

  function power(on, storage = false, autoShutdownMs = 0) {
    powered = on
    if (on) refreshFans()
    hasStorage = on && storage
    diskLight = hasStorage
    sincePost = 0
    rampSeconds = autoShutdownMs / 1000
    nextBlink = reduced.matches ? 0.5 : 0.12
    setPowerLevel(on ? 1 : 0)
  }

  function activity() {
    // POST taraması hızlıdır. Sonrasında yalnızca durum değişirken yeni süre seçilir.
    if (sincePost < nextBlink) return
    diskLight = !diskLight
    const scanning = sincePost < 1.2
    const interval = scanning ? 0.12 : diskLight ? 0.1 + Math.random() * 0.14 : 0.3 + Math.random() * 1.4
    nextBlink = sincePost + (reduced.matches ? Math.max(0.5, interval) : interval)
    hddLed.emissiveIntensity = diskLight ? 2.8 : 0
  }

  function target(id, showHint = false, revealPsu = id === 'psu') {
    // Serbest modda macun sonradan uygulanırsa CPU yüzeyini erişilebilir tut.
    if (id === 'thermal_paste' && components.cooler.visible) {
      components.cooler.visible = false
      coolerLifted = true
    } else if (id !== 'thermal_paste' && coolerLifted) {
      components.cooler.visible = true
      coolerLifted = false
    }
    active = surfaces[id] ?? []
    guided = showHint
    for (const list of Object.values(surfaces)) {
      for (const surface of list) {
        surface.visible = list === active
        surface.material.opacity = guided ? 1 : 0
      }
    }
    const start = opacity
    const end = revealPsu ? 0.17 : 1
    shading = start === end ? null : transition(reduced.matches ? 0 : 0.26, t => {
      opacity = start + (end - start) * t
      fadeShroud(opacity)
    })
  }

  function syncHardware({ installed, fault }) {
    battery.visible = fault?.cmosBatteryInstalled ?? true
    // HDD kızakta kalır, yalnızca iki kablo güzergâhı devreden çıkar.
    syncCables(fault?.sataConnected === false ? installed.filter(id => id !== 'sata_hdd') : installed)
    for (const id of ['ram1', 'ram2']) {
      const loose = fault?.looseRam === id
      components[id].position.z = mounts[id][2] + (loose ? 6 : 0)
      components[id].rotation.x = loose ? 0.085 : 0
    }
  }

  function sync(state) {
    const { installed } = state
    syncSupply(state, true)
    snap = null
    shading = null
    opacity = 1
    fadeShroud(1)
    target(null)
    power(false)
    components.thermal_paste.scale.setScalar(1)
    for (const [id, part] of Object.entries(components)) {
      part.visible = installed.includes(id)
      if (screws.has(id)) screws.get(id).visible = part.visible
      part.position.fromArray(mounts[id] ?? [0, 0, 0])
    }
    syncHardware(state)
    for (const rotor of rotors) rotor.rotation.z = 0
  }

  function insert(id) {
    power(false)
    target(id, false)
    const part = components[id]
    const z = mounts[id]?.[2] ?? 0
    const lift = { motherboard: 40, gpu: 86, psu: 74, sata_hdd: 120, thermal_paste: 0 }[id] ?? 58
    const heads = screws.get(id)
    if (heads) heads.visible = false
    part.visible = true
    snap = transition(reduced.matches ? 0 : 0.82, t => {
      part.position.z = z + (1 - t) * lift
      if (heads && t === 1) heads.visible = true
      if (id === 'thermal_paste') part.scale.set(0.1 + t * 0.9, 0.1 + t * 0.9, 1)
    })
    snap(0)
  }

  function update(delta, spreading, elapsed = delta) {
    time += delta
    if (powered) {
      sincePost += rampSeconds ? elapsed : delta
      const ramp = rampSeconds ? Math.min(1, sincePost / rampSeconds) : 0
      const speed = reduced.matches ? 1 : 13 + 25 * ramp
      for (const rotor of spinning) rotor.rotation.z -= delta * speed * level
      if (hasStorage && level === 1) activity()
    }
    if (guided) {
      const intensity = reduced.matches ? 1 : 0.8 + 0.19 * Math.sin(time * 4)
      for (const surface of active) surface.material.opacity = intensity
    }
    const moving = Boolean(snap || shading || rocking)
    if (rocking && !rocking(delta)) rocking = null
    // Patlatma sırasında tüm kapakları aynı geçiş yönetir.
    if (!spreading && shading && !shading(delta)) shading = null
    if (snap && !snap(delta)) snap = null
    return moving
  }
  return { target, sync, syncHardware, syncSupply, insert, power, setPowerLevel, setCooler, update, get inserting() { return Boolean(snap) } }
}
