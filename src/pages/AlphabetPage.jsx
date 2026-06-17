import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import HandCursor from '../components/HandCursor'
import { getCameraStream, initHandsWithRetry, loadMediaPipeAssets } from '../utils/camera'
import './AlphabetPage.css'

const ALPHABET = 'ABCDEFGHIKLMNOPQRSTUVWXY'.split('')

const HINTS = {
  A:'Fist, thumb beside', B:'4 fingers up, thumb in', C:'Curved C shape',
  D:'Index up, others curl to thumb', E:'Fingers hooked, tips toward thumb', F:'Index+thumb circle, 3 fingers up',
  G:'Index points sideways', H:'Index+middle point sideways', I:'Pinky only up',
  K:'Index+middle up, thumb between', L:'L shape',
  M:'3 fingers over thumb', N:'2 fingers over thumb', O:'All tips form O',
  P:'Like K, pointing down', Q:'Like G, pointing down', R:'Index+middle crossed',
  S:'Fist, thumb over fingers', T:'Thumb between index+middle', U:'2 fingers together',
  V:'2 fingers spread apart', W:'3 fingers spread', X:'Index hooked',
  Y:'Thumb+pinky out'
}

// Detailed step-by-step tutorials for specific letters
const STEPS = {
  A: [
    'Curl all 4 fingers tightly into your palm (make a fist)',
    'Lay your thumb flat against the side of your index finger',
    'Thumb must stay BESIDE the fist, not tucked over fingers',
  ],
  B: [
    'Hold all 4 fingers straight up and pressed together',
    'Keep your palm flat and facing the camera',
    'Fold your thumb tightly across the palm below the fingers',
  ],
  F: [
    'Touch your index fingertip directly to your thumb tip',
    'The two should form a small circle or O shape',
    'Extend your middle, ring, and pinky fingers straight up',
  ],
  K: [
    'Raise your index and middle fingers straight up',
    'Extend your thumb sideways and place it between the two fingers',
    'Keep ring and pinky curled into your palm',
  ],
  L: [
    'Point your index finger straight up',
    'Extend your thumb out to the side (making an L shape)',
    'Keep middle, ring, and pinky curled into your palm',
  ],
  V: [
    'Raise your index and middle fingers straight up',
    'Spread them apart like a V or peace sign',
    'Keep thumb, ring, and pinky fingers tucked in',
  ],
}

export default function AlphabetPage() {
  const navigate = useNavigate()
  const [currentIdx, setCurrentIdx] = useState(0)
  const [done, setDone] = useState(new Set())
  const [detecting, setDetecting] = useState('–')
  const [feedback, setFeedback] = useState({ type: 'idle', msg: 'Show your hand to the camera' })
  const [holdPct, setHoldPct] = useState(0)
  const [arcPct, setArcPct] = useState(0)
  const [cameraReady, setCameraReady] = useState(false)
  const [loadMsg, setLoadMsg] = useState('Starting camera…')
  const [cameras, setCameras] = useState([])
  const [selectedCamera, setSelectedCamera] = useState('')

  const [cursor, setCursor] = useState(null)
  const [isPinching, setIsPinching] = useState(false)
  const [gridHoveredIdx, setGridHoveredIdx] = useState(-1)
  const [gridHoldPct, setGridHoldPct] = useState(0)

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const handsRef = useRef(null)
  const cameraRef = useRef(null)
  const holdStart = useRef(null)
  const votes = useRef([])
  const pinchingRef = useRef(false)
  const prevPinchAlpha = useRef(false)
  const gridCellRefs = useRef([])
  const gridHoldStart = useRef(null)
  const GRID_HOLD_MS = 650
  const currentIdxRef = useRef(0)

  const current = ALPHABET[currentIdx]
  const progress = Math.round((done.size / ALPHABET.length) * 100)

  useEffect(() => { startCamera(); return () => stopCamera() }, [])
  useEffect(() => { currentIdxRef.current = currentIdx }, [currentIdx])

  async function startCamera(deviceId) {
    try {
      setLoadMsg('Starting camera…')
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      const constraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: 640, height: 480 }
          : { width: 640, height: 480, facingMode: 'user' },
        audio: false
      }
      const stream = await getCameraStream(constraints)
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await new Promise(r => { videoRef.current.onloadedmetadata = r })
        await videoRef.current.play()
      }
      try {
        const devices = await navigator.mediaDevices.enumerateDevices()
        setCameras(devices.filter(d => d.kind === 'videoinput'))
        const activeId = stream.getVideoTracks()[0]?.getSettings()?.deviceId || deviceId || ''
        setSelectedCamera(activeId)
      } catch(e) {}
    } catch(e) { setLoadMsg('Camera denied — allow camera and refresh.'); return }

    setLoadMsg('Loading hand tracking…')
    const assetsLoaded = await loadMediaPipeAssets()
    if (!assetsLoaded) { setLoadMsg('Hand model failed to load — check connection and refresh.'); return }

    if (!handsRef.current) {
      try {
        const hands = await initHandsWithRetry(() => new window.Hands({ locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` }))
        hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.65 })
        hands.onResults(onResults)
        handsRef.current = hands
      } catch(e) { setLoadMsg('Hand model failed to load — check connection and refresh.'); return }
    }
    setCameraReady(true)

    if (cameraRef.current) try { cameraRef.current.stop() } catch(e) {}
    const cam = new window.Camera(videoRef.current, {
      onFrame: async () => { if (handsRef.current) await handsRef.current.send({ image: videoRef.current }) },
      width: 640, height: 480
    })
    cam.start()
    cameraRef.current = cam
  }

  function stopCamera() {
    if (cameraRef.current) try { cameraRef.current.stop() } catch(e) {}
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
  }

  function switchCamera(deviceId) {
    if (!deviceId || deviceId === selectedCamera) return
    setCameraReady(false)
    startCamera(deviceId)
  }

  function onResults(results) {
    drawSkeleton(results)
    if (!results.multiHandLandmarks?.length) {
      holdStart.current = null; votes.current = []
      setHoldPct(0); setArcPct(0); setDetecting('–')
      setFeedback({ type: 'nohand', msg: 'No hand — show your hand to the camera' })
      setCursor(null)
      if (pinchingRef.current) { pinchingRef.current = false; setIsPinching(false) }
      return
    }
    const lm = results.multiHandLandmarks[0]

    setCursor({ x: 1 - lm[8].x, y: lm[8].y })

    const pdx = lm[4].x - lm[8].x
    const pdy = lm[4].y - lm[8].y
    const nowPinching = Math.sqrt(pdx * pdx + pdy * pdy) < 0.06
    if (nowPinching !== pinchingRef.current) {
      pinchingRef.current = nowPinching
      setIsPinching(nowPinching)
    }

    const pred = classifyASL(lm)
    const target = ALPHABET[currentIdxRef.current]
    votes.current.push(pred?.candidates?.includes(target) ? 1 : 0)
    if (votes.current.length > 10) votes.current.shift()
    const conf = votes.current.length >= 4
      ? votes.current.reduce((a,b) => a+b, 0) / votes.current.length
      : 0
    setDetecting(pred?.candidates?.length ? pred.candidates.join('/') : pred?.l || '–')

    if (conf >= 0.62) {
      const now = Date.now()
      if (!holdStart.current) { holdStart.current = now; setFeedback({ type: 'hold', msg: `Hold "${target}" steady…` }) }
      else {
        const el = now - holdStart.current
        const pct = Math.min(100, el / 1000 * 100)
        setHoldPct(pct); setArcPct(pct)
        if (el >= 1000) confirmLetter()
        else setFeedback({ type: 'hold', msg: `Hold! ${((1000-el)/1000).toFixed(1)}s…` })
      }
    } else {
      holdStart.current = null; setHoldPct(0); setArcPct(0)
      if (pred && pred.l !== target) setFeedback({ type: 'wrong', msg: `Seeing "${pred.l}" — need "${target}"` })
      else setFeedback({ type: 'idle', msg: `Sign "${target}"` })
    }
  }

  useEffect(() => {
    if (!cursor) { setGridHoveredIdx(-1); return }
    const px = cursor.x * window.innerWidth
    const py = cursor.y * window.innerHeight
    let found = -1
    gridCellRefs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) found = i
    })
    setGridHoveredIdx(found)
  }, [cursor])

  useEffect(() => {
    if (isPinching && gridHoveredIdx >= 0) {
      const now = Date.now()
      if (!gridHoldStart.current) gridHoldStart.current = now
      const el = now - gridHoldStart.current
      const pct = Math.min(100, (el / GRID_HOLD_MS) * 100)
      setGridHoldPct(pct)
      if (el >= GRID_HOLD_MS) {
        setCurrentIdx(gridHoveredIdx)
        holdStart.current = null
        votes.current = []
        setHoldPct(0)
        setArcPct(0)
        gridHoldStart.current = null
        setGridHoldPct(0)
      }
    } else {
      gridHoldStart.current = null
      setGridHoldPct(0)
    }
    prevPinchAlpha.current = isPinching
  }, [isPinching, gridHoveredIdx, cursor])

  function drawSkeleton(results) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { offsetWidth: W, offsetHeight: H } = canvas.parentElement
    canvas.width = W; canvas.height = H
    ctx.clearRect(0, 0, W, H)
    if (!results.multiHandLandmarks?.length) return
    const raw = results.multiHandLandmarks[0]
    const pts = raw.map(p => ({ x: (1-p.x)*W, y: p.y*H }))

    // Color per finger section — bright, distinct colours
    const C = {
      thumb:  '#ff3b3b',               // red
      index:  '#ffe600',               // yellow
      middle: '#00ff55',               // green
      ring:   '#00b4ff',               // cyan-blue
      pinky:  '#ff00cc',               // magenta
      palm:   'rgba(255,255,255,0.5)', // palm crossbars
    }
    // landmark index → finger color
    const jointColor = i => {
      if (i === 0)               return '#ffffff'  // wrist: white
      if (i >= 1  && i <= 4)    return C.thumb
      if (i >= 5  && i <= 8)    return C.index
      if (i >= 9  && i <= 12)   return C.middle
      if (i >= 13 && i <= 16)   return C.ring
      return C.pinky
    }

    const SEGS = [
      { conn: [[0,1],[1,2],[2,3],[3,4]],                       color: C.thumb  },
      { conn: [[0,5],[5,6],[6,7],[7,8]],                       color: C.index  },
      { conn: [[0,9],[9,10],[10,11],[11,12]],                  color: C.middle },
      { conn: [[0,13],[13,14],[14,15],[15,16]],                color: C.ring   },
      { conn: [[0,17],[17,18],[18,19],[19,20]],                color: C.pinky  },
      { conn: [[5,9],[9,13],[13,17]],                          color: C.palm   },
    ]

    ctx.lineWidth = 3; ctx.lineCap = 'round'
    SEGS.forEach(({ conn, color }) => {
      ctx.strokeStyle = color
      conn.forEach(([a, b]) => {
        ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke()
      })
    })

    pts.forEach((p, i) => {
      const isTip = [4,8,12,16,20].includes(i)
      const col = jointColor(i)
      ctx.beginPath(); ctx.arc(p.x, p.y, isTip ? 6 : i === 0 ? 5 : 4, 0, Math.PI*2)
      ctx.fillStyle = col
      ctx.shadowColor = col; ctx.shadowBlur = isTip ? 12 : 5
      ctx.fill(); ctx.shadowBlur = 0
    })
  }

  function confirmLetter() {
    const cidx = currentIdxRef.current
    const target = ALPHABET[cidx]
    holdStart.current = null; votes.current = []
    setHoldPct(0); setArcPct(0)
    setDone(prev => new Set([...prev, target]))
    setFeedback({ type: 'ok', msg: `✓ "${target}" confirmed!` })
    setTimeout(() => {
      if (cidx < 25) { setCurrentIdx(cidx + 1); setFeedback({ type: 'idle', msg: `Sign "${ALPHABET[cidx + 1]}"` }) }
    }, 600)
  }

  // Pure geometric ASL classifier — strict candidate-based results, returns null when ambiguous
  function classifyASL(lm) {
    const d = (a, b) => Math.sqrt((lm[a].x - lm[b].x) ** 2 + (lm[a].y - lm[b].y) ** 2)
    const sz = Math.max(d(0, 9), 0.1)

    const extUp = (tip, pip, mcp) => lm[tip].y < lm[pip].y - 0.02 && lm[pip].y < lm[mcp].y - 0.015
    const extDown = (tip, pip, mcp) => lm[tip].y > lm[pip].y + 0.02 && lm[pip].y > lm[mcp].y + 0.015
    const curl = (tip, mcp) => lm[tip].y > lm[mcp].y - 0.025
    const tight = (tip, pip) => lm[tip].y > lm[pip].y - 0.01
    const hook = (tip, pip, mcp) => lm[tip].y > lm[pip].y - 0.01 && !curl(tip, mcp)

    const idx = extUp(8,6,5), mid = extUp(12,10,9), rng = extUp(16,14,13), pnk = extUp(20,18,17)
    const idxDown = extDown(8,6,5), midDown = extDown(12,10,9)
    const iC = curl(8,5), mC = curl(12,9), rC = curl(16,13), pC = curl(20,17)

    // thumb: is it extended sideways away from the palm?
    const pf    = lm[5].x < lm[17].x  // palm facing camera
    const thbOut = pf ? lm[4].x < lm[3].x - 0.025 : lm[4].x > lm[3].x + 0.025
    const idxTipToPip = d(8,6)
    const midTipToPip = d(12,10)
    const allTight = tight(8,6) && tight(12,10) && tight(16,14) && tight(20,18)
    const thumbBetweenIM = (lm[4].x - lm[8].x) * (lm[4].x - lm[12].x) <= 0
    const thumbNearIndex = d(4,6) < sz * 0.36
    const thumbNearMiddle = d(4,10) < sz * 0.36
    const thumbNearOneOrBoth = thumbNearIndex || thumbNearMiddle
    const thumbNearLineIM = (() => {
      const x1 = lm[8].x, y1 = lm[8].y
      const x2 = lm[12].x, y2 = lm[12].y
      const x0 = lm[4].x, y0 = lm[4].y
      const num = Math.abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1)
      const den = Math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2)
      return den > 0 ? num / den < sz * 0.22 : false
    })()
    const thumbBetweenOrNearBoth = thumbBetweenIM || thumbNearOneOrBoth || thumbNearLineIM
    const thumbAcrossFront = !thbOut && !thumbBetweenIM && d(4,10) < sz * 0.40
    const thumbSideFallback = !thumbBetweenIM && d(4,5) > sz * 0.32 && d(4,8) > sz * 0.30
    const idxDeltaX = lm[8].x - lm[6].x
    const idxDeltaY = lm[8].y - lm[6].y
    const idxDownAngle = idxDeltaY > sz * 0.005 && Math.abs(idxDeltaY) > Math.abs(idxDeltaX) * 0.25
    const idxMostlyDown = idxDown || idxDownAngle
    const midDeltaX = lm[12].x - lm[10].x
    const midDeltaY = lm[12].y - lm[10].y
    const midDownAngle = midDeltaY > sz * 0.005 && Math.abs(midDeltaY) > Math.abs(midDeltaX) * 0.25
    const midMostlyDown = midDown || midDownAngle
    const thumbBetweenNormalized = thumbBetweenIM || (thumbNearIndex && thumbNearMiddle) || thumbNearLineIM
    const Pthumb = thumbBetweenNormalized || thumbNearLineIM
    const thumbCrossesFist = !thbOut && d(4,10) < sz * 0.4

    const candidates = []
    const add = l => { if (!candidates.includes(l)) candidates.push(l) }
    const done = l => ({ l, candidates: candidates.length ? candidates : [l] })

    // ── P / Q: downward-pointing hand (wrist bent forward) ─────────────
    if (!allTight && !thbOut && idxMostlyDown && midMostlyDown && !mid && rC && pC && thumbBetweenNormalized && d(8,12) > sz * 0.14) return done('P')
    if (!allTight && !thbOut && idxMostlyDown && mC && rC && pC && !thumbCrossesFist && !Pthumb) return done('Q')

    // ── Fingers all bent at least partway: could be a true tight fist
    // (A/S/T/M/N) or a softer curl (C/E). The "tight" test (tip past the
    // pip, not just past the mcp) tells the two families apart.
    if (iC && mC && rC && pC) {
      const allTight2 = tight(8,6) && tight(12,10) && tight(16,14) && tight(20,18)

      if (allTight2) {
        const thumbBetweenIM2 = (lm[4].x - lm[8].x) * (lm[4].x - lm[12].x) <= 0
        const thumbNearIndex2 = d(4,6) < sz * 0.34
        const thumbAshape2 = !thumbBetweenIM2 && d(4,8) > sz * 0.24

        if (thumbAshape2) add('A')
        if (thbOut && d(4,5) > sz * 0.28 && !thumbBetweenIM2) return done('A')
        if (!thbOut) {
          if (thumbBetweenIM2 && thumbNearIndex2) add('T')
          if (thumbAcrossFront && !thumbBetweenIM2) add('S')
          add('M')
          add('N')

          if (thumbBetweenIM2 && thumbNearIndex2 && d(4,12) < sz * 0.28 && lm[4].y < lm[6].y + sz * 0.04) return done('T')
          const dMid = d(4,10), dRng = d(4,14)
          if (dRng < sz * 0.36 && dRng <= dMid) return done('M')
          if (dMid < sz * 0.40) return done('N')
          if (thumbAcrossFront) return done('S')

          return done(candidates[0])
        }
      }

      if (thumbSideFallback) {
        add('A')
        return done('C')
      }
      if (!thbOut && d(4,8) < sz * 0.45) return done('E')
      return candidates.length ? done(candidates[0]) : null
    }

    // ── E (fallback): all 4 fingers hooked (bent at pip, not a tight fist) ──
    if (hook(8,6,5) && hook(12,10,9) && hook(16,14,13) && hook(20,18,17) && !thbOut) return done('E')

    // ── B: all 4 fingers straight up, thumb tucked ─────────────────────
    if (idx && mid && rng && pnk && !thbOut) return done('B')

    // ── W: index + middle + ring up ────────────────────────────────────
    if (idx && mid && rng && !pnk) return done('W')

    // ── F: middle/ring/pinky up, index+thumb pinch ─────────────────────
    if (!idx && mid && rng && pnk && d(4,8) < sz*0.30) return done('F')

    // ── 2-finger group: index + middle up ──────────────────────────────
    if (idx && mid && !rng && !pnk) {
      const horz = Math.abs(lm[8].x-lm[5].x) > Math.abs(lm[8].y-lm[5].y) * 1.3
      if (horz) return done('H')
      // K: thumb extended, sitting between the index & middle fingers
      const thumbBetween = (lm[4].x - lm[6].x) * (lm[4].x - lm[10].x) <= 0
      const thumbExtended = d(4,2) > sz * 0.32
      if (thumbBetween && thumbExtended) return done('K')
      const sp = d(8,12)
      return done(sp < sz*0.12 ? 'R' : sp > sz*0.27 ? 'V' : 'U')
    }

    // ── Index-only group ────────────────────────────────────────────────
    if (idx && !mid && !rng && !pnk) {
      // P: index down-ish, thumb strictly between index and middle, ring+pinky curled
      if (thumbBetweenIM && d(8,12) > sz * 0.14 && rC && pC && lm[12].y > lm[8].y - sz * 0.02) return done('P')
      // L: index up + thumb out = L shape
      if (thbOut && d(4,8) > sz * 0.30 && lm[8].y < lm[6].y - sz * 0.01 && !thumbBetweenIM && Math.abs(idxDeltaY) < Math.abs(idxDeltaX) * 0.8) return done('L')
      const horz = Math.abs(lm[8].x-lm[5].x) > Math.abs(lm[8].y-lm[5].y) * 1.3
      if (horz) return done('G')
      // D: index up, others must be clearly curled
      if (mC && rC && pC && !thumbBetweenNormalized) return done('D')
      return candidates.length ? done(candidates[0]) : null
    }

    // ── Pinky-only ───────────────────────────────────────────────────────
    if (!idx && !mid && !rng && pnk) {
      return done(thbOut ? 'Y' : 'I')
    }

    // ── O: all tips meet in a rounded circle ────────────────────────────
    if (!idx && !mid && !rng && !pnk && d(4,8) < sz * 0.38 && d(4,12) < sz * 0.44 && d(8,12) < sz * 0.32)
      return done('O')

    // ── C (fallback): fingers not extended, thumb held away forming an open curve ─
    if (!idx && !mid && !rng && !pnk && thbOut && !thumbBetweenIM && d(4,8) > sz * 0.25 && d(4,8) < sz * 0.65 && d(4,12) < sz * 0.60)
      return done('C')

    // ── X: index hooked at pip, all others curled ───────────────────────
    if (!idx && hook(8,6,5) && !hook(12,10,9) && mC && rC && pC)
      return done('X')

    return candidates.length ? done(candidates[0]) : null
  }

  const circumference = 125.7
  const arcOffset = circumference * (1 - arcPct / 100)
  const tutSteps = STEPS[current]

  return (
    <div className="alpha-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg"/>

      <div className="alpha-topbar">
        <NavBar cursor={cursor} isPinching={isPinching} />
        <div className="alpha-progress-wrap">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.max(2, progress)}%` }}>
              {progress >= 18 && <span>{progress}% complete</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="alpha-target-row">
        <span className="alpha-target-label">Sign this letter:</span>
        <span className="alpha-target-letter">{current}</span>
      </div>

      <div className="alpha-main">
        <div className="alpha-cam-panel">
          <video ref={videoRef} autoPlay playsInline muted className="alpha-video"/>
          <canvas ref={canvasRef} className="alpha-skeleton"/>
          {cameras.length > 1 && (
            <select
              className="cam-select"
              value={selectedCamera}
              onChange={e => switchCamera(e.target.value)}
            >
              {cameras.map((c, i) => (
                <option key={c.deviceId} value={c.deviceId}>{c.label || `Camera ${i + 1}`}</option>
              ))}
            </select>
          )}
          <svg className="alpha-arc" viewBox="0 0 52 52" style={{ opacity: holdPct > 0 ? 1 : 0 }}>
            <circle cx="26" cy="26" r="20" fill="none" stroke="rgba(255,132,0,0.2)" strokeWidth="4"/>
            <circle cx="26" cy="26" r="20" fill="none" stroke="#ff8400" strokeWidth="4"
              strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={arcOffset}
              transform="rotate(-90 26 26)"/>
          </svg>
          {!cameraReady && (
            <div className="alpha-loading">
              <div className="alpha-spinner"/>
              <p>{loadMsg}</p>
            </div>
          )}
        </div>

        <div className="alpha-right">
          <div className="alpha-tut-card">
            <div className="alpha-tut-hint-pill">
              <span className="alpha-tut-label">Currently detecting:</span>
              <span className="alpha-tut-detected">{detecting}</span>
            </div>
            <div className="alpha-tut-body">
              <div className="alpha-tut-ref">
                <img src={`/alphabet/gif/${current}.gif`} alt={`Sign ${current}`} key={current} />
                <span className="alpha-ref-label">Reference</span>
              </div>
              <div className="alpha-tut-steps">
                <p className="alpha-tut-step"><strong>How to sign {current}:</strong></p>
                {tutSteps ? (
                  <ol className="alpha-tut-list">
                    {tutSteps.map((step, i) => (
                      <li key={i} className="alpha-tut-step">{step}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="alpha-tut-step">{HINTS[current]}</p>
                )}
              </div>
            </div>
          </div>

          <div className={`alpha-feedback alpha-feedback--${feedback.type}`}>
            {feedback.msg}
          </div>
          <div className="alpha-holdbar">
            <div className="alpha-holdbar-fill" style={{ width: `${holdPct}%` }}/>
          </div>

          <div className="alpha-grid">
            {ALPHABET.map((l, i) => (
              <div
                key={l}
                ref={el => gridCellRefs.current[i] = el}
                className={`alpha-cell${l === current ? ' alpha-cell--curr' : ''}${done.has(l) ? ' alpha-cell--done' : ''}${gridHoveredIdx === i && l !== current ? ' alpha-cell--nav-hover' : ''}`}
              >
                {l}
                {gridHoveredIdx === i && l !== current && isPinching && (
                  <div className="alpha-cell-holdring" style={{ '--pct': `${gridHoldPct}%` }} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
