import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three'
import { assemblyIds, coolers, parts, rearPorts } from '../src/data/parts.js'
import { mounts } from '../src/data/layout.js'

// WebGL olmadan gerçek geometrileri, kamera ışınlarını ve animasyonları sınar.
// Yalnızca CanvasTexture üzerindeki 2B baskılar için boş bir çizim bağlamı yeterli.
const context = {
  fillRect() {}, fillText() {}, beginPath() {}, moveTo() {}, lineTo() {},
  closePath() {}, ellipse() {}, roundRect() {}, stroke() {}, fill() {},
}
globalThis.document = { createElement: () => ({ getContext: () => context }) }
const { createController } = await import('../src/controller.js')
const { createComputer } = await import('../src/scene/components.js')
const { explodedView } = await import('../src/scene/explode.js')

function lab() {
  const canvas = Object.assign(new EventTarget(), {
    ownerDocument: new EventTarget(), style: {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }),
    setPointerCapture() {}, releasePointerCapture() {},
  })
  const camera = new PerspectiveCamera(28, 1, 1, 6000)
  camera.position.z = 1000
  const computer = createComputer(new Scene())
  const runtime = createController(computer, camera, canvas, { matches: true })
  runtime.resize(1000, 800, 800)
  function frame() {
    runtime.update(1 / 60)
    computer.pc.updateMatrixWorld()
    camera.updateMatrixWorld()
  }
  function click(x, y, z) {
    frame()
    const point = new Vector3(x, y, z).project(camera)
    for (const type of ['pointerdown', 'pointerup']) {
      canvas.dispatchEvent(Object.assign(new Event(type), {
        pointerId: 1, button: 0, isPrimary: true, pointerType: 'mouse',
        clientX: (1 + point.x) * 500, clientY: (1 - point.y) * 400,
      }))
    }
    return runtime.api.state.selectedId
  }
  return { ...computer, api: runtime.api, frame, click }
}

test('Keşif ayrıntıları dokuz montaj adımından ayrıdır ve gerçek yüzeylerinden seçilir', () => {
  const { api, click, components } = lab()
  assert.equal(assemblyIds.length, 9)
  api.setCamera('board')
  assert.equal(click(-48, 55, -59), 'northbridge')
  assert.equal(click(11, 17, -59), 'southbridge')
  api.setCamera('rear')
  for (const x of [-68, -46]) {
    for (const y of [183, 133, 122]) assert.equal(click(-219, y, x), 'usb_a')
  }
  for (const [id, y, z] of [
    ['motherboard_hdmi', 160, -68], ['motherboard_dp', 160, -46],
    ['usb_c', 94, -68], ['rj45', 94, -47],
    ['audio_in', 55, -71], ['audio_out', 55, -57], ['audio_mic', 55, -43],
    ['gpu_hdmi', -22, -35], ['gpu_dp', -22, -7], ['gpu_dp', -22, 21], ['gpu_dp', -22, 49],
  ]) {
    assert.equal(click(-219, y, z), id)
    assert.equal(api.state.selectedPart, rearPorts[id])
  }
  api.setCamera('general')
  assert.equal(click(93, -171, 91), 'sata_hdd')
  api.setExploded(true)
  assert.equal(click(-485, 90, 566), 'thermal_paste')
  api.setMode('guided')
  assert.equal(components.sata_hdd.visible, false)
  for (const id of Object.keys(parts)) {
    if (parts[id].detailOf) assert.equal(api.canInstall(id).ok, false)
  }
})

test('POST yalnızca seçilen soğutmanın fanlarını çalıştırır', async () => {
  const { api, pc, frame, click } = lab()
  const air = pc.getObjectByName('air').getObjectByName('rotor')
  const aio = pc.getObjectByName('aio').getObjectsByProperty('name', 'rotor')
  assert.equal(aio.length, 2)
  assert.throws(() => api.setCooler('unknown'), RangeError)
  api.selectPart('cooler')
  assert.equal(api.runPost().ok, true)
  frame()
  assert.ok(air.rotation.z < 0)
  const angle = air.rotation.z
  assert.ok(aio.every(rotor => rotor.rotation.z === 0))
  api.setCooler('aio')
  frame()
  assert.equal(api.state.selectedPart, coolers.aio)
  assert.equal(air.rotation.z, angle)
  assert.ok(aio.every(rotor => rotor.rotation.z < 0))
  api.powerOff()
  const stopped = aio[0].rotation.z
  frame()
  assert.ok(aio.every(rotor => rotor.rotation.z === stopped))
  api.setMode('free')
  for (const id of assemblyIds) {
    const result = api.install(id)
    frame()
    const installed = await result
    assert.equal(installed.ok, true)
    if (id === 'cooler') assert.ok(installed.message.includes(coolers.aio.ad))
  }
  assert.equal(api.runPost().ok, true)
  frame()
  api.setCamera('rear')
  assert.equal(click(-219, -22, -35), 'gpu_hdmi')
  assert.equal(click(-219, 94, -68), 'usb_c')
  assert.equal(air.rotation.z, 0)
  assert.ok(aio.every(rotor => rotor.rotation.z < 0))
})

test('HDD iki kadrajda da açılıp kapanırken diğer bileşenlere çarpmaz', () => {
  const { pc, components } = createComputer(new Scene())
  const spread = explodedView(pc, { matches: false })
  const drive = components.sata_hdd
  const others = Object.values(components).filter(item => item !== drive)
  const diskBox = new Box3()
  const otherBox = new Box3()
  for (const portrait of [false, true]) {
    const rig = { portrait, setExploded() {} }
    for (const open of [true, false]) {
      for (let frame = 0; frame < 101; frame++) {
        spread(1 / 60, open, rig)
        pc.updateMatrixWorld()
        diskBox.setFromObject(drive)
        for (const other of others) {
          assert.equal(diskBox.intersectsBox(otherBox.setFromObject(other)), false, other.name)
        }
      }
    }
    for (const [id, position] of Object.entries(mounts)) {
      assert.deepEqual(components[id].position.toArray(), position)
    }
  }
})
