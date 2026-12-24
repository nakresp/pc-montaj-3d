import { Raycaster, Vector2 } from 'three'
import { exploration } from '../logic/exploration.js'

export function enablePicking(canvas, camera, pc, components) {
  const ray = new Raycaster()
  const pointer = new Vector2()
  const owners = new Map()
  const materials = new Map()
  for (const [id, root] of Object.entries(components)) {
    const copies = new Map()
    root.traverse(mesh => {
      if (!mesh.isMesh) return
      owners.set(mesh, id)
      const mat = mesh.material
      if (!mat.emissive) return
      // Aynı malzemeyi kullanan başka parçalar vurgudan etkilenmesin.
      if (!copies.has(mat)) copies.set(mat, mat.clone())
      mesh.material = copies.get(mat)
    })
    materials.set(id, copies)
  }

  function highlight() {
    const { selectedId, hoveredId } = exploration.state
    for (const [id, copies] of materials) {
      for (const [original, copy] of copies) {
        copy.emissive.copy(original.emissive)
        if (id === selectedId) copy.emissive.setHex(0x108d78)
        else if (id === hoveredId) copy.emissive.setHex(0x75501f)
      }
    }
    canvas.style.cursor = hoveredId ? 'pointer' : ''
  }
  exploration.addEventListener('selectionchange', highlight)
  exploration.addEventListener('hoverchange', highlight)

  function pick({ clientX, clientY }) {
    const rect = canvas.getBoundingClientRect()
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2)
    ray.setFromCamera(pointer, camera)
    // Görünür şasi yüzeyleri ışını keser. Camın ve saydam baskıların
    // arkasındaki parça ise gerçek yüzeyinden seçilebilir.
    const hit = ray.intersectObject(pc).find(({ object }) => {
      if (object.material.transparent) return false
      for (let node = object; node; node = node.parent) if (!node.visible) return false
      return true
    })
    return owners.get(hit?.object) ?? null
  }

  let press = null
  let position = null
  let dirty = false
  function leave() {
    position = null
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
      exploration.select(pick(event))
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
    if (position && (dirty || moving)) exploration.hover(pick(position))
    dirty = false
  }
}
