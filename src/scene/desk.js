import { CatmullRomCurve3, Group, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, TubeGeometry, Vector3 } from 'three'
import { peripherals } from '../data/parts.js'
import { portTypes } from '../logic/peripherals.js'
import { batch, box, disc, group, label, m, mesh, ring, texture } from './geometry.js'
import { monitorScreen } from './monitor.js'

const surface = new MeshStandardMaterial({ color: 0x303e4c, roughness: 0.82 })
const ice = new MeshStandardMaterial({ color: 0x9fc4d7, roughness: 0.56 })
const green = new MeshStandardMaterial({ color: 0x64c987 })
const blue = new MeshStandardMaterial({ color: 0x438ace })
const amber = new MeshStandardMaterial({ color: 0xe4aa55 })

function monitor(root) {
  const body = group(root, 'monitor', -765, 15, 12)
  box(body, m.trim, 540, 320, 28, 0, -3, 0, 9)
  box(body, m.graphite, 534, 316, 18, 0, -3, -10, 7)
  box(body, m.graphite, 58, 185, 31, 0, -150, -32, 6)
  box(body, m.trim, 244, 14, 137, 0, -248, -20, 6)
  box(body, m.graphite, 215, 3, 4, 0, -241, 35, 1)
  box(body, m.mint, 9, 3, 1, 240, -153, 14.3)
  label(body, 'ATX   /   LAB', 10, 0, -153, 14.5)
  return monitorScreen(body)
}

function keyboard(root) {
  const body = group(root, 'keyboard', -780, -229, 308)
  box(body, m.frame, 432, 20, 149, 0, 0, 0, 8)
  box(body, m.trim, 422, 7, 139, 0, 10, 0, 3)
  // Tüm tuş baskılarını tek yüzeyde tut.
  const keys = [
    'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Del Ins Ev ↑ Son',
    '" 1 2 3 4 5 6 7 8 9 0 * - ← Num / × −',
    'Tab Q W E R T Y U I O P Ğ Ü , 7 8 9 +',
    '⇪ A S D F G H J K L Ş İ . ↵ 4 5 6 +',
    '⇧ < Z X C V B N M Ö Ç : ↑ ⇧ 1 2 3 ↵',
    'Ctrl Fn Alt        Alt ← ↓ → 0 , . ↵',
  ].map(row => row.split(' '))
  const legends = texture(1728, 596, ctx => {
    ctx.textAlign = 'center'
    keys.forEach((row, i) => row.forEach((key, j) => {
      ctx.font = 'bold ' + (key.length > 1 ? 21 : 32) + 'px sans-serif'
      ctx.fillStyle = i === 0 || i === 5 || j === 0 || j === 13 ? '#e6f3f7' : '#203343'
      ctx.fillText(key, (22 + j * 22 + (j >= 14 ? 12 : 0)) * 4, 88 + i * 88)
    }))
  })
  const ink = new MeshBasicMaterial({ map: legends, transparent: true, depthWrite: false })
  mesh(body, new PlaneGeometry(432, 149), ink, 0, 21.2, 0).rotation.x = -Math.PI / 2
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 18; col++) {
      if (row === 5 && col > 3 && col < 10) continue
      const space = row === 5 && col === 3
      const color = row === 0 && col === 0 ? amber : col === 13 && row === 3 ? m.mint
        : row === 0 || col === 0 || row === 5 || col === 13 ? m.graphite : ice
      const x = -194 + 22 * col + (col >= 14 ? 12 : 0)
      box(body, color, space ? 151 : 19, 9, 18, x + (space ? 66 : 0), 16, -55 + row * 22, 2)
    }
  }
  box(body, m.mint, 54, 2, 2, 0, 1, 74.5)
}

function mouse(root) {
  const body = group(root, 'mouse', -455, -224, 318)
  box(body, m.trim, 69, 31, 112, 0, 0, 0, 15)
  box(body, ice, 68, 37, 93, 0, 10, 9, 18)
  for (const side of [-1, 1]) box(body, ice, 31, 24, 55, side * 17, 12, -28, 10)
  disc(body, m.dark, 10, 10, 0, 21, -25).rotation.y = Math.PI / 2
  disc(body, m.mint, 10.4, 4, 0, 21, -25).rotation.y = Math.PI / 2
}

function speaker(root) {
  const body = group(root, 'speaker', -418, -129, 50)
  box(body, m.frame, 110, 222, 112, 0, 0, 0, 10)
  box(body, m.dark, 102, 214, 9, 0, 0, 55, 4)
  for (const [y, r] of [[-23, 43], [57, 24]]) {
    disc(body, m.graphite, r, 8, 0, y, 61)
    ring(body, ice, r, 2, 0, y, 65.3)
    disc(body, m.trim, r * 0.81, 6, 0, y, 65)
    disc(body, m.graphite, r * 0.48, 10, 0, y, 67)
  }
  disc(body, m.silver, 11, 8, 25, -86, 63)
  disc(body, m.mint, 3, 2, -27, -86, 61)
}

function printer(root) {
  const body = group(root, 'printer', -1258, -143, 18)
  box(body, ice, 363, 184, 256, 0, -5, 0, 15)
  box(body, m.graphite, 369, 29, 264, 0, 82, 0, 9)
  box(body, m.silver, 352, 12, 241, 0, 101, 0, 5)
  box(body, m.frame, 286, 74, 9, 0, -30, 128, 4)
  box(body, m.trim, 267, 28, 5, 0, -18, 133, 2)
  box(body, m.graphite, 280, 9, 102, 0, -59, 180, 4)
  const page = group(body, 'printout', 0, -35, 185)
  page.rotation.x = 0.23
  box(page, m.white, 214, 2, 110, 0, 0, 0)
  box(page, m.mint, 53, 1, 10, -61, 1, -32)
  for (let i = 0; i < 5; i++) {
    const length = [170, 114, 156, 164, 72][i]
    box(page, m.graphite, length, 1, 2, -88 + length / 2, 1, -13 + i * 10)
  }
  box(body, m.frame, 326, 40, 9, 0, 45, 129, 4)
  box(body, m.mint, 69, 19, 3, -106, 45, 134, 1)
  for (let i = 0; i < 4; i++) disc(body, i === 3 ? m.mint : m.silver, 7, 3, 60 + i * 24, 45, 134)
}

// Uzun yatay geçişlerde eğrinin ara noktaları masa yüzeyinin altına sarkmasın.
class DeskPath extends CatmullRomCurve3 {
  getPoint(t, target) {
    const point = super.getPoint(t, target)
    point.y = Math.max(-237, point.y)
    return point
  }
}

function tube(points, radius) {
  const path = new DeskPath(points.map(point => new Vector3(...point)))
  return new TubeGeometry(path, Math.max(76, points.length * 3), radius, 8)
}

function ethernet(root) {
  const body = group(root, 'ethernet_cable', -1260, -235, 350)
  const points = [[-130, 0, 20], [-116, 0, -20]]
  for (let i = 0; i <= 40; i++) {
    const angle = Math.PI * (1.25 + i / 8)
    points.push([Math.cos(angle) * 91, i * 0.6, Math.sin(angle) * 65])
  }
  points.push([100, 20, 15], [119, 12, -13])
  mesh(body, tube(points, 4.4), blue, 0, 0, 0)
  const jack = group(body, 'rj45-plug', -137, 4, 35)
  jack.rotation.y = -0.45
  box(jack, blue, 23, 17, 28, 0, 0, -5, 3)
  box(jack, ice, 23, 16, 26, 0, 0, 18, 2)
  box(jack, m.silver, 11, 2, 20, 0, 12, 10).rotation.x = 0.35
  for (let i = 0; i < 8; i++) box(jack, m.gold, 1.6, 1, 10, i * 2.5 - 8.75, 8, 25)
}

// Kasa merkezine göre cihaz çıkışları ve masadaki kablo yolları (mm).
const paths = {
  monitor: [[-679, -66, -3], [-679, -76, -52], [-666, -200, -103], [-590, -235, -121]],
  keyboard: [[-897, -227, 236], [-901, -232, 193], [-997, -235, 101], [-1005, -235, -97]],
  mouse: [[-455, -220, 265], [-450, -233, 209], [-507, -235, 118], [-524, -235, -55]],
  ethernet_cable: [[-1141, -223, 337], [-1093, -235, 260], [-1061, -235, 82], [-1053, -235, -172]],
  speaker: [[-418, -195, -4], [-419, -207, -52], [-427, -233, -111]],
  printer: [[-1100, -165, -108], [-1098, -170, -178], [-1021, -235, -223]],
}

function plugFor(parent, id, color) {
  const plug = group(parent, id + '-plug')
  const [w, h] = { monitor: [19, 9], ethernet_cable: [15, 13], speaker: [8, 8] }[id] ?? [14, 8]
  if (id === 'speaker') disc(plug, color, 4.6, 19, 0, 0, 11)
  else box(plug, color, w, h, 19, 0, 0, 11, 1.8)
  box(plug, m.trim, w * 0.75, h * 0.8, 6, 0, 0, 23, 1)
  return plug
}

function sockets(pc) {
  const result = new Map()
  pc.updateMatrixWorld(true)
  for (const [id, type] of Object.entries(portTypes)) {
    const root = pc.getObjectByName(type)
    const instance = id === type ? root : root.children[Number(id.slice(type.length + 1)) - 1]
    instance.traverse(item => { if (item.isMesh) item.userData.portId = id })
    result.set(id, {
      position: instance.getWorldPosition(new Vector3()),
      rotation: instance.getWorldQuaternion(instance.quaternion.clone()),
    })
  }
  return result
}

export function createDesk(pc) {
  const ports = sockets(pc)
  const desk = new Group()
  desk.name = 'desk'
  box(desk, surface, 1850, 20, 776, -590, -251, 93, 10)
  box(desk, m.trim, 694, 3, 228, -700, -239, 311, 1)
  const screen = monitor(desk)
  keyboard(desk)
  mouse(desk)
  printer(desk)
  speaker(desk)
  ethernet(desk)
  batch(desk)
  const plugs = group(pc, 'peripheral-plugs')
  const leads = group(desk, 'peripheral-cables')
  const devices = {}
  const cables = new Map()
  const colors = { ethernet_cable: blue, speaker: green, keyboard: ice, mouse: m.graphite, printer: m.silver, monitor: m.frame }
  for (const [index, id] of Object.keys(peripherals).entries()) {
    devices[id] = desk.getObjectByName(id)
    const plug = plugFor(plugs, id, colors[id])
    plug.visible = false
    cables.set(id, { plug, index, port: null })
  }

  function wire(id, port) {
    const entry = cables.get(id)
    if (entry.port === port) return
    const { plug, index } = entry
    entry.port = port
    if (entry.line) {
      entry.line.removeFromParent()
      entry.line.geometry.dispose()
      entry.line = null
    }
    plug.visible = Boolean(port)
    if (!port) return
    const { position, rotation } = ports.get(port)
    plug.position.copy(position)
    plug.quaternion.copy(rotation)
    plug.traverse(item => { item.userData.portId = port })
    const [x, y, z] = position.toArray()
    const lane = -130 - index * 17
    const points = [...paths[id], [-386 - index * 10, -236, lane]]
    if (port.startsWith('front_')) {
      points.push([75, -232, lane], [174, -168, lane], [x, 182, -155 - index * 9],
        [x, y + 45, -125], [x, y + 57, z], [x, y + 24, z])
    } else {
      points.push([-319 - index * 9, -196, lane + 26], [-296 - index * 6, y - 53, z - 15],
        [x - 55, y, z], [x - 24, y, z])
    }
    const geometry = tube(points, id === 'speaker' ? 2.6 : 3.2)
    entry.line = mesh(leads, geometry, colors[id], 0, 0, 0)
    entry.line.name = id + '-cable'
    entry.line.raycast = () => {}
  }

  function show(full, showPlugs) {
    if (full && !desk.parent) pc.add(desk)
    if (!full && desk.parent) desk.removeFromParent()
    plugs.visible = showPlugs
  }

  function sync(links) {
    for (const [id, port] of Object.entries(links)) wire(id, port)
  }

  return { devices, screen, sync, show, get visible() { return desk.parent === pc } }
}
