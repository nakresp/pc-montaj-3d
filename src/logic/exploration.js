import { parts } from '../data/parts.js'

// Dinleyiciler her olayda aynı biçimde bir anlık durum alır (event.detail).
// İlk çizim için exploration.state doğrudan okunabilir.
class Exploration extends EventTarget {
  #state = Object.freeze({
    selectedId: null, selectedPart: null,
    hoveredId: null, hoveredPart: null,
    exploded: false,
  })

  get state() { return this.#state }

  #publish(type, change) {
    this.#state = Object.freeze({ ...this.#state, ...change })
    this.dispatchEvent(new CustomEvent(type, { detail: this.#state }))
  }

  select(id) {
    if (id === this.#state.selectedId) return
    this.#publish('selectionchange', { selectedId: id, selectedPart: parts[id] ?? null })
  }

  hover(id) {
    if (id === this.#state.hoveredId) return
    this.#publish('hoverchange', { hoveredId: id, hoveredPart: parts[id] ?? null })
  }

  setExploded(exploded) {
    if (exploded !== this.#state.exploded) this.#publish('explodedchange', { exploded })
  }
}

export const exploration = new Exploration()
