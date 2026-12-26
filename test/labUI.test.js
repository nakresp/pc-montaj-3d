import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { faultScenarios } from '../src/data/faultScenarios.js'

const htmlSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const cssSource = readFileSync(new URL('../src/ui/lab.css', import.meta.url), 'utf8')

// Minimal, hızlı DOM taklidi ile lab.js arayüz bağlantısını, balon clamp hesabını,
// 6 vaka akışını, 2 aşamalı ipucunu ve Tahta Modu kalıcılığını doğrular.
function createMockDOM(viewport = { width: 1280, height: 720 }) {
  const byId = new Map()
  const allElements = []

  class MockClassList {
    #set = new Set()
    add(...names) { names.forEach(n => this.#set.add(n)) }
    remove(...names) { names.forEach(n => this.#set.delete(n)) }
    toggle(name, force) {
      const on = force === undefined ? !this.#set.has(name) : Boolean(force)
      if (on) this.#set.add(name)
      else this.#set.delete(name)
      return on
    }
    contains(name) { return this.#set.has(name) }
  }

  class MockElement extends EventTarget {
    constructor(tag = 'div', id = '') {
      super()
      this.tagName = tag.toUpperCase()
      this.id = id
      this.dataset = {}
      this.style = {}
      this.attributes = new Map()
      this.classList = new MockClassList()
      this.children = []
      this.hidden = false
      this.disabled = false
      this.open = false
      this.scrollTop = 0
      this.offsetWidth = tag === 'div' && id === 'fault-bubble' ? 220 : 0
      this.offsetHeight = tag === 'div' && id === 'fault-bubble' ? 92 : 0
      this._text = ''
      this._html = ''
      this._rect = null
      if (id) byId.set(id, this)
      allElements.push(this)
    }
    get childElementCount() { return this.children.length }
    get textContent() {
      if (this.children.length && !this._text) {
        return this.children.map(c => c.textContent).join('')
      }
      return this._text
    }
    set textContent(val) {
      this._text = String(val ?? '')
      this.children = []
    }
    get innerHTML() { return this._html }
    set innerHTML(val) { this._html = String(val ?? '') }
    setAttribute(name, val) {
      const str = String(val)
      this.attributes.set(name, str)
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())
        this.dataset[camel] = str
      }
    }
    getAttribute(name) { return this.attributes.get(name) ?? null }
    removeAttribute(name) { this.attributes.delete(name) }
    append(...nodes) {
      for (const node of nodes) {
        if (node && typeof node === 'object') {
          node.parentElement = this
          this.children.push(node)
        }
      }
    }
    replaceChildren(...nodes) {
      this.children = []
      this._text = ''
      this.append(...nodes)
    }
    focus() { document.activeElement = this }
    click() {
      if (this.disabled) return
      const ev = new Event('click', { bubbles: true })
      Object.defineProperty(ev, 'target', { value: this })
      this.dispatchEvent(ev)
      if (this.parentElement) {
        const parentEv = new Event('click', { bubbles: true })
        Object.defineProperty(parentEv, 'target', { value: this })
        this.parentElement.dispatchEvent(parentEv)
      }
    }
    closest(selector) {
      if (selector === 'button' && this.tagName === 'BUTTON') return this
      return null
    }
    querySelector(selector) {
      if (selector === '.selection-label') return this._selectionLabel
      const attrMatch = selector.match(/^\[aria-controls="([^"]+)"\]$/)
      if (attrMatch) return this.children.find(c => c.getAttribute('aria-controls') === attrMatch[1]) ?? null
      return null
    }
    getBoundingClientRect() {
      if (this._rect) return this._rect
      if (this.classList.contains('topbar')) return { left: 0, top: 0, right: viewport.width, bottom: 50, width: viewport.width, height: 50 }
      if (this.id === 'fault-power-dock') return { left: viewport.width / 2 - 112, top: viewport.height - 64, right: viewport.width / 2 + 112, bottom: viewport.height - 16, width: 224, height: 48 }
      if (this.id === 'bento-panel') {
        const w = viewport.width < 1025 ? 280 : 340
        return { left: viewport.width - w - 14, top: viewport.height - 320, right: viewport.width - 14, bottom: viewport.height - 14, width: w, height: 306 }
      }
      if (this.id === 'mobile-bar') return { left: 0, top: viewport.height - 52, right: viewport.width, bottom: viewport.height, width: viewport.width, height: 52 }
      return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
    }
    showModal() { this.open = true }
    close() { this.open = false }
  }

  // index.html içindeki tüm id'leri otomatik kaydet
  for (const match of htmlSource.matchAll(/\bid="([^"]+)"/g)) {
    const id = match[1]
    if (!byId.has(id)) {
      const el = new MockElement(id.includes('btn') || id.includes('toggle') || id.includes('switch') || id.includes('close') ? 'button' : 'div', id)
      if (id.includes('card') || id.includes('dialog') || id.includes('cue') || id.includes('strip') || id.includes('dock') || id.includes('panel') || id.includes('bubble') || id.includes('toast') || id.includes('hint') || id.includes('solved') || id.includes('done') || id === 'reset-btn' || id === 'desk-actions' || id === 'selection-bar') {
        if (htmlSource.includes(`id="${id}"`) && new RegExp(`id="${id}"[^>]*\\bhidden\\b`).test(htmlSource)) {
          el.hidden = true
        }
      }
    }
  }

  const body = new MockElement('body')
  body.classList.add('workbench')
  const topbar = new MockElement('header')
  topbar.classList.add('topbar')
  const coolerControl = new MockElement('div')
  coolerControl.classList.add('cooler-control')

  const modeButtons = ['explore', 'guided', 'free', 'troubleshoot'].map(mode => {
    const btn = new MockElement('button')
    btn.classList.add('mode-btn')
    btn.dataset.mode = mode
    btn.setAttribute('aria-pressed', String(mode === 'explore'))
    return btn
  })

  const coolerButtons = ['air', 'aio'].map(opt => {
    const btn = new MockElement('button')
    btn.classList.add('cooler-seg-btn')
    btn.dataset.coolerOption = opt
    return btn
  })

  const selectionBar = byId.get('selection-bar')
  selectionBar._selectionLabel = new MockElement('span')

  const mobileBar = byId.get('mobile-bar')
  for (const target of ['bento-panel', 'stage-overlays', 'camera-dock', 'mode-switch']) {
    const btn = new MockElement('button')
    btn.setAttribute('aria-controls', target)
    btn.setAttribute('aria-expanded', 'false')
    mobileBar.append(btn)
  }

  const storage = new Map()
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, val) => storage.set(key, String(val)),
  }

  const mediaListeners = new Set()
  function matchMedia(query) {
    const evaluate = () => {
      const m = query.match(/max-width:\s*(\d+)px/)
      return m ? viewport.width <= Number(m[1]) : false
    }
    const mql = {
      get matches() { return evaluate() },
      addEventListener(type, fn) { if (type === 'change') mediaListeners.add(() => fn(mql)) },
      removeEventListener() {},
    }
    return mql
  }

  const win = Object.assign(new EventTarget(), {
    localStorage,
    matchMedia,
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
  })
  Object.defineProperties(win, {
    innerWidth: { get: () => viewport.width },
    innerHeight: { get: () => viewport.height },
  })

  const doc = {
    body,
    activeElement: null,
    getElementById: id => byId.get(id) ?? null,
    createElement: tag => new MockElement(tag),
    querySelector(sel) {
      if (sel === '.topbar') return topbar
      if (sel === '.cooler-control') return coolerControl
      if (sel.startsWith('#')) return byId.get(sel.slice(1)) ?? null
      return null
    },
    querySelectorAll(sel) {
      if (sel === '.mode-btn[data-mode]') return modeButtons
      if (sel === '.cooler-seg-btn[data-cooler-option]') return coolerButtons
      return []
    },
  }

  globalThis.window = win
  globalThis.document = doc
  globalThis.localStorage = localStorage
  globalThis.matchMedia = matchMedia

  return {
    byId, body, modeButtons, localStorage, win,
    setViewport(width, height) {
      viewport.width = width
      viewport.height = height
      for (const fn of mediaListeners) fn()
      win.dispatchEvent(new Event('resize'))
    },
  }
}

test('index.html 4. mod sekmesini, V4 sade HUD öğelerini ve Tahta Modu düğmesini içerir; ayrı log paneli içermez', () => {
  assert.match(htmlSource, /data-mode="troubleshoot"/)
  assert.match(htmlSource, /id="fault-strip"/)
  assert.match(htmlSource, /id="fault-power-dock"/)
  assert.match(htmlSource, /id="fault-panel"/)
  assert.match(htmlSource, /id="fault-bubble"/)
  assert.match(htmlSource, /id="board-mode-toggle"/)
  assert.doesNotMatch(htmlSource, /fault-log|error-console|debug-console/i)
})

test('lab.css saf siyah/beyaz kullanmaz, yalnızca GPU dostu geçişler ve reduced-motion içerir', () => {
  assert.doesNotMatch(cssSource, /#ffffff\b|#fff\b|#000000\b|#000\b/i)
  assert.match(cssSource, /prefers-reduced-motion:\s*reduce/)
  assert.match(cssSource, /font-variant-numeric:\s*tabular-nums/)
  for (const match of cssSource.matchAll(/transition:\s*([^;]+);/g)) {
    const props = match[1].split(',').map(part => part.trim().split(/\s+/)[0])
    for (const prop of props) {
      assert.ok(['transform', 'opacity', 'none'].includes(prop), 'İzin verilmeyen CSS geçiş özelliği: ' + prop)
    }
  }
})

test('V4 HUD 6 vakayı, tıkla-düzelt balonunu, 2 aşamalı ipucunu, ekran clamp sınırlarını ve Tahta Modunu yönetir', async () => {
  const dom = createMockDOM({ width: 1280, height: 720 })
  const { AssemblyEngine } = await import('../src/logic/assemblyEngine.js')
  const { createLabUI } = await import('../src/ui/lab.js')

  const engine = new AssemblyEngine()
  const listeners = new Set()
  let selectedId = null
  let camera = 'general'
  let screenPoint = { x: 640, y: 360 }
  let feedback = null

  const controller = {
    get state() {
      const snap = engine.state
      const actions = snap.fault && selectedId ? engine.getFaultPartActions(selectedId) : []
      return {
        ...snap,
        selectedId,
        selectedPart: null,
        hoveredId: null,
        hoveredPart: null,
        coolerType: 'air',
        exploded: false,
        camera,
        focusedId: null,
        doorOpen: snap.mode !== 'explore',
        faultSelection: actions.length ? { partId: selectedId, actions } : null,
        installing: null,
        shutdownPrompt: null,
        feedback,
        muted: false,
        deskMode: camera === 'desk',
        peripherals: engine.connections.links,
        monitorStatus: 'off',
      }
    },
    subscribe(fn) { listeners.add(fn); fn(this.state); return () => listeners.delete(fn) },
    notify() { for (const fn of listeners) fn(this.state) },
    setMode(mode) { selectedId = null; feedback = null; engine.setMode(mode); camera = 'general'; this.notify() },
    reset() { selectedId = null; engine.reset(); this.notify() },
    startFaultScenario(id) { selectedId = null; feedback = null; const r = engine.startFaultScenario(id); camera = 'general'; this.notify(); return r },
    revealFaultHint() { const h = engine.revealFaultHint(); if (h) this.notify(); return h },
    projectPartToScreen(id = selectedId) { return id ? screenPoint : null },
    performFaultAction(partId, actionId) {
      const res = engine.performFaultAction(partId, actionId, 'air')
      if (res.ok) selectedId = null
      feedback = res
      this.notify()
      return res
    },
    triggerPower() {
      selectedId = null
      const res = engine.runPost()
      if (res.monitorScreen && res.monitorScreen !== 'off') camera = 'desk'
      feedback = res
      this.notify()
      return res
    },
    setCamera(id) { camera = id; this.notify() },
    focusDeskView() { camera = 'desk'; this.notify() },
    focusRearIO() { camera = 'rearIO'; this.notify() },
    selectPart(id) { selectedId = id; this.notify() },
    canInstall: id => engine.canInstall(id),
    toggleMute: () => false,
    toggleDoor() {},
    setExploded() {},
    setCooler() {},
    zoomIn() {},
    zoomOut() {},
    resetCamera() { camera = 'general'; this.notify() },
  }

  const ui = createLabUI(controller)
  const { byId, body, modeButtons, localStorage } = dom

  // 1) Varsayılan Keşif modunda V4 öğeleri gizlidir
  assert.equal(byId.get('fault-strip').hidden, true)
  assert.equal(byId.get('fault-power-dock').hidden, true)
  assert.equal(byId.get('fault-panel').hidden, true)
  assert.equal(byId.get('fault-bubble').hidden, true)

  // 2) Tek tık Tahta Modu localStorage'a kaydedilir
  assert.equal(body.dataset.boardMode, 'false')
  byId.get('board-mode-toggle').click()
  assert.equal(body.dataset.boardMode, 'true')
  assert.equal(localStorage.getItem('pc-montaj-board-mode'), 'true')

  // 3) 4. sekme (Arıza Teşhis) seçildiğinde 1. vaka ve 3 sabit HUD elemanı açılır
  modeButtons.find(btn => btn.dataset.mode === 'troubleshoot').click()
  assert.equal(body.dataset.mode, 'troubleshoot')
  assert.equal(byId.get('fault-strip').hidden, false)
  assert.equal(byId.get('fault-power-dock').hidden, false)
  assert.equal(byId.get('fault-panel').hidden, false)
  assert.equal(byId.get('part-card').hidden, true)
  assert.equal(byId.get('post-card').hidden, true)
  assert.equal(byId.get('warning-card').hidden, true)
  assert.equal(byId.get('fault-dots').children.length, 6)

  // 4) 2 aşamalı ipucu (1/2 -> 2/2 -> kilitli)
  assert.equal(byId.get('fault-hint-label').textContent, 'İpucu Al (1/2)')
  assert.equal(byId.get('fault-hint-box').hidden, true)
  byId.get('fault-hint-btn').click()
  assert.equal(byId.get('fault-hint-box').hidden, false)
  assert.equal(byId.get('fault-hint-list').children.length, 1)
  assert.equal(byId.get('fault-hint-label').textContent, 'İpucu Al (2/2)')
  byId.get('fault-hint-btn').click()
  assert.equal(byId.get('fault-hint-list').children.length, 2)
  assert.equal(byId.get('fault-hint-btn').disabled, true)

  // 5) Parça seçildiğinde 1–2 butonlu balon tüm cihaz kırılımlarında ekran içinde clamp edilir
  for (const [w, h, pt] of [
    [320, 568, { x: 4, y: 8 }],
    [375, 667, { x: 370, y: 660 }],
    [768, 1024, { x: 760, y: 990 }],
    [1280, 720, { x: 1275, y: 710 }],
    [1366, 768, { x: 2, y: 12 }],
    [1920, 1080, { x: 1910, y: 1070 }],
  ]) {
    dom.setViewport(w, h)
    screenPoint = pt
    controller.selectPart('ram1')
    const bubble = byId.get('fault-bubble')
    assert.equal(bubble.hidden, false)
    assert.ok(bubble.children.length === 0 || byId.get('fault-bubble-actions').children.length >= 1)
    assert.ok(byId.get('fault-bubble-actions').children.length <= 2)
    const match = bubble.style.transform.match(/translate3d\((-?\d+)px,\s*(-?\d+)px/)
    assert.ok(match, `${w}x${h} için translate3d üretilmeli`)
    const [, tx, ty] = match.map(Number)
    assert.ok(tx >= 12 && tx + 220 <= w - 12, `${w}x${h} yatay taşma: ${tx}`)
    assert.ok(ty >= 60 && ty + 92 <= h - 10, `${w}x${h} dikey taşma: ${ty}`)
  }

  // Konum null dönerse balon gizlenir
  screenPoint = null
  controller.notify()
  assert.equal(byId.get('fault-bubble').hidden, true)
  screenPoint = { x: 520, y: 340 }

  // 6) Altı vakanın tamamını balon butonları ve Sistemi Test Et butonuyla çözüp laboratuvar özetini doğrula
  dom.setViewport(1280, 720)
  for (let index = 0; index < faultScenarios.length; index++) {
    const current = faultScenarios[index]
    if (controller.state.fault.scenarioId !== current.id) {
      byId.get('fault-dots').children[index].click()
    }
    assert.equal(controller.state.fault.scenarioId, current.id)
    byId.get('fault-test-btn').click()
    assert.equal(byId.get('fault-status-pill').dataset.tone, 'coral')

    for (const step of current.solution.actions) {
      const pickTarget = step.partId === 'thermal_paste' || (step.partId === 'cooler' && step.actionId === 'install')
        ? 'cpu'
        : step.partId
      controller.selectPart(pickTarget)
      assert.equal(byId.get('fault-bubble').hidden, false)
      const actionBtn = byId.get('fault-bubble-actions').children.find(b => b.textContent)
      assert.ok(actionBtn)
      actionBtn.click()
      // İşlem sonrası balon otomatik kapanır ve kısa toast gösterilir
      assert.equal(byId.get('fault-bubble').hidden, true)
      assert.equal(byId.get('mobile-toast').hidden, false)
    }

    engine.advanceFault(4000)
    byId.get('fault-test-btn').click()
    assert.equal(controller.state.fault.completed, true)
    assert.equal(byId.get('fault-status-pill').dataset.tone, 'emerald')
    assert.equal(byId.get('fault-solved-box').hidden, false)

    if (index < faultScenarios.length - 1) {
      assert.equal(byId.get('fault-all-done').hidden, true)
      assert.equal(byId.get('fault-next-label').textContent, 'Sonraki Vaka')
      byId.get('fault-next-btn').click()
      assert.equal(controller.state.fault.scenarioId, faultScenarios[index + 1].id)
    } else {
      assert.equal(byId.get('fault-all-done').hidden, false)
      assert.match(byId.get('fault-total-stars').textContent, /\/ 18$/)
    }
  }

  // Mevcut V1–V3 modlarına sorunsuz geri döner
  modeButtons.find(btn => btn.dataset.mode === 'guided').click()
  assert.equal(body.dataset.mode, 'guided')
  assert.equal(byId.get('fault-strip').hidden, true)
  assert.equal(byId.get('fault-power-dock').hidden, true)
  assert.equal(byId.get('fault-panel').hidden, true)

  ui.destroy()
})
