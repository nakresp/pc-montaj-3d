import * as THREE from 'three'
import { posts } from '../data/layout.js'
import { group, mesh, box, disc, m, screw, ring } from './geometry.js'
import { fan } from './fan.js'
import { grille } from './grille.js'
import { topIO } from './ports.js'

function frontPanel(body) {
  const front = group(body, 'front', 212, 0, 0)
  front.rotation.y = Math.PI / 2
  box(front, m.frame, 212, 452, 37, 0, 0, 10, 9)
  box(front, m.trim, 190, 435, 12, 0, 0, 24, 6)
  box(front, m.dark, 183, 427, 8, 0, 0, 27, 4)
  for (const y of [-138, 0, 138]) fan(front, 'intake', 135, 0, y, 33)
  for (const side of [-1, 1]) {
    box(front, m.frame, 13, 438, 30, side * 96, 0, 28, 6)
    box(front, m.graphite, 1.5, 420, 2, side * 89, 0, 43, 0.7)
    box(front, m.frame, 183, 12, 27, 0, side * 216, 29, 5)
  }
  grille(front, 179, 422, 0, 0, 44, 3.4, 'mesh')
}

function rearPanel(body) {
  const rear = group(body, 'rear', -215, 0, 0)
  rear.rotation.y = -Math.PI / 2
  const sheet = new THREE.Shape()
  sheet.moveTo(-103, -217)
  sheet.lineTo(103, -217)
  sheet.lineTo(103, 217)
  sheet.lineTo(-103, 217)
  sheet.closePath()
  sheet.holes.push(new THREE.Path().absarc(29, 136, 54, 0, 2 * Math.PI))
  mesh(rear, new THREE.ExtrudeGeometry(sheet, { depth: 9, bevelEnabled: false }), m.frame, 0, 0, -9)
  fan(body, 'exhaust', 116, -192, 136, 29, m.graphite).rotation.y = Math.PI / 2
  ring(rear, m.trim, 57, 3, 29, 136, 0.5)
  for (let i = 1; i <= 7; i++) ring(rear, m.graphite, i * 7.5, 1.6, 29, 136, 1)
  disc(rear, m.trim, 18, 2, 29, 136, 1)
  for (const x of [-21, 79]) {
    for (const y of [86, 186]) {
      box(rear, m.rubber, 7, 19, 1, x, y, 0.5, 0.5)
      screw(rear, x, y, 1.5)
    }
  }
  grille(rear, 103, 38, 29, 47, 0.4, 5, 'hex')
  for (const y of [9, -65, -85, -105]) {
    box(rear, m.dark, 145, 18, 3, 7, y, 1, 1)
    grille(rear, 115, 12, 7, y, 2.6, 4.5, 'hex')
    screw(rear, 72, y, 3)
  }
  box(rear, m.trim, 11, 128, 5, 88, -47, 2, 2)
  grille(rear, 18, 125, -82, -47, 0.4, 5, 'hex')
  grille(rear, 25, 62, -78, -171, 0.4, 5, 'hex')
  for (const y of [-203, 203]) for (const x of [-94, 94]) screw(rear, x, y, 1)
}

function shroud(body) {
  // Kıvrımlı kapak, güç kaynağı etiketinin önünde açık pencere.
  box(body, m.frame, 398, 7, 193, -5, -122, 5, 3)
  const deck = group(body, 'shroud-top', 0, -118.3, 0)
  deck.rotation.x = -Math.PI / 2
  for (const x of [-110, 50]) grille(deck, 135, 123, x, -7, 0, 5.2, 'hex')
  const face = new THREE.Shape()
  face.moveTo(-204, -216)
  face.lineTo(191, -216)
  face.lineTo(191, -122)
  face.lineTo(-204, -122)
  face.closePath()
  const window = new THREE.Path()
  window.moveTo(-187, -198)
  window.lineTo(-72, -198)
  window.lineTo(-63, -189)
  window.lineTo(-63, -144)
  window.lineTo(-187, -144)
  window.closePath()
  face.holes.push(window)
  const bay = new THREE.Path()
  bay.moveTo(36, -194)
  bay.lineTo(150, -194)
  bay.lineTo(150, -146)
  bay.lineTo(36, -146)
  bay.closePath()
  face.holes.push(bay)
  for (const x of [40, 146]) {
    box(body, m.trim, 4, 40, 163, x, -170, 15, 1)
    box(body, m.graphite, 13, 4, 163, x, -185, 15, 1)
  }
  mesh(body, new THREE.ExtrudeGeometry(face, {
    depth: 3, bevelThickness: 1, bevelSize: 1, bevelSegments: 2,
  }), m.frame, 0, 0, 98)
  for (let i = 0; i < 10; i++) {
    box(body, m.dark, 3.4, 45, 1, -27 + i * 6, -171, 102.1, 0.5).rotation.z = -0.41
  }
  box(body, m.trim, 392, 3, 2, -6, -129, 102)
  box(body, m.halo, 60, 1.3, 1, 145, -129, 103)
}

function tray(body) {
  box(body, m.frame, 420, 438, 8, -1, 0, -102, 3)
  box(body, m.graphite, 398, 420, 3, -4, 0, -86)
  for (const [x, y] of posts) disc(body, m.gold, 4, 13, x, y, -78, 6)
  for (const y of [146, 38, -70]) {
    box(body, m.dark, 42, 87, 12, 88, y, -85, 6)
    box(body, m.rubber, 36, 81, 10, 88, y, -82, 5)
    for (const side of [-1, 1]) {
      for (let row = -3; row <= 3; row++) {
        box(body, m.frame, 13, 8.7, 3, 88 + side * 7.6, y + row * 10, -76.8, 1.5)
      }
    }
  }
  box(body, m.frame, 41, 317, 28, 156, 46, -72, 5)
  box(body, m.trim, 3, 301, 3, 141, 46, -58, 1)
  for (const y of [-98, 190]) screw(body, 156, y, -57)
}

export function chassis(parent) {
  const body = group(parent, 'chassis')
  const covers = group(body, 'covers')
  const floor = group(body, 'floor')
  for (const side of [-1, 1]) {
    const rail = side < 0 ? floor : body
    box(rail, m.frame, 439, 13, 213, 3, side * 219.5, 0, 5)
    box(rail, m.trim, 419, 4, 5, 0, side * 213, 103, 1)
    box(side < 0 ? covers : body, m.frame, 10, 432, 9, side * 207, 0, 101, 3)
    for (const z of [-76, 76]) {
      box(floor, m.trim, 54, 10, 42, side * 167, -229, z, 4)
      box(floor, m.rubber, 46, 8, 37, side * 167, -236, z, 3)
    }
  }
  tray(body)
  shroud(group(covers, 'shroud'))
  rearPanel(covers)
  frontPanel(body)

  const top = group(body, 'top', 0, 226, 0)
  top.rotation.x = -Math.PI / 2
  box(top, m.trim, 341, 175, 3, -25, 0, 0.5, 1.5)
  box(top, m.graphite, 331, 165, 1.4, -25, 0, 1.6, 0.6)
  grille(top, 329, 163, -25, 0, 2.4, 3)
  box(top, m.rubber, 27, 8, 2, 96, -85, 2, 1)
  topIO(top)
}

export function glassDoor(parent) {
  const hinge = group(parent, 'glass', -210, 0, 111)
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x1e2c36, metalness: 0, roughness: 0.105, ior: 1.51,
    transmission: 0.52, thickness: 3.5, transparent: true, opacity: 0.43,
    side: THREE.DoubleSide, depthWrite: false,
  })
  mesh(hinge, new THREE.PlaneGeometry(416, 442), glass, 210, 0, 0)
  for (const side of [-1, 1]) {
    box(hinge, m.trim, 420, 8, 5, 210, side * 218, 0, 2)
    box(hinge, m.trim, 8, 431, 5, 210 + side * 206, 0, 0, 2)
    box(hinge, m.trim, 12, 36, 13, 0, side * 143, -2, 3)
    for (const x of [9, 411]) {
      const y = side * 211
      disc(hinge, m.rubber, 8, 4, x, y, 1)
      disc(hinge, m.graphite, 6.5, 5, x, y, 5, 24)
      disc(hinge, m.trim, 5.6, 1, x, y, 7.6)
      box(hinge, m.graphite, 6, 1.2, 0.5, x, y, 8.1).rotation.z = 0.65
    }
  }
  box(hinge, m.trim, 9, 48, 12, 417, 0, 4, 4)
  return hinge
}
