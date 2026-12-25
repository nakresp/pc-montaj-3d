import { motherboardIO } from './ports.js'
import * as THREE from 'three'
import { mounts, posts } from '../data/layout.js'
import { box, disc, group, label, m, mesh, screw, texture } from './geometry.js'

function circuitry() {
  const map = texture(976, 1220, (ctx, w, h) => {
    ctx.strokeStyle = '#344447'
    ctx.lineWidth = 2
    for (let row = 0; row < 12; row++) {
      for (let i = 0; i < 11; i++) {
        const x = (row * 173) % (w - 460) + i * 8
        const y = 26 + row * 98 + i * 6
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 150, y)
        ctx.lineTo(x + 222, y + 72)
        ctx.lineTo(x + 336, y + 72)
        ctx.lineTo(x + 376, y + 32)
        ctx.stroke()
        ctx.fillStyle = '#667475'
        ctx.fillRect(x + 374, y + 30, 5, 5)
      }
    }
  })
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

function powerSocket(board, power, pins, x, y) {
  const socket = group(power, 'power-' + pins, x, y, mounts.motherboard[2])
  const base = group(board, 'power-base-' + pins, x, y, 0)
  const length = pins / 2 * 4.2 + 2
  if (pins === 24) base.rotation.z = socket.rotation.z = Math.PI / 2
  box(base, m.dark, length + 2, 12, 5, 0, 0, 2.5, 1)
  box(base, m.gold, length - 2, 7, 1, 0, 0, 5)
  box(socket, m.gold, length, 10.4, 7, 0, 0, 8.5, 0.6)
  box(socket, m.gold, 8, 2, 4, 0, 5.5, 8)
  for (let i = 0; i < pins / 2; i++) {
    for (const row of [-2.1, 2.1]) {
      const px = 4.2 * (i + 0.5 - pins / 4)
      box(socket, m.dark, 3.5, 3.5, 0.3, px, row, 12)
      box(socket, m.silver, 1, 1, 0.4, px, row, 12.2)
    }
  }
  if (pins === 8) label(socket, '8-PIN', 6, -1, -11, 6)
  else label(socket, '24-PIN', 6, 0, -9, 6)
}

function chipset(board, id, code, x, y, width, height) {
  const block = group(board, id, x, y, 0)
  box(block, m.trim, width, height, 5, 0, 0, 2.5, 1.5)
  for (let dx = 2; dx < width; dx += 4) {
    box(block, m.graphite, 2.6, height - 2, 5, dx - width / 2, 0, 7, 0.6)
  }
  box(block, m.alloy, width - 3, 11, 1.5, 0, 0, 10, 0.6)
  box(block, m.mint, 2, 9, 1, -width / 2 + 4, 0, 10.6)
  label(block, code, 9, 1, 0, 10.9, '#19242c')
}

export function motherboard(parent) {
  const board = group(parent, 'motherboard', ...mounts.motherboard)
  motherboardIO(board)
  box(board, m.board, 244, 305, 2, 0, 0, -1, 1)
  mesh(board, new THREE.PlaneGeometry(244, 305), circuitry(), 0, 0, 0.15)
  const b = group(board, 'pcb', -board.position.x, -board.position.y, 0)
  for (const [x, y] of posts) {
    disc(b, m.gold, 4.3, 0.6, x, y, 0.3)
    screw(b, x, y, 1.1)
  }
  box(b, m.dark, 12, 7, 3, 34, 64, 1.5, 1)
  disc(b, m.status, 2.6, 2, 34, 64, 3)
  label(b, 'PWR', 5, 21, 64, 1)
  const power = group(parent, 'power')
  powerSocket(b, power, 8, -174, 196)
  powerSocket(b, power, 24, 34, 117)

  // Soket çerçevesi, yön işareti ve soğutucu sabitleme noktaları.
  const socket = group(b, 'cpu-socket', mounts.cpu[0], mounts.cpu[1], 0)
  box(socket, m.silver, 50, 50, 5, 0, 0, 3, 2)
  box(socket, m.dark, 42, 42, 2, 0, 0, 5)
  disc(socket, m.gold, 2.6, 1, -22, 22, 6, 3).rotation.z = -Math.PI / 4
  for (const x of [-37, 37]) for (const y of [-37, 37]) screw(socket, x, y, 1)
  for (const slot of ['ram1', 'ram2']) {
    const [x, y] = mounts[slot]
    box(b, m.dark, 8, 139, 9, x, y, 4.5)
    box(b, m.gold, 2.4, 132, 1, x, y, 9)
    for (const sign of [-1, 1]) box(b, m.white, 8, 7, 14, x, y + sign * 70, 7, 1)
  }
  box(b, m.dark, 8, 24, 7, -126, 34, 3.5)
  disc(b, m.gold, 3, 6, -44, 34, 3)
  label(b, 'M.2', 6, -137, 34, 1)
  box(b, m.silver, 93, 10, 11, -126, -15, 5.5, 1)
  box(b, m.dark, 89, 4, 1, -126, -15, 11)
  box(b, m.white, 11, 12, 14, -75, -15, 7, 1)
  label(b, 'PCIe x16', 6, -144, -3, 1)

  // Arka bağlantı bloğu, VRM soğutma kanatları ve kapasitörler.
  for (const y of [69, 101, 133, 165]) box(b, m.silver, 21, 28, 19, -189, y, 10, 1)
  box(b, m.frame, 24, 118, 19, -163, 118, 10, 2)
  box(b, m.graphite, 24, 118, 3, -163, 118, 20, 1)
  label(b, 'ATX  /  AM5', 9, -163, 111, 22).rotation.z = Math.PI / 2
  for (let i = 0; i < 20; i++) box(b, m.graphite, 3, 16, 16, -136 + i * 5, 194, 8)
  for (let i = 0; i < 9; i++) {
    disc(b, m.dark, 4.3, 9, -144, 74 + i * 12, 5)
    disc(b, m.silver, 3.6, 1, -144, 74 + i * 12, 10)
  }
  for (let i = 0; i < 5; i++) {
    box(b, m.dark, 13, 9, 10, 36, 32 - i * 14, 5, 1)
    box(b, m.silver, 10, 2, 1, 36, 32 - i * 14, 10)
  }
  for (const x of [-138, -86, -34]) box(b, m.dark, 41, 7, 9, x, -80, 5)
  disc(b, m.silver, 10, 4, -17, 16, 3)
  chipset(b, 'northbridge', 'NB', -48, 55, 30, 17)
  chipset(b, 'southbridge', 'SB', 11, 17, 32, 29)
}
