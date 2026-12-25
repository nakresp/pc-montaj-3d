import { assemblyIds, coolers, isMounted, partData, parts, rearPorts } from '../data/parts.js'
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

  // Üst çubuk öğeleri
  const phaseBadge = byId('phase-badge')
  const modeButtons = [...document.querySelectorAll('.mode-btn[data-mode]')]
  const metricStep = byId('metric-step')
  const metricProgress = byId('metric-progress')
  const progressFill = byId('progress-fill')
  const metricTime = byId('metric-time')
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
  const partPorts = byId('part-ports')
  const partRearBtn = byId('part-rear-btn')
  const partDeps = byId('part-deps')
  const partTip = byId('part-tip')
  const partCardCta = byId('part-card-cta')
  const partInstallBtn = byId('part-install-btn')
  const partFocusBtn = byId('part-focus-btn')
  const partRemoveBtn = byId('part-remove-btn')
  const muteToggle = byId('mute-toggle')
  const partClose = byId('part-close')
  const coolerSwitch = document.createElement('button')
  coolerSwitch.type = 'button'
  coolerSwitch.className = 'secondary-btn'
  coolerSwitch.addEventListener('click', () => {
    controller.setCooler(controller.state.coolerType === 'air' ? 'aio' : 'air')
  })
  partCardCta.append(coolerSwitch)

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

  // Alt kamera ve görünüm kontrolleri
  const cameraNav = byId('camera-nav')
  const doorSwitch = byId('door-switch')
  const doorLabel = byId('door-label')
  const explodeSwitch = byId('explode-switch')

  // Sağ Bento parça rafı ve güç testi
  const bentoSubtitle = byId('bento-subtitle')
  const shelfBadge = byId('shelf-badge')
  const bentoGrid = byId('bento-grid')
  const selectionBar = byId('selection-bar')
  const selectionName = byId('selection-name')
  const shelfInstallBtn = byId('shelf-install-btn')
  const postBtn = byId('post-btn')
  const postBtnText = byId('post-btn-text')
  const systemResetBtn = byId('system-reset-btn')
  const shutdownDialog = byId('shutdown-dialog')
  const showReportBtn = byId('show-report-btn')

  // Süre sayacı, önbellek ve kart görünürlük durumları
  let exploreSeconds = 0
  let assemblySeconds = 0
  let lastFeedbackRef = null
  let warningDismissed = false
  let lastPostRef = null
  let postDismissed = false
  let lastSelectedId = null
  let resetNotice = false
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
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'cam-btn'
    btn.dataset.view = id
    btn.textContent = view.title
    btn.setAttribute('aria-pressed', 'false')
    btn.addEventListener('click', () => controller.setCamera(id))
    cameraNav.append(btn)
    cameraButtons.set(id, btn)
  }

  // Modüler Bento parça kartlarını oluştur
  const shelfCards = new Map()
  for (const [id, item] of partEntries) {
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'bento-card'
    card.setAttribute('role', 'listitem')
    card.dataset.part = id
    if (id === 'power') card.dataset.span = 'wide'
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
      if (current.mode === 'explore' || isInstalled) {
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
    shelfCards.set(id, { card, badge, name, spec })
  }

  // Mod geçişleri
  for (const btn of modeButtons) {
    btn.addEventListener('click', () => {
      const targetMode = btn.dataset.mode
      if (controller.state.mode === targetMode) return
      resetNotice = false
      lastCoreKey = ''
      controller.setMode(targetMode)
    })
  }

  // Yeniden Başlat (Sıfırlama)
  resetBtn.addEventListener('click', () => {
    if (controller.state.installing) return
    assemblySeconds = 0
    warningDismissed = true
    postDismissed = false
    resetNotice = true
    lastCoreKey = ''
    controller.reset()
    updateClockDisplay()
  })

  // Görünüm anahtarları
  doorSwitch.addEventListener('click', () => controller.toggleDoor())
  explodeSwitch.addEventListener('click', () => {
    controller.setExploded(!controller.state.exploded)
  })

  // Parça kartı ve raf aksiyonları
  partClose.addEventListener('click', () => {
    const prevId = controller.state.selectedId
    controller.selectPart(null)
    restoreFocus(shelfCards.get(prevId)?.card)
  })
  partRearBtn.addEventListener('click', () => controller.setCamera('rear'))
  partFocusBtn.addEventListener('click', () => {
    const { selectedId, focusedId } = controller.state
    if (selectedId === focusedId) controller.resetCamera()
    else controller.focusPart(selectedId)
  })
  partRemoveBtn.addEventListener('click', () => controller.uninstall())
  muteToggle.addEventListener('click', () => controller.toggleMute())
  partInstallBtn.addEventListener('click', () => controller.install())
  shelfInstallBtn.addEventListener('click', () => controller.install())

  // Uyarı kartı kapatma
  warningClose.addEventListener('click', () => {
    warningDismissed = true
    lastCoreKey = ''
    render(controller.state)
    restoreFocus(shelfCards.get('motherboard')?.card)
  })

  // Güç / POST Testi aksiyonları
  postBtn.addEventListener('click', () => {
    resetNotice = false
    controller.triggerPower()
  })

  systemResetBtn.addEventListener('click', () => controller.triggerReset())
  byId('shutdown-confirm').addEventListener('click', () => controller.confirmShutdown(true))
  byId('shutdown-cancel').addEventListener('click', () => controller.confirmShutdown(false))
  shutdownDialog.addEventListener('cancel', event => {
    event.preventDefault()
    controller.confirmShutdown(false)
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

  // Escape ile açık bilgi/uyarı/POST kartını klavyeden kapatma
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

  function renderPartCard(state) {
    const { selectedId, selectedPart, installed, mode, installing } = state
    if (!selectedId || !selectedPart) {
      partCard.hidden = true
      return
    }
    const isInstalled = mode === 'explore' || isMounted(selectedId, installed)
    const isPort = Object.hasOwn(rearPorts, selectedId)
    const isCooler = selectedId === 'cooler'
    const busy = Boolean(installing)
    const hasRearPorts = selectedPart.arkaBaglantilar.length > 0

    partStatusBadge.textContent = isInstalled ? 'Takılı' : 'Montaja Hazır'
    partStatusBadge.dataset.tone = isInstalled ? 'accent' : 'support'
    partCodeBadge.textContent = isCooler ? shelfCards.get('cooler').spec.textContent
      : isPort ? 'Arka I/O' : partSpecs[selectedId] ?? 'Yonga seti'
    partCardIcon.innerHTML = partIcons[selectedId] ?? partIcons[selectedPart.detailOf]
    partTitle.textContent = selectedPart.ad
    partSocket.textContent = selectedPart.yuva
    partDuty.textContent = selectedPart.gorev

    // Arka bağlantı portları (I/O)
    partPorts.parentElement.hidden = isPort
    byId('part-deps-block').hidden = Boolean(selectedPart.detailOf)
    partPorts.replaceChildren()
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
      empty.textContent = 'Doğrudan arka panel portu yok (kasa içi bağlantı).'
      partPorts.append(empty)
    }

    // Bağımlılık bilgisi
    if (isCooler && mode === 'guided') {
      partDeps.textContent = 'Önce işlemciyi tak ve yüzeyine termal macun uygula.'
    } else if (selectedPart.bagimliliklar.length > 0) {
      const names = selectedPart.bagimliliklar.map(dep => parts[dep].ad).join(' ve ')
      partDeps.textContent = 'Önce ' + names + ' monte edilmelidir.'
    } else {
      partDeps.textContent = 'Doğrudan kasa gövdesine yerleştirilir; ön koşul bileşen yoktur.'
    }

    // Montaj ipucu (Serbest modda gizlenir)
    partTip.textContent = mode === 'free'
      ? 'Serbest Montaj modunda yönlendirme ipuçları devre dışıdır.'
      : selectedPart.montajIpucu

    const canMountNow = mode !== 'explore' && !isInstalled
    partFocusBtn.hidden = mode !== 'explore' || !selectedPart.detailOf
    partFocusBtn.textContent = state.focusedId === selectedId ? 'Genel Görünüme Dön' : 'Yakından İncele'
    partRemoveBtn.hidden = mode === 'explore' || !installed.includes(selectedId)
    partRemoveBtn.textContent = selectedId === 'thermal_paste' ? 'Macunu Temizle' : 'Parçayı Sök'
    const showRearShortcut = hasRearPorts && isInstalled && !isPort
    coolerSwitch.hidden = !isCooler
    coolerSwitch.disabled = busy
    if (isCooler) {
      const other = state.coolerType === 'air' ? coolers.aio : coolers.air
      coolerSwitch.textContent = other.ad + ' seç'
    }
    partInstallBtn.hidden = !canMountNow
    partInstallBtn.disabled = busy
    partInstallBtn.textContent = selectedId === 'thermal_paste'
      ? 'Termal Macun Uygula'
      : mode === 'guided' ? 'Kasa İçine Tak' : 'Seçili Bileşeni Tak'

    partRearBtn.hidden = !showRearShortcut
    partRearBtn.disabled = busy
    partCardCta.hidden = !(canMountNow || showRearShortcut || isCooler || !partFocusBtn.hidden || !partRemoveBtn.hidden)
  }

  function renderWarningCard(state, showWarning) {
    if (!showWarning) {
      warningCard.hidden = true
      return
    }
    const { feedback, mode } = state
    warningCard.hidden = false
    warningTitle.textContent = feedback.missing?.length
      ? 'Montaj sırası uygun değil'
      : 'İşlem tamamlanamadı'
    warningBody.textContent = feedback.message ?? ''

    warningActions.replaceChildren()
    if (mode === 'guided' && feedback.missing?.length) {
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
    } else if (hoveredPart) {
      nextText = hoveredPart.ad + ' · İncelemek için dokun'
    } else if (feedback?.ok && feedback.message && !post) {
      nextText = feedback.message
    } else if (resetNotice && mode !== 'explore' && installed.length === 0) {
      nextText = 'Montaj sıfırlandı · Bileşen Rafı’ndan yeni kuruluma başlayabilirsin.'
    } else if (mode === 'explore') {
      nextText = exploded
        ? 'Patlatılmış görünüm aktif · Bir bileşene dokunarak görevini ve arka portlarını incele.'
        : 'Kasa üzerindeki veya Bileşen Rafı’ndaki bir parçaya dokunarak teknik detaylarını aç.'
    } else if (installed.length === totalParts) {
      nextText = 'Tüm bileşenler takıldı · Güç / POST Testi ile sistemi çalıştırabilirsin.'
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

    if (state.shutdownPrompt && !shutdownDialog.open) {
      byId('shutdown-question').textContent = state.shutdownPrompt
      shutdownDialog.hidden = false
      shutdownDialog.showModal()
    } else if (!state.shutdownPrompt && shutdownDialog.open) {
      shutdownDialog.close()
      shutdownDialog.hidden = true
    }

    if (installed.length > 0 || selectedId || post || installing) {
      resetNotice = false
    }
    const postChanged = post !== lastPostRef
    const feedbackChanged = feedback !== lastFeedbackRef
    if (postChanged) {
      lastPostRef = post
      postDismissed = false
    }
    if (feedbackChanged) {
      lastFeedbackRef = feedback
      warningDismissed = false
    }
    if (selectedId && selectedId !== lastSelectedId && postDismissed === false && post?.ok) {
      postDismissed = true
    }
    lastSelectedId = selectedId

    // 60 FPS koruması: Yalnızca işaretçi hover durumu değiştiyse sadece üst bilgi satırını güncelle
    const coreKey = [
      mode, phase, installed.join(','), installing ?? '', selectedId ?? '',
      camera ?? '', state.focusedId, state.muted, doorOpen, exploded, state.coolerType, postDismissed, warningDismissed, resetNotice,
    ].join('|')
    if (coreKey === lastCoreKey && !postChanged && !feedbackChanged) {
      renderStageCue(state, lastAnyCardOpen)
      return
    }
    lastCoreKey = coreKey
    muteToggle.setAttribute('aria-pressed', String(state.muted))
    muteToggle.title = state.muted ? 'Sesi aç (M)' : 'Sessize al (M)'
    byId('sound-waves').setAttribute('d', state.muted
      ? 'M16 9l6 6m0-6-6 6'
      : 'M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14')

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

    // Kamera düğmeleri
    for (const [id, btn] of cameraButtons) {
      btn.setAttribute('aria-pressed', String(camera === id))
    }

    // Yan Cam ve Patlatılmış Görünüm anahtarları
    doorSwitch.setAttribute('aria-checked', String(doorOpen))
    doorSwitch.disabled = exploded || busy
    doorLabel.textContent = doorOpen ? 'Yan Cam · Açık' : 'Yan Cam · Kapalı'

    explodeSwitch.setAttribute('aria-checked', String(exploded))
    explodeSwitch.disabled = mode !== 'explore' || busy
    explodeSwitch.title = mode !== 'explore'
      ? 'Patlatılmış görünüm yalnızca Keşif modunda kullanılır'
      : 'Tüm parçaları eksenleri boyunca dışarı aç'

    // Bento parça rafı
    shelfBadge.textContent = installedCount + ' / ' + totalParts + ' Takılı'
    shelfBadge.dataset.tone = installedCount === totalParts ? 'accent' : 'neutral'

    if (mode === 'explore') {
      bentoSubtitle.textContent = 'Ayrıntıya çift tıkla. + / − ile yakınlaştır veya uzaklaştır. Home ile geri dön.'
    } else if (mode === 'guided') {
      bentoSubtitle.textContent = 'Hazır bileşeni seçip parlayan yuvaya veya ikinci kez karta dokun.'
    } else {
      bentoSubtitle.textContent = 'Yönlendirme kapalıdır; doğru donanım sırasını kendin kur.'
    }

    const coolingCard = shelfCards.get('cooler')
    coolingCard.name.textContent = state.coolerType === 'air' ? coolers.air.ad : 'Sıvı Soğutma'
    coolingCard.spec.textContent = state.coolerType === 'air' ? partSpecs.cooler : 'AIO · 240 mm'
    for (const [id, { card, badge }] of shelfCards) {
      const isInstalled = installed.includes(id)
      const isSelected = selectedId === id
      const isInstalling = installing === id

      card.disabled = busy
      card.setAttribute('aria-pressed', String(isSelected))

      if (isInstalling) {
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

    // Güç / POST düğmeleri
    postBtn.disabled = busy
    postBtn.dataset.running = String(phase === 'running')
    postBtn.dataset.fault = String(phase === 'fault')
    postBtnText.textContent = phase === 'running' ? 'Gücü Kapat'
      : phase === 'fault' ? 'POST Testini Yenile' : 'Güç / POST Testi'
    systemResetBtn.hidden = phase !== 'running'
    systemResetBtn.disabled = busy
    showReportBtn.hidden = !(post && postDismissed)

    // Liquid Glass kartların öncelik ve görünürlük yönetimi
    const showWarning = feedback?.ok === false && !feedback.status && !warningDismissed
    const showPost = Boolean(post) && !postDismissed && !showWarning
    const showPart = Boolean(selectedId && state.selectedPart) && !showPost && !showWarning && !switching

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
      window.clearInterval(timerId)
      window.removeEventListener('keydown', onKeyDown)
      unsubscribe()
    },
  }
}
