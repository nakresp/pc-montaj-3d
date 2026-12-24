import * as THREE from 'three'
import { mesh, texture } from './geometry.js'

// Delikler için binlerce ayrı yüz yerine mipmap'li tek bir tekrar deseni.
export function grille(parent, width, height, x, y, z, pitch, type = 'round') {
  const open = type === 'mesh'
  const hex = type === 'hex'
  const map = texture(128, 128, ctx => {
    if (open) {
      ctx.fillStyle = '#14181e'
      ctx.fillRect(0, 0, 128, 128)
      ctx.globalCompositeOperation = 'destination-out'
    }
    ctx.fillStyle = '#080b0f'
    for (let row = -1; row <= 1; row++) {
      for (let col = 0; col <= 2; col++) {
        const u = col * 64 + (row ? 0 : 32)
        const v = 64 + row * 64
        ctx.beginPath()
        if (hex) {
          for (let i = 0; i < 6; i++) {
            const a = Math.PI * i / 3
            ctx.lineTo(u + 31 * Math.sin(a), v + 36 * Math.cos(a))
          }
        } else {
          ctx.ellipse(u, v, open ? 30 : 24, open ? 35 : 28, 0, 0, Math.PI * 2)
        }
        ctx.closePath()
        ctx.fill()
      }
    }
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(width / (pitch * 2), height / (pitch * Math.sqrt(3)))
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  return mesh(parent, new THREE.PlaneGeometry(width, height), mat, x, y, z)
}
