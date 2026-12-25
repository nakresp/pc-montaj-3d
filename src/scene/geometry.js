import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Milimetre, +Y yukarı, +Z yan cama, +X kasanın önüne doğru.
export function group(parent, name, x = 0, y = 0, z = 0) {
  const object = new THREE.Group()
  object.name = name
  object.position.set(x, y, z)
  parent.add(object)
  return object
}

const metal = (color, metalness = 0.32, roughness = 0.54) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness })

// Fırça izleri yatay, kısa aralıklı ve aynı tohumla tekrarlanabilir.
function brushedAluminium() {
  const map = texture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cdd3da'
    ctx.fillRect(0, 0, w, h)
    let seed = 19
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < 4800; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(25,33,41,.08)' : 'rgba(245,250,255,.24)'
      ctx.fillRect(random() * w - 60, random() * h, 12 + random() * 90, 1)
    }
  })
  return new THREE.MeshStandardMaterial({ map, metalness: 0.78, roughness: 0.36 })
}

export const m = {
  frame: metal(0x292d33, 0.4, 0.65), dark: metal(0x13171e, 0.24, 0.7),
  trim: metal(0x161a20, 0.74, 0.29), rubber: metal(0x0c0e12, 0, 0.93),
  graphite: metal(0x414852, 0.5, 0.48), blade: new THREE.MeshStandardMaterial({
    color: 0x414954, metalness: 0.28, roughness: 0.41, side: THREE.DoubleSide,
  }),
  silver: metal(0xaab4be, 0.65, 0.34), white: metal(0xe2e8ea),
  alloy: brushedAluminium(),
  board: metal(0x172426, 0.08, 0.86), gold: metal(0xe6ad52, 0.54, 0.37),
  mint: new THREE.MeshStandardMaterial({ color: 0x38ae9d, emissive: 0x267767 }),
  halo: new THREE.MeshStandardMaterial({ color: 0x42605e, emissive: 0x40fce0, emissiveIntensity: 0 }),
  status: new THREE.MeshStandardMaterial({ color: 0x234333, emissive: 0x66ff91, emissiveIntensity: 0 }),
}

export function mesh(parent, geometry, material, x, y, z) {
  const item = new THREE.Mesh(geometry, material)
  item.position.set(x, y, z)
  item.castShadow = item.receiveShadow = !material.transparent
  parent.add(item)
  return item
}

export function box(parent, mat, w, h, d, x, y, z, radius = 0) {
  const geometry = radius ? new RoundedBoxGeometry(w, h, d, 1, radius)
    : new THREE.BoxGeometry(w, h, d)
  return mesh(parent, geometry, mat, x, y, z)
}

// Silindir ve halkaların ön yüzü yerel +Z yönüne bakar.
export function disc(parent, mat, radius, depth, x, y, z, sides = 32) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, sides)
  return mesh(parent, geometry.rotateX(Math.PI / 2), mat, x, y, z)
}

export function ring(parent, mat, radius, width, x, y, z) {
  return mesh(parent, new THREE.RingGeometry(radius - width, radius, 64), mat, x, y, z)
}

export function screw(parent, x, y, z, radius = 2.7) {
  disc(parent, m.silver, radius, 1.6, x, y, z, 12)
  disc(parent, m.dark, radius * 0.56, 0.3, x, y, z + 0.8, 6)
}

// Tek grupta toplanan montaj vidaları, gövdeye ait kalıcı vidalardan bağımsızdır.
export function mountingScrews(parent, points) {
  const heads = group(parent, 'mounting-screws')
  for (const [x, y, z, radius = 2.7] of points) {
    disc(heads, m.silver, radius, 1.6, x, y, z, 16)
    for (const angle of [0, Math.PI / 2]) {
      box(heads, m.dark, radius * 1.36, radius * 0.33, 0.16, x, y, z + 0.8).rotation.z = angle
    }
  }
}

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function label(parent, text, height, x, y, z, color = '#dfe8ee') {
  const width = height * (text.length * 0.65 + 0.5)
  const map = texture(Math.ceil(128 * width / height), 128, (ctx, w) => {
    ctx.fillStyle = color
    ctx.font = 'bold 112px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(text, w / 2, 104)
  })
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  return mesh(parent, new THREE.PlaneGeometry(width, height), mat, x, y, z)
}

// Sabit detayları malzemeye göre birleştir. Bağımsız parçalar, soketler ve
// fan rotorları kendi yerel koordinatlarında ayrı gruplar olarak kalır.
export function batch(parent) {
  const batches = new Map()
  for (const child of parent.children) {
    if (child.isGroup) batch(child)
    if (!child.isMesh || child.material.transparent) continue
    if (!batches.has(child.material)) batches.set(child.material, [])
    batches.get(child.material).push(child)
  }
  for (const [material, objects] of batches) {
    if (objects.length < 2) continue
    const geometries = objects.map(obj => {
      obj.updateMatrix()
      const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
      obj.removeFromParent()
      return geo.applyMatrix4(obj.matrix)
    })
    mesh(parent, mergeGeometries(geometries), material, 0, 0, 0)
  }
}

// Şasi, cam ve soğutucular ortak malzemeler kullanır. Yalnızca çıkış
// yolundaki parçalar için saydam kopyalar oluştur ve tekrar kullan.
export function coverFade(root) {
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
