import { assemblyIds as ids, partData, parts } from '../data/parts.js'

const modes = ['explore', 'guided', 'free']
const disconnected = () => ({ ac_power_cable: false, psuSwitchOn: false })
const noPsu = { ok: false, message: 'Önce güç kaynağını (PSU) tak.' }

const reasons = {
  cpu: 'İşlemci soketi anakart üzerindedir. Önce anakartı tak.',
  thermal_paste: 'Termal macun işlemcinin yüzeyine uygulanır. Önce işlemciyi tak.',
  cooler: 'Soğutucunun tabanı işlemciye temas etmeli. Önce işlemciyi tak.',
  ram1: 'Bellek yuvaları anakart üzerindedir. Önce anakartı tak.',
  ram2: 'Bellek yuvaları anakart üzerindedir. Önce anakartı tak.',
  ssd: 'M.2 yuvası anakart üzerindedir. Önce anakartı tak.',
  gpu: 'PCIe x16 yuvası anakart üzerindedir. Önce anakartı tak.',
}

function diagnose(installed) {
  const errors = []
  const warnings = []
  const hasStorage = installed.has('ssd') || installed.has('sata_hdd')
  if (!installed.has('psu')) errors.push('Güç kaynağı yok. Sisteme enerji verilemiyor.')
  if (!installed.has('motherboard')) errors.push('Anakart yok. Parçalar birbiriyle iletişim kuramıyor.')
  if (!installed.has('power')) errors.push('24 pinli anakart ve 8 pinli işlemci güç bağlantıları takılı değil.')
  if (!installed.has('cpu')) errors.push('İşlemci yok. Açılış komutları çalıştırılamıyor.')
  if (!installed.has('cooler')) errors.push('İşlemci soğutucusu yok. Aşırı ısınmayı önlemek için açılış durduruldu.')
  else if (!installed.has('thermal_paste')) {
    warnings.push('Aşırı ısınma riski! Soğutucu termal macun olmadan takılmış. Sistemi kapatıp işlemciye termal macun uygula.')
  }
  if (!installed.has('ram1') && !installed.has('ram2')) {
    errors.push('RAM bulunamadı. Bellek testi için en az bir RAM modülü tak.')
  }
  if (!installed.has('gpu')) warnings.push('Ekran kartı yok. İşlemcide dahili grafik birimi yoksa görüntü alınamaz.')
  if (!hasStorage) warnings.push('Depolama aygıtı yok. İşletim sistemini başlatmak için M.2 SSD veya SATA HDD tak.')

  const ok = errors.length === 0
  const status = ok ? 'POST Başarılı' : 'POST Başarısız'
  return Object.freeze({
    ok, status, hasStorage, errors: Object.freeze(errors), warnings: Object.freeze(warnings),
    message: [status, ...(ok ? warnings : errors)].join(' · '),
  })
}

// Keşif ayrı bir tam kurulumdur. Montaj modları aynı oturumdaki rafı paylaşır.
export class AssemblyEngine {
  #mode
  #installed = new Set()
  #post = null
  #phase
  #exploreSupply = disconnected()
  #assemblySupply = disconnected()

  constructor({ mode = 'explore', assembled = false } = {}) {
    this.setMode(mode)
    this.reset({ assembled })
  }

  get mode() { return this.#mode }
  get #supply() { return this.#mode === 'explore' ? this.#exploreSupply : this.#assemblySupply }
  get #hasPsu() { return this.#mode === 'explore' || this.#installed.has('psu') }

  get state() {
    return {
      mode: this.#mode,
      phase: this.#phase,
      installed: this.#mode === 'explore' ? [...ids] : [...this.#installed],
      ...this.#supply,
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
    Object.assign(this.#supply, disconnected())
    this.powerOff()
  }

  togglePsuSwitch() {
    if (!this.#hasPsu) return noPsu
    this.#supply.psuSwitchOn = !this.#supply.psuSwitchOn
    if (!this.#supply.psuSwitchOn) this.powerOff()
    return { ok: true, message: this.#supply.psuSwitchOn ? 'PSU şalteri açık (I).' : 'PSU şalteri kapalı (0).' }
  }

  connectPowerCable() {
    if (!this.#hasPsu) return noPsu
    this.#supply.ac_power_cable = true
    return { ok: true, message: 'Kasa güç kablosu takıldı.' }
  }

  disconnectPowerCable() {
    if (!this.#hasPsu) return noPsu
    this.#supply.ac_power_cable = false
    this.powerOff()
    return { ok: true, message: 'Kasa güç kablosu çıkarıldı.' }
  }

  canInstall(id) {
    if (!ids.includes(id)) return { ok: false, message: 'Raftan bir parça seç.' }
    if (this.#mode === 'explore') return { ok: false, message: 'Parça takmak için bir montaj modu seç.' }
    if (this.#installed.has(id)) return { ok: false, message: 'Bu parça zaten takılı.' }
    const missing = parts[id].bagimliliklar.filter(dep => !this.#installed.has(dep))
    if (missing.length) {
      const message = reasons[id] ?? parts[id].ad + ' için önce şu parçaları tak: ' +
        missing.map(dep => parts[dep].ad).join(', ') + '.'
      return { ok: false, missing, message }
    }
    if (id === 'cooler' && this.#mode === 'guided' && !this.#installed.has('thermal_paste')) {
      return {
        ok: false, missing: ['thermal_paste'],
        message: 'Önce işlemci üzerine termal macun uygulamalısın; aksi hâlde ısı soğutucuya aktarılamaz.',
      }
    }
    return { ok: true }
  }

  install(id, coolerType) {
    const check = this.canInstall(id)
    if (!check.ok) return check
    this.powerOff()
    this.#installed.add(id)
    const action = id === 'thermal_paste' ? ' uygulandı.' : ' takıldı.'
    return { ok: true, message: partData(id, coolerType).ad + action }
  }

  uninstall(id) {
    if (this.#mode === 'explore' || !this.#installed.has(id)) {
      return { ok: false, message: 'Montaj modunda takılı bir parça seç.' }
    }
    const dependent = [...this.#installed].find(other =>
      parts[other].bagimliliklar.includes(id) || (id === 'thermal_paste' && other === 'cooler'))
    if (dependent) return { ok: false, message: 'Önce şu parçayı sök: ' + (dependent === 'cooler' ? 'İşlemci soğutucusu' : parts[dependent].ad) }
    this.powerOff()
    this.#installed.delete(id)
    if (id === 'psu') this.#assemblySupply = disconnected()
    return { ok: true, message: id === 'thermal_paste' ? 'Termal macun temizlendi.' : 'Parça söküldü.' }
  }

  runPost() {
    // Enerji yoksa POST hiç başlamaz. Arıza raporu veya bip üretilmez.
    if (!this.#supply.ac_power_cable || !this.#supply.psuSwitchOn) {
      const message = !this.#hasPsu ? 'Güç kablosu takılı değil. ' + noPsu.message
        : !this.#supply.ac_power_cable ? 'Güç kablosu takılı değil'
        : 'PSU arka güç şalteri kapalı (0 konumunda); önce I konumuna getir.'
      return { ok: false, noPower: true, message }
    }
    this.#post = diagnose(new Set(this.state.installed))
    this.#phase = this.#post.ok ? 'running' : 'fault'
    return this.#post
  }
}
