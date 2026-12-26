import test from 'node:test'
import assert from 'node:assert/strict'
import { createSoundEngine } from '../src/audio/soundEngine.js'
import { assemblyIds } from '../src/data/parts.js'

// Gerçek zaman beklemeden Web Audio'ya iletilen başlangıç ve bitişleri ölç.
function setup(initialState = 'running', platform = {}) {
  const events = Object.assign(new EventTarget(), platform)
  const contexts = []
  const sources = []
  const filters = []
  function parameter() {
    return {
      changes: [],
      setValueAtTime(value, time) { this.value = value; this.changes.push([value, time]) },
      linearRampToValueAtTime(value, time) { this.changes.push([value, time]) },
      exponentialRampToValueAtTime(value, time) { this.changes.push([value, time]) },
      cancelScheduledValues() {},
    }
  }
  function node() {
    return { connect: target => target, disconnect() {} }
  }
  function source() {
    const item = {
      ...node(), frequency: parameter(), playbackRate: parameter(),
      start(time = 0) { this.startTime = time },
      stop(time = 0) { this.stopTime = time },
    }
    sources.push(item)
    return item
  }
  class Audio extends EventTarget {
    constructor() {
      super()
      contexts.push(this)
    }
    state = initialState
    resumes = 0
    async resume() {
      this.resumes++
      this.state = 'running'
      this.dispatchEvent(new Event('statechange'))
    }
    currentTime = 0
    sampleRate = 48000
    createOscillator = source
    createBufferSource = source
    createBuffer(channels, length) { return { length, getChannelData: () => new Float32Array(8) } }
    createBiquadFilter() {
      const filter = { ...node(), frequency: parameter(), Q: {} }
      filters.push(filter)
      return filter
    }
    createGain() {
      const gain = parameter()
      this.master ??= gain
      return { ...node(), gain }
    }
  }
  const sound = createSoundEngine({ defaultView: events }, Audio)
  return { sound, contexts, sources, filters, interact: (type = 'keydown') => events.dispatchEvent(new Event(type)) }
}

test('İlk dokunma, işaretçi veya tuş olayı askıdaki ses bağlamını açar', () => {
  for (const type of ['touchstart', 'pointerdown', 'keydown']) {
    const { sound, contexts, interact } = setup('suspended')
    sound.effect('click')
    assert.equal(contexts.length, 0)
    interact(type)
    interact(type)
    assert.equal(contexts.length, 1)
    assert.equal(contexts[0].resumes, 1)
  }
})

test('Yeni bir etkileşim olmadan montaj, POST ve fan duraklatılan sesi sürdürür', () => {
  const { sound, contexts, interact } = setup()
  interact()
  const [ctx] = contexts
  ctx.state = 'suspended'
  sound.effect('snap')
  assert.equal(ctx.resumes, 1)
  ctx.state = 'interrupted'
  sound.post({ ok: true }, assemblyIds)
  assert.equal(ctx.resumes, 2)
  sound.setMuted(true)
  ctx.state = 'suspended'
  sound.setMuted(false)
  assert.equal(ctx.resumes, 3)
})

test('Tarayıcı sürdürmeyi reddederse sonraki etkileşim aynı bağlamı yeniden dener', async () => {
  const { contexts, interact } = setup()
  interact()
  const [ctx] = contexts
  ctx.state = 'suspended'
  ctx.dispatchEvent(new Event('statechange'))
  const resume = ctx.resume
  ctx.resume = async () => { throw new Error('NotAllowedError') }
  interact()
  await Promise.resolve()
  ctx.resume = resume
  interact()
  assert.equal(contexts.length, 1)
  assert.equal(ctx.state, 'running')
})

test('Beklemedeki resume isteği ikinci dokunmayı engellemez', () => {
  const { contexts, interact } = setup()
  interact('touchstart')
  const [ctx] = contexts
  ctx.state = 'suspended'
  ctx.dispatchEvent(new Event('statechange'))
  const resume = ctx.resume
  let finish
  ctx.resume = () => new Promise(resolve => { finish = resolve })
  interact('touchstart')
  ctx.resume = resume
  interact('touchstart')
  assert.equal(ctx.state, 'running')
  finish()
})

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

test('Mobil hareketler playback oturumunu tek kez açar ve eski iOS yolunu atlar', () => {
  for (const type of ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown']) {
    const audioSession = { type: 'auto' }
    const { interact, contexts, sources } = setup('suspended', { navigator: { audioSession, userAgent: 'iPhone' } })
    assert.equal(audioSession.type, 'auto')
    interact(type)
    interact('click')
    assert.equal(audioSession.type, 'playback')
    assert.equal(contexts.length, 1)
    assert.equal(contexts[0].resumes, 1)
    assert.equal(sources.length, 0)
  }
})

test('Eski iOS yerel sessiz WAV ve tek örnek kullanır, medya reddi Web Audio’yu engellemez', async () => {
  for (const navigator of [{ userAgent: 'iPhone' }, { platform: 'MacIntel', maxTouchPoints: 5 }]) {
    const urls = []
    const { sound, sources, interact } = setup('running', {
      navigator,
      Audio: class {
        constructor(url) { urls.push(url) }
        async play() { throw new Error('NotAllowedError') }
      },
    })
    interact('touchend')
    assert.equal(urls.length, 1)
    assert.match(urls[0], /^data:audio\/wav;base64,/)
    const wav = Buffer.from(urls[0].split(',')[1], 'base64')
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
    assert.equal(wav.readUInt32LE(4) + 8, wav.length)
    assert.equal(wav.readInt16LE(44), 0)
    assert.equal(sources[0].buffer.length, 1)
    assert.equal(sources[0].startTime, 0)
    await sound.effect('click')
    assert.ok(sources.some(item => item.type === 'triangle'))
  }
})

test('Eksik veya salt okunur tarayıcı API’leri ses ve montaj akışını bozmaz', async () => {
  const silent = createSoundEngine(undefined, null)
  silent.post({ beepPattern: 'overheat-ramp' })
  silent.stop()
  const { sound, sources, interact } = setup('running', {
    navigator: { userAgent: 'iPhone', audioSession: Object.freeze({ type: 'auto' }) },
    Audio: class { constructor() { throw new Error('Engellendi') } },
  })
  interact()
  await sound.post({ beepPattern: 'single-short' })
  assert.equal(sources.at(-1).frequency.value, 1000)
})

test('Ses resume tamamlanana kadar bekler, iptal edilen POST geç başlamaz', async () => {
  const { sound, contexts, sources, interact } = setup()
  interact()
  const [ctx] = contexts
  let resume
  ctx.resume = () => new Promise(resolve => { resume = () => { ctx.state = 'running'; resolve() } })
  ctx.state = 'interrupted'
  const first = sound.post({ beepPattern: 'single-short' })
  assert.equal(sources.length, 0)
  resume()
  await first
  assert.equal(sources.length, 1)
  ctx.state = 'suspended'
  const cancelled = sound.post({ beepPattern: 'three-short', fansSpin: true })
  sound.stop()
  resume()
  await cancelled
  assert.equal(sources.length, 1)
})

test('V4 POST kodu donanım tahmininden önceliklidir, kısa bipler 1000 Hz ve 120 ms sürer', async () => {
  for (const [beepPattern, count] of [['none', 0], ['single-short', 1], ['three-short', 3]]) {
    const { sound, sources, interact } = setup()
    interact()
    await sound.post({ ok: false, beepPattern, fansSpin: count > 0 }, [])
    const tones = sources.filter(item => item.type === 'sine')
    assert.equal(tones.length, count)
    assert.equal(sources.filter(item => item.loop).length, Number(count > 0))
    for (const [i, tone] of tones.entries()) {
      assert.equal(tone.frequency.value, 1000)
      assert.equal(tone.startTime, i * 0.25)
      assert.equal(Math.round((tone.stopTime - tone.startTime) * 1000), 120)
    }
    sound.stop(0)
    assert.ok(sources.every(item => item.stopTime === 0))
  }
})

test('Isınma fanı hızlanır, sessize alıp açmak süreyi uzatmaz ve kesintide hemen durur', async () => {
  const { sound, sources, contexts, filters, interact } = setup()
  interact()
  const [ctx] = contexts
  ctx.currentTime = 8
  await sound.post({ beepPattern: 'overheat-ramp', autoShutdownMs: 5000 }, assemblyIds)
  const [fan] = sources
  assert.ok(fan.loop)
  assert.equal(fan.stopTime, 13)
  assert.deepEqual(fan.playbackRate.changes, [[0.75, 8], [2.5, 13]])
  assert.deepEqual(filters[0].frequency.changes, [[320, 8], [3400, 13]])
  ctx.currentTime = 9
  sound.setMuted(true)
  assert.equal(fan.stopTime, 9)
  ctx.currentTime = 10
  sound.setMuted(false)
  assert.equal(sources.at(-1).stopTime, 13)
  sound.stop()
  assert.equal(sources.at(-1).stopTime, 10)
  assert.equal(sources.length, 2)
  await sound.effect('shutdown')
  assert.equal(sources.at(-1).frequency.value, 95)
  assert.equal(sources.at(-1).stopTime, 10.125)
})
