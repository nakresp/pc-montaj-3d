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

export function assemblyScene({ pc, components }, reduced) {
  const targets = group(pc, 'assembly-targets')
  const surfaces = Object.fromEntries(Object.entries(sockets).map(([id, slots]) =>
    [id, slots.map(slot => socketSurface(targets, slot))],
  ))
  const fadeShroud = coverFade(pc.getObjectByName('shroud'))
  const rotors = pc.getObjectsByProperty('name', 'rotor')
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
  let time = 0
  let snap
  let shading
  let opacity = 1

  function power(on) {
    powered = on
    if (on) refreshFans()
    m.halo.emissiveIntensity = on ? 1.6 : 0
    m.status.emissiveIntensity = on ? 2 : 0
  }

  function target(id, showHint = false, revealPsu = id === 'psu') {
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

  function sync(installed, mode) {
    snap = null
    shading = null
    opacity = 1
    fadeShroud(1)
    target(null)
    power(false)
    for (const [id, part] of Object.entries(components)) {
      part.visible = installed.includes(id)
      part.position.fromArray(mounts[id] ?? [0, 0, 0])
    }
    components.thermal_paste.visible = components.cpu.visible
    components.sata_hdd.visible = mode === 'explore'
    for (const rotor of rotors) rotor.rotation.z = 0
  }

  function insert(id) {
    power(false)
    target(id, false)
    const part = components[id]
    const z = mounts[id]?.[2] ?? 0
    const lift = { motherboard: 40, gpu: 86, psu: 74 }[id] ?? 58
    part.visible = true
    if (id === 'cpu') components.thermal_paste.visible = true
    snap = transition(reduced.matches ? 0 : 0.82, t => {
      const offset = (1 - t) * lift
      part.position.z = z + offset
      if (id === 'cpu') components.thermal_paste.position.z = mounts.thermal_paste[2] + offset
    })
    snap(0)
  }

  function update(delta, spreading) {
    time += delta
    if (powered) {
      for (const rotor of spinning) rotor.rotation.z -= delta * (reduced.matches ? 1 : 13)
    }
    if (guided) {
      const intensity = reduced.matches ? 1 : 0.8 + 0.19 * Math.sin(time * 4)
      for (const surface of active) surface.material.opacity = intensity
    }
    const moving = Boolean(snap || shading)
    // Patlatma sırasında tüm kapakları aynı geçiş yönetir.
    if (!spreading && shading && !shading(delta)) shading = null
    if (snap && !snap(delta)) snap = null
    return moving
  }
  return { target, sync, insert, power, setCooler, update, get inserting() { return Boolean(snap) } }
}
