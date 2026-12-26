import test from 'node:test'
import assert from 'node:assert/strict'
import { faultScenarios } from '../src/data/faultScenarios.js'
import { assemblyIds, peripherals } from '../src/data/parts.js'
import { views } from '../src/data/views.js'
import { AssemblyEngine } from '../src/logic/assemblyEngine.js'
import { hasVideoSignal } from '../src/logic/peripherals.js'

const expected = {
  'ram-unseated': ['three-short', 'off', true, 0],
  'psu-no-power': ['none', 'off', false, 0],
  'display-wrong-port': ['single-short', 'no-signal', true, 0],
  'cmos-battery': ['single-short', 'cmos-error', true, 0],
  'thermal-overheat': ['overheat-ramp', 'off', true, 5000],
  'sata-unplugged': ['single-short', 'no-boot-device', true, 0],
}

function symptoms(post) {
  return [post.beepPattern, post.monitorScreen, post.fansSpin, post.autoShutdownMs]
}

test('Müfredattaki altı vaka sıralı, kısa ve mevcut kamera açılarıyla uyumlu', () => {
  assert.deepEqual(faultScenarios.map(item => item.id), Object.keys(expected))
  for (const [index, scenario] of faultScenarios.entries()) {
    assert.equal(scenario.order, index + 1)
    assert.ok(scenario.title && scenario.complaint && scenario.solution.explanation)
    assert.ok(scenario.complaint.split(/[.!?]/).filter(sentence => sentence.trim()).length <= 2)
    assert.ok(Object.hasOwn(views, scenario.focusCamera))
    assert.equal(new Set(scenario.hints).size, 2)
    assert.deepEqual(symptoms(scenario.symptom), expected[scenario.id])
  }
})

for (const { id, hints, solution } of faultScenarios) {
  test(id + ' yalnızca ilgili arızayla başlar ve eksik müdahaleyi reddeder', () => {
    const engine = new AssemblyEngine()
    engine.startFaultScenario(id)
    const { mode, installed, ac_power_cable, psuSwitchOn, fault, post } = engine.state
    const links = engine.connections.links
    assert.equal(mode, 'troubleshoot')
    assert.equal(fault.scenarioId, id)
    assert.equal(post, null)
    assert.equal(ac_power_cable, true)
    assert.equal(psuSwitchOn, id !== 'psu-no-power')
    assert.equal(fault.looseRam, id === 'ram-unseated' ? 'ram1' : null)
    assert.equal(fault.cmosBatteryInstalled, id !== 'cmos-battery')
    assert.equal(fault.sataConnected, id !== 'sata-unplugged')
    const missing = { 'thermal-overheat': 'thermal_paste', 'sata-unplugged': 'ssd' }[id]
    assert.deepEqual(new Set(installed), new Set(assemblyIds.filter(part => part !== missing)))
    assert.deepEqual(Object.keys(links), Object.keys(peripherals))
    assert.ok(Object.values(links).every(Boolean))
    assert.equal(new Set(Object.values(links)).size, 6)
    assert.equal(links.monitor, id === 'display-wrong-port' ? 'motherboard_hdmi' : 'gpu_hdmi')
    assert.equal(hasVideoSignal(links, installed), id !== 'display-wrong-port')
    const first = engine.runPost()
    assert.deepEqual(symptoms(first), expected[id])
    assert.equal(first.hasStorage, id !== 'sata-unplugged')
    assert.equal(first.faultResolved, false)
    assert.equal(engine.performFaultAction('cpu', 'switch-on').ok, false)
    assert.equal(engine.state.post, first)
    // Sağlam modülü söküp takmak arızayı düzeltmez.
    assert.ok(engine.performFaultAction('ram2', 'remove').ok)
    assert.ok(engine.performFaultAction('ram2', 'install').ok)
    assert.equal(engine.runPost().faultResolved, false)

    for (const { partId, actionId } of solution.actions) {
      assert.equal(engine.runPost().faultResolved, false)
      const choices = engine.getFaultPartActions(partId)
      assert.ok(choices.length <= 2 && choices.some(item => item.id === actionId && item.label))
      assert.ok(engine.performFaultAction(partId, actionId).ok)
      assert.equal(engine.state.fault.completed, false)
    }
    const result = engine.runPost()
    assert.equal(result.faultResolved, true)
    assert.deepEqual(symptoms(result), ['single-short', 'post-ok', true, 0])
    assert.equal(engine.state.fault.explanation, solution.explanation)
    assert.equal(engine.state.phase, 'running')
  })

  test(id + ' ipucu sınırı, süre ve üç puan düzeyi', () => {
    const engine = new AssemblyEngine()
    for (const used of [0, 1, 2]) {
      engine.startFaultScenario(id)
      assert.equal(engine.state.fault.hint, null)
      assert.equal(engine.state.fault.elapsedMs, 0)
      assert.equal(engine.state.fault.explanation, null)
      for (let i = 0; i < used; i++) assert.equal(engine.revealFaultHint(), hints[i])
      if (used === 2) assert.equal(engine.revealFaultHint(), null)
      engine.advanceFault(1234)
      for (const step of solution.actions) engine.performFaultAction(step.partId, step.actionId)
      assert.ok(engine.runPost().faultResolved)
      engine.advanceFault(5000)
      assert.equal(engine.revealFaultHint(), null)
      assert.ok(engine.runPost().faultResolved)
      const { completed, stars, elapsedMs, hintsUsed, solvedCount, summary } = engine.state.fault
      assert.ok(completed)
      assert.equal(stars, 3 - used)
      assert.equal(elapsedMs, 1234)
      assert.equal(hintsUsed, used)
      assert.equal(solvedCount, 1)
      assert.equal(summary.find(item => item.id === id).stars, stars)
    }
  })
}

test('Tek başına güç, görüntü veya başka disk değişikliği vakayı atlatamaz', () => {
  const engine = new AssemblyEngine()
  engine.startFaultScenario('psu-no-power')
  engine.disconnectPowerCable()
  engine.togglePsuSwitch()
  assert.equal(engine.runPost().faultResolved, false)
  engine.connectPowerCable()
  assert.ok(engine.runPost().faultResolved)
  engine.startFaultScenario('display-wrong-port')
  engine.uninstall('gpu')
  assert.ok(hasVideoSignal(engine.connections.links, engine.state.installed))
  assert.equal(engine.runPost().faultResolved, false)
  engine.install('gpu')
  engine.connections.disconnect('monitor')
  assert.equal(engine.runPost().faultResolved, false)
  engine.connectAllPeripherals()
  assert.ok(engine.runPost().faultResolved)
  engine.startFaultScenario('sata-unplugged')
  assert.ok(engine.install('ssd').ok)
  assert.equal(engine.runPost().faultResolved, false)
  engine.uninstall('sata_hdd')
  assert.equal(engine.performFaultAction('sata_hdd', 'connect-sata').ok, false)
  assert.equal(engine.runPost().faultResolved, false)
})

test('Isınma sayacı güç kesilince, yeniden testte ve vaka değişiminde sıfırlanır', () => {
  const engine = new AssemblyEngine()
  engine.startFaultScenario('thermal-overheat')
  assert.equal(engine.install('thermal_paste').ok, false)
  assert.equal(engine.performFaultAction('thermal_paste', 'apply').ok, false)
  engine.runPost()
  assert.equal(engine.advanceFault(4900), false)
  engine.runPost()
  assert.equal(engine.advanceFault(4999), false)
  assert.equal(engine.advanceFault(1), true)
  assert.equal(engine.state.post, null)
  assert.equal(engine.state.fault.completed, false)
  engine.runPost()
  engine.disconnectPowerCable()
  assert.equal(engine.advanceFault(5000), false)
  engine.connectPowerCable()
  engine.runPost()
  engine.startFaultScenario('ram-unseated')
  engine.runPost()
  assert.equal(engine.advanceFault(5000), false)
  assert.equal(engine.state.post.beepPattern, 'three-short')
})
