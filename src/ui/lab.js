import { assemblyIds, coolers, isMounted, partData, parts, peripherals, rearPorts } from '../data/parts.js'
import { portName } from '../logic/peripherals.js'
import { views } from '../data/views.js'
import { partIcons, partSpecs } from './icons.js'

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0')
}

export function createLabUI(controller) {
  const byId = id => document.getElementById(id)
  const partEntries = assemblyIds.map(id => [id, parts[id]])
  const totalParts = partEntries.length
  const deskActions = byId('desk-actions')
  const deskAll = byId('desk-all')
  const deskBack = byId('desk-back')
  const coolerControl = document.querySelector('.cooler-control')
  const shelfTitle = document.querySelector('.bento-title')

  // Üst çubuk öğeleri
  const phaseBadge = byId('phase-badge')
  const modeButtons = [...document.querySelectorAll('.mode-btn[data-mode]')]
  const metricStep = byId('metric-step')
  const metricProgress = byId('metric-progress')
  const progressFill = byId('progress-fill')
  const metricTime = byId('metric-time')
  const muteToggle = byId('mute-toggle')
  const muteLabel = byId('mute-label')
  const soundWaves = byId('sound-waves')
  const resetBtn = byId('reset-btn')

  // Sahne üzeri Liquid Glass kartlar
  const statusSkeleton = byId('status')
  const stageCue = byId('stage-cue')

  const warningCard = byId('warning-card')
  const warningTitle = byId('warning-title')
  const warningBody = byId('warning-body')
  const warningActions = byId('warning-actions')
  const warningClose = byId('warning-close')

  const partCard = byId('part-card')
  const partStatusBadge = byId('part-status-badge')
  const partCodeBadge = byId('part-code-badge')
  const partCardIcon = byId('part-card-icon')
  const partTitle = byId('part-title')
  const partSocket = byId('part-socket')
  const partDuty = byId('part-duty')
  const partCoolerBlock = byId('part-cooler-block')
  const partCoolerHint = byId('part-cooler-hint')
  const partPortsBlock = byId('part-ports-block')
  const partPorts = byId('part-ports')
  const partDepsBlock = byId('part-deps-block')
  const partDepsLabel = byId('part-deps-label')
  const partDeps = byId('part-deps')
  const partTipLabel = byId('part-tip-label')
  const partTip = byId('part-tip')
  const partCardCta = byId('part-card-cta')
  const partFocusBtn = byId('part-focus-btn')
  const partFocusLabel = byId('part-focus-label')
  const partRemoveBtn = byId('part-remove-btn')
  const partInstallBtn = byId('part-install-btn')
  const partRearBtn = byId('part-rear-btn')
  const partFrontBtn = byId('part-front-btn')
  const partClose = byId('part-close')

  const postCard = byId('post-card')
  const postBadge = byId('post-badge')
  const postTitle = byId('post-title')
  const postSummary = byId('post-summary')
  const postInstalledCount = byId('post-installed-count')
  const postElapsedTime = byId('post-elapsed-time')
  const postErrorsGroup = byId('post-errors-group')
  const postErrors = byId('post-errors')
  const postWarningsGroup = byId('post-warnings-group')
  const postWarnings = byId('post-warnings')
  const postActionBtn = byId('post-action-btn')
  const postDismissBtn = byId('post-dismiss-btn')
  const postClose = byId('post-close')

  // Alt kamera, yakınlaştırma ve görünüm kontrolleri
  const cameraNav = byId('camera-nav')
  const camZoomOut = byId('cam-zoom-out')
  const camZoomIn = byId('cam-zoom-in')
  const camResetBtn = byId('cam-reset-btn')
  const doorSwitch = byId('door-switch')
  const doorLabel = byId('door-label')
  const explodeSwitch = byId('explode-switch')

  // Sağ Bento parça rafı, soğutucu seçici ve ön panel
  const bentoSubtitle = byId('bento-subtitle')
  const shelfBadge = byId('shelf-badge')
  const coolerButtons = [...document.querySelectorAll('.cooler-seg-btn[data-cooler-option]')]
  const shelfCoolerHint = byId('shelf-cooler-hint')
  const bentoGrid = byId('bento-grid')
  const selectionBar = byId('selection-bar')
  const selectionName = byId('selection-name')
  const shelfInstallBtn = byId('shelf-install-btn')
  const powerLedPill = byId('power-led-pill')
  const powerLedState = byId('power-led-state')
  const hddLedPill = byId('hdd-led-pill')
  const hddLedState = byId('hdd-led-state')
  const postBtn = byId('post-btn')
  const postBtnText = byId('post-btn-text')
  const systemResetBtn = byId('system-reset-btn')
  const showReportBtn = byId('show-report-btn')
  const shutdownDialog = byId('shutdown-dialog')
  const shutdownQuestionEl = byId('shutdown-question')
  const shutdownConfirmBtn = byId('shutdown-confirm')
  const shutdownCancelBtn = byId('shutdown-cancel')

  // Süre sayacı, önbellek ve kart görünürlük durumları
  let exploreSeconds = 0
  let assemblySeconds = 0
  let lastFeedbackRef = null
  let warningDismissed = false
  let lastPostRef = null
  let postDismissed = false
  let lastSelectedId = null
  let resetNotice = false
  let coolerGuidance = ''
  let lastCoreKey = ''
  let lastAnyCardOpen = false

  function activeSeconds(mode) {
    return mode === 'explore' ? exploreSeconds : assemblySeconds
  }

  function updateClockDisplay(mode = controller.state.mode) {
    const formatted = formatDuration(activeSeconds(mode))
    if (metricTime.textContent !== formatted) metricTime.textContent = formatted
    if (!postCard.hidden && postElapsedTime.textContent !== formatted) {
      postElapsedTime.textContent = formatted
    }
  }

  function restoreFocus(fallbackEl) {
    if (fallbackEl && !fallbackEl.hidden && !fallbackEl.disabled) {
      fallbackEl.focus()
    }
  }

  // Kamera açı butonlarını oluştur
  const cameraButtons = new Map()
  for (const [id, view] of Object.entries(views)) {
    if (id === 'rearIO') continue
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'cam-btn'
    btn.dataset.view = id
    btn.textContent = view.title
    btn.setAttribute('aria-pressed', 'false')
    btn.addEventListener('click', () => controller.setCamera(id))
    if (id === 'desk') {
      btn.title = 'Dış bağlantılar ve çevre birimleri'
      cameraNav.prepend(btn)
    } else cameraNav.append(btn)
    cameraButtons.set(id, btn)
  }

  const narrowDock = matchMedia('(max-width: 1380px)')
  function fitCameraLabels() {
    const gpu = cameraButtons.get('gpu')
    gpu.textContent = narrowDock.matches ? 'GPU' : views.gpu.title
    gpu.title = views.gpu.title
    gpu.setAttribute('aria-label', views.gpu.title)
  }
  narrowDock.addEventListener('change', fitCameraLabels)
  fitCameraLabels()

  // Kamera yakınlaştırma (+ / -) ve sıfırlama aksiyonları
  camZoomOut.addEventListener('click', () => controller.zoomOut())
  camZoomIn.addEventListener('click', () => controller.zoomIn())
  camResetBtn.addEventListener('click', () => controller.resetCamera())

  // Soğutucu tipi seçici (Hava Soğutma / Sıvı Soğutma)
  function handleCoolerOptionClick(targetType) {
    const current = controller.state
    const switching = current.phase === 'resetting' || current.phase === 'shuttingDown'
    if (current.installing || switching || current.shutdownPrompt) return
    if (targetType === current.coolerType) {
      if (coolerGuidance) {
        coolerGuidance = ''
        lastCoreKey = ''
        render(current)
      }
      return
    }
    if (current.mode !== 'explore' && current.installed.includes('cooler')) {
      coolerGuidance = current.phase === 'running'
        ? 'Sistem açıkken soğutucu değiştirilemez. Önce gücü kapatıp takılı soğutucuyu sök.'
        : 'Soğutucu takılıyken değiştirilemez. Önce takılı soğutucuyu söküp yeni tipi seç.'
      lastCoreKey = ''
      if (current.phase !== 'running' && current.selectedId !== 'cooler') {
        controller.selectPart('cooler')
      } else {
        render(controller.state)
      }
      return
    }
    coolerGuidance = ''
    lastCoreKey = ''
    controller.setCooler(targetType)
  }

  for (const btn of coolerButtons) {
    btn.addEventListener('click', () => handleCoolerOptionClick(btn.dataset.coolerOption))
  }

  // Modüler Bento parça kartlarını oluştur
  const shelfCards = new Map()
  for (const [id, item] of [...partEntries, ...Object.entries(peripherals)]) {
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'bento-card'
    card.setAttribute('role', 'listitem')
    card.dataset.part = id
    if (id === 'power' || item.detailOf === 'desk') card.dataset.span = 'wide'
    card.setAttribute('aria-pressed', 'false')

    const top = document.createElement('div')
    top.className = 'bento-top'

    const icon = document.createElement('span')
    icon.className = 'bento-icon'
    icon.setAttribute('aria-hidden', 'true')
    icon.innerHTML = partIcons[id] ?? ''

    const badge = document.createElement('span')
    badge.className = 'bento-badge'
    badge.textContent = 'Bekliyor'

    top.append(icon, badge)

    const copy = document.createElement('div')
    copy.className = 'bento-copy'

    const name = document.createElement('span')
    name.className = 'bento-name'
    name.textContent = item.ad

    const spec = document.createElement('span')
    spec.className = 'bento-spec'
    spec.textContent = partSpecs[id] ?? item.yuva

    copy.append(name, spec)
    card.append(top, copy)

    card.addEventListener('click', () => {
      const current = controller.state
      if (current.installing) return
      resetNotice = false
      const isInstalled = current.installed.includes(id)
      if (current.mode === 'explore' || isInstalled || item.detailOf === 'desk') {
        controller.selectPart(current.selectedId === id ? null : id)
        return
      }
      if (current.selectedId === id) {
        controller.install(id)
      } else {
        controller.selectPart(id)
      }
    })

    bentoGrid.append(card)
    shelfCards.set(id, { card, icon, badge, name, spec })
  }

  // Mod geçişleri
  for (const btn of modeButtons) {
    btn.addEventListener('click', () => {
      const targetMode = btn.dataset.mode
      if (controller.state.mode === targetMode) return
      resetNotice = false
      coolerGuidance = ''
      lastCoreKey = ''
      controller.setMode(targetMode)
    })
  }

  // Montajı Sıfırla
  resetBtn.addEventListener('click', () => {
    if (controller.state.installing) return
    assemblySeconds = 0
    warningDismissed = true
    postDismissed = false
    resetNotice = true
    coolerGuidance = ''
    lastCoreKey = ''
    controller.reset()
    updateClockDisplay()
  })

  // Görünüm anahtarları
  doorSwitch.addEventListener('click', () => controller.toggleDoor())
  explodeSwitch.addEventListener('click', () => {
    controller.setExploded(!controller.state.exploded)
  })

  // Üst çubuk Ses Aç / Kapat kontrolü
  muteToggle.addEventListener('click', () => controller.toggleMute())

  // Parça kartı ve raf aksiyonları
  partClose.addEventListener('click', () => {
    const prevId = controller.state.selectedId
    controller.selectPart(null)
    restoreFocus(shelfCards.get(prevId)?.card)
  })
  deskAll.addEventListener('click', () => controller.connectAllPeripherals())
  deskBack.addEventListener('click', () => controller.resetCamera())
  partFrontBtn.addEventListener('click', () => controller.setCamera('front'))
  partRearBtn.addEventListener('click', () => {
    if (controller.state.selectedPart?.detailOf === 'desk') controller.focusRearIO()
    else controller.setCamera('rear')
  })
  partFocusBtn.addEventListener('click', () => {
    const { selectedId, focusedId } = controller.state
    if (!selectedId) return
    if (selectedId === focusedId && Object.hasOwn(peripherals, selectedId)) controller.focusDeskView()
    else if (selectedId === focusedId) controller.resetCamera()
    else controller.focusPart(selectedId)
  })
  partRemoveBtn.addEventListener('click', () => {
    const { selectedId } = controller.state
    if (Object.hasOwn(peripherals, selectedId)) controller.disconnectPeripheral(selectedId)
    else controller.uninstall()
  })
  partInstallBtn.addEventListener('click', () => controller.install())
  shelfInstallBtn.addEventListener('click', () => controller.install())

  // Uyarı kartı kapatma
  warningClose.addEventListener('click', () => {
    warningDismissed = true
    lastCoreKey = ''
    render(controller.state)
    restoreFocus(shelfCards.get('motherboard')?.card)
  })

  // Güç / POST Testi, Reset ve Liquid Glass Kapatma Onayı aksiyonları
  postBtn.addEventListener('click', () => {
    resetNotice = false
    controller.triggerPower()
  })

  systemResetBtn.addEventListener('click', () => {
    resetNotice = false
    controller.triggerReset()
  })

  shutdownConfirmBtn.addEventListener('click', () => {
    controller.confirmShutdown(true)
    restoreFocus(postBtn)
  })

  shutdownCancelBtn.addEventListener('click', () => {
    controller.confirmShutdown(false)
    restoreFocus(postBtn)
  })

  shutdownDialog.addEventListener('cancel', event => {
    event.preventDefault()
    controller.confirmShutdown(false)
    restoreFocus(postBtn)
  })

  shutdownDialog.addEventListener('click', event => {
    if (event.target === shutdownDialog) {
      controller.confirmShutdown(false)
      restoreFocus(postBtn)
    }
  })

  showReportBtn.addEventListener('click', () => {
    postDismissed = false
    lastCoreKey = ''
    render(controller.state)
  })

  function closePostOverlay() {
    if (controller.state.post?.ok) {
      postDismissed = true
      lastCoreKey = ''
      render(controller.state)
      restoreFocus(showReportBtn)
    } else {
      controller.powerOff()
      restoreFocus(postBtn)
    }
  }

  postClose.addEventListener('click', closePostOverlay)

  postDismissBtn.addEventListener('click', () => {
    postDismissed = true
    lastCoreKey = ''
    render(controller.state)
    restoreFocus(postBtn)
  })

  postActionBtn.addEventListener('click', () => {
    if (controller.state.post?.ok) controller.triggerPower()
    else closePostOverlay()
  })

  // Klavye kısayolları (+, -, Home, M, Escape)
  function onKeyDown(event) {
    if (shutdownDialog.open || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === '+' || event.key === '=') return controller.zoomIn()
    if (event.key === '-') return controller.zoomOut()
    if (event.key === 'Home') {
      event.preventDefault()
      return controller.resetCamera()
    }
    if (event.key.toLowerCase() === 'm' && !event.repeat) return controller.toggleMute()
    if (event.key !== 'Escape') return
    if (!postCard.hidden) {
      event.preventDefault()
      closePostOverlay()
    } else if (!warningCard.hidden) {
      event.preventDefault()
      warningDismissed = true
      lastCoreKey = ''
      render(controller.state)
    } else if (!partCard.hidden) {
      event.preventDefault()
      const prevId = controller.state.selectedId
      controller.selectPart(null)
      restoreFocus(shelfCards.get(prevId)?.card)
    }
  }
  window.addEventListener('keydown', onKeyDown)

  function syncCoolerControls(state, busy) {
    const lockedByMount = state.mode !== 'explore' && state.installed.includes('cooler')
    if (!lockedByMount && coolerGuidance) coolerGuidance = ''

    for (const btn of coolerButtons) {
      const active = btn.dataset.coolerOption === state.coolerType
      btn.setAttribute('aria-pressed', String(active))
      btn.disabled = busy
      btn.dataset.locked = String(lockedByMount && !active)
    }

    const showHint = Boolean(coolerGuidance) && lockedByMount
    shelfCoolerHint.hidden = !showHint
    if (showHint) shelfCoolerHint.textContent = coolerGuidance
    partCoolerHint.hidden = !showHint
    if (showHint) partCoolerHint.textContent = coolerGuidance
  }

  function renderPartCard(state) {
    const { selectedId, selectedPart, installed, mode, installing } = state
    if (!selectedId || !selectedPart) {
      partCard.hidden = true
      return
    }
    const isInstalled = mode === 'explore' || isMounted(selectedId, installed)
    const isFrontPort = selectedPart.detailOf === 'chassis'
    const device = selectedPart.detailOf === 'desk'
    const connected = state.peripherals[selectedId]
    const isPort = isFrontPort || Object.hasOwn(rearPorts, selectedId)
    const isDetail = Boolean(selectedPart.detailOf)
    const isCooler = selectedId === 'cooler'
    const busy = Boolean(installing)
    const hasRearPorts = selectedPart.arkaBaglantilar.length > 0

    partStatusBadge.textContent = device ? (connected ? 'Bağlı' : 'Bağlı değil')
      : isDetail ? 'Yerleşik Bileşen' : isInstalled ? 'Takılı' : 'Montaja Hazır'
    partStatusBadge.dataset.tone = (device ? connected : isInstalled) ? 'accent' : 'support'
    partCodeBadge.textContent = device ? 'Çevre Birimi' : isCooler
      ? (state.coolerType === 'air' ? 'Hava · Kule Fan' : 'Sıvı · 240 mm')
      : partSpecs[selectedId] ?? (isPort ? 'Arka Bağlantı' : 'Anakart Bileşeni')

    partCardIcon.innerHTML = isCooler && state.coolerType === 'aio'
      ? partIcons.cooler_aio
      : (partIcons[selectedId] ?? partIcons[selectedPart.detailOf] ?? '')

    partTitle.textContent = selectedPart.ad
    partSocket.textContent = selectedPart.yuva
    partDuty.textContent = selectedPart.gorev

    // Soğutucu kartında Hava / Sıvı seçici bloğu
    partCoolerBlock.hidden = !isCooler

    // Arka bağlantı portları (yalnızca ana bileşenlerde gösterilir)
    partPortsBlock.hidden = isDetail
    partPorts.replaceChildren()
    if (!isDetail) {
      if (hasRearPorts) {
        for (const portName of selectedPart.arkaBaglantilar) {
          const chip = document.createElement('span')
          chip.className = 'port-chip'
          chip.textContent = portName
          partPorts.append(chip)
        }
      } else {
        const empty = document.createElement('span')
        empty.className = 'port-empty'
        empty.textContent = 'Doğrudan arka panel bağlantısı yok (kasa içi bileşen).'
        partPorts.append(empty)
      }
    }

    // Bağımlılık veya bağlı olduğu ana bileşen bilgisi
    partDepsBlock.hidden = false
    if (device) {
      partDepsLabel.textContent = 'Bağlantı'
      partDeps.textContent = connected ? portName(connected) : 'Paneli seç ve kabloyu bağlamak için uygun porta dokun.'
    } else if (isDetail) {
      const ownerName = isFrontPort ? 'Kasa' : parts[selectedPart.detailOf].ad
      partDepsLabel.textContent = 'Bulunduğu Bileşen'
      partDeps.textContent = ownerName + ' üzerinde yer alır; ayrı bir montaj adımı değildir.'
    } else {
      partDepsLabel.textContent = 'Montaj Ön Koşulu'
      if (isCooler && mode === 'guided') {
        partDeps.textContent = 'Önce işlemciyi tak ve yüzeyine termal macun uygula.'
      } else if (selectedPart.bagimliliklar.length > 0) {
        const names = selectedPart.bagimliliklar.map(dep => parts[dep].ad).join(' ve ')
        partDeps.textContent = 'Önce ' + names + ' monte edilmelidir.'
      } else {
        partDeps.textContent = 'Doğrudan kasa gövdesine yerleştirilir; ön koşul bileşen yoktur.'
      }
    }

    // Montaj / bağlantı ipucu
    partTipLabel.textContent = isPort || device ? 'Bağlantı İpucu' : isDetail ? 'Teknik İpucu' : 'Montaj İpucu'
    partTip.textContent = mode === 'free' && !isDetail
      ? 'Serbest Montaj modunda yönlendirme ipuçları devre dışıdır.'
      : selectedPart.montajIpucu

    const canMountNow = mode !== 'explore' && !isInstalled
    const showFocus = mode === 'explore'
    const isFocused = state.focusedId === selectedId
    partFocusBtn.hidden = !showFocus
    partFocusBtn.disabled = busy
    partFocusLabel.textContent = isFocused ? 'Kamerayı Sıfırla' : 'Yakınlaş'

    partRemoveBtn.hidden = device ? !connected : mode === 'explore' || !installed.includes(selectedId)
    partRemoveBtn.disabled = busy
    partRemoveBtn.textContent = device ? 'Kabloyu Çıkar' : selectedId === 'thermal_paste' ? 'Macunu Temizle' : 'Parçayı Sök'

    const showRearShortcut = device || (hasRearPorts && isInstalled && !isPort)
    partRearBtn.textContent = device ? 'Arka I/O' : 'Arka Panelde Gör'
    partFrontBtn.hidden = !device || ['monitor', 'ethernet_cable'].includes(selectedId)
    partInstallBtn.hidden = !canMountNow
    partInstallBtn.disabled = busy
    partInstallBtn.textContent = selectedId === 'thermal_paste'
      ? 'Termal Macun Uygula'
      : mode === 'guided' ? 'Kasa İçine Tak' : 'Seçili Bileşeni Tak'

    partRearBtn.hidden = !showRearShortcut
    partRearBtn.disabled = busy
    partCardCta.hidden = !(canMountNow || showRearShortcut || showFocus || !partRemoveBtn.hidden)
  }

  function renderWarningCard(state, showWarning) {
    if (!showWarning) {
      warningCard.hidden = true
      return
    }
    const { feedback, mode } = state
    warningCard.hidden = false
    warningTitle.textContent = feedback.noPower ? 'Sisteme güç gelmiyor'
      : feedback.missing?.length ? 'Montaj sırası uygun değil' : 'İşlem tamamlanamadı'
    warningBody.textContent = feedback.message ?? ''

    warningActions.replaceChildren()
    if (feedback.noPower && state.installed.includes('psu')) {
      const rear = document.createElement('button')
      rear.type = 'button'
      rear.className = 'secondary-btn'
      rear.textContent = 'Arka Paneli Göster'
      rear.addEventListener('click', () => {
        controller.selectPart(null)
        controller.setCamera('rear')
      })
      warningActions.append(rear)
      warningActions.hidden = false
    } else if (mode === 'guided' && feedback.missing?.length) {
      for (const depId of feedback.missing) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'secondary-btn'
        btn.textContent = 'Önce seç: ' + parts[depId].ad
        btn.addEventListener('click', () => controller.selectPart(depId))
        warningActions.append(btn)
      }
      warningActions.hidden = false
    } else {
      warningActions.hidden = true
    }
  }

  function renderPostCard(state, showPost) {
    if (!showPost) {
      postCard.hidden = true
      return
    }
    const { post, installed, mode } = state
    postCard.hidden = false
    postCard.dataset.ok = String(post.ok)

    postBadge.textContent = post.ok ? 'Tanı Raporu · Sistem Aktif' : 'Tanı Raporu · Açılış Durduruldu'
    postBadge.dataset.tone = post.ok ? 'accent' : 'support'
    postTitle.textContent = post.status

    if (post.ok && post.warnings.length === 0) {
      postSummary.textContent =
        'Tüm çekirdek bileşenler ve güç hatları doğrulandı. Kasa fanları, işlemci soğutucusu ve durum LED’leri aktif.'
    } else if (post.ok) {
      postSummary.textContent =
        'Temel açılış öz sınaması geçildi ve sisteme güç verildi; ancak aşağıdaki donanım uyarılarını kontrol et.'
    } else {
      postSummary.textContent =
        'Açılış öz sınaması (POST) kritik donanım eksikliği nedeniyle durduruldu. Eksik bileşenleri tamamlayıp testi yenile.'
    }

    postInstalledCount.textContent = installed.length + ' / ' + totalParts
    postElapsedTime.textContent = formatDuration(activeSeconds(mode))

    postErrors.replaceChildren()
    if (post.errors.length > 0) {
      for (const err of post.errors) {
        const li = document.createElement('li')
        li.textContent = err
        postErrors.append(li)
      }
      postErrorsGroup.hidden = false
    } else {
      postErrorsGroup.hidden = true
    }

    postWarnings.replaceChildren()
    if (post.warnings.length > 0) {
      for (const warn of post.warnings) {
        const li = document.createElement('li')
        li.textContent = warn
        postWarnings.append(li)
      }
      postWarningsGroup.hidden = false
    } else {
      postWarningsGroup.hidden = true
    }

    if (post.ok) {
      postActionBtn.textContent = 'Gücü Kapat'
      postActionBtn.dataset.tone = 'accent'
      postDismissBtn.hidden = false
    } else {
      postActionBtn.textContent = 'Eksikleri Tamamla'
      postActionBtn.dataset.tone = 'support'
      postDismissBtn.hidden = true
    }
  }

  function renderStageCue(state, anyCardOpen) {
    if (anyCardOpen) {
      stageCue.hidden = true
      return
    }
    stageCue.hidden = false
    const { installing, hoveredPart, feedback, post, mode, exploded, installed } = state
    let nextText = ''
    if (installing === 'thermal_paste') {
      nextText = 'İşlemciye termal macun uygulanıyor…'
    } else if (installing) {
      nextText = partData(installing, state.coolerType).ad + ' yuvaya yerleştiriliyor…'
    } else if (state.selectedPart?.detailOf === 'desk') {
      nextText = state.selectedPart.ad + ' için uygun porta dokun · ' + state.selectedPart.yuva
    } else if (hoveredPart) {
      nextText = hoveredPart.ad + ' · İncelemek için dokun'
    } else if (state.camera === 'desk') {
      nextText = feedback?.message && feedback.ok && !feedback.status ? feedback.message
        : state.monitorStatus === 'ready' ? 'Sistem hazır · Ekranı incelemek için monitöre dokun.'
        : 'Bir cihaz seçip ön veya arka panelde uygun porta dokun.'
    } else if (state.camera === 'rear' && installed.includes('psu')) {
      const cable = state.ac_power_cable ? 'Kablo takılı' : 'Kabloyu takmak için güç girişine dokun'
      const rocker = state.psuSwitchOn ? 'Şalter açık (I)' : 'Şalter kapalı (0)'
      nextText = cable + ' · ' + rocker
    } else if (coolerGuidance && mode !== 'explore' && installed.includes('cooler')) {
      nextText = coolerGuidance
    } else if (feedback?.ok && feedback.message && !post) {
      nextText = feedback.message
    } else if (resetNotice && mode !== 'explore' && installed.length === 0) {
      nextText = 'Montaj sıfırlandı · Bileşen Rafı’ndan yeni kuruluma başlayabilirsin.'
    } else if (mode === 'explore') {
      nextText = exploded
        ? 'Patlatılmış görünüm aktif · Bir bileşene dokunarak görevini ve bağlantılarını incele.'
        : 'Kasa üzerindeki veya Bileşen Rafı’ndaki bir parçaya dokunarak teknik detaylarını aç.'
    } else if (installed.length === totalParts) {
      nextText = state.ac_power_cable && state.psuSwitchOn
        ? 'Tüm bileşenler takıldı · Güç / POST Testi ile sistemi çalıştırabilirsin.'
        : 'Arka Panel’de güç kablosunu tak ve PSU şalterini I konumuna getir.'
    } else if (mode === 'guided') {
      nextText =
        'Bileşen Rafı’ndan bir parça seç; kasa içinde parlayan hedef yuvaya dokunarak monte et.'
    } else {
      nextText =
        'Serbest montaj aktif · İpucu olmadan bileşenleri doğru sırayla takıp POST testini çalıştır.'
    }
    if (stageCue.textContent !== nextText) stageCue.textContent = nextText
  }

  function render(state) {
    const {
      mode, phase, installed, installing, selectedId,
      camera, doorOpen, exploded, feedback, post,
    } = state

    if (state.shutdownPrompt) {
      shutdownQuestionEl.textContent = state.shutdownPrompt
      if (!shutdownDialog.open) {
        shutdownDialog.hidden = false
        shutdownDialog.showModal()
      }
    } else if (shutdownDialog.open) {
      shutdownDialog.close()
      shutdownDialog.hidden = true
    }

    if (installed.length > 0 || selectedId || post || installing) {
      resetNotice = false
    }
    if (mode === 'explore' || !installed.includes('cooler')) {
      coolerGuidance = ''
    }

    const postChanged = post !== lastPostRef
    const feedbackChanged = feedback !== lastFeedbackRef
    if (postChanged) {
      lastPostRef = post
      postDismissed = Boolean(post?.ok && state.deskMode)
    }
    if (feedbackChanged) {
      lastFeedbackRef = feedback
      warningDismissed = false
    }
    if (selectedId && selectedId !== lastSelectedId && postDismissed === false && post?.ok) {
      postDismissed = true
    }
    lastSelectedId = selectedId

    const hasStorage = Boolean(
      post?.hasStorage ?? (installed.includes('ssd') || installed.includes('sata_hdd')),
    )

    // 60 FPS koruması: Yalnızca işaretçi hover durumu değiştiyse sadece üst bilgi satırını güncelle
    const coreKey = [
      mode, phase, installed.join(','), installing ?? '', selectedId ?? '',
      camera ?? '', state.focusedId ?? '', state.muted, state.ac_power_cable, state.psuSwitchOn, doorOpen, exploded,
      state.deskMode, ...Object.values(state.peripherals),
      state.coolerType, hasStorage, coolerGuidance, postDismissed, warningDismissed, resetNotice,
    ].join('|')
    if (coreKey === lastCoreKey && !postChanged && !feedbackChanged) {
      renderStageCue(state, lastAnyCardOpen)
      return
    }
    lastCoreKey = coreKey

    // Üst çubuk Ses Aç / Kapat butonu
    muteToggle.setAttribute('aria-pressed', String(state.muted))
    muteToggle.dataset.muted = String(state.muted)
    muteLabel.textContent = state.muted ? 'Sesi Aç' : 'Sesi Kapat'
    muteToggle.setAttribute('aria-label', state.muted ? 'Sesi aç (M)' : 'Sesi kapat (M)')
    muteToggle.title = state.muted ? 'Ses kapalı · Sesi açmak için tıkla (M)' : 'Ses açık · Sessize almak için tıkla (M)'
    soundWaves.setAttribute('d', state.muted
      ? 'M16 9l5 6m0-6-5 6'
      : 'M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13')

    const switching = phase === 'resetting' || phase === 'shuttingDown'
    const busy = switching || Boolean(installing)
    const installedCount = installed.length
    const progressRatio = installedCount / totalParts
    const progressPercent = Math.round(progressRatio * 100)

    // Üst çubuk rozeti
    if (switching) {
      phaseBadge.textContent = phase === 'resetting' ? 'Yeniden Başlatılıyor…' : 'Kapatılıyor…'
      phaseBadge.dataset.tone = 'support'
    } else if (busy) {
      phaseBadge.textContent = 'Montaj Yapılıyor…'
      phaseBadge.dataset.tone = 'support'
    } else if (phase === 'running') {
      phaseBadge.textContent = 'Sistem Çalışıyor'
      phaseBadge.dataset.tone = 'accent'
    } else if (phase === 'fault') {
      phaseBadge.textContent = 'POST Arızası'
      phaseBadge.dataset.tone = 'support'
    } else if (mode === 'explore') {
      phaseBadge.textContent = exploded ? 'Patlatılmış Keşif' : 'Keşif Modu'
      phaseBadge.dataset.tone = 'neutral'
    } else if (mode === 'guided') {
      phaseBadge.textContent = 'Rehberli Montaj'
      phaseBadge.dataset.tone = 'accent'
    } else {
      phaseBadge.textContent = 'Serbest Montaj'
      phaseBadge.dataset.tone = 'neutral'
    }

    // Mod düğmeleri
    for (const btn of modeButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode))
    }

    // Tabular-nums sayaçlar
    metricStep.textContent = installedCount + ' / ' + totalParts
    metricProgress.textContent = '%' + progressPercent
    progressFill.style.transform = `scaleX(${progressRatio})`
    updateClockDisplay(mode)

    resetBtn.hidden = mode === 'explore'
    resetBtn.disabled = busy

    // Kamera düğmeleri ve yakınlaştırma kontrolleri
    for (const [id, btn] of cameraButtons) {
      btn.setAttribute('aria-pressed', String(camera === id))
    }
    camZoomIn.disabled = Boolean(installing)
    camZoomOut.disabled = Boolean(installing)
    camResetBtn.disabled = Boolean(installing)

    // Yan Cam ve Patlatılmış Görünüm anahtarları
    doorSwitch.setAttribute('aria-checked', String(doorOpen))
    doorSwitch.disabled = exploded || busy
    doorLabel.textContent = doorOpen ? 'Yan Cam · Açık' : 'Yan Cam · Kapalı'

    explodeSwitch.setAttribute('aria-checked', String(exploded))
    explodeSwitch.disabled = mode !== 'explore' || busy
    explodeSwitch.title = mode !== 'explore'
      ? 'Patlatılmış görünüm yalnızca Keşif modunda kullanılır'
      : 'Tüm parçaları eksenleri boyunca dışarı aç'

    // Soğutucu seçici durumu ve yönlendirme mesajı
    syncCoolerControls(state, busy)

    // Bento parça rafı
    coolerControl.hidden = state.deskMode
    deskActions.hidden = !state.deskMode
    deskAll.disabled = deskBack.disabled = busy
    shelfTitle.textContent = state.deskMode ? 'Dış Bağlantılar' : 'Bileşen Rafı'
    bentoGrid.setAttribute('aria-label', state.deskMode ? 'Çevre birimleri' : 'Bilgisayar parçaları')
    shelfBadge.textContent = installedCount + ' / ' + totalParts + ' Takılı'
    shelfBadge.dataset.tone = installedCount === totalParts ? 'accent' : 'neutral'

    if (state.deskMode) {
      const count = Object.values(state.peripherals).filter(Boolean).length
      shelfBadge.textContent = count + ' / 6 Bağlı'
      shelfBadge.dataset.tone = count === 6 ? 'accent' : 'neutral'
      bentoSubtitle.textContent = 'Bir cihaz seç ve kablosunu uygun porta bağla.'
    } else if (mode === 'explore') {
      bentoSubtitle.textContent = 'Parçalara dokunarak incele; + / − ile yakınlaş, Sıfırla ile genel açıya dön.'
    } else if (mode === 'guided') {
      bentoSubtitle.textContent = 'Hazır bileşeni seçip parlayan yuvaya veya ikinci kez karta dokun.'
    } else {
      bentoSubtitle.textContent = 'Yönlendirme kapalıdır; doğru donanım sırasını kendin kur.'
    }

    const coolingCard = shelfCards.get('cooler')
    coolingCard.icon.innerHTML = state.coolerType === 'aio' ? partIcons.cooler_aio : partIcons.cooler
    coolingCard.name.textContent = state.coolerType === 'air' ? coolers.air.ad : 'Sıvı Soğutma (AIO)'
    coolingCard.spec.textContent = state.coolerType === 'air' ? partSpecs.cooler : 'Sıvı · 240 mm'

    for (const [id, { card, badge, spec }] of shelfCards) {
      card.hidden = state.deskMode !== Object.hasOwn(peripherals, id)
      if (card.hidden) continue
      const isInstalled = installed.includes(id)
      const isSelected = selectedId === id
      const isInstalling = installing === id

      card.disabled = busy
      card.setAttribute('aria-pressed', String(isSelected))

      if (state.deskMode) {
        const port = state.peripherals[id]
        badge.textContent = isSelected ? 'Seçili' : port ? 'Bağlı' : 'Boşta'
        spec.textContent = port ? portName(port) : peripherals[id].yuva
        card.dataset.state = port ? 'installed' : 'ready'
      } else if (isInstalling) {
        card.dataset.state = 'installing'
        badge.textContent = 'Takılıyor…'
      } else if (isInstalled) {
        card.dataset.state = 'installed'
        badge.textContent = isSelected ? 'İnceleniyor' : 'Takılı'
      } else if (isSelected) {
        card.dataset.state = 'ready'
        badge.textContent = 'Seçili'
      } else if (mode === 'guided') {
        const ready = controller.canInstall(id).ok
        card.dataset.state = ready ? 'ready' : 'pending'
        badge.textContent = ready ? 'Hazır' : 'Bekliyor'
      } else {
        card.dataset.state = 'waiting'
        badge.textContent = 'Bekliyor'
      }
    }

    // Seçili raf parçası için hızlı yerleştirme çubuğu
    const selectedOnShelf = mode !== 'explore' && selectedId && !isMounted(selectedId, installed)
    selectionBar.hidden = !selectedOnShelf
    if (selectedOnShelf) {
      selectionName.textContent = state.selectedPart.ad
      shelfInstallBtn.textContent = selectedId === 'thermal_paste' ? 'Uygula' : 'Yuvaya Tak'
      shelfInstallBtn.disabled = busy
    }

    // Ön Panel Power LED & HDD LED anlık durum göstergeleri
    if (phase === 'running') {
      powerLedPill.dataset.state = 'on'
      powerLedState.textContent = 'Açık'
    } else if (phase === 'shuttingDown') {
      powerLedPill.dataset.state = 'fading'
      powerLedState.textContent = 'Kapanıyor'
    } else if (phase === 'resetting') {
      powerLedPill.dataset.state = 'off'
      powerLedState.textContent = 'Kesildi'
    } else {
      powerLedPill.dataset.state = 'off'
      powerLedState.textContent = 'Kapalı'
    }

    if (phase === 'running' && hasStorage) {
      hddLedPill.dataset.state = 'active'
      hddLedState.textContent = 'Etkin'
    } else if (phase === 'running') {
      hddLedPill.dataset.state = 'idle'
      hddLedState.textContent = 'Disk Yok'
    } else {
      hddLedPill.dataset.state = 'off'
      hddLedState.textContent = 'Kapalı'
    }

    // Güç / POST ve Reset düğmeleri
    postBtn.disabled = busy
    postBtn.dataset.running = String(phase === 'running')
    postBtn.dataset.fault = String(phase === 'fault')
    postBtnText.textContent = phase === 'running' ? 'Gücü Kapat'
      : phase === 'fault' ? 'POST Testini Yenile' : 'Güç / POST Testi'

    systemResetBtn.disabled = busy
    systemResetBtn.dataset.active = String(phase === 'running')
    showReportBtn.hidden = !(post && postDismissed)

    // Liquid Glass kartların öncelik ve görünürlük yönetimi
    const showWarning = feedback?.ok === false && !feedback.status && !warningDismissed
    const showPost = Boolean(post) && !postDismissed && !showWarning
    const showPart = Boolean(selectedId && state.selectedPart) && !state.targetingPort && !showPost && !showWarning && !switching

    renderPostCard(state, showPost)
    renderWarningCard(state, showWarning)
    if (showPart) {
      renderPartCard(state)
      partCard.hidden = false
    } else {
      partCard.hidden = true
    }

    lastAnyCardOpen = showPost || showWarning || showPart
    renderStageCue(state, lastAnyCardOpen)
  }

  // Saniyelik süre sayacı (POST Başarılı durumunda montaj süresini dondurur)
  const timerId = window.setInterval(() => {
    const { mode, phase } = controller.state
    if (mode === 'explore') {
      exploreSeconds += 1
      updateClockDisplay('explore')
    } else if (phase !== 'running') {
      assemblySeconds += 1
      updateClockDisplay(mode)
    }
  }, 1000)

  const unsubscribe = controller.subscribe(render)
  statusSkeleton.hidden = true

  return {
    destroy() {
      narrowDock.removeEventListener('change', fitCameraLabels)
      window.clearInterval(timerId)
      window.removeEventListener('keydown', onKeyDown)
      unsubscribe()
    },
  }
}
