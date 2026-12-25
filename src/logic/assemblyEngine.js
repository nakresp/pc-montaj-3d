import { assemblyIds as ids, partData, parts } from '../data/parts.js'

const modes = ['explore', 'guided', 'free']

const reasons = {
  cpu: 'İşlemci soketi anakart üzerindedir. Önce anakartı tak.',
  cooler: 'Soğutucunun tabanı işlemciye temas etmeli. Önce işlemciyi tak.',
  ram1: 'Bellek yuvaları anakart üzerindedir. Önce anakartı tak.',
  ram2: 'Bellek yuvaları anakart üzerindedir. Önce anakartı tak.',
  ssd: 'M.2 yuvası anakart üzerindedir. Önce anakartı tak.',
  gpu: 'PCIe x16 yuvası anakart üzerindedir. Önce anakartı tak.',
}

function diagnose(installed) {
  const errors = []
  const warnings = []
  if (!installed.has('psu')) errors.push('Güç kaynağı yok. Sisteme enerji verilemiyor.')
  if (!installed.has('motherboard')) errors.push('Anakart yok. Parçalar birbiriyle iletişim kuramıyor.')
  if (!installed.has('power')) errors.push('24 pinli anakart ve 8 pinli işlemci güç bağlantıları takılı değil.')
  if (!installed.has('cpu')) errors.push('İşlemci yok. Açılış komutları çalıştırılamıyor.')
  if (!installed.has('cooler')) errors.push('İşlemci soğutucusu yok. Aşırı ısınmayı önlemek için açılış durduruldu.')
  if (!installed.has('ram1') && !installed.has('ram2')) {
    errors.push('RAM bulunamadı. Bellek testi için en az bir RAM modülü tak.')
  }
  if (!installed.has('gpu')) warnings.push('Ekran kartı yok. İşlemcide dahili grafik birimi yoksa görüntü alınamaz.')
  if (!installed.has('ssd')) warnings.push('M.2 SSD yok. Başka bir önyükleme aygıtı olmadan işletim sistemi başlatılamaz.')

  const ok = errors.length === 0
  const status = ok ? 'POST Başarılı' : 'POST Başarısız'
  return Object.freeze({
    ok, status, errors: Object.freeze(errors), warnings: Object.freeze(warnings),
    message: [status, ...(ok ? warnings : errors)].join(' · '),
  })
}

// Keşif ayrı bir tam kurulumdur. Montaj modları aynı oturumdaki rafı paylaşır.
export class AssemblyEngine {
  #mode
  #installed = new Set()
  #post = null
  #phase

  constructor({ mode = 'explore', assembled = false } = {}) {
    this.setMode(mode)
    this.reset({ assembled })
  }

  get mode() { return this.#mode }

  get state() {
    return {
      mode: this.#mode,
      phase: this.#phase,
      installed: this.#mode === 'explore' ? [...ids] : [...this.#installed],
      post: this.#post,
    }
  }

  powerOff() {
    this.#post = null
    this.#phase = this.#mode === 'explore' ? 'exploring' : 'assembling'
  }

  setMode(mode) {
    if (!modes.includes(mode)) throw new RangeError('Bilinmeyen çalışma modu.')
    this.#mode = mode
    this.powerOff()
  }

  reset({ assembled = false } = {}) {
    if (this.#mode !== 'explore') this.#installed = new Set(assembled ? ids : [])
    this.powerOff()
  }

  canInstall(id) {
    if (!ids.includes(id)) return { ok: false, message: 'Raftan bir parça seç.' }
    if (this.#mode === 'explore') return { ok: false, message: 'Parça takmak için bir montaj modu seç.' }
    if (this.#installed.has(id)) return { ok: false, message: 'Bu parça zaten takılı.' }
    const missing = parts[id].bagimliliklar.filter(dep => !this.#installed.has(dep))
    if (missing.length) {
      const message = id === 'power'
        ? 'Güç bağlantısı için önce şu parçaları tak: ' + missing.map(dep => parts[dep].ad).join(', ') + '.'
        : reasons[id]
      return { ok: false, missing, message }
    }
    return { ok: true }
  }

  install(id, coolerType) {
    const check = this.canInstall(id)
    if (!check.ok) return check
    this.powerOff()
    this.#installed.add(id)
    return { ok: true, message: partData(id, coolerType).ad + ' takıldı.' }
  }

  runPost() {
    this.#post = diagnose(new Set(this.state.installed))
    this.#phase = this.#post.ok ? 'running' : 'fault'
    return this.#post
  }
}
