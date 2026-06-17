// Helpers to make camera/hand-tracking startup resilient to slow CDN loads
// and to the brief hardware-release delay when switching pages that both
// request the webcam (e.g. category page -> exercise page).

const JSDELIVR_CAMERA_UTILS = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js'
const JSDELIVR_HANDS = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js'
const UNPKG_CAMERA_UTILS = 'https://unpkg.com/@mediapipe/camera_utils/camera_utils.js'
const UNPKG_HANDS = 'https://unpkg.com/@mediapipe/hands/hands.js'

export function waitForGlobal(name, timeoutMs = 12000, intervalMs = 100) {
  return new Promise(resolve => {
    const start = Date.now()
    ;(function poll() {
      if (window[name]) return resolve(true)
      if (Date.now() - start > timeoutMs) return resolve(false)
      setTimeout(poll, intervalMs)
    })()
  })
}

function loadScript(src, timeoutMs = 12000) {
  const existing = document.querySelector(`script[src="${src}"]`)
  if (existing) {
    if (existing.dataset.loaded === 'true') return Promise.resolve()
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        existing.removeEventListener('load', onLoad)
        existing.removeEventListener('error', onError)
      }
      const onLoad = () => { cleanup(); existing.dataset.loaded = 'true'; resolve() }
      const onError = () => { cleanup(); reject(new Error(`Failed to load script: ${src}`)) }
      existing.addEventListener('load', onLoad)
      existing.addEventListener('error', onError)
      if (existing.readyState === 'complete' || existing.readyState === 'loaded') {
        cleanup(); existing.dataset.loaded = 'true'; resolve()
      }
    })
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.crossOrigin = 'anonymous'
    let settled = false

    const cleanup = () => {
      script.removeEventListener('load', onLoad)
      script.removeEventListener('error', onError)
    }

    const onLoad = () => {
      if (settled) return
      settled = true
      cleanup()
      script.dataset.loaded = 'true'
      resolve()
    }

    const onError = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(new Error(`Failed to load script: ${src}`))
    }

    script.addEventListener('load', onLoad)
    script.addEventListener('error', onError)
    document.head.appendChild(script)

    setTimeout(() => {
      if (!settled) {
        settled = true
        cleanup()
        reject(new Error(`Script load timed out: ${src}`))
      }
    }, timeoutMs)
  })
}

async function loadScriptWithFallback(primary, fallback) {
  try {
    await loadScript(primary)
  } catch (err) {
    if (!fallback) throw err
    await loadScript(fallback)
  }
}

export async function loadMediaPipeAssets() {
  if (window.Hands && window.Camera) return true

  const cameraPromise = window.Camera
    ? Promise.resolve()
    : loadScriptWithFallback(JSDELIVR_CAMERA_UTILS, UNPKG_CAMERA_UTILS)
  const handsPromise = window.Hands
    ? Promise.resolve()
    : loadScriptWithFallback(JSDELIVR_HANDS, UNPKG_HANDS)

  await Promise.all([cameraPromise, handsPromise])

  const [cameraOk, handsOk] = await Promise.all([
    waitForGlobal('Camera'),
    waitForGlobal('Hands')
  ])

  return cameraOk && handsOk
}

export async function getCameraStream(constraints, attempts = 4, delayMs = 350) {
  let lastErr
  for (let i = 0; i < attempts; i++) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints)
    } catch (e) {
      lastErr = e
      if (i < attempts - 1) await new Promise(r => setTimeout(r, delayMs))
    }
  }
  throw lastErr
}

export async function initHandsWithRetry(createHands, attempts = 2) {
  let lastErr
  for (let i = 0; i < attempts; i++) {
    try {
      const hands = createHands()
      await hands.initialize()
      return hands
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr
}
