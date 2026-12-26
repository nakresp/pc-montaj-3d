import { frontPorts, parts, peripherals, rearPorts } from '../data/parts.js'

// Tekrarlanan portlar sahnedeki fiziksel sıra ile numaralanır (1'den başlar).
const counts = { usb_a: 6, front_usb_a: 2, gpu_dp: 3 }
export const portTypes = Object.fromEntries(
  Object.keys({ ...rearPorts, ...frontPorts }).flatMap(type =>
    Array.from({ length: counts[type] ?? 1 }, (_, i) => [counts[type] ? type + '_' + (i + 1) : type, type])),
)
const ports = Object.keys(portTypes)
const devices = Object.keys(peripherals)
const usb = ['usb_a', 'front_usb_a']
const compatible = {
  keyboard: usb, mouse: usb, printer: usb, ethernet_cable: ['rj45'],
  speaker: ['audio_out', 'front_audio'],
  monitor: ['gpu_hdmi', 'gpu_dp', 'motherboard_hdmi', 'motherboard_dp'],
}
const wrongVideo = 'Harici ekran kartı takılıyken monitör anakarta değil, ekran kartının görüntü portuna bağlanmalıdır!'
const fail = message => ({ ok: false, message })

export function portName(port) {
  const type = portTypes[port]
  return parts[type].ad + (counts[type] ? ' ' + port.slice(type.length + 1) : '')
}

function present(port, installed) {
  const owner = parts[portTypes[port]].detailOf
  return owner === 'chassis' || installed.includes(owner)
}

export function hasVideoSignal(connections, installed) {
  const port = connections.monitor
  return Boolean(port && present(port, installed) &&
    (!installed.includes('gpu') || parts[portTypes[port]].detailOf === 'gpu'))
}

function validate(id, port, installed, connections) {
  if (!Object.hasOwn(peripherals, id)) return fail('Geçersiz çevre birimi.')
  if (!Object.hasOwn(portTypes, port)) return fail('Geçersiz bağlantı noktası.')
  const type = portTypes[port]
  if (!present(port, installed)) return fail('Bu port için önce ' + parts[parts[type].detailOf].ad + ' takılmalı.')
  if (!compatible[id].includes(type)) {
    return fail(peripherals[id].ad + ' için ' + peripherals[id].yuva + ' gerekir. ' + portName(port) + ' uygun değil.')
  }
  if (id === 'monitor' && installed.includes('gpu') && parts[type].detailOf === 'motherboard') {
    return fail(wrongVideo)
  }
  const occupant = devices.find(other => connections[other] === port)
  if (occupant && occupant !== id) return fail(portName(port) + ' dolu. Bu porta ' + peripherals[occupant].ad + ' bağlı.')
  return { ok: true }
}

function available(id, installed, connections) {
  return ports.filter(port => !Object.values(connections).includes(port) && validate(id, port, installed, connections).ok)
}

// Keşif ve montaj oturumları bu sınıfın ayrı örneklerini kullanır.
export class PeripheralConnections {
  #links = Object.freeze(Object.fromEntries(devices.map(id => [id, null])))

  get links() { return this.#links }

  available(id, installed) {
    return available(id, installed, this.#links)
  }

  connect(id, port, installed) {
    // Grup adıyla çağrıldığında ilk boş yuva, tıklamada ise tam isabet edilen yuva kullanılır.
    if (Object.hasOwn(counts, port)) {
      const family = ports.filter(key => portTypes[key] === port)
      port = family.find(key => !Object.values(this.#links).includes(key)) ?? family[0]
    }
    const check = validate(id, port, installed, this.#links)
    if (!check.ok) return check
    if (this.#links[id] === port) return fail('Bu cihaz zaten seçilen porta bağlı.')
    this.#links = Object.freeze({ ...this.#links, [id]: port })
    return { ok: true, portId: port, message: peripherals[id].ad + ' bağlandı · ' + portName(port) }
  }

  disconnect(id) {
    if (!this.#links[id] || !Object.hasOwn(peripherals, id)) return fail('Çıkarılacak bir bağlantı yok.')
    this.#links = Object.freeze({ ...this.#links, [id]: null })
    return { ok: true, message: peripherals[id].ad + ' bağlantısı çıkarıldı.' }
  }

  connectAll(installed) {
    // Eksik donanımda yarım bir öğretmen kurulumu bırakma.
    if (!installed.includes('motherboard')) return fail('Tüm bağlantılar için önce anakartı tak.')
    const next = { ...this.#links }
    for (const id of devices) {
      if (next[id] && validate(id, next[id], installed, next).ok) continue
      const [port] = available(id, installed, next)
      if (!port) return fail(peripherals[id].ad + ' için uygun boş port yok.')
      next[id] = port
    }
    this.#links = Object.freeze(next)
    return { ok: true, message: 'Altı çevre birimi de bağlı.' }
  }

  prune(installed) {
    for (const [id, port] of Object.entries(this.#links)) {
      if (port && !present(port, installed)) this.disconnect(id)
    }
  }
}
