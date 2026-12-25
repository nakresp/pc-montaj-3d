import { Raycaster, Vector2 } from 'three'
import { parts } from '../data/parts.js'
import { m } from './geometry.js'

export function enablePicking(canvas, camera, { pc, components }, exploration, onPick, pickId) {
  const ray = new Raycaster()
  const pointer = new Vector2()
  const owners = new Map()
  const materials = new Map()
  for (const [id, root] of Object.entries(components)) {
    root.traverse(mesh => {
      if (!mesh.isMesh) return
      let node = mesh
      while (node !== root && !Object.hasOwn(parts, node.name)) node = node.parent
      const owner = node === root ? id : node.name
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

  const button = pc.getObjectByName('power-button')
  button.traverse(item => { if (item.isMesh) item.userData.powerButton = true })

  function highlight() {
    const { selectedId, hoveredId } = exploration.state
    for (const [id, copies] of materials) {
      for (const [original, copy] of copies) {
        copy.emissive.copy(original.emissive)
        if (id === selectedId) copy.emissive.setHex(0x108d78)
        else if (id === hoveredId) copy.emissive.setHex(0x75501f)
      }
    }
  }
  exploration.addEventListener('selectionchange', highlight)
  exploration.addEventListener('hoverchange', highlight)

  const targets = []
  function pick({ clientX, clientY }) {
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
    if (hit?.object.userData.powerButton) return 'power-button'
    if (hit?.object.userData.socket) return 'slot'
    return pickId(owners.get(hit?.object) ?? null)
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
      onPick(pick(event))
      if (event.pointerType !== 'touch') {
        position = event
        dirty = true
      }
    }
    press = null
  })
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('pointercancel', () => {
    press = null
    leave()
  })

  // Aynı karedeki işaretçi hareketlerini birleştir. Kamera veya parçalar
  // hareket ederken sabit işaretçinin altındaki nesneyi de yeniden değerlendir.
  return moving => {
    if (position && (dirty || moving)) {
      const hit = pick(position)
      canvas.style.cursor = hit ? 'pointer' : ''
      exploration.hover(Object.hasOwn(parts, hit) ? hit : null)
    }
    dirty = false
  }
}
