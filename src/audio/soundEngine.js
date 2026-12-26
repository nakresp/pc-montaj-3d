// Tüm süreler saniye. Uzun ve kısa bipler aynı AudioContext saatiyle sıralanır.
const patterns = {
  ram: [0.38, 0.38, 0.38],
  gpu: [0.38, 0.1, 0.1, 0.1],
  fault: [0.065, 0.065, 0.065],
  success: [0.12],
}

// Tanı metinlerinden bağımsız ses önceliği. GPU uyarısı sistemi durdurmaz.
export function postCode(result, installed) {
  if (result.noPower || !installed.includes('psu') || !installed.includes('power')) return 'noPower'
  if (!installed.includes('ram1') && !installed.includes('ram2')) return 'ram'
  if (!result.ok) return 'fault'
  return installed.includes('gpu') ? 'success' : 'gpu'
}

export function createSoundEngine(events, Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
  let context
  let master
  let noise
  let muted = false
  let running = false
  let fan = null
  const voices = new Set()
  const target = events.defaultView ?? events
  const gestures = ['pointerdown', 'touchstart', 'touchend', 'keydown', 'click']

  function listenForGesture() {
    if (context?.state === 'running' || context?.state === 'closed') return
    for (const event of gestures) {
      target.addEventListener(event, unlock, { once: true, capture: true, passive: true })
    }
  }

  // Montaj animasyonu bittiğinde ilk etkileşimin üzerinden zaman geçmiş olabilir.
  async function resumeIfNeeded() {
    if (context.state !== 'suspended' && context.state !== 'interrupted') return
    try {
      await context.resume()
    } catch {
      // Tarayıcı yeni bir kullanıcı etkileşimi isteyebilir.
      listenForGesture()
    }
  }

  function unlock() {
    if (context?.state === 'running') return
    try {
      if (!context) {
        context = new Audio()
        context.addEventListener('statechange', listenForGesture)
        master = context.createGain()
        master.gain.value = muted ? 0 : 1
        master.connect(context.destination)
        noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      resumeIfNeeded()
      // İlk istek beklemede kalırsa aynı türden sonraki hareketi de yakala.
      listenForGesture()
      if (running) startFan()
    } catch {
      // Tarayıcı ses başlatmayı reddederse montaj ve POST çalışmaya devam eder.
      context = null
      listenForGesture()
    }
  }
  if (Audio) listenForGesture()

  function filteredNoise(frequency, loop = false) {
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = loop
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = frequency
    filter.Q.value = 0.6
    source.connect(filter)
    return { source, filter }
  }

  function play(source, output, delay, duration, volume, attack, hold) {
    const gain = context.createGain()
    const start = context.currentTime + delay
    const end = start + duration
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + attack)
    if (hold) gain.gain.setValueAtTime(volume, end - 0.012)
    gain.gain.exponentialRampToValueAtTime(0.00001, end)
    output.connect(gain).connect(master)
    voices.add(source)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    source.start(start)
    source.stop(end)
  }

  function tone(frequency, delay, duration, volume, hold = false) {
    const source = context.createOscillator()
    source.type = hold ? 'sine' : 'triangle'
    source.frequency.value = frequency
    play(source, source, delay, duration, volume, 0.004, hold)
  }

  function hiss(frequency, delay, duration, volume, attack) {
    const { source, filter } = filteredNoise(frequency)
    play(source, filter, delay, duration, volume, attack, false)
  }

  function effect(kind, delay = 0) {
    if (!context || muted) return
    resumeIfNeeded()
    switch (kind) {
      case 'snap':
        hiss(3200, delay, 0.055, 0.21, 0.001)
        tone(235, delay + 0.008, 0.11, 0.105)
        hiss(1450, delay + 0.028, 0.065, 0.14, 0.002)
        break
      case 'paste':
        hiss(750, delay, 0.21, 0.12, 0.04)
        break
      case 'click':
        hiss(1900, delay, 0.065, 0.105, 0.002)
        tone(490, delay, 0.05, 0.033)
        break
      case 'warning':
        tone(235, delay, 0.13, 0.045, true)
        tone(186, delay + 0.18, 0.15, 0.045, true)
        break
      case 'slide':
        hiss(1050, delay, 0.53, 0.08, 0.14)
        break
    }
  }

  function startFan() {
    if (!context || muted || fan) return
    resumeIfNeeded()
    const { source, filter } = filteredNoise(280, true)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0, context.currentTime)
    gain.gain.linearRampToValueAtTime(0.043, context.currentTime + 0.6)
    filter.connect(gain).connect(master)
    source.start()
    fan = { source, gain }
  }

  function silence(duration) {
    if (!context) return
    for (const source of voices) source.stop()
    voices.clear()
    if (!fan) return
    const { source, gain } = fan
    fan = null
    const now = context.currentTime
    const current = gain.gain.value
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(current, now)
    gain.gain.linearRampToValueAtTime(0, now + duration)
    // Kapanış sürerken sessize alınırsa azalan fan sesini de iptal et.
    voices.add(source)
    source.onended = () => {
      voices.delete(source)
      source.disconnect()
      gain.disconnect()
    }
    source.stop(now + duration)
  }

  function stop(duration = 0.1) {
    running = false
    silence(duration)
  }

  function post(result, installed) {
    stop()
    running = result.ok
    if (!context || muted) return
    resumeIfNeeded()
    const code = postCode(result, installed)
    if (code === 'noPower') return effect('click')
    let delay = 0
    for (const length of patterns[code]) {
      tone(code === 'success' ? 1000 : 780, delay, length, 0.045, true)
      delay += length + (code === 'fault' ? 0.055 : 0.13)
    }
    if (installed.includes('cooler') && !installed.includes('thermal_paste')) effect('warning', delay)
    if (running) startFan()
  }

  function setMuted(value) {
    muted = Boolean(value)
    if (context) {
      master.gain.setValueAtTime(muted ? 0 : 1, context.currentTime)
      if (muted) silence(0)
      else if (running) startFan()
    }
    return muted
  }

  return { effect, post, stop, setMuted, isMuted: () => muted }
}
