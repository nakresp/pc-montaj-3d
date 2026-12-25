import { partData } from '../data/parts.js'

// Dinleyiciler her olayda aynı biçimde bir anlık durum alır (event.detail).
// İlk çizim için exploration.state doğrudan okunabilir.
export class Exploration extends EventTarget {
  #state = Object.freeze({
    selectedId: null, selectedPart: null,
    hoveredId: null, hoveredPart: null,
    exploded: false, coolerType: 'air',
  })

  get state() { return this.#state }

  #publish(type, change) {
    this.#state = Object.freeze({ ...this.#state, ...change })
    this.dispatchEvent(new CustomEvent(type, { detail: this.#state }))
  }

  setCooler(coolerType) {
    const { selectedId, hoveredId } = this.#state
    this.#publish('selectionchange', {
      coolerType,
      selectedPart: partData(selectedId, coolerType),
      hoveredPart: partData(hoveredId, coolerType),
    })
  }

  select(id) {
    if (id === this.#state.selectedId) return
    this.#publish('selectionchange', { selectedId: id, selectedPart: partData(id, this.#state.coolerType) })
  }

  hover(id) {
    if (id === this.#state.hoveredId) return
    this.#publish('hoverchange', { hoveredId: id, hoveredPart: partData(id, this.#state.coolerType) })
  }

  setExploded(exploded) {
    if (exploded !== this.#state.exploded) this.#publish('explodedchange', { exploded })
  }
}
