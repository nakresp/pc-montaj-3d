import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Scene, Vector3 } from 'three'
import { assemblyIds, coolers, parts, rearPorts } from '../src/data/parts.js'
import { mounts } from '../src/data/layout.js'
import { faultScenarios } from '../src/data/faultScenarios.js'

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
  function frame(delta = 1 / 60, elapsed = delta) {
    runtime.update(delta, elapsed)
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
  return { ...computer, api: runtime.api, camera, canvas, frame, click, updatePicking: runtime.updatePicking }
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

test('Masa görünümünde altı cihaz seçilir, kendi bilgi kartını ve odağını alır', () => {
  const { api, pc, frame, click } = lab()
  assert.equal(pc.getObjectByName('desk'), undefined)
  api.focusDeskView()
  frame()
  assert.equal(api.state.camera, 'desk')
  assert.equal(api.state.installed.length, 11)
  for (const [id, point] of Object.entries({
    monitor: [-765, 15, 27], keyboard: [-780, -210, 308], mouse: [-455, -195, 320],
    printer: [-1258, -143, 151], speaker: [-418, -152, 119], ethernet_cable: [-1260, -221, 415],
  })) {
    api.focusDeskView()
    assert.equal(click(...point), id)
    assert.equal(api.state.selectedPart, parts[id])
    assert.ok(api.focusPart(id))
    frame()
    assert.equal(api.state.focusedId, id)
  }
  api.setExploded(true)
  frame()
  assert.equal(pc.getObjectByName('desk'), undefined)
  assert.equal(api.state.selectedId, null)
  api.focusDeskView()
  frame()
  assert.equal(api.state.exploded, false)
  assert.equal(api.state.camera, 'desk')
})

test('Ön ve arka USB yuvaları bağımsızdır, dolu soket ve yanlış port seçimleri bağlantıları korur', () => {
  const { api, pc, click, frame } = lab()
  api.focusDeskView()
  assert.equal(api.getAvailablePorts('keyboard').length, 8)
  api.selectPart('keyboard')
  api.focusRearIO()
  frame()
  const slots = pc.getObjectByName('usb_a').children
  const lit = index => slots[index].children.some(mesh => mesh.material.emissive.getHex() === 0x108d78)
  assert.ok(lit(0) && lit(1))
  click(-219, 183, -68)
  assert.equal(api.state.peripherals.keyboard, 'usb_a_1')
  assert.equal(api.getAvailablePorts('mouse').length, 7)
  api.selectPart('mouse')
  api.focusRearIO()
  assert.ok(!lit(0) && lit(1))
  click(-219, 183, -68)
  assert.match(api.state.feedback.message, /dolu/)
  assert.equal(api.state.peripherals.mouse, null)
  assert.equal(api.state.selectedId, 'mouse')
  click(-219, 94, -47)
  assert.match(api.state.feedback.message, /USB-A/)
  click(-219, 122, -46)
  assert.equal(api.state.peripherals.mouse, 'usb_a_6')
  for (const [id, z, port] of [['printer', -33, 'front_usb_a_2'], ['keyboard', -10, 'front_usb_a_1'], ['speaker', -74, 'front_audio']]) {
    api.selectPart(id)
    api.setCamera('front')
    click(174, 229, z)
    assert.equal(api.state.peripherals[id], port)
    const cable = pc.getObjectByName(id + '-cable')
    assert.equal(cable.geometry.type, 'TubeGeometry')
    const end = cable.geometry.parameters.path.getPoint(1)
    assert.ok(end.distanceTo(new Vector3(174, 251, z)) < 0.01)
  }
  assert.ok(api.getAvailablePorts('keyboard').includes('usb_a_1'))
  assert.equal(api.connectPeripheral('printer', 'front_usb_a_1').ok, false)
  assert.equal(api.state.peripherals.printer, 'front_usb_a_2')
  assert.equal(api.connectPeripheral('mouse', 'front_usb_c').ok, false)
  assert.equal(api.connectPeripheral('speaker', 'audio_mic').ok, false)
  assert.ok(api.connectPeripheral('speaker', 'audio_out').ok)
  assert.deepEqual(api.getAvailablePorts('ethernet_cable'), ['rj45'])
  assert.equal(api.connectPeripheral('ethernet_cable', 'audio_out').ok, false)
  assert.ok(api.connectPeripheral('ethernet_cable', 'rj45').ok)
  assert.ok(api.disconnectPeripheral('mouse').ok)
  assert.equal(pc.getObjectByName('mouse-cable'), undefined)
  assert.equal(api.connectPeripheral('mouse', 'missing').ok, false)
  assert.equal(api.connectPeripheral('missing', 'usb_a_1').ok, false)
})

test('Monitör GPU kuralı, sinyal, BIOS, hazır, yeniden başlatma ve AC kesintisini izler', () => {
  const { api, pc, frame, click } = lab()
  api.focusDeskView()
  const map = pc.getObjectByName('monitor-screen').material.map
  assert.ok(map.isCanvasTexture)
  const status = () => api.getPeripheralState().monitorStatus
  assert.equal(status(), 'off')
  energize(api)
  assert.ok(api.triggerPower().ok)
  assert.equal(status(), 'no-signal')
  api.selectPart('monitor')
  api.focusRearIO()
  click(-219, 160, -68)
  assert.equal(api.state.feedback.message, 'Harici ekran kartı takılıyken monitör anakarta değil, ekran kartının görüntü portuna bağlanmalıdır!')
  assert.equal(api.state.peripherals.monitor, null)
  assert.deepEqual(api.getAvailablePorts('monitor'), ['gpu_hdmi', 'gpu_dp_1', 'gpu_dp_2', 'gpu_dp_3'])
  click(-219, -22, 21)
  assert.equal(api.state.peripherals.monitor, 'gpu_dp_2')
  assert.equal(status(), 'bios')
  frame(2)
  assert.equal(status(), 'ready')
  const version = map.version
  for (let i = 0; i < 60; i++) frame()
  assert.equal(map.version, version)
  assert.ok(api.connectAllPeripherals().ok)
  assert.ok(map.version > version)
  assert.equal(status(), 'ready')
  assert.equal(api.getPeripheralState().connections.monitor, 'gpu_dp_2')
  assert.equal(new Set(Object.values(api.state.peripherals)).size, 6)
  const cables = pc.getObjectByName('peripheral-cables').children
  assert.equal(cables.length, 6)
  for (const line of cables) {
    line.geometry.computeBoundingBox()
    assert.ok(line.geometry.boundingBox.min.y >= -241, line.name)
  }
  api.disconnectPeripheral('monitor')
  assert.equal(status(), 'no-signal')
  assert.equal(api.state.phase, 'running')
  api.connectPeripheral('monitor', 'gpu_hdmi')
  api.triggerReset()
  assert.equal(status(), 'off')
  frame(0.5)
  assert.equal(status(), 'bios')
  api.disconnectPowerCable()
  frame(3)
  assert.equal(status(), 'off')
  assert.equal(api.state.peripherals.monitor, 'gpu_hdmi')
})

test('Montajda kart değişimi sinyali günceller, Keşif ve sıfırlama kendi kablolarını yönetir', async () => {
  const { api, frame } = lab()
  api.connectAllPeripherals()
  api.setMode('free')
  assert.equal(api.connectAllPeripherals().ok, false)
  assert.deepEqual(api.getAvailablePorts('monitor'), [])
  assert.equal(api.connectPeripheral('ethernet_cable', 'rj45').ok, false)
  api.reset({ assembled: true })
  energize(api)
  api.uninstall('gpu')
  assert.ok(api.connectPeripheral('monitor', 'motherboard_hdmi').ok)
  assert.ok(api.triggerPower().ok)
  frame(2)
  assert.equal(api.state.monitorStatus, 'ready')
  const done = api.install('gpu')
  frame()
  assert.ok((await done).ok)
  assert.ok(api.triggerPower().ok)
  assert.equal(api.state.monitorStatus, 'no-signal')
  api.connectAllPeripherals()
  assert.equal(api.state.peripherals.monitor, 'gpu_hdmi')
  assert.equal(api.state.monitorStatus, 'bios')
  api.uninstall('gpu')
  assert.equal(api.state.peripherals.monitor, null)
  api.setMode('guided')
  assert.equal(api.state.peripherals.ethernet_cable, 'rj45')
  api.reset()
  assert.ok(Object.values(api.state.peripherals).every(port => port === null))
  api.setMode('explore')
  assert.ok(Object.values(api.state.peripherals).every(Boolean))
})

test('V4 kontrolcüsü altı kasayı kurar, belirtileri ve oturum özetini POST ile günceller', () => {
  const { api, pc, components, frame } = lab()
  const fan = pc.getObjectByName('cpu-fan').getObjectByName('rotor')
  const battery = pc.getObjectByName('cmos-cell')
  const sata = ['sata-data', 'sata-power'].map(name => pc.getObjectByName(name))
  for (const { id, order, symptom, solution, hints } of faultScenarios) {
    assert.ok(api.startFaultScenario(id).ok)
    assert.equal(api.state.mode, 'troubleshoot')
    assert.equal(api.state.fault.solvedCount, order - 1)
    assert.equal(api.state.fault.hintsUsed, 0)
    assert.equal(api.state.post, null)
    assert.ok(pc.getObjectByName('ac_power_cable').visible)
    assert.equal(api.isPsuSwitchOn(), id !== 'psu-no-power')
    assert.equal(components.ram1.position.z !== mounts.ram1[2], id === 'ram-unseated')
    assert.equal(battery.visible, id !== 'cmos-battery')
    assert.equal(components.thermal_paste.visible, id !== 'thermal-overheat')
    assert.ok(components.cooler.visible && components.sata_hdd.visible)
    assert.equal(components.ssd.visible, id !== 'sata-unplugged')
    for (const cable of sata) assert.equal(cable.visible, id !== 'sata-unplugged')
    const post = api.triggerPower()
    assert.equal(api.state.post, post)
    assert.equal(post.faultResolved, false)
    for (const [key, value] of Object.entries(symptom)) assert.equal(post[key], value)
    const angle = fan.rotation.z
    frame(0.1)
    assert.equal(fan.rotation.z !== angle, symptom.fansSpin)
    if (symptom.autoShutdownMs) {
      frame(4.89)
      assert.equal(api.state.post, post)
      frame(0.01)
      assert.equal(api.state.post, null)
      const stopped = fan.rotation.z
      frame()
      assert.equal(fan.rotation.z, stopped)
      assert.equal(pc.getObjectByName('power-led').material.emissiveIntensity, 0)
    }
    assert.equal(api.revealFaultHint(), hints[0])
    assert.equal(api.performFaultAction('cpu', 'invalid').ok, false)
    for (const { partId, actionId } of solution.actions) {
      assert.equal(api.triggerPower().faultResolved, false)
      assert.ok(api.getFaultPartActions(partId).some(item => item.id === actionId))
      assert.ok(api.performFaultAction(partId, actionId).ok)
    }
    assert.ok(battery.visible && components.thermal_paste.visible && sata.every(line => line.visible))
    assert.equal(components.ram1.position.z, mounts.ram1[2])
    assert.equal(api.state.fault.completed, false)
    const done = api.triggerPower()
    assert.ok(done.faultResolved)
    assert.equal(done.monitorScreen, 'post-ok')
    assert.equal(done.beepPattern, 'single-short')
    assert.equal(api.state.fault.solvedCount, order)
    assert.equal(api.state.fault.stars, 2)
  }
  assert.equal(api.state.fault.summary.length, 6)
  assert.ok(api.state.fault.summary.every(item => item.completed && item.stars === 2 && item.elapsedMs > 0))
})

test('V4 doğrudan montaj, şalter ve port değişikliklerini sonraki güç testinde tanır', async () => {
  const { api, frame } = lab(false)
  async function insert(id) {
    const done = api.install(id)
    assert.equal(api.triggerPower().ok, false)
    frame(1)
    assert.ok((await done).ok)
  }
  api.setMode('troubleshoot')
  assert.equal(api.state.fault.scenarioId, 'ram-unseated')
  assert.equal(api.triggerPower().faultResolved, false)
  assert.ok(api.uninstall('ram1').ok)
  assert.equal(api.triggerPower().faultResolved, false)
  await insert('ram1')
  assert.ok(api.triggerPower().faultResolved)

  api.startFaultScenario('psu-no-power')
  assert.ok(api.triggerPower().noPower)
  api.togglePsuSwitch()
  assert.ok(api.triggerPower().faultResolved)
  api.startFaultScenario('display-wrong-port')
  assert.equal(api.triggerPower().monitorScreen, 'no-signal')
  assert.equal(api.connectPeripheral('monitor', 'motherboard_dp').ok, false)
  assert.ok(api.connectPeripheral('monitor', 'gpu_dp_3').ok)
  assert.ok(api.triggerPower().faultResolved)
  api.reset()
  assert.equal(api.state.fault.completed, false)
  assert.ok(api.connectAllPeripherals().ok)
  assert.ok(api.triggerPower().faultResolved)
  assert.equal(api.state.fault.solvedCount, 3)

  api.startFaultScenario('cmos-battery')
  assert.equal(api.triggerPower().monitorScreen, 'cmos-error')
  assert.ok(api.canInstall('cmos_battery').ok)
  assert.ok((await api.install('cmos_battery')).ok)
  assert.equal(api.canInstall('cmos_battery').ok, false)
  assert.ok(api.triggerPower().faultResolved)

  api.startFaultScenario('thermal-overheat')
  assert.equal(api.triggerPower().autoShutdownMs, 5000)
  assert.equal((await api.install('thermal_paste')).ok, false)
  assert.ok(api.uninstall('cooler').ok)
  await insert('thermal_paste')
  assert.equal(api.triggerPower().faultResolved, false)
  await insert('cooler')
  assert.ok(api.triggerPower().faultResolved)
  frame(6)
  assert.equal(api.state.phase, 'running')
})

test('V4 vaka geçişi bekleyen işlemleri iptal eder, eski modların raf ve kablolarını korur', async () => {
  const { api, frame } = lab(false)
  energize(api)
  api.connectAllPeripherals()
  const explore = api.state
  api.setMode('guided')
  api.reset({ assembled: true })
  api.connectPowerCable()
  api.connectPeripheral('keyboard', 'usb_a_4')
  api.uninstall('ram1')
  const assembly = api.state
  const pending = api.install('ram1')
  api.startFaultScenario('thermal-overheat')
  assert.equal((await pending).ok, false)
  api.triggerPower()
  assert.throws(() => api.startFaultScenario('unknown'), RangeError)
  assert.equal(api.state.fault.scenarioId, 'thermal-overheat')
  api.setMode('explore')
  assert.equal(api.state.peripherals, explore.peripherals)
  assert.ok(api.triggerPower().ok)
  frame(6)
  assert.equal(api.state.phase, 'running')
  assert.ok(api.triggerPower().requiresConfirmation)
  for (const mode of ['free', 'guided']) {
    api.setMode(mode)
    assert.equal(api.state.fault, undefined)
    assert.deepEqual(api.state.installed, assembly.installed)
    assert.equal(api.state.peripherals, assembly.peripherals)
    assert.equal(api.isPowerCableConnected(), true)
    assert.equal(api.isPsuSwitchOn(), false)
    assert.equal(api.revealFaultHint(), null)
    assert.deepEqual(api.getFaultPartActions('psu'), [])
    assert.equal(api.performFaultAction('psu', 'switch-on').ok, false)
    assert.ok(api.triggerPower().noPower)
  }
})

test('V4 monitörü hatayı korur, başarılı POST dışında hazır ekranına geçmez', t => {
  const { api, frame, pc } = lab()
  const draw = t.mock.method(context, 'fillText')
  const lines = () => draw.mock.calls.map(call => call.arguments[0])
  for (const [scenario, status, title] of [
    ['display-wrong-port', 'no-signal', 'NO SIGNAL'],
    ['cmos-battery', 'cmos-error', 'CMOS Checksum Error'],
    ['sata-unplugged', 'no-boot-device', 'No Bootable Device Found'],
  ]) {
    api.startFaultScenario(scenario)
    assert.equal(api.state.monitorStatus, 'off')
    draw.mock.resetCalls()
    api.triggerPower()
    assert.equal(api.state.camera, 'desk')
    assert.equal(api.getPeripheralState().monitorStatus, status)
    assert.ok(lines().includes(title))
    if (status === 'cmos-error') assert.ok(lines().includes('Tarih ve saat sıfırlandı.'))
    const map = pc.getObjectByName('monitor-screen').material.map
    const version = map.version
    frame(2)
    api.revealFaultHint()
    assert.equal(api.state.monitorStatus, status)
    assert.equal(map.version, version)
    const { partId, actionId } = faultScenarios.find(item => item.id === scenario).solution.actions[0]
    api.performFaultAction(partId, actionId)
    assert.equal(api.state.monitorStatus, 'off')
    assert.equal(api.triggerPower().monitorScreen, 'post-ok')
    assert.equal(api.state.monitorStatus, 'bios')
    frame(1.65)
    assert.equal(api.state.monitorStatus, 'ready')
    assert.ok(lines().includes('SİSTEM HAZIR'))
    api.disconnectPowerCable()
    assert.equal(api.state.monitorStatus, 'off')
  }
  for (const id of ['ram-unseated', 'psu-no-power', 'thermal-overheat']) {
    api.startFaultScenario(id)
    api.focusDeskView()
    draw.mock.resetCalls()
    api.triggerPower()
    frame(6)
    assert.equal(api.state.monitorStatus, 'off')
    assert.deepEqual(lines(), [])
  }
})

test('V4 parça izdüşümleri altı vakada gerçek tıklama, vurgu ve işlem sonrası kapanmayı destekler', () => {
  const { api, pc, components, canvas, frame, updatePicking } = lab()
  const bounds = { left: 47, top: 89, width: 1000, height: 800 }
  canvas.getBoundingClientRect = () => bounds
  const selections = []
  const unsubscribe = api.subscribe(state => selections.push(state.faultSelection))
  const colors = node => {
    const result = new Set()
    node.traverseVisible(item => result.add(item.material?.emissive?.getHex()))
    return result
  }
  function pointer(type, { x, y }) {
    canvas.dispatchEvent(Object.assign(new Event(type), {
      pointerId: 2, button: 0, buttons: 0, isPrimary: true, pointerType: 'mouse', clientX: x, clientY: y,
    }))
  }
  assert.equal(api.projectPartToScreen('unknown'), null)
  for (const scenario of faultScenarios) {
    api.startFaultScenario(scenario.id)
    api.setCamera(scenario.focusCamera)
    frame()
    assert.equal(api.state.faultSelection, null)
    if (scenario.id === 'ram-unseated') assert.notEqual(components.ram1.rotation.x, 0)
    if (scenario.id === 'psu-no-power') assert.equal(pc.getObjectByName('psu-switch-marker').position.x, 6)
    if (scenario.id === 'display-wrong-port') assert.equal(pc.getObjectByName('monitor-plug').userData.portId, 'motherboard_hdmi')
    for (const { partId, actionId } of scenario.solution.actions) {
      const target = partId === 'thermal_paste' || (partId === 'cooler' && actionId === 'install') ? 'cpu' : partId
      const pos = api.projectPartToScreen(target)
      assert.ok(pos && pos.x >= bounds.left && pos.y >= bounds.top, target)
      pointer('pointermove', pos)
      updatePicking(true)
      const picked = target === 'monitor' ? 'motherboard_hdmi' : target
      assert.equal(api.state.hoveredId, picked)
      const mesh = target === 'monitor' ? pc.getObjectByName('monitor-plug')
        : target === 'ram1' && actionId === 'install' ? pc.getObjectByName('ram1-slot') : pc.getObjectByName(target)
      assert.ok(colors(mesh).has(0xc77c16), picked)
      pointer('pointerdown', pos)
      pointer('pointerup', pos)
      const selection = selections.at(-1)
      assert.equal(selection?.partId, picked)
      assert.ok(colors(mesh).has(0x00b997), picked)
      assert.equal(selection.actions.length, 1)
      assert.equal(selection.actions[0].id, actionId)
      assert.ok(api.projectPartToScreen())
      assert.ok(api.performFaultAction(selection.partId, selection.actions[0].id).ok)
      assert.equal(selections.at(-1), null)
      assert.equal(api.projectPartToScreen(), null)
      if (partId === 'cooler' && actionId === 'remove') {
        assert.equal(components.thermal_paste.visible, false)
        assert.equal(components.cooler.visible, false)
      }
      if (actionId === 'apply') assert.equal(components.thermal_paste.visible, true)
      frame()
    }
    assert.equal(components.ram1.rotation.x, 0)
    assert.equal(pc.getObjectByName('psu-switch-marker').position.x, -6)
    assert.equal(pc.getObjectByName('monitor-plug').userData.portId, 'gpu_hdmi')
    assert.equal(api.triggerPower().faultResolved, true)
  }
  unsubscribe()
  api.setMode('explore')
  api.selectPart('ram1')
  assert.equal(api.state.faultSelection, null)
})

test('Isınma kapanışı bir kez bildirilir, erken durdurma ve Reset önceki süreyi siler', () => {
  const { api, frame, pc } = lab(false)
  const rotor = pc.getObjectByName('cpu-fan').getObjectByName('rotor')
  const led = pc.getObjectByName('power-led').material
  const shutdowns = new Set()
  api.subscribe(({ feedback }) => { if (feedback?.autoShutdown) shutdowns.add(feedback) })
  for (const stop of [api.powerOff, api.disconnectPowerCable, api.togglePsuSwitch, api.reset, () => api.setMode('free')]) {
    api.startFaultScenario('thermal-overheat')
    api.triggerPower()
    frame(4.9)
    stop()
    frame(6)
    assert.equal(api.state.post, null)
    assert.equal(led.emissiveIntensity, 0)
    assert.equal(shutdowns.size, 0)
  }
  api.startFaultScenario('thermal-overheat')
  api.triggerPower()
  frame(4.9)
  assert.ok(api.triggerReset().ok)
  assert.equal(led.emissiveIntensity, 0)
  frame(0.5)
  assert.equal(api.state.post.beepPattern, 'overheat-ramp')
  const initial = rotor.rotation.z
  frame(0.1)
  const early = initial - rotor.rotation.z
  frame(4.7)
  const before = rotor.rotation.z
  frame(0.1)
  assert.ok(before - rotor.rotation.z > early)
  assert.equal(shutdowns.size, 0)
  frame(0.1)
  assert.equal(api.state.post, null)
  assert.equal(api.state.feedback.reason, 'thermal-overheat')
  assert.equal(led.emissiveIntensity, 0)
  const stopped = rotor.rotation.z
  frame(6)
  assert.equal(rotor.rotation.z, stopped)
  assert.equal(shutdowns.size, 1)
  api.triggerPower()
  frame(0.1, 5)
  assert.equal(shutdowns.size, 2)
})
