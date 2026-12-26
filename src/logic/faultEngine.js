import { faultScenarios } from '../data/faultScenarios.js'
import { assemblyIds } from '../data/parts.js'
import { hasVideoSignal } from './peripherals.js'

const success = { beepPattern: 'single-short', monitorScreen: 'post-ok', fansSpin: true, autoShutdownMs: 0 }
const byId = new Map(faultScenarios.map(scenario => [scenario.id, scenario]))
const noPower = byId.get('psu-no-power').symptom

export function faultScenario(id) {
  const scenario = byId.get(id)
  if (!scenario) throw new RangeError('Bilinmeyen arıza vakası.')
  return scenario
}

function requireSetup(result) {
  if (!result.ok) throw new Error(result.message)
}

export class FaultEngine {
  #scenario
  #results = new Map()
  #elapsedMs = 0
  #hintsUsed = 0
  #completed = false
  #looseRam
  #cmosBatteryInstalled
  #sataConnected

  get scenarioId() { return this.#scenario?.id ?? faultScenarios[0].id }

  get state() {
    const { id, title, complaint, order, focusCamera, hints, solution } = this.#scenario
    return {
      scenarioId: id, order, title, complaint, focusCamera,
      looseRam: this.#looseRam, cmosBatteryInstalled: this.#cmosBatteryInstalled,
      sataConnected: this.#sataConnected,
      hint: hints[this.#hintsUsed - 1] ?? null, hintsUsed: this.#hintsUsed,
      elapsedMs: Math.round(this.#elapsedMs), completed: this.#completed,
      stars: this.#completed ? 3 - this.#hintsUsed : 0,
      explanation: this.#completed ? solution.explanation : null,
      solvedCount: this.#results.size,
      summary: faultScenarios.map(({ id, order, title }) => ({
        id, order, title, completed: this.#results.has(id), ...this.#results.get(id),
      })),
    }
  }

  start(scenario, assembly) {
    this.#scenario = scenario
    this.#elapsedMs = 0
    this.#hintsUsed = 0
    this.#completed = false
    const { fault } = scenario
    this.#looseRam = fault.looseRam ?? null
    this.#cmosBatteryInstalled = fault.cmosBatteryInstalled ?? true
    this.#sataConnected = fault.sataConnected ?? true

    // GPU sonradan eklendiğinde V3, anakartta kalan kabloyu sinyalsiz sayar.
    for (const id of assemblyIds) {
      if (id === fault.missingPart || (id === 'gpu' && fault.monitorPort)) continue
      requireSetup(assembly.install(id))
    }
    if (fault.monitorPort) {
      requireSetup(assembly.connections.connect('monitor', fault.monitorPort, assembly.state.installed))
    }
    requireSetup(assembly.connectAllPeripherals())
    if (fault.monitorPort) requireSetup(assembly.install('gpu'))
    requireSetup(assembly.connectPowerCable())
    requireSetup(assembly.togglePsuSwitch())
    if (fault.psuSwitchOn === false) requireSetup(assembly.togglePsuSwitch())
  }

  advance(deltaMs) {
    if (!this.#completed) this.#elapsedMs += deltaMs
  }

  revealHint() {
    const { hints } = this.#scenario
    if (this.#completed || this.#hintsUsed >= hints.length) return null
    return hints[this.#hintsUsed++]
  }

  // Gevşek modül çıkarıldığında yuva boştur. Başarı için aynı modül geri takılmalı.
  removed(id) {
    if (id === this.#looseRam) this.#looseRam = null
    if (id === 'sata_hdd') this.#sataConnected = false
  }

  actions(partId, { installed, psuSwitchOn }, links) {
    if (this.#completed) return []
    const has = id => installed.includes(id)
    const action = (id, label, target = partId) => ({ id, label, partId: target })
    switch (partId) {
      case 'ram1':
      case 'ram2':
        return [has(partId) ? action('remove', 'RAM’i çıkar') : action('install', 'RAM’i tam oturt')]
      case 'motherboard': {
        // Modül söküldüğünde yuvaya anakart üzerinden ulaşılır.
        const empty = ['ram1', 'ram2'].find(id => !has(id))
        return empty && has(partId) ? [action('install', 'RAM ' + empty.at(-1) + ' modülünü tak', empty)] : []
      }
      case 'psu':
      case 'psu-switch':
        return has('psu') && !psuSwitchOn ? [action('switch-on', 'Şalteri aç', 'psu')] : []
      case 'monitor':
      case 'motherboard_hdmi':
      case 'motherboard_dp':
      case 'gpu':
        return has('gpu') && !hasVideoSignal(links, installed) ? [action('move-to-gpu', 'GPU’ya bağla', 'monitor')] : []
      case 'cmos_battery':
        return has('motherboard') && !this.#cmosBatteryInstalled ? [action('install', 'Pili (+) yüzü dışa gelecek şekilde tak')] : []
      case 'cpu':
      case 'cooler':
      case 'thermal_paste':
        if (!has('cpu')) return []
        if (partId === 'thermal_paste' && (has('cooler') || has('thermal_paste'))) return []
        if (has('cooler')) return [action('remove', 'Soğutucuyu sök', 'cooler')]
        if (!has('thermal_paste')) return [action('apply', 'Termal macun sür', 'thermal_paste')]
        return [action('install', 'Soğutucuyu tak', 'cooler')]
      case 'sata_hdd':
        return has(partId) && !this.#sataConnected ? [action('connect-sata', 'SATA kablolarını bağla')] : []
      default:
        return []
    }
  }

  perform(assembly, partId, actionId, coolerType) {
    const action = this.actions(partId, assembly.state, assembly.connections.links).find(item => item.id === actionId)
    if (!action) return { ok: false, message: 'Bu parçaya şu anda bu işlem uygulanamaz.' }
    switch (action.id) {
      case 'remove': return assembly.uninstall(action.partId)
      case 'apply': return assembly.install('thermal_paste')
      case 'install':
        if (action.partId !== 'cmos_battery') return assembly.install(action.partId, coolerType)
        this.#cmosBatteryInstalled = true
        return { ok: true, message: 'CR2032 pili doğru yönde takıldı.' }
      case 'switch-on': return assembly.togglePsuSwitch()
      case 'move-to-gpu': return assembly.connections.connect('monitor', 'gpu_hdmi', assembly.state.installed)
      case 'connect-sata':
        this.#sataConnected = true
        return { ok: true, message: 'SATA veri ve güç kabloları bağlandı.' }
    }
  }

  evaluate(post, installed, links) {
    const has = id => installed.includes(id)
    const hasStorage = has('ssd') || (has('sata_hdd') && this.#sataConnected)
    // Eylem geçmişi yerine gerçek donanımı sınar. Başka disk takmak SATA arızasını gidermez.
    let symptom
    if (post.noPower || !has('power')) symptom = noPower
    else if (this.#looseRam || !has('ram1') || !has('ram2')) symptom = byId.get('ram-unseated').symptom
    else if (!post.ok) symptom = noPower
    else if (!has('thermal_paste')) symptom = byId.get('thermal-overheat').symptom
    else if (!has('gpu') || !hasVideoSignal(links, installed)) symptom = byId.get('display-wrong-port').symptom
    else if (!this.#cmosBatteryInstalled) symptom = byId.get('cmos-battery').symptom
    else if (!hasStorage || (this.#scenario.fault.sataConnected === false && !this.#sataConnected)) {
      symptom = byId.get('sata-unplugged').symptom
    }
    const resolved = !symptom
    if (resolved && !this.#completed) {
      this.#completed = true
      this.#results.set(this.scenarioId, {
        elapsedMs: Math.round(this.#elapsedMs), hintsUsed: this.#hintsUsed, stars: 3 - this.#hintsUsed,
      })
    }
    const status = resolved ? 'POST Başarılı' : 'POST Başarısız'
    const message = resolved ? this.#scenario.solution.explanation : status
    return Object.freeze({
      ok: resolved, faultResolved: resolved, status, message, hasStorage,
      noPower: Boolean(post.noPower), errors: post.errors ?? [], warnings: post.warnings ?? [],
      ...(symptom ?? success),
    })
  }
}
