import { Raycaster, Vector2 } from 'three'
import { frontPorts, parts } from '../data/parts.js'
import { portTypes } from '../logic/peripherals.js'
import { m } from './geometry.js'

export function enablePicking(canvas, camera, { pc, components }, exploration, onPick, pickId, onDetail, devices, canAct) {
  const ray = new Raycaster()
  const pointer = new Vector2()
  const owners = new Map()
  const materials = new Map()
  const roots = Object.entries({ ...components, ...devices })
  const monitorPlug = pc.getObjectByName('monitor-plug')
  roots.push(['monitor-plug', monitorPlug])
  roots.push(['power', pc.getObjectByName('power-plugs')])
  for (const id of Object.keys(frontPorts)) roots.push([id, pc.getObjectByName(id)])
  for (const [id, root] of roots) {
    root.traverse(mesh => {
      if (!mesh.isMesh) return
      let node = mesh
      while (node !== root && !node.userData.ramSlot && !Object.hasOwn(parts, node.name)) node = node.parent
      const owner = mesh.userData.portId ?? (node === root ? id : node.name)
      owners.set(mesh, owner)
      if (!materials.has(owner)) materials.set(owner, new Map())
      const copies = materials.get(owner)
      const mat = mesh.material
      if (!mat.emissive || mat === m.halo || mat === m.status) return
      // Aynı malzemeyi kullanan başka parçalar vurgudan etkilenmesin.
      if (!copies.has(mat)) copies.set(mat, mat.clone())
      mesh.material = copies.get(mat)
    })
  }

  for (const name of ['power-button', 'reset-button', 'psu-switch', 'psu-inlet']) {
    pc.getObjectByName(name).traverse(item => {
      if (item.isMesh) item.userData.panelButton = name
    })
  }

  let available = new Set()
  function highlight() {
    const { selectedId, hoveredId } = exploration.state
    const active = selectedId && canAct(selectedId)
    const hover = hoveredId && canAct(hoveredId)
    for (const [id, copies] of materials) {
      const port = id === 'monitor-plug' ? monitorPlug.userData.portId : id
      const type = id.endsWith('-slot') ? pickId(id) : portTypes[port] ?? port
      const selected = type === selectedId || (id === 'monitor-plug' && selectedId === 'monitor')
      const hovered = type === hoveredId || (id === 'monitor-plug' && hoveredId === 'monitor')
      for (const [original, copy] of copies) {
        copy.emissive.copy(original.emissive)
        if (selected && active) copy.emissive.setHex(0x00b997)
        else if (hovered && hover) copy.emissive.setHex(0xc77c16)
        else if (selected || available.has(id)) copy.emissive.setHex(0x108d78)
        else if (hovered) copy.emissive.setHex(0x75501f)
      }
    }
  }
  exploration.addEventListener('selectionchange', highlight)
  exploration.addEventListener('hoverchange', highlight)

  const targets = []
  function pick({ clientX, clientY }, focus = false) {
    const rect = canvas.getBoundingClientRect()
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2)
    ray.setFromCamera(pointer, camera)
    // Görünür şasi yüzeyleri ışını keser. Camın ve saydam baskıların
    // arkasındaki parça ise gerçek yüzeyinden seçilebilir.
    targets.length = 0
    pc.traverseVisible(object => {
      if (object.isMesh && (!object.material.transparent || object.userData.socket)) targets.push(object)
    })
    const [hit] = ray.intersectObjects(targets, false)
    if (hit?.object.userData.panelButton) return pickId(hit.object.userData.panelButton)
    if (hit?.object.userData.socket) return 'slot'
    const port = hit?.object.userData.portId
    const id = pickId(port ? portTypes[port] : owners.get(hit?.object) ?? null)
    if (focus && parts[id]?.detailOf) {
      const parent = hit.object.parent
      onDetail(id, parent.name === 'port-instance' ? parent : undefined)
    }
    return port ? { id, port } : id
  }

  let press = null
  let position = null
  let dirty = false
  function leave() {
    position = null
    canvas.style.cursor = ''
    exploration.hover(null)
  }
  function moved(event) {
    return Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6
  }
  canvas.addEventListener('pointerdown', event => {
    leave()
    press = event.isPrimary && event.button === 0
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null
  })
  canvas.addEventListener('pointermove', event => {
    if (press && moved(event)) press = null
    if (!event.buttons && event.pointerType !== 'touch') {
      position = event
      dirty = true
    }
  })
  canvas.addEventListener('pointerup', event => {
    if (press?.id === event.pointerId && !moved(event)) {
      const hit = pick(event)
      if (hit?.port) onPick(hit.id, hit.port)
      else onPick(hit)
      if (event.pointerType !== 'touch') {
        position = event
        dirty = true
      }
    }
    press = null
  })
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('dblclick', event => {
    if (event.button === 0) pick(event, true)
  })
  canvas.addEventListener('pointercancel', () => {
    press = null
    leave()
  })

  // Aynı karedeki işaretçi hareketlerini birleştir. Kamera veya parçalar
  // hareket ederken sabit işaretçinin altındaki nesneyi de yeniden değerlendir.
  function update(moving) {
    if (position && (dirty || moving)) {
      const result = pick(position)
      const hit = result?.port ? result.id : result
      canvas.style.cursor = hit ? 'pointer' : ''
      exploration.hover(Object.hasOwn(parts, hit) ? hit : null)
    }
    dirty = false
  }
  function highlightPorts(ids) {
    available = new Set(ids)
    highlight()
  }
  return { update, highlightPorts }
}
