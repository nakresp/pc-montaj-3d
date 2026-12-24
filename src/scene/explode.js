import { portraitOffset } from '../data/views.js'
import { MathUtils, Vector3 } from 'three'

// Önce her bileşen kendi yuvasından +Z doğrultusunda ayrılır. Ayrı
// derinliklere ulaştıktan sonra X ve Y eksenlerinde inceleme konumuna taşınır.
const targets = {
  motherboard: [-324, 107, 270],
  cooler: [-620, 160, 615],
  cpu: [-590, 100, 510],
  ram1: [-392, 130, 600],
  ram2: [-320, 130, 600],
  ssd: [-550, 10, 540],
  gpu: [-540, -100, 415],
  psu: [-259, -156, 330],
  'power-8': [-550, -16, 370],
  'power-24': [-474, -13, 370],
}

// Şasi, cam ve soğutucular ortak malzemeler kullanır. Yalnızca çıkış
// yolundaki parçalar için saydam kopyalar oluştur ve tekrar kullan.
function coverFade(root) {
  const surfaces = []
  const copies = new Map()
  root.traverse(item => {
    if (!item.isMesh) return
    const original = item.material
    if (!copies.has(original)) {
      const copy = original.clone()
      copy.transparent = true
      copy.depthWrite = false
      copies.set(original, copy)
    }
    surfaces.push([item, original, copies.get(original)])
  })
  return opacity => {
    root.visible = opacity > 0
    for (const [item, original, copy] of surfaces) {
      copy.opacity = original.opacity * opacity
      item.material = opacity === 1 ? original : copy
    }
  }
}

export function explodedView(pc, reduced) {
  const tracks = Object.entries(targets).map(([name, target]) => {
    const item = pc.getObjectByName(name)
    return { item, from: item.position.clone(), to: new Vector3(...target) }
  })
  const front = pc.getObjectByName('front')
  const frontX = front.position.x
  const floor = pc.getObjectByName('floor')
  const glass = coverFade(pc.getObjectByName('glass'))
  const covers = coverFade(pc.getObjectByName('covers'))
  const offset = new Vector3(...portraitOffset)
  let portrait = false
  let progress = 0

  // Tek zaman çizelgesi iki yönde de çalışır. Ara konumdan geri dönmek
  // hareket yolunu değiştirmez ve montaj koordinatlarında hata birikmez.
  return function update(delta, exploded, rig) {
    const target = Number(exploded)
    if (target === progress && portrait === rig.portrait) return false
    portrait = rig.portrait
    const step = reduced.matches ? 1 : delta / 1.65
    progress = MathUtils.clamp(progress + (exploded ? step : -step), 0, 1)
    // Geri toplarken parçalar hizalanmadan kamerayı yaklaştırma.
    rig.setExploded(exploded || progress > 0.50)
    const clear = MathUtils.smoothstep(progress, 0, 0.24)
    const lift = MathUtils.smoothstep(progress, 0.24, 0.65)
    const spread = MathUtils.smoothstep(progress, 0.65, 1)
    glass(1 - clear)
    // En gerideki anakart arka plakası da yan çerçeveyi geçtikten
    // sonra boş şasiyi yeniden göster. Cam toplama bitene dek gizli kalır.
    const clearance = clear - MathUtils.smoothstep(progress, 0.58, 0.81)
    covers(1 - clearance)
    floor.position.y = -16 * clearance
    front.position.x = frontX + 64 * MathUtils.smoothstep(progress, 0, 0.65)
    for (const { item, from, to } of tracks) {
      item.position.lerpVectors(from, to, spread)
      if (portrait) item.position.addScaledVector(offset, spread)
      item.position.z = MathUtils.lerp(from.z, to.z, lift)
    }
    return true
  }
}
