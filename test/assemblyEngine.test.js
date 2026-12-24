import test from 'node:test'
import assert from 'node:assert/strict'
import { AssemblyEngine } from '../src/logic/assemblyEngine.js'
import { parts } from '../src/data/parts.js'

test('Keşif montajı değiştirmez, modlar ve sıfırlama POST durumunu temizler', () => {
  const engine = new AssemblyEngine()
  assert.equal(engine.state.installed.length, 9)
  assert.equal(engine.runPost().status, 'POST Başarılı')
  assert.equal(engine.state.phase, 'running')
  engine.setMode('guided')
  assert.deepEqual(engine.state.installed, [])
  assert.equal(engine.runPost().errors.length, 6)
  assert.equal(engine.state.phase, 'fault')
  engine.install('psu')
  assert.equal(engine.state.post, null)
  engine.setMode('explore')
  engine.setMode('free')
  assert.deepEqual(engine.state.installed, ['psu'])
  engine.reset({ assembled: true })
  assert.equal(engine.runPost().warnings.length, 0)
  engine.powerOff()
  assert.equal(engine.state.phase, 'assembling')
  assert.equal(engine.state.installed.length, 9)
  assert.equal(engine.state.post, null)
  engine.reset()
  assert.equal(engine.state.installed.length, 0)
  assert.throws(() => engine.setMode('x'), RangeError)
})

for (const mode of ['guided', 'free']) {
  test(mode + ' yanlış sıra ve yinelenen denemelerde durumu korur', () => {
    const engine = new AssemblyEngine({ mode })
    for (const id of ['cpu', 'ram1', 'ram2', 'gpu', 'ssd', 'cooler', 'power']) {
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
  const ids = ['psu', 'motherboard', 'cpu', 'cooler', 'ram1', 'ram2', 'ssd', 'gpu', 'power']
  for (let mask = 0; mask < 2 ** ids.length; mask++) {
    const engine = new AssemblyEngine({ mode: 'free' })
    ids.forEach((id, index) => { if (mask & (1 << index)) engine.install(id) })
    const has = id => engine.state.installed.includes(id)
    const post = engine.runPost()
    const required = ['psu', 'motherboard', 'cpu', 'cooler', 'power']
    assert.equal(post.ok, required.every(has) && (has('ram1') || has('ram2')))
    assert.equal(post.warnings.length, Number(!has('gpu')) + Number(!has('ssd')))
    assert.equal(post.errors.some(error => error.includes('24 pinli') && error.includes('8 pinli')), !has('power'))
  }
})
