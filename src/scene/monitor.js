import { MeshBasicMaterial, PlaneGeometry } from 'three'
import { hasVideoSignal } from '../logic/peripherals.js'
import { mesh, texture } from './geometry.js'

const rows = [
  ['keyboard', 'Klavye'], ['mouse', 'Fare'], ['ethernet_cable', 'Ağ / Ethernet'],
  ['speaker', 'Ses'], ['printer', 'Yazıcı'],
]

export function monitorScreen(monitor) {
  const map = texture(1280, 720, () => {})
  const ctx = map.image.getContext('2d')
  const display = mesh(monitor, new PlaneGeometry(512, 288), new MeshBasicMaterial({ map, toneMapped: false }), 0, 0, 16)
  display.name = 'monitor-screen'
  display.castShadow = display.receiveShadow = false
  let status
  let remaining = 0
  let links
  let post

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, width, height)
  }

  function text(value, x, y, size, color = '#e7f5fc', align = 'left') {
    ctx.textAlign = align
    ctx.fillStyle = color
    ctx.font = 'bold ' + size + 'px system-ui, sans-serif'
    ctx.fillText(value, x, y)
  }

  function draw(next) {
    status = next
    map.needsUpdate = true
    rect(0, 0, 1280, 720, status === 'off' ? '#090e13' : '#101e2a')
    if (status === 'off') return
    if (status === 'no-signal') {
      rect(500, 244, 280, 10, '#efb768')
      text('SİNYAL YOK (NO SIGNAL)', 640, 365, 74, '#f4c884', 'center')
      text('Görüntü kablosunu ve çıkışı kontrol et.', 640, 452, 44, '#bbcad8', 'center')
      return
    }
    const mint = '#52e6c5'
    rect(0, 0, 1280, 12, mint)
    if (status === 'bios') {
      text('BIOS  /  POST', 74, 148, 89, mint)
      text('İşlemci ve bellek algılandı.', 76, 289, 56)
      text(post.hasStorage ? 'Depolama algılandı.' : 'Depolama bulunamadı.', 76, 382, 56)
      text('POST başarılı', 76, 566, 68, mint)
      return
    }
    text('SİSTEM HAZIR', 64, 117, 82, mint)
    text('POST  ✓', 1212, 108, 42, '#b5c8d7', 'right')
    rows.forEach(([id, name], i) => {
      const y = 160 + i * 106
      const color = links[id] ? mint : '#edbc78'
      rect(60, y, 1160, 94, '#1b3040')
      rect(60, y, 11, 94, color)
      text(name, 105, y + 67, 56)
      text(links[id] ? 'Bağlı' : 'Bağlı değil', 1178, y + 65, 50, color, 'right')
    })
  }

  function sync(state, connections) {
    const powered = state.phase === 'running' && state.post?.ok
    const signal = powered && hasVideoSignal(connections, state.installed)
    const reboot = post !== state.post
    const changed = links !== connections
    post = state.post
    links = connections
    if (!signal) {
      remaining = 0
      const next = powered ? 'no-signal' : 'off'
      if (next !== status) draw(next)
    } else if (reboot || status === 'off' || status === 'no-signal') {
      remaining = 1.6
      draw('bios')
    } else if (changed && status === 'ready') draw('ready')
  }

  function update(delta) {
    if (!remaining) return false
    remaining = Math.max(0, remaining - delta)
    if (remaining) return false
    draw('ready')
    return true
  }

  return { sync, update, get status() { return status } }
}
