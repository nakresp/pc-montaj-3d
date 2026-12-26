import test from 'node:test'
import assert from 'node:assert/strict'
import { AssemblyEngine } from '../src/logic/assemblyEngine.js'
import { assemblyIds, parts } from '../src/data/parts.js'

function energize(engine) {
  assert.ok(engine.connectPowerCable().ok)
  assert.ok(engine.togglePsuSwitch().ok)
}

test('Keşif montajı değiştirmez, modlar ve sıfırlama POST durumunu temizler', () => {
  const engine = new AssemblyEngine()
  assert.equal(engine.state.installed.length, 11)
  energize(engine)
  assert.equal(engine.runPost().status, 'POST Başarılı')
  assert.equal(engine.state.phase, 'running')
  engine.setMode('guided')
  assert.deepEqual(engine.state.installed, [])
  assert.equal(engine.runPost().noPower, true)
  assert.equal(engine.state.phase, 'assembling')
  engine.install('psu')
  assert.equal(engine.state.post, null)
  energize(engine)
  assert.equal(engine.runPost().errors.length, 5)
  assert.equal(engine.state.phase, 'fault')
  engine.setMode('explore')
  engine.setMode('free')
  assert.deepEqual(engine.state.installed, ['psu'])
  engine.reset({ assembled: true })
  energize(engine)
  assert.equal(engine.runPost().warnings.length, 0)
  engine.powerOff()
  assert.equal(engine.state.phase, 'assembling')
  assert.equal(engine.state.installed.length, 11)
  assert.equal(engine.state.post, null)
  engine.reset()
  assert.equal(engine.state.installed.length, 0)
  assert.throws(() => engine.setMode('x'), RangeError)
})

for (const mode of ['guided', 'free']) {
  test(mode + ' yanlış sıra ve yinelenen denemelerde durumu korur', () => {
    const engine = new AssemblyEngine({ mode })
    for (const id of ['cpu', 'thermal_paste', 'ram1', 'ram2', 'gpu', 'ssd', 'sata_hdd', 'cooler', 'power']) {
      const result = engine.install(id)
      assert.equal(result.ok, false)
      assert.deepEqual(result.missing, parts[id].bagimliliklar)
      assert.ok(result.message)
    }
    assert.equal(engine.install('toString').ok, false)
    assert.deepEqual(engine.state.installed, [])
    engine.install('motherboard')
    assert.equal(engine.install('motherboard').ok, false)
    assert.deepEqual(engine.install('power').missing, ['psu'])
    assert.deepEqual(engine.install('cooler').missing, ['cpu'])
  })
}

test('Ulaşılabilen tüm kurulumlarda POST, RAM seçenekleri ve isteğe bağlı parçalar', () => {
  const ids = assemblyIds
  for (let mask = 0; mask < 2 ** ids.length; mask++) {
    const engine = new AssemblyEngine({ mode: 'free' })
    ids.forEach((id, index) => { if (mask & (1 << index)) engine.install(id) })
    const has = id => engine.state.installed.includes(id)
    if (!has('psu')) {
      assert.equal(engine.runPost().noPower, true)
      assert.equal(engine.state.post, null)
      continue
    }
    energize(engine)
    const post = engine.runPost()
    const required = ['psu', 'motherboard', 'cpu', 'cooler', 'power']
    assert.equal(post.ok, required.every(has) && (has('ram1') || has('ram2')))
    const storage = has('ssd') || has('sata_hdd')
    const overheating = has('cooler') && !has('thermal_paste')
    assert.equal(post.hasStorage, storage)
    assert.equal(post.warnings.length, Number(!has('gpu')) + Number(!storage) + Number(overheating))
    assert.equal(post.warnings.some(text => text.includes('Depolama')), !storage)
    assert.equal(post.warnings.some(text => text.includes('Aşırı ısınma')), overheating)
    assert.equal(post.errors.some(error => error.includes('24 pinli') && error.includes('8 pinli')), !has('power'))
  }
})

for (const cooler of ['air', 'aio']) {
  test(cooler + ' için rehberli modda macun zorunlu, serbest modda POST uyarısı var', () => {
    const engine = new AssemblyEngine({ mode: 'guided' })
    assert.deepEqual(engine.install('thermal_paste').missing, ['cpu'])
    assert.deepEqual(engine.install('sata_hdd').missing, ['motherboard', 'psu'])
    engine.install('motherboard')
    assert.deepEqual(engine.install('sata_hdd').missing, ['psu'])
    for (const id of ['cpu', 'psu', 'ram2', 'power', 'gpu', 'sata_hdd']) assert.ok(engine.install(id).ok)
    const blocked = engine.install('cooler', cooler)
    assert.deepEqual(blocked.missing, ['thermal_paste'])
    assert.equal(blocked.message, 'Önce işlemci üzerine termal macun uygulamalısın; aksi hâlde ısı soğutucuya aktarılamaz.')
    engine.setMode('free')
    assert.ok(engine.install('cooler', cooler).ok)
    energize(engine)
    const result = engine.runPost()
    assert.ok(result.ok)
    assert.equal(result.warnings.length, 1)
    assert.match(result.warnings[0], /aşırı ısınma/i)
    assert.ok(engine.install('thermal_paste').ok)
    assert.deepEqual(engine.runPost().warnings, [])
  })
}

test('AC ve şalter Keşiften bağımsızdır, PSU sökülünce ve yeni kurulumda sıfırlanır', () => {
  const engine = new AssemblyEngine({ mode: 'guided' })
  assert.equal(engine.connectPowerCable().ok, false)
  assert.equal(engine.togglePsuSwitch().ok, false)
  assert.ok(engine.install('psu').ok)
  energize(engine)
  engine.setMode('explore')
  assert.equal(engine.state.ac_power_cable, false)
  assert.equal(engine.state.psuSwitchOn, false)
  assert.equal(engine.runPost().message, 'Güç kablosu takılı değil')
  engine.togglePsuSwitch()
  assert.equal(engine.runPost().noPower, true)
  engine.connectPowerCable()
  assert.ok(engine.runPost().ok)
  engine.disconnectPowerCable()
  assert.equal(engine.state.post, null)
  assert.equal(engine.state.phase, 'exploring')
  assert.equal(engine.state.psuSwitchOn, true)
  engine.setMode('free')
  assert.equal(engine.state.ac_power_cable, true)
  assert.equal(engine.state.psuSwitchOn, true)
  assert.ok(engine.uninstall('psu').ok)
  assert.ok(engine.install('psu').ok)
  assert.equal(engine.state.ac_power_cable, false)
  assert.equal(engine.state.psuSwitchOn, false)
  energize(engine)
  engine.reset({ assembled: true })
  assert.equal(engine.state.ac_power_cable, false)
  assert.equal(engine.state.psuSwitchOn, false)
  assert.equal(engine.runPost().noPower, true)
})
