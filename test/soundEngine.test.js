import test from 'node:test'
import assert from 'node:assert/strict'
import { createSoundEngine } from '../src/audio/soundEngine.js'
import { assemblyIds } from '../src/data/parts.js'

// Gerçek zaman beklemeden Web Audio'ya iletilen başlangıç ve bitişleri ölç.
function setup() {
  const events = new EventTarget()
  const contexts = []
  const sources = []
  function node() {
    return { connect: target => target, disconnect() {} }
  }
  function source() {
    const item = {
      ...node(), frequency: {},
      start(time = 0) { this.startTime = time },
      stop(time = 0) { this.stopTime = time },
    }
    sources.push(item)
    return item
  }
  class Audio {
    constructor() { contexts.push(this) }
    state = 'running'
    currentTime = 0
    sampleRate = 48000
    createOscillator = source
    createBufferSource = source
    createBuffer() { return { getChannelData: () => new Float32Array(8) } }
    createBiquadFilter() { return { ...node(), frequency: {}, Q: {} } }
    createGain() {
      const gain = {
        setValueAtTime(value) { this.value = value },
        linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {},
      }
      this.master ??= gain
      return { ...node(), gain }
    }
  }
  const sound = createSoundEngine(events, Audio)
  return { sound, contexts, sources, interact: () => events.dispatchEvent(new Event('keydown')) }
}

test('İlk etkileşim tek ses bağlamı açar, sessiz mod fanı ve sıradaki bipleri keser', () => {
  const { sound, contexts, sources, interact } = setup()
  assert.equal(contexts.length, 0)
  interact()
  interact()
  assert.equal(contexts.length, 1)
  sound.post({ ok: true }, assemblyIds.filter(id => id !== 'gpu'))
  assert.equal(sources.filter(item => item.loop).length, 1)
  sound.setMuted(true)
  assert.equal(contexts[0].master.value, 0)
  assert.ok(sources.every(item => item.stopTime === 0))
  const count = sources.length
  sound.effect('snap')
  assert.equal(sources.length, count)
  sound.setMuted(false)
  assert.equal(sources.length, count + 1)
  assert.equal(sources.at(-1).loop, true)
  sound.stop(0.12)
  assert.equal(sources.at(-1).stopTime, 0.12)
  sound.setMuted(true)
  sound.setMuted(false)
  assert.equal(sources.length, count + 1)
})

test('POST güçsüzken yalnızca klik, diğer durumlarda tanıya uygun bip üretir', () => {
  for (const [missing, ok, duration] of [
    [[], true, [120]],
    [['ram1', 'ram2'], false, [380, 380, 380]],
    [['gpu'], true, [380, 100, 100, 100]],
    [['cooler'], false, [65, 65, 65]],
    [['power'], false, []],
    [['psu', 'ram1', 'ram2'], false, []],
  ]) {
    const { sound, sources, interact } = setup()
    interact()
    sound.post({ ok }, assemblyIds.filter(id => !missing.includes(id)))
    const beeps = sources.filter(item => item.type === 'sine')
    assert.deepEqual(beeps.map(item => Math.round((item.stopTime - item.startTime) * 1000)), duration)
    if (!missing.length) assert.equal(beeps[0].frequency.value, 1000)
    if (!duration.length) assert.ok(sources.some(item => item.type === 'triangle'))
    assert.equal(sources.some(item => item.loop), ok)
  }
})

test('Tüm parçalar takılı olsa da AC yokken yalnızca boş tuş tıkı duyulur', () => {
  const { sound, sources, interact } = setup()
  interact()
  sound.post({ ok: false, noPower: true }, assemblyIds)
  assert.equal(sources.some(item => item.loop || item.type === 'sine'), false)
  assert.ok(sources.some(item => item.type === 'triangle'))
})
