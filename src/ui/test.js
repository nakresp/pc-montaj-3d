import { parts } from '../data/parts.js'
import { views } from '../data/views.js'

export function testPanel(controller) {
  const find = id => document.getElementById(id)
  const nav = document.querySelector('nav')
  const door = find('door')
  const explode = find('explode')
  const shelf = find('shelf')
  const part = find('part')
  const result = find('result')
  const fps = document.querySelector('#fps b')

  for (const [id, view] of Object.entries(views)) {
    const button = document.createElement('button')
    button.textContent = view.title
    button.dataset.view = id
    button.onclick = () => controller.setCamera(id)
    nav.append(button)
  }
  for (const [id, item] of Object.entries(parts)) {
    const button = document.createElement('button')
    button.textContent = item.ad
    button.dataset.part = id
    button.onclick = () => {
      if (controller.state.selectedId === id) controller.install(id)
      else controller.selectPart(id)
    }
    shelf.append(button)
    part.add(new Option(item.ad, id))
  }
  part.onchange = () => controller.selectPart(part.value || null)
  find('install').onclick = () => controller.install()
  find('mode').onchange = event => controller.setMode(event.target.value)
  find('reset').onclick = () => controller.reset()
  find('post').onclick = () => controller.runPost()
  door.onclick = () => controller.toggleDoor()
  explode.onclick = () => controller.setExploded(!controller.state.exploded)

  controller.subscribe(state => {
    const { mode, installed, selectedId, installing, feedback, doorOpen, exploded } = state
    const selected = selectedId && !installed.includes(selectedId)
    const busy = Boolean(installing)
    find('mode').value = mode
    shelf.hidden = mode === 'explore'
    part.value = selected ? selectedId : ''
    part.disabled = busy
    find('install').disabled = !selected || busy
    find('post').disabled = busy
    for (const button of shelf.querySelectorAll('[data-part]')) {
      const id = button.dataset.part
      button.setAttribute('aria-pressed', String(selectedId === id))
      button.disabled = installed.includes(id) || busy
      part.querySelector('[value="' + id + '"]').disabled = installed.includes(id)
    }
    for (const button of nav.children) {
      button.setAttribute('aria-pressed', String(button.dataset.view === state.camera))
    }
    explode.setAttribute('aria-checked', String(exploded))
    explode.disabled = mode !== 'explore'
    door.disabled = exploded || busy
    door.setAttribute('aria-expanded', String(doorOpen))
    door.querySelector('span').textContent = doorOpen ? 'Camı kapat' : 'Camı aç'
    find('selection').textContent = state.selectedPart?.ad ?? 'Parça seçilmedi'

    result.dataset.ok = feedback?.ok ?? ''
    if (busy) result.textContent = parts[installing].ad + ' takılıyor…'
    else if (feedback?.errors?.length) result.textContent = feedback.status + ' · ' + feedback.errors[0]
    else if (feedback?.message) result.textContent = feedback.message
    else if (selected) result.textContent = 'Yuvaya dokun veya raftan tak.'
    else result.textContent = ''
  })
  find('status').hidden = true
  document.querySelector('header').hidden = false
  document.querySelector('footer').hidden = false

  let frames = 0
  let start = performance.now()
  return {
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
