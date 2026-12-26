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

function lab(reduced = true) {
  const canvas = Object.assign(new EventTarget(), {
    ownerDocument: new EventTarget(), style: {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }),
    setPointerCapture() {}, releasePointerCapture() {},
  })
  const camera = new PerspectiveCamera(28, 1, 1, 6000)
  camera.position.z = 1000
  const computer = createComputer(new Scene())
  const runtime = createController(computer, camera, canvas, { matches: reduced })
  runtime.resize(1000, 800, 800)
  function frame(delta = 1 / 60) {
    runtime.update(delta)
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
  return { ...computer, api: runtime.api, camera, canvas, frame, click }
}

test('Odak parça merkezini izler, yakınlaştırma kasaya girmez ve hazır açılar geri döner', () => {
  const { api, camera, pc, frame } = lab(false)
  frame(1)
  const initial = camera.position.clone()
  const center = new Box3().setFromObject(pc.getObjectByName('bios_chip')).getCenter(new Vector3())
  const distance = () => camera.position.distanceTo(center) / camera.zoom
  assert.ok(api.focusPart('bios_chip'))
  frame(0.4)
  const halfway = distance()
  frame(0.4)
  assert.ok(halfway < initial.distanceTo(center) && halfway > distance())
  const projected = center.clone().project(camera)
  assert.ok(Math.hypot(projected.x, projected.y) < 1e-6)
  assert.equal(api.state.focusedId, 'bios_chip')
  const focused = distance()
  for (let i = 0; i < 40; i++) api.zoomIn()
  frame(0.3)
  assert.ok(distance() < focused && distance() >= 36 - 1e-6)
  assert.ok(camera.position.z > new Box3().setFromObject(pc).max.z)
  for (let i = 0; i < 40; i++) api.zoomOut()
  frame(0.3)
  assert.ok(distance() > focused && distance() <= 4500 + 1e-6)
  api.setCamera('rear')
  frame(1)
  assert.equal(api.state.focusedId, null)
  assert.equal(api.state.camera, 'rear')
  api.resetCamera()
  frame(1)
  assert.ok(camera.position.distanceTo(initial) < 1e-6)
  assert.equal(camera.zoom, 1)
  api.setMode('free')
  assert.equal(api.focusPart('bios_chip'), false)
})

test('Çift tıklama Keşifte işaret edilen USB-A yuvasını merkezler', () => {
  const { api, camera, canvas, frame } = lab()
  const socket = new Vector3(-219, 122, -46)
  for (const mode of ['explore', 'guided']) {
    api.setMode(mode)
    api.reset({ assembled: true })
    api.setCamera('rear')
    frame()
    const point = socket.clone().project(camera)
    canvas.dispatchEvent(Object.assign(new Event('dblclick'), {
      button: 0, clientX: (1 + point.x) * 500, clientY: (1 - point.y) * 400,
    }))
    frame()
    assert.equal(api.state.focusedId, mode === 'explore' ? 'usb_a' : null)
    if (mode === 'explore') {
      const centered = socket.clone().project(camera)
      assert.ok(Math.hypot(centered.x, centered.y) < 1e-6)
    }
  }
})

test('Montaj vidaları yerleşme anında görünür, parçayla taşınır ve sökülünce gizlenir', async () => {
  const { api, components, frame } = lab(false)
  const ids = ['motherboard', 'psu', 'ssd', 'gpu', 'sata_hdd']
  const screws = id => components[id].getObjectByName('mounting-screws')
  const local = id => components[id].worldToLocal(screws(id).getWorldPosition(new Vector3()))
  api.setMode('free')
  for (const id of ids) {
    assert.equal(screws(id).visible, false)
    const done = api.install(id)
    frame(0.41)
    assert.equal(screws(id).visible, false)
    frame(0.42)
    assert.ok((await done).ok)
    assert.equal(screws(id).visible, true)
  }
  const offsets = ids.map(local)
  api.setMode('explore')
  api.setExploded(true)
  frame(2)
  ids.forEach((id, i) => assert.ok(local(id).distanceTo(offsets[i]) < 1e-6))
  api.setMode('free')
  assert.equal(api.uninstall('motherboard').ok, false)
  for (const id of ids.reverse()) {
    assert.ok(api.uninstall(id).ok)
    assert.equal(screws(id).visible, false)
  }
})

test('Keşif ayrıntıları on bir montaj adımından ayrıdır ve gerçek yüzeylerinden seçilir', () => {
  const { api, click, components } = lab()
  assert.equal(assemblyIds.length, 11)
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

test('CMOS pili ve BIOS entegresi anakartla taşınır ve ayrı ayrı vurgulanır', () => {
  const { api, components, frame, click } = lab()
  const board = components.motherboard
  const battery = board.getObjectByName('cmos_battery')
  const chip = board.getObjectByName('bios_chip')
  const surface = item => item.localToWorld(new Vector3(0, 0, 4))
  const highlighted = item => item.children.some(mesh => mesh.material.emissive?.getHex() === 0x108d78)
  const offsets = [battery, chip].map(item => board.worldToLocal(surface(item)))
  for (const exploded of [false, true, false]) {
    api.setExploded(exploded)
    frame()
    api.setCamera('board')
    frame()
    for (const [index, item] of [battery, chip].entries()) {
      const point = surface(item)
      assert.ok(board.worldToLocal(point.clone()).distanceTo(offsets[index]) < 1e-6)
      assert.equal(click(...point.toArray()), item.name)
      assert.equal(api.state.selectedPart, parts[item.name])
      assert.equal(highlighted(item), true)
      assert.equal(highlighted(item === battery ? chip : battery), false)
    }
  }
  api.selectPart(null)
  assert.equal(highlighted(chip), false)
  api.setMode('guided')
  api.reset({ assembled: true })
  api.setCamera('board')
  frame()
  assert.equal(click(...surface(battery).toArray()), 'motherboard')
  assert.equal(click(...surface(chip).toArray()), 'motherboard')
})

function energize(api) {
  assert.ok(api.connectPowerCable().ok)
  assert.ok(api.togglePsuSwitch().ok)
}

test('POST yalnızca seçilen soğutmanın fanlarını çalıştırır', async () => {
  const { api, pc, frame, click } = lab()
  const air = pc.getObjectByName('air').getObjectByName('rotor')
  const aio = pc.getObjectByName('aio').getObjectsByProperty('name', 'rotor')
  assert.equal(aio.length, 2)
  assert.throws(() => api.setCooler('unknown'), RangeError)
  api.selectPart('cooler')
  energize(api)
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
  energize(api)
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

test('F_PANEL kartla birlikte taşınır, etiketi ve pinleri Keşifte seçilir', () => {
  const { api, components, click, frame } = lab()
  const header = components.motherboard.getObjectByName('f_panel')
  assert.ok(header)
  for (const exploded of [false, true]) {
    api.setExploded(exploded)
    frame()
    api.setCamera('board')
    frame()
    for (const [y, z] of [[0, 3], [-11, 1], [-3.2, 11]]) {
      const point = header.localToWorld(new Vector3(0, y, z))
      assert.equal(click(...point.toArray()), 'f_panel')
      assert.ok(header.children.some(mesh => mesh.material.emissive?.getHex() === 0x108d78))
    }
  }
})

test('Macun ve HDD bağımsız yerleşir ve modlar arasında korunur', async () => {
  const { api, components, click, frame } = lab()
  api.setMode('guided')
  for (const id of ['motherboard', 'cpu', 'psu']) {
    const result = api.install(id)
    frame()
    assert.ok((await result).ok)
  }
  assert.equal(components.thermal_paste.visible, false)
  assert.equal(components.sata_hdd.visible, false)
  for (const [id, x, y, z] of [['thermal_paste', -93, 125, -58.5], ['sata_hdd', 93, -170, 96]]) {
    assert.ok(api.selectPart(id).ok)
    click(x, y, z)
    assert.equal(api.state.installing, id)
    frame()
    assert.ok(api.state.installed.includes(id))
    assert.equal(components[id].visible, true)
    assert.deepEqual(components[id].position.toArray(), mounts[id])
  }
  api.setMode('explore')
  api.setMode('free')
  assert.equal(components.sata_hdd.visible, true)
  assert.equal(components.thermal_paste.visible, true)
  api.reset()
  assert.equal(components.sata_hdd.visible, false)
  assert.equal(components.thermal_paste.visible, false)
})

test('Fiziksel güç ve Reset düğmeleri, onay iptali, yumuşak duruş ve yeniden POST', () => {
  const { api, pc, click, frame } = lab(false)
  const fan = pc.getObjectByName('cpu-fan').getObjectByName('rotor')
  const power = pc.getObjectByName('power-led').material
  const disk = pc.getObjectByName('hdd-led').material
  const press = name => click(...pc.getObjectByName(name).localToWorld(new Vector3(0, 0, 2)).toArray())
  energize(api)
  api.setCamera('front')
  frame(1)
  press('reset-button')
  assert.equal(api.state.feedback.message, 'Sistem kapalıyken Reset düğmesi çalışmaz.')
  assert.equal(power.emissiveIntensity, 0)
  press('power-button')
  assert.equal(api.state.phase, 'running')
  const full = power.emissiveIntensity
  assert.ok(full > 0 && disk.emissiveIntensity > 0)
  frame(0.13)
  assert.equal(disk.emissiveIntensity, 0)
  frame(0.13)
  assert.ok(disk.emissiveIntensity > 0)
  assert.equal(power.emissiveIntensity, full)
  press('power-button')
  assert.equal(api.state.shutdownPrompt, 'Sistem şu an çalışıyor. Bilgisayarı kapatmak istiyor musun?')
  assert.equal(api.state.phase, 'running')
  api.confirmShutdown(false)
  assert.equal(api.state.shutdownPrompt, null)
  const original = api.state.post
  press('reset-button')
  assert.equal(api.state.phase, 'resetting')
  assert.equal(api.state.post, null)
  assert.equal(power.emissiveIntensity, 0)
  assert.equal(disk.emissiveIntensity, 0)
  frame(0.5)
  assert.equal(api.state.phase, 'running')
  assert.notEqual(api.state.post, original)
  assert.deepEqual(api.state.installed, assemblyIds)
  assert.ok(api.triggerPower().requiresConfirmation)
  api.confirmShutdown(true)
  assert.equal(api.state.phase, 'shuttingDown')
  const start = fan.rotation.z
  frame(0.2)
  const mid = fan.rotation.z
  assert.ok(power.emissiveIntensity > 0 && power.emissiveIntensity < full)
  frame(0.2)
  assert.ok(start - mid > mid - fan.rotation.z && mid > fan.rotation.z)
  frame(0.6)
  assert.equal(api.state.phase, 'exploring')
  assert.equal(power.emissiveIntensity, 0)
  assert.equal(disk.emissiveIntensity, 0)
  const stopped = fan.rotation.z
  frame()
  assert.equal(fan.rotation.z, stopped)
  api.triggerPower()
  api.triggerReset()
  api.setMode('guided')
  frame(1)
  assert.equal(api.state.post, null)
  assert.equal(api.state.phase, 'assembling')
})

test('Depolamasız POST disk LED’ini yakmaz, her iki disk de etkinlik üretir', async () => {
  const { api, frame, pc } = lab()
  const disk = pc.getObjectByName('hdd-led').material
  api.setMode('free')
  for (const drive of [null, 'ssd', 'sata_hdd']) {
    api.reset()
    for (const id of ['motherboard', 'psu', 'cpu', 'cooler', 'ram1', 'power', drive].filter(Boolean)) {
      const result = api.install(id)
      frame()
      assert.ok((await result).ok)
    }
    energize(api)
    assert.ok(api.triggerPower().ok)
    const values = new Set()
    for (let i = 0; i < 300; i++) {
      frame()
      if (i > 90) values.add(disk.emissiveIntensity)
    }
    assert.ok(values.has(0))
    assert.equal(values.size, drive ? 2 : 1)
  }
})

test('Ön paneldeki dört port Keşifte seçilir, vurgulanır ve üstten odaklanır', () => {
  const { api, pc, frame, click, camera } = lab()
  for (const [id, z, header] of [
    ['front_usb_a', -10, 'USB Header'], ['front_usb_a', -33, 'USB Header'],
    ['front_usb_c', -54, 'USB Header'], ['front_audio', -74, 'HD_AUDIO'],
  ]) {
    api.setCamera('front')
    assert.equal(click(174, 229, z), id)
    assert.ok(api.state.selectedPart.montajIpucu.includes(header))
    const port = pc.getObjectByName(id)
    const highlighted = port.getObjectsByProperty('isMesh', true)
      .some(item => item.material.emissive?.getHex() === 0x108d78)
    assert.ok(highlighted)
    assert.ok(api.focusPart(id))
    frame()
    const center = new Box3().setFromObject(port).getCenter(new Vector3())
    assert.ok(camera.position.y > center.y)
    const projected = center.project(camera)
    assert.ok(Math.hypot(projected.x, projected.y) < 1e-6)
    assert.equal(click(174, 229, z), id)
  }
  api.setMode('guided')
  api.setCamera('front')
  assert.equal(click(174, 229, -54), null)
})

test('İç kablolar iki uç oturunca görünür, açılım boyunca gizlenir ve yeniden kullanılır', async () => {
  const { api, pc, frame } = lab(false)
  const loom = pc.getObjectByName('internal-cables')
  const lines = loom.children.filter(item => item.geometry?.type === 'TubeGeometry')
  const geometries = lines.map(line => line.geometry)
  const visible = () => lines.filter(line => line.visible).map(line => line.name)
  const board = ['atx-24', 'eps-8']
  const gpu = [...board, 'pcie-8']
  const all = [...gpu, 'sata-data', 'sata-power']
  assert.deepEqual(visible(), all)
  for (const open of [true, false]) {
    api.setExploded(open)
    frame(0.6)
    assert.equal(loom.visible, false)
    frame(1.2)
    assert.equal(loom.visible, !open)
  }
  api.setMode('free')
  assert.deepEqual(visible(), [])
  for (const [id, expected] of [['motherboard', []], ['psu', board], ['gpu', gpu], ['sata_hdd', all]]) {
    const before = visible()
    const done = api.install(id)
    frame(0.4)
    assert.deepEqual(visible(), before)
    frame(0.5)
    assert.ok((await done).ok)
    assert.deepEqual(visible(), expected)
  }
  assert.ok(api.uninstall('sata_hdd').ok)
  assert.deepEqual(visible(), gpu)
  assert.ok(api.uninstall('gpu').ok)
  assert.deepEqual(visible(), board)
  assert.ok(api.uninstall('psu').ok)
  assert.deepEqual(visible(), [])
  api.setMode('explore')
  assert.deepEqual(visible(), all)
  lines.forEach((line, i) => assert.equal(line.geometry, geometries[i]))
})

test('Otomatik ATX ve EPS hatları rehberli güç hedefini ve fiş seçimini engellemez', () => {
  const { api, frame, click, pc } = lab()
  const plugs = pc.getObjectByName('power-plugs')
  api.setMode('guided')
  api.reset({ assembled: true })
  for (const [x, y] of [[34, 117], [-174, 196]]) {
    assert.ok(api.uninstall('power').ok)
    assert.equal(plugs.visible, false)
    assert.ok(api.selectPart('power').ok)
    click(x, y, -63)
    assert.equal(api.state.installing, 'power')
    frame()
    assert.ok(plugs.visible)
    assert.equal(click(x, y, -53), 'power')
    assert.equal(plugs.children[0].material.emissive.getHex(), 0x108d78)
  }
})

test('Arka giriş ve şalter güç düğmesini denetler, kesinti Reset ve kapanış isteğini iptal eder', () => {
  const { api, frame, pc, click } = lab()
  const plug = pc.getObjectByName('ac_power_cable')
  const rocker = pc.getObjectByName('psu-rocker')
  const led = pc.getObjectByName('power-led').material
  const fan = pc.getObjectByName('cpu-fan').getObjectByName('rotor')
  const press = (view, name) => {
    api.setCamera(view)
    frame()
    click(...pc.getObjectByName(name).localToWorld(new Vector3(0, 0, 2)).toArray())
  }
  press('front', 'power-button')
  assert.equal(api.state.feedback.message, 'Güç kablosu takılı değil')
  assert.equal(api.state.post, null)
  assert.equal(plug.visible, false)
  press('rear', 'psu-inlet')
  assert.ok(api.isPowerCableConnected() && plug.visible)
  assert.equal(api.isPsuSwitchOn(), false)
  press('front', 'power-button')
  assert.equal(api.state.feedback.message, 'PSU arka güç şalteri kapalı (0 konumunda); önce I konumuna getir.')
  assert.equal(api.state.post, null)
  assert.equal(led.emissiveIntensity, 0)
  const off = rocker.rotation.y
  press('rear', 'psu-switch')
  assert.ok(api.isPsuSwitchOn())
  assert.equal(rocker.rotation.y, -off)
  press('front', 'power-button')
  assert.equal(api.state.phase, 'running')
  assert.ok(led.emissiveIntensity > 0)
  api.triggerPower()
  assert.ok(api.state.shutdownPrompt)
  press('rear', 'ac_power_cable')
  assert.equal(api.state.shutdownPrompt, null)
  assert.equal(api.state.phase, 'exploring')
  assert.equal(plug.visible, false)
  assert.equal(led.emissiveIntensity, 0)
  const stopped = fan.rotation.z
  frame()
  assert.equal(fan.rotation.z, stopped)
  api.connectPowerCable()
  assert.ok(api.triggerPower().ok)
  api.triggerReset()
  api.togglePsuSwitch()
  frame(1)
  assert.equal(api.state.phase, 'exploring')
  assert.equal(api.state.post, null)
  assert.equal(api.isPowerCableConnected(), true)
  assert.equal(api.isPsuSwitchOn(), false)
})
