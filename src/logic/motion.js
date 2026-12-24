// Süre saniye cinsinden. Yeni istek mevcut konumdan başlar.
export function transition(duration, draw) {
  let elapsed = 0
  return delta => {
    elapsed += delta
    const t = duration ? Math.min(1, elapsed / duration) : 1
    draw(t * t * (3 - 2 * t))
    return t < 1
  }
}

export function shortestAngle(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}
