import * as THREE from 'three'
import { box, disc, group, label, m, mesh, ring, mountingScrews } from './geometry.js'
import { grille } from './grille.js'
import { acPowerCable } from './cables.js'

const plastic = color => new THREE.MeshStandardMaterial({ color, roughness: 0.66 })
const blue = plastic(0x1975d4)
const jackColors = [0x65a9fa, 0x74d688, 0xf57696].map(plastic)

function usbA(panel, x, y, insert = blue) {
  box(panel, m.silver, 15, 7.5, 1.5, x, y, 0.7, 0.6)
  box(panel, m.rubber, 13.6, 6, 1, x, y, 1.1)
  box(panel, insert, 12, 2.3, 0.7, x, y + 1.2, 1.6)
  for (const dx of [-4.5, -1.5, 1.5, 4.5]) box(panel, m.gold, 0.8, 0.5, 0.4, x + dx, y, 1.7)
}

function usbC(panel, x, y) {
  box(panel, m.silver, 11.5, 5.8, 4.8, x, y, -0.7, 2.3)
  box(panel, m.rubber, 10.3, 4.6, 4.4, x, y, -0.4, 2.1)
  box(panel, m.graphite, 7.4, 1, 0.5, x, y, 1.9, 0.4)
}

function audioJack(panel, x, y, color) {
  disc(panel, m.trim, 5, 2, x, y, 1)
  disc(panel, color, 4.5, 2.4, x, y, 1.5)
  disc(panel, m.rubber, 2.6, 0.3, x, y, 2.7)
  ring(panel, m.silver, 3, 0.6, x, y, 2.9)
}

function ethernet(panel, x, y) {
  box(panel, m.silver, 18, 16, 3, x, y, 1, 1)
  box(panel, m.rubber, 14, 10, 1, x, y + 1, 2.2)
  box(panel, m.rubber, 7, 3, 1, x, y - 5, 2.2)
  for (let i = 0; i < 8; i++) box(panel, m.gold, 0.7, 4, 0.5, x - 5.25 + i * 1.5, y + 3, 2.8)
  box(panel, m.mint, 3, 1.8, 0.6, x - 6, y - 6, 2.6)
  box(panel, m.gold, 3, 1.8, 0.6, x + 6, y - 6, 2.6)
}

function socketShape(panel, material, points, x, y, z, scale = 1) {
  const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u * scale, v * scale)))
  mesh(panel, new THREE.ShapeGeometry(shape), material, x, y, z)
}

function video(panel, x, y, type) {
  const outline = type === 'HDMI'
    ? [[-8, 3.5], [8, 3.5], [8, -1], [5.5, -3.5], [-5.5, -3.5], [-8, -1]]
    : [[-9, 4], [9, 4], [9, -1], [6, -4], [-9, -4]]
  socketShape(panel, m.silver, outline, x, y, 1, 1.2)
  socketShape(panel, m.rubber, outline, x, y, 1.2)
  box(panel, m.graphite, 12, 1.7, 0.6, x, y + 0.5, 1.4)
  for (let i = 0; i < 10; i++) box(panel, m.gold, 0.6, 0.7, 0.4, x - 5.4 + i * 1.2, y, 1.6)
  label(panel, type, 6.5, x, y - 9.3, 1)
}

function indicator(strip, name, y, color, caption) {
  const lens = new THREE.MeshStandardMaterial({
    color: 0x26303b, roughness: 0.3, emissive: color, emissiveIntensity: 0,
  })
  disc(strip, m.trim, 4.1, 1, -24, y, 0.5)
  disc(strip, lens, 3, 1.6, -24, y, 0.8).name = name
  label(strip, caption, 5, -12, y, 0.25)
}

export function topIO(top) {
  const strip = group(top, 'top-io', 174, 0, 1)
  strip.rotation.z = Math.PI / 2
  box(strip, m.dark, 179, 33, 3, 0, 0, -1.5, 1.5)
  const button = group(strip, 'power-button', -68, 0, 0)
  disc(button, m.trim, 11, 2, 0, 0, 0.6)
  disc(button, m.graphite, 9, 1, 0, 0, 1.5)
  ring(button, m.halo, 10, 1, 0, 0, 1.9)
  mesh(button, new THREE.RingGeometry(3.5, 4.3, 36, 1, 2.14, 5.14), m.white, 0, 0, 2.1)
  box(button, m.white, 1, 5, 0.4, 0, 3, 2.1)
  const reset = group(strip, 'reset-button', -43, 0, 0)
  disc(reset, m.trim, 9, 1.6, 0, 0, 0.7)
  disc(reset, m.graphite, 7.5, 1.4, 0, 0, 1.2)
  mesh(reset, new THREE.RingGeometry(3.1, 3.9, 28, 1, 2.85, 5.65), m.white, 0, 0, 2)
  disc(reset, m.white, 1.9, 0.3, -3.2, 2, 2, 3).rotation.z = Math.PI
  label(reset, 'RESET', 4.5, 0, -12, 0.25)
  indicator(strip, 'power-led', 7, 0x83caff, 'PWR')
  indicator(strip, 'hdd-led', -7, 0xff5815, 'HDD')
  const usb = group(strip, 'front_usb_a')
  for (const x of [10, 33]) usbA(group(usb, 'port-instance', x, 0), 0, 0)
  usbC(group(strip, 'front_usb_c', 54, 0), 0, 0)
  audioJack(group(strip, 'front_audio', 74, 0), 0, 0, m.silver)
}

// Arka yüzde yerel yatay eksen dünya +Z, dış normal -X.
// Bağlantılar ait oldukları bileşenle birlikte hareket eder.
function rearFace(part, name, y, z) {
  const face = group(part, name, -216 - part.position.x, y - part.position.y, z - part.position.z)
  face.rotation.y = -Math.PI / 2
  return face
}

export function motherboardIO(board) {
  const io = rearFace(board, 'motherboard-io', 117, -57)
  box(io, m.trim, 51, 163, 4, 0, 0, -1, 2)
  box(io, m.graphite, 47, 159, 1, 0, 0, 0.5)
  const plate = group(io, 'ports', 0, 0, 1)
  const usb = group(plate, 'usb_a')
  for (const x of [-11, 11]) {
    for (const y of [66, 16, 5]) {
      usbA(group(usb, 'port-instance', x, y), 0, 0, y === 66 ? m.graphite : blue)
    }
  }
  video(group(plate, 'motherboard_hdmi', -11, 43), 0, 0, 'HDMI')
  video(group(plate, 'motherboard_dp', 11, 43), 0, 0, 'DP')
  const typeC = group(plate, 'usb_c', -11, -23)
  const lan = group(plate, 'rj45', 10, -23)
  usbC(typeC, 0, 0)
  ethernet(lan, 0, 0)
  label(typeC, 'USB-C', 6, 0, -13, 1)
  label(lan, 'LAN', 6, 0, -13, 1)
  const jacks = ['audio_in', 'audio_out', 'audio_mic']
  jacks.forEach((id, i) => audioJack(group(plate, id, (i - 1) * 14, -62), 0, 0, jackColors[i]))
  for (const y of [55, 27, -6, -47]) box(plate, m.dark, 41, 0.7, 0.5, 0, y, 0.3)
}

export function gpuIO(gpu) {
  const plate = rearFace(gpu, 'gpu-io', -32, 7)
  box(plate, m.alloy, 144, 43, 3, 0, 0, -1.5, 1.5)
  box(plate, m.dark, 116, 20, 1, 0, 7, 0)
  video(group(plate, 'gpu_hdmi', -42, 10), 0, 0, 'HDMI')
  const dp = group(plate, 'gpu_dp')
  for (const x of [-14, 14, 42]) video(group(dp, 'port-instance', x, 10), 0, 0, 'DP')
  grille(plate, 116, 12, 0, -12, 0.4, 4, 'hex')
  mountingScrews(plate, [-65, 65].map(x => [x, 0, 0.8]))
}

export function psuIO(psu) {
  const plate = rearFace(psu, 'psu-io', -171, 19)
  box(plate, m.frame, 150, 86, 5, 0, 0, -2.5, 2)
  grille(plate, 90, 65, -19, 0, 0.4, 5.5, 'hex')
  mountingScrews(plate, [-68, 68].flatMap(x => [-36, 36].map(y => [x, y, 1])))
  const control = group(plate, 'psu-switch', 49, 19, 0)
  box(control, m.rubber, 30, 22, 4, 0, 0, 2, 1.8)
  const marker = group(control, 'psu-switch-marker', 6, -10, 4)
  box(marker, m.mint, 8, 1.6, 1, 0, 0, 0, 0.4)
  const rocker = group(control, 'psu-rocker', 0, 0, 5)
  box(rocker, m.graphite, 26, 18, 5, 0, 0, 0, 1.5)
  box(rocker, m.white, 1.6, 8, 0.3, -6, 0, 2.6)
  ring(rocker, m.white, 4.2, 1.5, 6, 0, 2.6)

  // Taban C14, takılan kablonun dişi ucu IEC C13'tür.
  const inlet = group(plate, 'psu-inlet', 49, -14, 0)
  box(inlet, m.trim, 38, 30, 5, 0, 0, 2.5, 2)
  socketShape(inlet, m.rubber, [[-15, -11], [15, -11], [15, 5], [9, 11], [-9, 11], [-15, 5]], 0, 0, 5.1)
  for (const x of [-8, 0, 8]) box(inlet, m.silver, 2, 6, 2, x, x ? -3 : 5, 5.4, 0.4)
  acPowerCable(inlet)
}
