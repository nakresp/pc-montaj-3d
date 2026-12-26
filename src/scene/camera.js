import { Box3, MathUtils, Spherical, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { frontPorts, rearPorts } from '../data/parts.js'
import { views, explodedViews, portraitViews } from '../data/views.js'
import { shortestAngle, transition } from '../logic/motion.js'

export function cameraRig(camera, canvas, reduced, onView, pc) {
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.09
  controls.enableZoom = false
  controls.enablePan = false
  controls.minDistance = 36
  controls.maxDistance = 4500
  let active = 'general'
  let catalog = views
  let previousView = active
  let detail = null
  let motion
  let zoomMotion
  let zoomFactor = 1
  let zoomGoal = 1
  let cardWidth = 0
  let framing
  let radius = camera.position.length()
  const offset = new Vector3()
  const orbit = new Spherical()
  const bounds = new Box3()
  const extent = new Box3()
  const corner = new Vector3()
  const radians = MathUtils.degToRad

  canvas.addEventListener('pointermove', event => {
    if (!event.buttons || (!active && !motion && !detail)) return
    motion = null
    detail = null
    active = null
    alignFrame()
    onView(null)
  })

  function distance(view) {
    const [width, height] = view.span
    const aspect = view === detail?.view && camera.view
      ? (camera.view.fullWidth - cardWidth) / camera.view.fullHeight : camera.aspect
    return Math.max(width / aspect, height) / (2 * Math.tan(radians(camera.fov / 2)))
  }

  // Geniş ekranda kartın kapladığı alanı optik merkezden çıkar.
  function alignFrame(instant = false) {
    if (!camera.view) return
    const from = camera.view.offsetX
    const end = detail ? -cardWidth / 2 : 0
    if (from === end) {
      framing = null
      return
    }
    framing = transition(instant || reduced.matches ? 0 : 0.35, t => {
      camera.view.offsetX = MathUtils.lerp(from, end, t)
      camera.updateProjectionMatrix()
    })
  }

  function visibleBounds(root, box) {
    root.updateWorldMatrix(true, true)
    box.makeEmpty()
    root.traverseVisible(item => {
      if (!item.isMesh || item.userData.socket) return
      if (!item.geometry.boundingBox) item.geometry.computeBoundingBox()
      box.union(extent.copy(item.geometry.boundingBox).applyMatrix4(item.matrixWorld))
    })
  }

  // Balonlar için CSS pikseli, pencereye göre. Kamera hareketinde yeniden hesaplanır.
  function projectToScreen(object) {
    if (!object) return null
    for (let item = object; item; item = item.parent) {
      if (!item.visible) return null
      if (item === pc) break
      if (!item.parent) return null
    }
    const box = new Box3()
    visibleBounds(object, box)
    if (box.isEmpty()) return null
    camera.updateWorldMatrix(true, false)
    const point = box.getCenter(new Vector3()).project(camera)
    if (![point.x, point.y, point.z].every(n => Math.abs(n) <= 1)) return null
    const { left, top, width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return null
    return { x: left + (point.x + 1) * width / 2, y: top + (1 - point.y) * height / 2 }
  }

  function framePart(id, object) {
    const box = new Box3()
    visibleBounds(object, box)
    if (box.isEmpty()) return null
    const span = Math.max(26, box.getSize(offset).length() * 1.32)
    const top = Object.hasOwn(frontPorts, id)
    return {
      target: box.getCenter(new Vector3()).toArray(),
      yaw: top ? 90 : Object.hasOwn(rearPorts, id) ? -90 : 0,
      pitch: top ? 78 : ['mouse', 'keyboard', 'ethernet_cable'].includes(id) ? 62 : 0, span: [span, span],
    }
  }

  function fly(view, instant) {
    alignFrame(instant)
    // Bir önceki elle dönüşün kalan ataletini temizle.
    controls.enableDamping = false
    controls.update()
    controls.enableDamping = true
    const from = new Spherical().setFromVector3(offset.subVectors(camera.position, controls.target))
    const start = controls.target.clone()
    const end = new Vector3()
    const turn = shortestAngle(from.theta, radians(view.yaw))
    const startRadius = radius / zoomFactor
    zoomMotion = null
    zoomFactor = zoomGoal = 1
    motion = transition(instant || reduced.matches ? 0 : 0.8, t => {
      radius = MathUtils.lerp(startRadius, distance(view), t)
      orbit.set(
        radius,
        MathUtils.lerp(from.phi, radians(90 - view.pitch), t),
        from.theta + turn * t,
      )
      controls.target.lerpVectors(start, end.fromArray(view.target), t)
      camera.position.copy(controls.target).add(offset.setFromSpherical(orbit))
    })
  }

  function select(id, instant = false) {
    active = id
    detail = null
    fly(catalog[id], instant)
    onView(id)
  }

  function focus(id, object) {
    const view = framePart(id, object)
    if (!view) return false
    active = null
    detail = { id, object, view }
    fly(view, false)
    onView(null, id)
    return true
  }

  function zoom(multiplier) {
    const start = zoomFactor
    const base = motion ? distance(detail?.view ?? catalog[active]) : radius
    const limit = Math.max(controls.maxDistance, base)
    zoomGoal = MathUtils.clamp(zoomGoal * multiplier, base / limit, base / controls.minDistance)
    zoomMotion = transition(reduced.matches ? 0 : 0.24, t => {
      zoomFactor = MathUtils.lerp(start, zoomGoal, t)
    })
  }

  // Kamerayı tüm görünür geometrinin önünde tut. Kasa veya cam sınırına
  // gelindiğinde kalan büyütmeyi mercekle yap. Dönerken de aynı sınır geçerli.
  function constrain() {
    offset.subVectors(camera.position, controls.target).normalize()
    corner.set(
      offset.x >= 0 ? bounds.max.x : bounds.min.x,
      offset.y >= 0 ? bounds.max.y : bounds.min.y,
      offset.z >= 0 ? bounds.max.z : bounds.min.z,
    )
    const clearance = corner.sub(controls.target).dot(offset) + 8
    const requested = Math.max(controls.minDistance, radius / zoomFactor)
    const safe = MathUtils.clamp(Math.max(requested, clearance), controls.minDistance, controls.maxDistance)
    camera.position.copy(controls.target).addScaledVector(offset, safe)
    const lens = safe / requested
    if (Math.abs(camera.zoom - lens) > 1e-6) {
      camera.zoom = lens
      camera.updateProjectionMatrix()
    }
  }

  function expandedCatalog() {
    return camera.aspect < 1.05 ? portraitViews : explodedViews
  }

  function setExploded(enabled) {
    if (enabled === (catalog !== views)) return
    if (enabled) previousView = active ?? 'general'
    catalog = enabled ? expandedCatalog() : views
    select(enabled ? 'general' : previousView)
  }

  function resize(width, height, canvasHeight, inset = 0) {
    const previous = distance(catalog.general)
    cardWidth = Math.min(inset, width * 0.5)
    camera.setViewOffset(width, height, detail ? -cardWidth / 2 : 0, 0, width, canvasHeight)
    framing = null
    if (catalog !== views && catalog !== expandedCatalog()) {
      catalog = expandedCatalog()
      select('general', true)
    } else if (!motion && bounds.isEmpty() && active) {
      select(active, true)
    } else if (!motion) {
      const view = detail?.view ?? catalog[active]
      radius = view ? distance(view) : radius * distance(catalog.general) / previous
    }
    resized = true
  }

  let resized = true
  function update(delta, sceneChanged) {
    const moving = Boolean(motion || zoomMotion || framing || resized || sceneChanged)
    if (framing && !framing(delta)) framing = null
    if (sceneChanged || bounds.isEmpty()) {
      visibleBounds(pc, bounds)
      if (detail) {
        const next = framePart(detail.id, detail.object)
        if (next) {
          // Patlatma sürerken kamera geçişi de aynı nesnenin güncel merkezini izler.
          Object.assign(detail.view, next)
          if (!motion) {
            controls.target.fromArray(next.target)
            radius = distance(detail.view)
          }
        }
      }
    }
    if (motion && !motion(delta)) motion = null
    if (zoomMotion && !zoomMotion(delta)) zoomMotion = null
    const rotated = controls.update()
    if (moving || rotated) constrain()
    resized = false
    return moving || rotated
  }
  return { select, focus, projectToScreen, zoom, resize, update, setExploded, get portrait() { return camera.aspect < 1.05 } }
}
