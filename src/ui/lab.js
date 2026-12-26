import { faultScenarios } from '../data/faultScenarios.js'
import { assemblyIds, coolers, isMounted, partData, parts, peripherals, rearPorts } from '../data/parts.js'
import { portName, portTypes } from '../logic/peripherals.js'
import { views } from '../data/views.js'
import { partIcons, partSpecs } from './icons.js'

const BOARD_MODE_KEY = 'pc-montaj-board-mode'
const faultById = new Map(faultScenarios.map(item => [item.id, item]))
const focusRegionNames = {
  general: 'Kasa İçi',
  board: 'Anakart Bölgesi',
  psu: 'Güç Bölmesi',
  gpu: 'Ekran Kartı',
  rear: 'Arka Panel',
  rearIO: 'Arka I/O Portları',
  front: 'Ön Panel',
  desk: 'Monitör & Masa',
}
const starSvg = filled => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.8-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3.2z"/></svg>`

const cameraOrder = ['general', 'board', 'psu', 'gpu', 'rear', 'rearIO', 'front', 'desk']
const cameraLabels = {
  rearIO: 'Arka I/O',
  desk: 'Masa Görünümü',
}

const peripheralPortOptions = {
  monitor: [
    { port: 'gpu_hdmi', label: 'Ekran Kartı HDMI' },
    { port: 'gpu_dp', label: 'Ekran Kartı DP' },
    { port: 'motherboard_hdmi', label: 'Anakart HDMI' },
    { port: 'motherboard_dp', label: 'Anakart DP' },
  ],
  keyboard: [
    { port: 'usb_a', label: 'Arka USB-A' },
    { port: 'front_usb_a', label: 'Ön USB-A' },
  ],
  mouse: [
    { port: 'usb_a', label: 'Arka USB-A' },
    { port: 'front_usb_a', label: 'Ön USB-A' },
  ],
  ethernet_cable: [
    { port: 'rj45', label: 'Arka RJ-45 (LAN)' },
  ],
  speaker: [
    { port: 'audio_out', label: 'Arka Ses (Yeşil)' },
    { port: 'front_audio', label: 'Ön Ses (3,5 mm)' },
  ],
  printer: [
    { port: 'usb_a', label: 'Arka USB-A' },
    { port: 'front_usb_a', label: 'Ön USB-A' },
  ],
}

const monitorStatusText = {
  off: { label: 'Ekran · Beklemede', tone: 'neutral' },
  'no-signal': { label: 'Ekran · Sinyal Yok', tone: 'support' },
  bios: { label: 'Ekran · BIOS / POST', tone: 'accent' },
  ready: { label: 'Ekran · Sistem Hazır', tone: 'accent' },
}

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
  const deskRearIo = byId('desk-rear-io')
  const deskRearLabel = byId('desk-rear-label')
  const coolerControl = document.querySelector('.cooler-control')
  const tabParts = byId('tab-parts')
  const tabPeripherals = byId('tab-peripherals')
  const tabPartsCount = byId('tab-parts-count')
  const tabPeripheralsCount = byId('tab-peripherals-count')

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
  const boardModeToggle = byId('board-mode-toggle')
  const resetBtn = byId('reset-btn')
  const topbar = document.querySelector('.topbar')
  const bentoPanel = byId('bento-panel')
  const panelToggleBtn = byId('panel-toggle-btn')
  const panelToggleLabel = byId('panel-toggle-label')

  // V4 Arıza Teşhis HUD, vaka kartı ve tıkla-düzelt aksiyon balonu
  const faultStrip = byId('fault-strip')
  const faultDots = byId('fault-dots')
  const faultMobileSummary = byId('fault-mobile-summary')
  const faultMobileOrder = byId('fault-mobile-order')
  const faultMobileDots = byId('fault-mobile-dots')
  const faultMobileTitle = byId('fault-mobile-title')
  const faultTopTitle = byId('fault-top-title')
  const faultStarsCount = byId('fault-stars-count')
  const faultPowerDock = byId('fault-power-dock')
  const faultTestBtn = byId('fault-test-btn')
  const faultTestLabel = byId('fault-test-label')
  const faultPanel = byId('fault-panel')
  const faultSheetCases = byId('fault-sheet-cases')
  const faultStatusPill = byId('fault-status-pill')
  const faultCardStars = byId('fault-card-stars')
  const faultCardTitle = byId('fault-card-title')
  const faultComplaint = byId('fault-complaint')
  const faultHintBox = byId('fault-hint-box')
  const faultHintList = byId('fault-hint-list')
  const faultSolvedBox = byId('fault-solved-box')
  const faultExplanation = byId('fault-explanation')
  const faultStatTime = byId('fault-stat-time')
  const faultStatHints = byId('fault-stat-hints')
  const faultStatStars = byId('fault-stat-stars')
  const faultAllDone = byId('fault-all-done')
  const faultTotalStars = byId('fault-total-stars')
  const faultTotalTime = byId('fault-total-time')
  const faultActiveActions = byId('fault-active-actions')
  const faultHintBtn = byId('fault-hint-btn')
  const faultHintLabel = byId('fault-hint-label')
  const faultFocusBtn = byId('fault-focus-btn')
  const faultFocusLabel = byId('fault-focus-label')
  const faultSolvedActions = byId('fault-solved-actions')
  const faultNextBtn = byId('fault-next-btn')
  const faultNextLabel = byId('fault-next-label')
  const faultBubble = byId('fault-bubble')
  const faultBubblePart = byId('fault-bubble-part')
  const faultBubbleActions = byId('fault-bubble-actions')

  // Sahne üzeri Liquid Glass kartlar
  const statusSkeleton = byId('status')
  const stageCue = byId('stage-cue')

  const warningCard = byId('warning-card')
  const warningBadge = byId('warning-badge')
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
  const partConnectBlock = byId('part-connect-block')
  const partMonitorState = byId('part-monitor-state')
  const partPortOptions = byId('part-port-options')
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

  // Sağ Bento parça rafı, soğutucu seçici, PSU besleme ve ön panel
  const bentoSubtitle = byId('bento-subtitle')
  const coolerButtons = [...document.querySelectorAll('.cooler-seg-btn[data-cooler-option]')]
  const shelfCoolerHint = byId('shelf-cooler-hint')
  const bentoGrid = byId('bento-grid')
  const selectionBar = byId('selection-bar')
  const selectionLabel = selectionBar.querySelector('.selection-label')
  const selectionName = byId('selection-name')
  const shelfInstallBtn = byId('shelf-install-btn')
  const acCableBtn = byId('ac-cable-btn')
  const acCableState = byId('ac-cable-state')
  const psuSwitchBtn = byId('psu-switch-btn')
  const psuRockerPill = byId('psu-rocker-pill')
  const psuSwitchState = byId('psu-switch-state')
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
  let lastScenarioId = null
  let lastFaultCompleted = false
  let hadFaultSymptom = false
  let panelCollapsed = false
  let bubbleRaf = 0
  let lastBubbleKey = ''
  let lastBubblePos = ''

  // Tek tık Tahta Modu (localStorage ile kalıcı)
  let boardMode = false
  try {
    boardMode = window.localStorage?.getItem(BOARD_MODE_KEY) === 'true'
  } catch { /* Kısıtlı depolama ortamında varsayılan görünümle devam et. */ }

  function applyBoardMode(enabled) {
    boardMode = Boolean(enabled)
    document.body.dataset.boardMode = String(boardMode)
    boardModeToggle.setAttribute('aria-pressed', String(boardMode))
    boardModeToggle.setAttribute('aria-label', boardMode ? 'Tahta Modunu kapat' : 'Tahta Modunu aç')
    try {
      window.localStorage?.setItem(BOARD_MODE_KEY, String(boardMode))
    } catch { /* Depolama kapalıysa oturum içi koru. */ }
    lastBubblePos = ''
    if (controller.state.faultSelection) positionFaultBubble(controller.state.faultSelection.partId)
  }
  applyBoardMode(boardMode)
  boardModeToggle.addEventListener('click', () => applyBoardMode(!boardMode))

  function applyPanelCollapsed(collapsed, mode = controller.state.mode) {
    panelCollapsed = Boolean(collapsed)
    document.body.dataset.panelCollapsed = String(panelCollapsed)
    panelToggleBtn.setAttribute('aria-expanded', String(!panelCollapsed))
    panelToggleLabel.textContent = panelCollapsed
      ? (mode === 'troubleshoot' ? 'Vaka Kartı' : 'Paneli Aç')
      : 'Paneli Gizle'
    lastBubblePos = ''
    if (controller.state.faultSelection) positionFaultBubble(controller.state.faultSelection.partId)
  }
  panelToggleBtn.addEventListener('click', () => applyPanelCollapsed(!panelCollapsed))

  // Mobil paneller (<640px) mevcut kartların içeriğini ve montaj durumunu paylaşır.
  const mobile = matchMedia('(max-width: 639px)')
  const mobileBar = byId('mobile-bar')
  const toast = byId('mobile-toast')
  const bentoToggle = mobileBar.querySelector('[aria-controls="bento-panel"]')
  const infoToggle = mobileBar.querySelector('[aria-controls="stage-overlays"]')
  const cameraToggle = mobileBar.querySelector('[aria-controls="camera-dock"]')
  let activeToggle = null
  let toastTimer

  function setMobileSheet(toggle = null) {
    if (!activeToggle && !toggle) {
      faultMobileSummary.setAttribute('aria-expanded', 'false')
      return
    }
    if (toggle) {
      clearTimeout(toastTimer)
      toast.hidden = true
    }
    const previous = activeToggle
    activeToggle = toggle
    for (const button of mobileBar.children) {
      const sheet = byId(button.getAttribute('aria-controls'))
      button.setAttribute('aria-expanded', String(button === toggle))
      sheet.classList.toggle('mobile-open', button === toggle)
      if (button === toggle) sheet.scrollTop = 0
    }
    faultMobileSummary.setAttribute('aria-expanded', String(toggle === bentoToggle))
    if (!toggle && mobile.matches) previous?.focus({ preventScroll: true })
  }

  function syncMobileBarMode(mode = controller.state.mode) {
    const diagnosing = mode === 'troubleshoot'
    bentoToggle.textContent = diagnosing ? 'Vaka & İpucu' : 'Parçalar'
    infoToggle.hidden = diagnosing
    cameraToggle.hidden = diagnosing
    mobileBar.dataset.troubleshoot = String(diagnosing)
    if (diagnosing && (activeToggle === infoToggle || activeToggle === cameraToggle)) {
      setMobileSheet()
    }
  }

  function syncMobileLayout() {
    mobileBar.hidden = !mobile.matches
    if (mobile.matches && panelCollapsed) applyPanelCollapsed(false)
    setMobileSheet()
  }

  function showToast(message, tone = 'accent', durationMs = 2900) {
    if (!message) return
    if (mobile.matches && activeToggle) setMobileSheet()
    clearTimeout(toastTimer)
    toast.dataset.tone = tone
    toast.textContent = message
    toast.hidden = false
    toastTimer = setTimeout(() => { toast.hidden = true }, durationMs)
  }

  function toggleMobileSheet(event) {
    const button = event.target.closest('button')
    if (button) setMobileSheet(button === activeToggle ? null : button)
  }

  faultMobileSummary.addEventListener('click', () => {
    if (mobile.matches) setMobileSheet(activeToggle === bentoToggle ? null : bentoToggle)
  })

  mobileBar.addEventListener('click', toggleMobileSheet)
  mobile.addEventListener('change', syncMobileLayout)
  syncMobileLayout()

  // V4 6 vaka ilerleme noktaları (üst şerit + mobil alt çekmece)
  const topDotButtons = new Map()
  const sheetCaseButtons = new Map()
  const mobileMiniDots = new Map()
  for (const scenario of faultScenarios) {
    const dotBtn = document.createElement('button')
    dotBtn.type = 'button'
    dotBtn.className = 'fault-dot-btn'
    dotBtn.dataset.scenario = scenario.id
    dotBtn.dataset.state = 'pending'
    dotBtn.innerHTML = `<span class="fault-dot-glyph" aria-hidden="true"></span><span class="fault-dot-num">${scenario.order}</span>`
    dotBtn.addEventListener('click', () => {
      if (controller.state.mode === 'troubleshoot' && controller.state.fault?.scenarioId === scenario.id && !controller.state.fault?.completed) {
        return
      }
      hadFaultSymptom = false
      lastCoreKey = ''
      controller.startFaultScenario(scenario.id)
    })
    faultDots.append(dotBtn)
    topDotButtons.set(scenario.id, dotBtn)

    const sheetBtn = document.createElement('button')
    sheetBtn.type = 'button'
    sheetBtn.className = 'fault-sheet-case-btn'
    sheetBtn.dataset.scenario = scenario.id
    sheetBtn.dataset.state = 'pending'
    sheetBtn.textContent = 'V' + scenario.order
    sheetBtn.addEventListener('click', () => {
      hadFaultSymptom = false
      lastCoreKey = ''
      controller.startFaultScenario(scenario.id)
    })
    faultSheetCases.append(sheetBtn)
    sheetCaseButtons.set(scenario.id, sheetBtn)

    const mini = document.createElement('span')
    mini.className = 'fault-mini-dot'
    mini.dataset.state = 'pending'
    faultMobileDots.append(mini)
    mobileMiniDots.set(scenario.id, mini)
  }

  // V4 aksiyonları (Sistemi Test Et, 2 Aşamalı İpucu, Bölgeye Odaklan, Sonraki Vaka, Yüzer Balon)
  faultTestBtn.addEventListener('click', () => {
    lastCoreKey = ''
    controller.triggerPower()
  })

  faultHintBtn.addEventListener('click', () => {
    const hint = controller.revealFaultHint()
    if (hint) {
      lastCoreKey = ''
      render(controller.state)
    }
  })

  faultFocusBtn.addEventListener('click', () => {
    const fault = controller.state.fault
    if (!fault) return
    const targetCam = fault.focusCamera
    if (controller.state.camera !== targetCam) {
      controller.setCamera(targetCam)
    } else if (targetCam !== 'general') {
      controller.setCamera('general')
    } else {
      controller.focusDeskView()
    }
  })

  faultNextBtn.addEventListener('click', () => {
    const fault = controller.state.fault
    if (!fault) return
    hadFaultSymptom = false
    lastCoreKey = ''
    if (fault.solvedCount >= faultScenarios.length) {
      controller.startFaultScenario(faultScenarios[0].id)
      return
    }
    const startIdx = fault.order % faultScenarios.length
    let nextId = faultScenarios[startIdx].id
    for (let offset = 0; offset < faultScenarios.length; offset++) {
      const candidate = faultScenarios[(startIdx + offset) % faultScenarios.length]
      const summaryEntry = fault.summary.find(item => item.id === candidate.id)
      if (!summaryEntry?.completed) {
        nextId = candidate.id
        break
      }
    }
    controller.startFaultScenario(nextId)
  })

  function nextStepHintAfterAction(partId, actionId, fallbackMessage) {
    if ((partId === 'ram1' || partId === 'ram2') && actionId === 'remove') {
      return 'RAM çıkarıldı · Yuvasına dokunup tam oturt.'
    }
    if (actionId === 'remove' && partId === 'cooler') {
      return 'Soğutucu söküldü · İşlemciye dokunup termal macun sür.'
    }
    if (actionId === 'apply') {
      return 'Termal macun sürüldü · İşlemciye dokunup soğutucuyu geri tak.'
    }
    return (fallbackMessage ? fallbackMessage + ' ' : '') + 'Sistemi Test Et ile kontrol et.'
  }

  function stopBubbleTracking() {
    if (bubbleRaf) {
      window.cancelAnimationFrame(bubbleRaf)
      bubbleRaf = 0
    }
  }

  function positionFaultBubble(partId) {
    const point = controller.projectPartToScreen(partId)
    if (!point) {
      faultBubble.hidden = true
      lastBubblePos = ''
      return
    }
    if (faultBubble.hidden) faultBubble.hidden = false
    const bw = faultBubble.offsetWidth || 216
    const bh = faultBubble.offsetHeight || 92
    const vw = window.innerWidth
    const vh = window.innerHeight
    const topSafe = Math.ceil((topbar?.getBoundingClientRect().bottom || 50) + 10)
    const powerRect = !faultPowerDock.hidden ? faultPowerDock.getBoundingClientRect() : null
    const barRect = !mobileBar.hidden ? mobileBar.getBoundingClientRect() : null
    const bottomLimit = barRect?.top
      ? Math.min(vh - 10, barRect.top - 10)
      : (powerRect?.height ? vh - 12 : vh - 12)

    let rightLimit = vw - 12
    if (!mobile.matches && !panelCollapsed && !bentoPanel.hidden) {
      const panelRect = bentoPanel.getBoundingClientRect()
      if (panelRect.width > 0 && point.y + bh / 2 > panelRect.top - 12) {
        rightLimit = Math.max(bw + 24, panelRect.left - 12)
      }
    }

    let rawX
    let rawY
    if (vw < 640) {
      rawX = point.x - bw / 2
      rawY = point.y - bh - 22
      if (rawY < topSafe) rawY = point.y + 22
    } else {
      rawX = point.x + 22
      if (rawX + bw > rightLimit) rawX = point.x - bw - 22
      rawY = point.y - bh / 2
    }

    // Alt ortadaki Sistemi Test Et butonuyla çakışmayı önle
    if (powerRect && powerRect.width > 0) {
      const clampedPreviewX = Math.min(Math.max(12, rawX), Math.max(12, rightLimit - bw))
      const overlapsPowerX = clampedPreviewX + bw > powerRect.left - 8 && clampedPreviewX < powerRect.right + 8
      if (overlapsPowerX && rawY + bh > powerRect.top - 10) {
        rawY = powerRect.top - bh - 12
      }
    }

    const x = Math.round(Math.min(Math.max(12, rawX), Math.max(12, rightLimit - bw)))
    const y = Math.round(Math.min(Math.max(topSafe, rawY), Math.max(topSafe, bottomLimit - bh)))
    const posKey = x + ',' + y
    if (posKey !== lastBubblePos) {
      lastBubblePos = posKey
      faultBubble.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
  }

  function syncFaultBubble(state) {
    const selection = state.mode === 'troubleshoot' && !state.installing ? state.faultSelection : null
    if (!selection || !selection.actions?.length) {
      stopBubbleTracking()
      faultBubble.hidden = true
      lastBubbleKey = ''
      lastBubblePos = ''
      return
    }

    const nextKey = selection.partId + ':' + selection.actions.map(item => item.id).join(',')
    if (nextKey !== lastBubbleKey) {
      lastBubbleKey = nextKey
      lastBubblePos = ''
      if (mobile.matches && activeToggle) setMobileSheet()
      const partMeta = partData(selection.partId, state.coolerType) ?? parts[selection.partId]
      faultBubblePart.textContent = partMeta?.ad ?? 'Seçili Bileşen'
      faultBubbleActions.replaceChildren()
      for (const action of selection.actions.slice(0, 2)) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'fault-action-btn'
        btn.textContent = action.label
        btn.addEventListener('click', () => {
          lastCoreKey = ''
          const res = controller.performFaultAction(selection.partId, action.id)
          if (res.ok) {
            hadFaultSymptom = false
            showToast(nextStepHintAfterAction(action.partId ?? selection.partId, action.id, res.message), 'amber', 3200)
          } else if (res.message) {
            showToast(res.message, 'coral', 3000)
          }
        })
        faultBubbleActions.append(btn)
      }
    }

    positionFaultBubble(selection.partId)
    if (!bubbleRaf) {
      const tick = () => {
        const live = controller.state
        if (live.mode !== 'troubleshoot' || !live.faultSelection?.actions?.length) {
          bubbleRaf = 0
          faultBubble.hidden = true
          return
        }
        positionFaultBubble(live.faultSelection.partId)
        bubbleRaf = window.requestAnimationFrame(tick)
      }
      bubbleRaf = window.requestAnimationFrame(tick)
    }
  }

  window.addEventListener('resize', () => {
    lastBubblePos = ''
    const sel = controller.state.faultSelection
    if (sel) positionFaultBubble(sel.partId)
  })

  function activeSeconds(mode) {
    if (mode === 'troubleshoot') {
      return Math.floor((controller.state.fault?.elapsedMs ?? 0) / 1000)
    }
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

  // Kamera açı butonlarını oluştur (Arka I/O ve Masa Görünümü dahil)
  const cameraButtons = new Map()
  for (const id of cameraOrder) {
    const view = views[id]
    if (!view) continue
    const label = cameraLabels[id] ?? view.title
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'cam-btn'
    btn.dataset.view = id
    btn.textContent = label
    btn.setAttribute('aria-pressed', 'false')
    if (id === 'desk') {
      btn.title = 'Masa Görünümü · Dış bağlantılar ve çevre birimleri'
      btn.addEventListener('click', () => controller.focusDeskView())
    } else if (id === 'rearIO') {
      btn.title = 'Arka I/O · Anakart ve ekran kartı portlarına odaklan'
      btn.addEventListener('click', () => controller.focusRearIO())
    } else {
      btn.addEventListener('click', () => controller.setCamera(id))
    }
    cameraNav.append(btn)
    cameraButtons.set(id, btn)
  }

  const narrowDock = matchMedia('(max-width: 1480px)')
  function fitCameraLabels() {
    const gpu = cameraButtons.get('gpu')
    if (!gpu) return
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
      warningDismissed = false
      lastCoreKey = ''
      if (item.detailOf === 'desk') {
        if (current.selectedId === id) {
          controller.selectPart(null)
          return
        }
        controller.selectPart(id)
        const hasRearPortsReady = current.installed.includes('motherboard') || current.installed.includes('gpu')
        if (current.mode !== 'explore' && !current.peripherals[id] && hasRearPortsReady && controller.state.camera !== 'rearIO') {
          controller.focusRearIO()
        }
        return
      }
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
    shelfCards.set(id, { card, icon, badge, name, spec })
  }

  // Mod geçişleri
  for (const btn of modeButtons) {
    btn.addEventListener('click', () => {
      const targetMode = btn.dataset.mode
      if (mobile.matches) setMobileSheet()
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
    if (mobile.matches) setMobileSheet()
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

  // Raf sekmeleri (Bileşen Rafı / Dış Bağlantılar)
  tabParts.addEventListener('click', () => {
    if (controller.state.installing) return
    warningDismissed = false
    lastCoreKey = ''
    if (controller.state.deskMode) controller.resetCamera()
  })

  tabPeripherals.addEventListener('click', () => {
    if (controller.state.installing) return
    resetNotice = false
    warningDismissed = false
    lastCoreKey = ''
    if (!controller.state.deskMode) controller.focusDeskView()
  })

  // Parça kartı ve dış bağlantı raf aksiyonları
  partClose.addEventListener('click', () => {
    const prevId = controller.state.selectedId
    controller.selectPart(null)
    restoreFocus(shelfCards.get(prevId)?.card)
  })
  deskAll.addEventListener('click', () => {
    warningDismissed = false
    lastCoreKey = ''
    controller.connectAllPeripherals()
  })
  deskRearIo.addEventListener('click', () => {
    warningDismissed = false
    if (controller.state.camera === 'rearIO') controller.focusDeskView()
    else controller.focusRearIO()
  })
  partFrontBtn.addEventListener('click', () => {
    if (controller.state.camera === 'front') controller.focusDeskView()
    else controller.setCamera('front')
  })
  partRearBtn.addEventListener('click', () => {
    if (controller.state.selectedPart?.detailOf === 'desk') {
      if (controller.state.camera === 'rearIO') controller.focusDeskView()
      else controller.focusRearIO()
    } else {
      controller.setCamera('rear')
    }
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
    warningDismissed = false
    lastCoreKey = ''
    if (Object.hasOwn(peripherals, selectedId)) controller.disconnectPeripheral(selectedId)
    else controller.uninstall()
  })
  partInstallBtn.addEventListener('click', () => {
    warningDismissed = false
    lastCoreKey = ''
    controller.install()
  })
  shelfInstallBtn.addEventListener('click', () => {
    const current = controller.state
    warningDismissed = false
    lastCoreKey = ''
    if (current.selectedId && Object.hasOwn(peripherals, current.selectedId)) {
      if (current.peripherals[current.selectedId]) {
        controller.disconnectPeripheral(current.selectedId)
      } else {
        const available = controller.getAvailablePorts(current.selectedId)
        const fallback = peripheralPortOptions[current.selectedId]?.[0]?.port
        controller.connectPeripheral(current.selectedId, available[0] ?? fallback)
      }
      return
    }
    controller.install()
  })

  // Uyarı kartı kapatma
  warningClose.addEventListener('click', () => {
    warningDismissed = true
    lastCoreKey = ''
    const current = controller.state
    render(current)
    const fallbackCard = current.selectedId
      ? shelfCards.get(current.selectedId)?.card
      : shelfCards.get(current.deskMode ? 'monitor' : 'motherboard')?.card
    restoreFocus(fallbackCard ?? postBtn)
  })

  // PSU AC Güç Kablosu ve Arka Şalter kontrolleri
  acCableBtn.addEventListener('click', () => {
    resetNotice = false
    warningDismissed = false
    lastCoreKey = ''
    if (controller.isPowerCableConnected()) controller.disconnectPowerCable()
    else controller.connectPowerCable()
  })

  psuSwitchBtn.addEventListener('click', () => {
    resetNotice = false
    warningDismissed = false
    lastCoreKey = ''
    controller.togglePsuSwitch()
  })

  // Güç / POST Testi, Reset ve Liquid Glass Kapatma Onayı aksiyonları
  postBtn.addEventListener('click', () => {
    resetNotice = false
    warningDismissed = false
    lastCoreKey = ''
    controller.triggerPower()
  })

  systemResetBtn.addEventListener('click', () => {
    resetNotice = false
    warningDismissed = false
    lastCoreKey = ''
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
    if (activeToggle) {
      event.preventDefault()
      return setMobileSheet()
    }
    if (controller.state.mode === 'troubleshoot' && controller.state.selectedId) {
      event.preventDefault()
      return controller.selectPart(null)
    }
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

    partStatusBadge.textContent = device ? (connected ? 'Bağlı' : 'Boşta')
      : isDetail ? 'Yerleşik Bileşen' : isInstalled ? 'Takılı' : 'Montaja Hazır'
    partStatusBadge.dataset.tone = (device ? Boolean(connected) : isInstalled) ? 'accent' : 'support'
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

    // Dış çevre birimi için etkileşimli port bağlama / sökme bloğu
    partConnectBlock.hidden = !device
    partPortOptions.replaceChildren()
    if (device) {
      if (selectedId === 'monitor') {
        const monitorMeta = monitorStatusText[state.monitorStatus] ?? monitorStatusText.off
        partMonitorState.hidden = false
        partMonitorState.textContent = monitorMeta.label
        partMonitorState.dataset.tone = monitorMeta.tone
      } else {
        partMonitorState.hidden = true
      }

      const options = peripheralPortOptions[selectedId] ?? []
      partPortOptions.dataset.single = String(options.length === 1)
      for (const opt of options) {
        const isActive = Boolean(connected && (connected === opt.port || portTypes[connected] === opt.port))
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'port-option-btn'
        btn.disabled = busy
        btn.setAttribute('aria-pressed', String(isActive))
        btn.textContent = isActive ? portName(connected) : opt.label
        btn.title = isActive
          ? portName(connected) + ' bağlı · Çıkarmak için dokun'
          : selectedPart.ad + ' kablosunu ' + opt.label + ' portuna bağla'
        btn.addEventListener('click', () => {
          warningDismissed = false
          lastCoreKey = ''
          if (isActive) controller.disconnectPeripheral(selectedId)
          else controller.connectPeripheral(selectedId, opt.port)
        })
        partPortOptions.append(btn)
      }
    }

    // Arka bağlantı portları (yalnızca ana bileşenlerde gösterilir)
    partPortsBlock.hidden = isDetail
    partPorts.replaceChildren()
    if (!isDetail) {
      if (hasRearPorts) {
        for (const label of selectedPart.arkaBaglantilar) {
          const chip = document.createElement('span')
          chip.className = 'port-chip'
          chip.textContent = label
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
      partDepsLabel.textContent = 'Bağlantı Durumu'
      partDeps.textContent = connected
        ? 'Bağlı port: ' + portName(connected)
        : 'Boşta · Yukarıdan bir port seç veya 3D sahnede parlayan yuvaya dokun.'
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
    partFocusLabel.textContent = isFocused ? (device ? 'Masaya Dön' : 'Kamerayı Sıfırla') : 'Yakınlaş'

    partRemoveBtn.hidden = device ? !connected : mode === 'explore' || !installed.includes(selectedId)
    partRemoveBtn.disabled = busy
    partRemoveBtn.textContent = device ? 'Bağlantıyı Sök' : selectedId === 'thermal_paste' ? 'Macunu Temizle' : 'Parçayı Sök'

    const showRearShortcut = device || (hasRearPorts && isInstalled && !isPort)
    partRearBtn.textContent = device
      ? (state.camera === 'rearIO' ? 'Masa Görünümü' : 'Arka I/O')
      : 'Arka Panelde Gör'
    partFrontBtn.hidden = !device || ['monitor', 'ethernet_cable'].includes(selectedId)
    partFrontBtn.disabled = busy
    partFrontBtn.textContent = state.camera === 'front' ? 'Masa Görünümü' : 'Ön Panel'
    partInstallBtn.hidden = !canMountNow
    partInstallBtn.disabled = busy
    partInstallBtn.textContent = selectedId === 'thermal_paste'
      ? 'Termal Macun Uygula'
      : mode === 'guided' ? 'Kasa İçine Tak' : 'Seçili Bileşeni Tak'

    partRearBtn.hidden = !showRearShortcut
    partRearBtn.disabled = busy
    partCardCta.hidden = !(canMountNow || showRearShortcut || showFocus || !partRemoveBtn.hidden || !partFrontBtn.hidden)
  }

  function renderWarningCard(state, showWarning) {
    if (!showWarning) {
      warningCard.hidden = true
      return
    }
    const { feedback, mode, installed } = state
    const msg = feedback.message ?? ''
    const isVideoMismatch = msg.includes('Harici ekran kartı')
    const isPeripheralWarning = isVideoMismatch || state.deskMode || state.selectedPart?.detailOf === 'desk'
    const hasPsu = mode === 'explore' || installed.includes('psu')

    warningCard.hidden = false
    warningBadge.textContent = feedback.noPower ? 'Güç Uyarısı'
      : isPeripheralWarning ? 'Bağlantı Uyarısı' : 'Montaj Uyarısı'
    warningTitle.textContent = feedback.noPower ? 'Sisteme güç gelmiyor'
      : isVideoMismatch ? 'Yanlış görüntü portu seçildi'
      : isPeripheralWarning ? 'Uyumsuz bağlantı noktası'
      : feedback.missing?.length ? 'Montaj sırası uygun değil' : 'İşlem tamamlanamadı'
    warningBody.textContent = msg

    warningActions.replaceChildren()
    if (feedback.noPower && hasPsu) {
      if (!state.ac_power_cable) {
        const plugBtn = document.createElement('button')
        plugBtn.type = 'button'
        plugBtn.className = 'primary-btn'
        plugBtn.textContent = 'AC Kabloyu Tak'
        plugBtn.addEventListener('click', () => controller.connectPowerCable())
        warningActions.append(plugBtn)
      } else if (!state.psuSwitchOn) {
        const swBtn = document.createElement('button')
        swBtn.type = 'button'
        swBtn.className = 'primary-btn'
        swBtn.textContent = 'Şalteri Aç (I)'
        swBtn.addEventListener('click', () => controller.togglePsuSwitch())
        warningActions.append(swBtn)
      }
      if (state.camera !== 'rear') {
        const rear = document.createElement('button')
        rear.type = 'button'
        rear.className = 'secondary-btn'
        rear.textContent = 'Arka Paneli Göster'
        rear.addEventListener('click', () => {
          warningDismissed = true
          lastCoreKey = ''
          controller.selectPart(null)
          controller.setCamera('rear')
        })
        warningActions.append(rear)
      }
      warningActions.hidden = warningActions.childElementCount === 0
    } else if (feedback.noPower && !hasPsu && mode === 'guided') {
      const psuBtn = document.createElement('button')
      psuBtn.type = 'button'
      psuBtn.className = 'secondary-btn'
      psuBtn.textContent = 'Önce seç: ' + parts.psu.ad
      psuBtn.addEventListener('click', () => controller.selectPart('psu'))
      warningActions.append(psuBtn)
      warningActions.hidden = false
    } else if (isPeripheralWarning && (installed.includes('motherboard') || installed.includes('gpu') || mode === 'explore')) {
      const rearIoBtn = document.createElement('button')
      rearIoBtn.type = 'button'
      rearIoBtn.className = 'secondary-btn'
      rearIoBtn.textContent = state.camera === 'rearIO' ? 'Uygun Portu Seç' : 'Arka I/O Portlarını Göster'
      rearIoBtn.addEventListener('click', () => {
        warningDismissed = true
        lastCoreKey = ''
        if (state.camera !== 'rearIO') controller.focusRearIO()
        else render(controller.state)
      })
      warningActions.append(rearIoBtn)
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

  function faultSymptomToast(post) {
    if (!post) return ''
    if (post.faultResolved) return 'POST Başarılı · Tek kısa bip geldi, monitör görüntüsü açıldı.'
    if (post.noPower || (post.beepPattern === 'none' && !post.fansSpin)) {
      return 'Tepki yok · Kasa fanları ve güç LED’i çalışmadı.'
    }
    if (post.beepPattern === 'three-short') {
      return 'POST hatası · 3 kısa bip sesi geldi, ekrana görüntü gitmiyor.'
    }
    if (post.monitorScreen === 'no-signal') {
      return '1 kısa POST bipi geldi ancak monitörde “No Signal” yazıyor.'
    }
    if (post.monitorScreen === 'cmos-error') {
      return 'Monitörde “CMOS Checksum Error” tarih ve ayar uyarısı var.'
    }
    if (post.beepPattern === 'overheat-ramp') {
      return 'Fan devri hızla yükseliyor · İşlemci aşırı ısınıyor…'
    }
    if (post.monitorScreen === 'no-boot-device') {
      return 'Monitörde “No Bootable Device Found” disk hatası görünüyor.'
    }
    return 'Arıza devam ediyor · Belirtileri inceleyip şüpheli parçaya dokun.'
  }

  function renderFaultHUD(state, busy) {
    const { fault, post, camera } = state
    const diagnosing = state.mode === 'troubleshoot' && Boolean(fault)
    faultStrip.hidden = !diagnosing
    faultPowerDock.hidden = !diagnosing
    faultPanel.hidden = !diagnosing
    if (!diagnosing) {
      syncFaultBubble(state)
      return
    }

    const scenario = faultById.get(fault.scenarioId) ?? faultScenarios[0]
    const totalStarsEarned = fault.summary.reduce((sum, item) => sum + (item.stars ?? 0), 0)
    const maxStars = faultScenarios.length * 3

    // Üst tek satır vaka şeridi: 6 vaka ilerleme noktası, başlık ve yıldızlar
    for (const item of fault.summary) {
      const isCurrent = item.id === fault.scenarioId
      const dotState = isCurrent && fault.completed ? 'solved-active'
        : isCurrent ? 'active'
        : item.completed ? 'solved' : 'pending'
      const label = `Vaka ${item.order}: ${item.title}` +
        (item.completed ? ` (Çözüldü, ${item.stars} yıldız)` : isCurrent ? ' (Aktif vaka)' : ' (Çözülmedi)')

      const dotBtn = topDotButtons.get(item.id)
      if (dotBtn) {
        dotBtn.dataset.state = dotState
        dotBtn.disabled = busy
        dotBtn.setAttribute('aria-label', label)
        dotBtn.title = label
        if (isCurrent) dotBtn.setAttribute('aria-current', 'step')
        else dotBtn.removeAttribute('aria-current')
      }

      const sheetBtn = sheetCaseButtons.get(item.id)
      if (sheetBtn) {
        sheetBtn.dataset.state = dotState
        sheetBtn.disabled = busy
        sheetBtn.setAttribute('aria-label', label)
        if (isCurrent) sheetBtn.setAttribute('aria-current', 'step')
        else sheetBtn.removeAttribute('aria-current')
      }

      const mini = mobileMiniDots.get(item.id)
      if (mini) mini.dataset.state = dotState
    }

    faultTopTitle.textContent = `Vaka ${fault.order} · ${fault.title}`
    faultStarsCount.textContent = `${totalStarsEarned}/${maxStars}`
    faultMobileOrder.textContent = `V${fault.order}/6`
    faultMobileTitle.textContent = fault.title

    // Alt-orta ana güç / test butonu
    const symptomActive = Boolean((post && !post.faultResolved) || hadFaultSymptom)
    const testTone = fault.completed ? 'emerald' : symptomActive ? 'coral' : 'amber'
    faultTestBtn.disabled = busy
    faultTestBtn.dataset.tone = testTone
    faultTestLabel.textContent = fault.completed
      ? 'POST Başarılı · Çalışıyor'
      : post?.autoShutdownMs
        ? 'Fan Hızlanıyor · Testte…'
        : post
          ? 'Sistemi Yeniden Test Et'
          : 'Sistemi Test Et'

    // Sade Vaka & İpucu / Vaka Sonu Özet Kartı
    const potentialStars = fault.completed ? fault.stars : Math.max(1, 3 - fault.hintsUsed)
    faultCardStars.innerHTML = [1, 2, 3].map(idx => starSvg(idx <= potentialStars)).join('')
    faultCardStars.dataset.tone = fault.completed ? 'emerald' : 'amber'
    faultCardStars.setAttribute(
      'aria-label',
      fault.completed ? `Kazanılan yıldız: ${fault.stars} / 3` : `Mevcut yıldız potansiyeli: ${potentialStars} / 3`,
    )

    faultCardTitle.textContent = fault.title

    if (fault.completed) {
      const allSolved = fault.solvedCount >= faultScenarios.length
      faultStatusPill.dataset.tone = 'emerald'
      faultStatusPill.textContent = allSolved
        ? '6/6 Vaka Tamamlandı'
        : `Vaka ${fault.order}/6 Çözüldü`
      faultComplaint.hidden = true
      faultHintBox.hidden = true
      faultActiveActions.hidden = true

      faultSolvedBox.hidden = false
      faultSolvedActions.hidden = false
      faultExplanation.textContent = fault.explanation ?? scenario.solution.explanation
      faultStatTime.textContent = formatDuration(Math.floor(fault.elapsedMs / 1000))
      faultStatHints.textContent = `${fault.hintsUsed} / 2`
      faultStatStars.textContent = `${fault.stars} / 3`

      if (allSolved) {
        const totalMs = fault.summary.reduce((sum, item) => sum + (item.elapsedMs ?? 0), 0)
        faultAllDone.hidden = false
        faultTotalStars.textContent = `${totalStarsEarned} / ${maxStars}`
        faultTotalTime.textContent = formatDuration(Math.floor(totalMs / 1000))
        faultNextLabel.textContent = '1. Vakadan Tekrar Başla'
      } else {
        faultAllDone.hidden = true
        faultNextLabel.textContent = 'Sonraki Vaka'
      }
      faultNextBtn.disabled = busy
    } else {
      faultStatusPill.dataset.tone = symptomActive ? 'coral' : 'amber'
      faultStatusPill.textContent = state.feedback?.autoShutdown
        ? 'Isınma Koruması Kapattı'
        : post
          ? 'Arıza Belirtisi Saptandı'
          : `Vaka ${fault.order}/6 · İncelemede`

      faultComplaint.hidden = false
      faultComplaint.textContent = fault.complaint
      faultSolvedBox.hidden = true
      faultSolvedActions.hidden = true
      faultActiveActions.hidden = false

      if (fault.hintsUsed > 0) {
        faultHintBox.hidden = false
        faultHintList.replaceChildren()
        for (let i = 0; i < fault.hintsUsed; i++) {
          const li = document.createElement('li')
          li.textContent = scenario.hints[i]
          faultHintList.append(li)
        }
      } else {
        faultHintBox.hidden = true
      }

      const maxHints = scenario.hints.length
      const allHintsRevealed = fault.hintsUsed >= maxHints
      faultHintBtn.disabled = busy || allHintsRevealed
      faultHintLabel.textContent = allHintsRevealed
        ? `İpuçları Açık (${maxHints}/${maxHints})`
        : `İpucu Al (${fault.hintsUsed + 1}/${maxHints})`

      const focusCam = fault.focusCamera
      const regionName = focusRegionNames[focusCam] ?? 'Şüpheli Bölge'
      faultFocusBtn.disabled = busy
      if (camera !== focusCam) {
        faultFocusLabel.textContent = regionName
        faultFocusBtn.dataset.active = 'false'
      } else if (focusCam !== 'general') {
        faultFocusLabel.textContent = 'Genel Görünüm'
        faultFocusBtn.dataset.active = 'true'
      } else {
        faultFocusLabel.textContent = 'Monitör & Masa'
        faultFocusBtn.dataset.active = 'false'
      }
    }

    syncFaultBubble(state)
  }

  function render(state) {
    const {
      mode, phase, installed, installing, selectedId,
      camera, doorOpen, exploded, feedback, post,
    } = state

    if (state.shutdownPrompt) {
      shutdownQuestionEl.textContent = state.shutdownPrompt
      if (!shutdownDialog.open) {
        if (mobile.matches) setMobileSheet()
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

    const selectionChanged = selectedId !== lastSelectedId
    const postChanged = post !== lastPostRef
    const feedbackChanged = feedback !== lastFeedbackRef
    const scenarioChanged = (state.fault?.scenarioId ?? null) !== lastScenarioId
    const completedNow = Boolean(state.fault?.completed) && !lastFaultCompleted
    if (scenarioChanged) {
      lastScenarioId = state.fault?.scenarioId ?? null
      hadFaultSymptom = false
    }
    lastFaultCompleted = Boolean(state.fault?.completed)
    if (postChanged) {
      lastPostRef = post
      postDismissed = Boolean(post?.ok && state.deskMode)
      if (mode === 'troubleshoot' && post && !post.faultResolved) hadFaultSymptom = true
    }
    if (feedbackChanged) {
      lastFeedbackRef = feedback
      warningDismissed = false
      if (mode === 'troubleshoot' && feedback?.autoShutdown) hadFaultSymptom = true
    }
    if (selectedId && selectionChanged && postDismissed === false && post?.ok) {
      postDismissed = true
    }
    lastSelectedId = selectedId

    const hasStorage = Boolean(
      post?.hasStorage ?? (installed.includes('ssd') || installed.includes('sata_hdd')),
    )
    const faultKey = state.fault
      ? [
          state.fault.scenarioId, state.fault.hintsUsed, state.fault.completed,
          state.fault.solvedCount, hadFaultSymptom,
          state.faultSelection?.partId ?? '',
          state.faultSelection?.actions.map(item => item.id).join(',') ?? '',
        ].join(':')
      : ''

    // 60 FPS koruması: Yalnızca işaretçi hover durumu değiştiyse sadece üst bilgi satırını güncelle
    const coreKey = [
      mode, phase, installed.join(','), installing ?? '', selectedId ?? '',
      camera ?? '', state.focusedId ?? '', state.muted, state.ac_power_cable, state.psuSwitchOn, doorOpen, exploded,
      state.deskMode, ...Object.values(state.peripherals),
      state.coolerType, hasStorage, coolerGuidance, postDismissed, warningDismissed, resetNotice, faultKey,
    ].join('|')
    if (coreKey === lastCoreKey && !postChanged && !feedbackChanged) {
      if (mode === 'troubleshoot') syncFaultBubble(state)
      else renderStageCue(state, lastAnyCardOpen)
      return
    }
    lastCoreKey = coreKey

    document.body.dataset.mode = mode
    syncMobileBarMode(mode)
    if (!panelCollapsed) {
      panelToggleLabel.textContent = 'Paneli Gizle'
    } else {
      panelToggleLabel.textContent = mode === 'troubleshoot' ? 'Vaka Kartı' : 'Paneli Aç'
    }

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

    resetBtn.hidden = mode === 'explore' || mode === 'troubleshoot'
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

    // Bento parça rafı & Dış Bağlantılar sekmeleri
    const connectedCount = Object.values(state.peripherals).filter(Boolean).length
    tabParts.setAttribute('aria-selected', String(!state.deskMode))
    tabPeripherals.setAttribute('aria-selected', String(state.deskMode))
    tabParts.disabled = busy
    tabPeripherals.disabled = busy
    tabPartsCount.textContent = installedCount + '/' + totalParts
    tabPeripheralsCount.textContent = connectedCount + '/6'

    coolerControl.hidden = state.deskMode
    deskActions.hidden = !state.deskMode
    deskAll.disabled = busy
    deskRearIo.disabled = busy
    deskRearIo.setAttribute('aria-pressed', String(camera === 'rearIO'))
    deskRearLabel.textContent = camera === 'rearIO' ? 'Masa Görünümü' : 'Arka I/O'
    deskRearIo.title = camera === 'rearIO'
      ? 'Masa görünümüne dön'
      : 'Arka I/O portlarına yakınlaş'
    bentoGrid.setAttribute('aria-label', state.deskMode ? 'Çevre birimleri' : 'Bilgisayar parçaları')

    if (state.deskMode) {
      bentoSubtitle.textContent = 'Çevre birimini seçip uygun porta bağla veya Tümünü Bağla’yı kullan.'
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

    // Seçili raf parçası veya dış çevre birimi için hızlı eylem çubuğu
    const selectedPartName = state.selectedPart?.ad ?? partData(selectedId, state.coolerType)?.ad ?? ''
    const selectedPeripheral = mode !== 'troubleshoot' && state.deskMode && selectedId && Object.hasOwn(peripherals, selectedId)
    const selectedOnShelf = mode !== 'explore' && mode !== 'troubleshoot' && selectedId && !isMounted(selectedId, installed)
    selectionBar.hidden = !(selectedOnShelf || selectedPeripheral)
    if (selectedPeripheral) {
      const connectedPort = state.peripherals[selectedId]
      selectionLabel.textContent = connectedPort ? 'Bağlı çevre birimi' : 'Seçili çevre birimi'
      selectionName.textContent = connectedPort
        ? selectedPartName + ' · ' + portName(connectedPort)
        : selectedPartName
      shelfInstallBtn.textContent = connectedPort ? 'Bağlantıyı Sök' : 'Uygun Porta Bağla'
      shelfInstallBtn.dataset.tone = connectedPort ? 'support' : 'accent'
      shelfInstallBtn.disabled = busy
    } else if (selectedOnShelf) {
      selectionLabel.textContent = 'Seçili bileşen'
      selectionName.textContent = selectedPartName
      shelfInstallBtn.textContent = selectedId === 'thermal_paste' ? 'Uygula' : 'Yuvaya Tak'
      shelfInstallBtn.dataset.tone = 'accent'
      shelfInstallBtn.disabled = busy
    }

    // PSU AC Güç Kablosu ve Arka Şalter (0 Kapalı / I Açık) durumları
    const hasPsu = mode === 'explore' || installed.includes('psu')
    const cableConnected = Boolean(state.ac_power_cable)
    const switchOn = Boolean(state.psuSwitchOn)

    acCableBtn.disabled = busy
    acCableBtn.dataset.connected = String(cableConnected)
    acCableBtn.dataset.noPsu = String(!hasPsu)
    acCableBtn.setAttribute('aria-pressed', String(cableConnected))
    acCableBtn.setAttribute(
      'aria-label',
      cableConnected
        ? 'AC güç kablosu takılı, çıkarmak için dokun'
        : 'AC güç kablosu takılı değil, takmak için dokun',
    )
    acCableState.textContent = cableConnected ? 'Takılı · Çıkar' : 'Çıkarık · Tak'

    psuSwitchBtn.disabled = busy
    psuSwitchBtn.dataset.on = String(switchOn)
    psuSwitchBtn.dataset.noPsu = String(!hasPsu)
    psuSwitchBtn.setAttribute('aria-pressed', String(switchOn))
    psuSwitchBtn.setAttribute(
      'aria-label',
      switchOn
        ? 'PSU arka şalteri I açık konumda, 0 kapalı konuma almak için dokun'
        : 'PSU arka şalteri 0 kapalı konumda, I açık konuma almak için dokun',
    )
    psuRockerPill.textContent = switchOn ? 'I' : '0'
    psuSwitchState.textContent = switchOn ? 'I Açık' : '0 Kapalı'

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

    // V4 Arıza Teşhis HUD ve aksiyon balonu
    const diagnosing = mode === 'troubleshoot'
    renderFaultHUD(state, busy)

    // Liquid Glass kartların öncelik ve görünürlük yönetimi (V4'te eski kartlar gizlenir)
    const showWarning = !diagnosing && feedback?.ok === false && !feedback.status && !warningDismissed
    const showPost = !diagnosing && Boolean(post) && !postDismissed && !showWarning
    const showPart = !diagnosing && Boolean(selectedId && state.selectedPart) && !showPost && !showWarning && !switching

    const newReport = showPost && (postChanged || postCard.hidden)
    const newPart = showPart && (selectionChanged || partCard.hidden)
    renderPostCard(state, showPost)
    renderWarningCard(state, showWarning)
    if (showPart) {
      renderPartCard(state)
      partCard.hidden = false
    } else {
      partCard.hidden = true
    }

    lastAnyCardOpen = diagnosing || showPost || showWarning || showPart
    if (diagnosing) stageCue.hidden = true
    else renderStageCue(state, lastAnyCardOpen)

    if (diagnosing) {
      if (completedNow) {
        if (panelCollapsed) applyPanelCollapsed(false, mode)
        if (mobile.matches) setMobileSheet(bentoToggle)
        else showToast(faultSymptomToast(post), 'emerald', 3400)
      } else if (postChanged && post) {
        const tone = post.beepPattern === 'overheat-ramp' ? 'amber' : 'coral'
        showToast(faultSymptomToast(post), tone, 3400)
      } else if (feedbackChanged && feedback?.autoShutdown) {
        showToast(feedback.message || 'Sistem aşırı ısınma nedeniyle kapandı.', 'coral', 3600)
      } else if (selectionChanged && selectedId && !state.faultSelection && !state.fault?.completed) {
        const label = partData(selectedId, state.coolerType)?.ad ?? parts[selectedId]?.ad
        if (label) showToast(label + ' · Bu parçada görünür bir arıza yok.', 'amber', 2200)
      }
      return
    }

    if (!mobile.matches) return
    if (newReport || (showWarning && feedbackChanged)) {
      setMobileSheet(infoToggle)
    } else if (installing) {
      showToast(stageCue.textContent)
    } else if (newPart) {
      showToast(state.selectedPart.ad + ' · ' + partStatusBadge.textContent)
    } else if (feedbackChanged && feedback?.ok && feedback.message && !post) {
      if (!activeToggle || activeToggle === infoToggle) showToast(feedback.message)
    } else if (activeToggle === infoToggle && !lastAnyCardOpen) {
      setMobileSheet()
    } else if (selectionChanged) {
      toast.hidden = true
    }
  }

  // Saniyelik süre sayacı (POST Başarılı durumunda montaj süresini dondurur)
  const timerId = window.setInterval(() => {
    const { mode, phase } = controller.state
    if (mode === 'troubleshoot') {
      updateClockDisplay('troubleshoot')
    } else if (mode === 'explore') {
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
      stopBubbleTracking()
      mobileBar.removeEventListener('click', toggleMobileSheet)
      mobile.removeEventListener('change', syncMobileLayout)
      clearTimeout(toastTimer)
      narrowDock.removeEventListener('change', fitCameraLabels)
      window.clearInterval(timerId)
      window.removeEventListener('keydown', onKeyDown)
      unsubscribe()
    },
  }
}
