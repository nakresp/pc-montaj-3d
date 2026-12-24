import { exploration } from '../logic/exploration.js'
import { views } from '../data/views.js'

export function testPanel(select, toggle) {
  const nav = document.querySelector('nav')
  const door = document.querySelector('#door')
  const explode = document.querySelector('#explode')
  const selection = document.querySelector('#selection')
  const fps = document.querySelector('#fps b')

  for (const [id, view] of Object.entries(views)) {
    const button = document.createElement('button')
    button.textContent = view.title
    button.dataset.view = id
    button.onclick = () => select(id)
    nav.append(button)
  }
  door.onclick = () => {
    const open = toggle()
    door.setAttribute('aria-expanded', String(open))
    door.querySelector('span').textContent = open ? 'Camı kapat' : 'Camı aç'
  }
  explode.onclick = () => exploration.setExploded(!exploration.state.exploded)
  exploration.addEventListener('explodedchange', ({ detail }) => {
    explode.setAttribute('aria-checked', String(detail.exploded))
    door.disabled = detail.exploded
  })
  exploration.addEventListener('selectionchange', ({ detail }) => {
    selection.textContent = detail.selectedPart?.ad ?? 'Parça seçilmedi'
  })
  document.querySelector('#status').hidden = true
  document.querySelector('footer').hidden = false

  let frames = 0
  let start = performance.now()
  return {
    markView(id) {
      for (const button of nav.children) {
        button.setAttribute('aria-pressed', String(button.dataset.view === id))
      }
    },
    measure(now) {
      frames++
      if (now - start >= 1000) {
        fps.textContent = Math.round(frames * 1000 / (now - start))
        start = now
        frames = 0
      }
    },
  }
}
