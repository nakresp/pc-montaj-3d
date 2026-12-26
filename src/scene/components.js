import { gpuIO, psuIO } from './ports.js'
import { group, m, box, disc, mountingScrews, screw, label, batch } from './geometry.js'
import { mounts } from '../data/layout.js'
import { chassis, glassDoor } from './chassis.js'
import { motherboard } from './board.js'
import { cooling } from './cooling.js'
import { hardDrive } from './hdd.js'
import { fan } from './fan.js'
import { internalCables } from './cables.js'

function processor(parent) {
  const cpu = group(parent, 'cpu', ...mounts.cpu)
  box(cpu, m.board, 40, 40, 2, 0, 0, -1, 1)
  box(cpu, m.silver, 34, 34, 3, 0, 0, 1.5, 1)
  disc(cpu, m.gold, 2.1, 0.5, -18, 18, 0.3, 3).rotation.z = -Math.PI / 4
  label(cpu, 'CPU', 7, 0, 0, 3.1, '#263341')
}

function memory(parent, id) {
  const ram = group(parent, id, ...mounts[id])
  box(ram, m.board, 1.6, 133, 35, 0, 0, 17.5)
  box(ram, m.dark, 6, 132, 27, 0, 0, 21, 1)
  for (let i = -3; i <= 3; i++) {
    box(ram, m.graphite, 8, 14, 21, 0, i * 17, 24, 1)
  }
  box(ram, m.silver, 9, 132, 6, 0, 0, 36, 2)
  box(ram, m.mint, 6, 121, 4, 0, 0, 39, 1)
  label(ram, 'DDR5', 5, 0, 0, 41.2, '#142839').rotation.z = Math.PI / 2
}

function storage(parent) {
  const ssd = group(parent, 'ssd', ...mounts.ssd)
  box(ssd, m.board, 80, 22, 1.6, 0, 0, 0, 0.6)
  for (const x of [-28, -9, 10, 27]) box(ssd, m.dark, 15, 18, 2, x, 0, 2, 0.6)
  box(ssd, m.white, 47, 16, 0.5, -10, 0, 3.4)
  label(ssd, 'NVMe SSD', 7, -10, 0, 3.8, '#1d2938')
  mountingScrews(ssd, [[40, 0, 1.6]])
}

function graphicsCard(parent) {
  const gpu = group(parent, 'gpu', ...mounts.gpu)
  gpuIO(gpu)
  box(gpu, m.gold, 87, 2, 11, -71, 0, 5.5)
  box(gpu, m.board, 296, 2, 123, 0, 0, 72)
  box(gpu, m.graphite, 297, 4, 125, 0, 3, 73, 1.5)
  const plate = group(gpu, 'backplate', 0, 5, 73)
  plate.rotation.x = -Math.PI / 2
  for (const x of [-138, -46, 46, 138]) {
    for (const y of [-52, 52]) screw(plate, x, y, 0.4, 2)
  }
  for (let i = 0; i < 10; i++) {
    box(plate, m.dark, 4, 83, 1, 64 + 6 * i, 0, 0, 0.5).rotation.z = -0.38
  }
  box(plate, m.frame, 136, 3, 1, -44, -41, 0)
  box(plate, m.frame, 136, 3, 1, -44, 41, 0)
  box(plate, m.frame, 61, 61, 1, -57, 0, 0, 0.5)
  for (const x of [-81, -33]) for (const y of [-24, 24]) screw(plate, x, y, 1)
  box(gpu, m.alloy, 3, 49, 131, -147, -19, 72)
  for (let i = 0; i < 70; i++) box(gpu, m.alloy, 1.8, 20, 119, -139 + i * 4, -11, 74)
  box(gpu, m.dark, 297, 15, 128, 0, -26, 73, 4)
  box(gpu, m.alloy, 301, 39, 8, 0, -15, 138, 3)
  box(gpu, m.dark, 145, 29, 4, 63, -15, 142, 2)
  box(gpu, m.mint, 103, 3, 1, -83, -26, 142.3)
  label(gpu, 'GRAPHICS  /  GPU', 12, -76, -10, 142.3, '#1c2734')
  for (let i = 0; i < 20; i++) {
    box(gpu, m.graphite, 3, 23, 1, i * 6.7, -15, 144).rotation.z = -0.36
  }
  for (const x of [-140, 140]) screw(gpu, x, -15, 142)
  box(gpu, m.rubber, 21, 12, 6, 121, -15, 146, 1)
  for (const x of [115, 119, 123, 127]) {
    for (const y of [-17, -13]) box(gpu, m.gold, 2, 2, 1, x, y, 149)
  }
  for (const x of [-70, 70]) {
    fan(gpu, 'gpu-fan', 119, x, -44, 73, m.silver).rotation.x = Math.PI / 2
  }
}

function powerSupply(parent) {
  const psu = group(parent, 'psu', ...mounts.psu)
  psuIO(psu)
  box(psu, m.dark, 155, 86, 150, 0, 0, 0, 3)
  box(psu, m.frame, 138, 69, 1, 0, 0, 75, 0.5)
  box(psu, m.mint, 4, 46, 1, -57, 0, 76)
  label(psu, '650 W', 23, -16, 7, 76)
  label(psu, 'ATX POWER', 10, -20, -14, 76, '#9eb0c0')
  for (let i = 0; i < 8; i++) box(psu, m.dark, 31, 3, 1, 43, 22 - i * 6, 76)
  for (const x of [-71, 71]) for (const y of [-37, 37]) screw(psu, x, y, 75, 2)
}

export function createComputer(scene) {
  const pc = group(scene, 'ATX')
  chassis(pc)
  motherboard(pc)
  processor(pc)
  cooling(pc)
  hardDrive(pc)
  memory(pc, 'ram1')
  memory(pc, 'ram2')
  storage(pc)
  graphicsCard(pc)
  powerSupply(pc)
  const door = glassDoor(pc)
  batch(pc)
  const syncCables = internalCables(pc)
  const components = Object.fromEntries(
    [...Object.keys(mounts), 'power'].map(id => [id, pc.getObjectByName(id)]),
  )
  return { pc, door, components, syncCables }
}
