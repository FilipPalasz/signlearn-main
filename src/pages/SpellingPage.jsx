import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import NavBar from '../components/NavBar'
import HandCursor from '../components/HandCursor'
import { getCameraStream, initHandsWithRetry, loadMediaPipeAssets } from '../utils/camera'
import './SpellingPage.css'

const WORDS = {
  animals:  ['CAT', 'DOG', 'BIRD', 'FISH', 'BEAR', 'FROG', 'LION', 'DUCK', 'COW', 'PIG'],
  greeting: ['HI', 'GOOD', 'BYE', 'HELLO'],
  plants:   ['ROSE', 'TREE', 'LEAF', 'FERN', 'VINE'],
  food:     ['RICE', 'BREAD', 'EGG', 'CORN', 'BEAN'],
  school:   ['BOOK', 'DESK', 'PEN', 'READ', 'LEARN'],
  drinks:   ['MILK', 'TEA', 'WATER'],
  travel:   ['ROAD', 'TRIP', 'BUS', 'CAR', 'MAP'],
}

const EMOJI = {
  FISH: '🐟', BIRD: '🐦', FROG: '🐸', CAT: '🐱', DOG: '🐶',
  BEAR: '🐻', LION: '🦁', DUCK: '🦆', COW: '🐮', PIG: '🐷',
  ROSE: '🌹', TREE: '🌳', LEAF: '🍃', FERN: '🌿', VINE: '🌱',
  RICE: '🍚', BREAD: '🍞', EGG: '🥚', CORN: '🌽', BEAN: '🫘',
  MILK: '🥛', TEA: '🍵', WATER: '💧',
  BOOK: '📚', DESK: '🪑', PEN: '✏️', READ: '📖', LEARN: '🧠',
  ROAD: '🛣️', TRIP: '✈️', BUS: '🚌', CAR: '🚗', MAP: '🗺️',
  HI: '👋', GOOD: '👍', BYE: '✌️', HELLO: '🤝',
}

const FIGMA_WORDS = {
  FISH: {
    charImg:  'https://www.figma.com/api/mcp/asset/7bd59ae0-1af1-43da-982e-31a35672f2ca',
    confetti: 'https://www.figma.com/api/mcp/asset/35076f91-d7d6-4c36-b071-06c82494a177',
    letters: [
      'https://www.figma.com/api/mcp/asset/870e05aa-7eb1-4573-9882-1ab2965f0302',
      'https://www.figma.com/api/mcp/asset/5c8c7457-e433-465b-8aa0-957e7e7f6fb0',
      'https://www.figma.com/api/mcp/asset/da22d0b3-25bd-42a4-9950-070ede7921ed',
      'https://www.figma.com/api/mcp/asset/9c8f9f36-4f79-49b3-ad38-ce80c9e391df',
    ],
  },
  BIRD: {
    charImg:  'https://www.figma.com/api/mcp/asset/bd14c210-d3e0-480d-ab0f-647f26099639',
    confetti: 'https://www.figma.com/api/mcp/asset/e83a4582-7aad-495e-99aa-3db9b0dc6868',
    wordImg:  'https://www.figma.com/api/mcp/asset/3c6828a5-f880-4b0d-97e5-137ed949a5f7',
    wings: true,
  },
  FROG: {
    charImg:  'https://www.figma.com/api/mcp/asset/461ddc61-bf30-4b4e-bc8d-2310a1de7c8e',
    confetti: 'https://www.figma.com/api/mcp/asset/c75b06a1-fcae-41c8-b6a0-26b5f7beb3b8',
    letters: [
      'https://www.figma.com/api/mcp/asset/05bad784-3a9c-44d2-8a78-cef7c179592b',
      'https://www.figma.com/api/mcp/asset/acae25ca-e023-4987-9c8f-3fe80b8a3a18',
      'https://www.figma.com/api/mcp/asset/f26217fa-f577-48eb-a969-7b3743a603f2',
      'https://www.figma.com/api/mcp/asset/20917d65-b845-4ee2-ba2e-bb867e70b0d7',
    ],
  },
}

const DEFAULT_CONFETTI = 'https://www.figma.com/api/mcp/asset/35076f91-d7d6-4c36-b071-06c82494a177'

const HINTS = {
  A:'Fist, thumb beside', B:'4 fingers up, thumb in', C:'Curved C shape',
  D:'Index up, others curl to thumb', E:'Fingers hooked, tips toward thumb', F:'Index+thumb circle, 3 fingers up',
  G:'Index points sideways', H:'Index+middle point sideways', I:'Pinky only up',
  K:'Index+middle up, thumb between', L:'L shape', M:'3 fingers over thumb',
  N:'2 fingers over thumb', O:'All tips form O', P:'Like K, pointing down',
  Q:'Like G, pointing down', R:'Index+middle crossed', S:'Fist, thumb over fingers',
  T:'Thumb between index+middle', U:'2 fingers together', V:'2 fingers spread apart',
  W:'3 fingers spread', X:'Index hooked', Y:'Thumb+pinky out',
}

export default function SpellingPage() {
  const navigate = useNavigate()
  const { cat } = useParams()

  const words = WORDS[cat] || WORDS.animals
  const [wordIdx, setWordIdx] = useState(0)
  const [letterIdx, setLetterIdx] = useState(0)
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
  const [celebration, setCelebration] = useState(null)
  const [categoryDone, setCategoryDone] = useState(false)
  const [catHover, setCatHover] = useState(null)

  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const handsRef = useRef(null)
  const cameraRef = useRef(null)
  const holdStart = useRef(null)
  const votes = useRef([])
  const pinchingRef = useRef(false)
  const letterIdxRef = useRef(0)
  const wordIdxRef = useRef(0)
  const celebTimerRef = useRef(null)
  const celebRedoRef = useRef(null)
  const celebNextRef = useRef(null)
  const prevPinchMain = useRef(false)
  const prevPinchCeleb = useRef(false)
  const prevPinchCat = useRef(false)
  const catBackRef = useRef(null)
  const catHomeRef = useRef(null)
  const [celebHover, setCelebHover] = useState(null)

  const currentWord = words[wordIdx] || words[0]
  const currentLetter = currentWord[letterIdx]
  const progress = Math.round((done.size / words.length) * 100)

  useEffect(() => { startCamera(); return () => { stopCamera(); clearTimeout(celebTimerRef.current) } }, [])
  useEffect(() => { letterIdxRef.current = letterIdx }, [letterIdx])
  useEffect(() => { wordIdxRef.current = wordIdx }, [wordIdx])

  // Pinch navigation for celebration overlay buttons
  useEffect(() => {
    if (!celebration) { prevPinchCeleb.current = false; return }
    if (cursor) {
      const px = cursor.x * window.innerWidth
      const py = cursor.y * window.innerHeight
      const over = (el) => {
        if (!el) return false
        const r = el.getBoundingClientRect()
        return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom
      }
      if (over(celebRedoRef.current)) setCelebHover('redo')
      else if (over(celebNextRef.current)) setCelebHover('next')
      else setCelebHover(null)
    } else {
      setCelebHover(null)
    }
    if (isPinching && !prevPinchCeleb.current) {
      const px = cursor ? cursor.x * window.innerWidth : -1
      const py = cursor ? cursor.y * window.innerHeight : -1
      const over = (el) => {
        if (!el) return false
        const r = el.getBoundingClientRect()
        return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom
      }
      if (over(celebRedoRef.current)) redoWord()
      else if (over(celebNextRef.current)) nextWordNow()
    }
    prevPinchCeleb.current = isPinching
  }, [isPinching, cursor, celebration])

  // Pinch navigation for category-complete overlay
  useEffect(() => {
    if (!categoryDone) { prevPinchCat.current = false; return }
    if (cursor) {
      const px = cursor.x * window.innerWidth
      const py = cursor.y * window.innerHeight
      const over = (el) => {
        if (!el) return false
        const r = el.getBoundingClientRect()
        return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom
      }
      if (over(catBackRef.current)) setCatHover('back')
      else if (over(catHomeRef.current)) setCatHover('home')
      else setCatHover(null)
      if (isPinching && !prevPinchCat.current) {
        if (over(catBackRef.current)) navigate('/spelling')
        else if (over(catHomeRef.current)) navigate('/')
      }
    } else {
      setCatHover(null)
    }
    prevPinchCat.current = isPinching
  }, [isPinching, cursor, categoryDone])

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
        hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.75, minTrackingConfidence: 0.7 })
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
    if (nowPinching !== pinchingRef.current) { pinchingRef.current = nowPinching; setIsPinching(nowPinching) }

    const w = words[wordIdxRef.current] || words[0]
    const target = w[letterIdxRef.current]
    const pred = classifyASL(lm)

    votes.current.push(pred?.candidates?.includes(target) ? 1 : 0)
    if (votes.current.length > 10) votes.current.shift()
    const conf = votes.current.length >= 4
      ? votes.current.reduce((a, b) => a + b, 0) / votes.current.length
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
        else setFeedback({ type: 'hold', msg: `Hold! ${((1000 - el) / 1000).toFixed(1)}s…` })
      }
    } else {
      holdStart.current = null; setHoldPct(0); setArcPct(0)
      if (pred && pred.l !== target) setFeedback({ type: 'wrong', msg: `Seeing "${pred.l}" — need "${target}"` })
      else setFeedback({ type: 'idle', msg: `Sign "${target}"` })
    }
  }

  function confirmLetter() {
    const w = words[wordIdxRef.current] || words[0]
    const li = letterIdxRef.current
    holdStart.current = null; votes.current = []
    setHoldPct(0); setArcPct(0)

    if (li < w.length - 1) {
      setFeedback({ type: 'ok', msg: `✓ "${w[li]}" — next: "${w[li + 1]}"` })
      setLetterIdx(li + 1)
    } else {
      setFeedback({ type: 'ok', msg: `Word "${w}" complete!` })
      setDone(prev => new Set([...prev, w]))
      setCelebration({ word: w, emoji: EMOJI[w] || '⭐' })
      celebTimerRef.current = setTimeout(advanceAfterCelebration, 5000)
    }
  }

  function advanceAfterCelebration() {
    setCelebration(null)
    const nextWi = wordIdxRef.current + 1
    if (nextWi < words.length) {
      setWordIdx(nextWi); setLetterIdx(0)
      setFeedback({ type: 'idle', msg: `Sign "${words[nextWi][0]}"` })
    } else {
      setCategoryDone(true)
    }
  }

  function redoWord() {
    clearTimeout(celebTimerRef.current)
    setCelebration(null)
    setLetterIdx(0)
    holdStart.current = null; votes.current = []
    setHoldPct(0); setArcPct(0)
    setFeedback({ type: 'idle', msg: `Sign "${words[wordIdxRef.current][0]}"` })
  }

  function nextWordNow() {
    clearTimeout(celebTimerRef.current)
    advanceAfterCelebration()
  }

  function drawSkeleton(results) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { offsetWidth: W, offsetHeight: H } = canvas.parentElement
    canvas.width = W; canvas.height = H
    ctx.clearRect(0, 0, W, H)
    if (!results.multiHandLandmarks?.length) return
    const raw = results.multiHandLandmarks[0]
    const pts = raw.map(p => ({ x: (1 - p.x) * W, y: p.y * H }))

    const C = {
      thumb:  '#ff3b3b',
      index:  '#ffe600',
      middle: '#00ff55',
      ring:   '#00b4ff',
      pinky:  '#ff00cc',
      palm:   'rgba(255,255,255,0.5)',
    }
    const jointColor = i => {
      if (i === 0)             return '#ffffff'
      if (i >= 1  && i <= 4)  return C.thumb
      if (i >= 5  && i <= 8)  return C.index
      if (i >= 9  && i <= 12) return C.middle
      if (i >= 13 && i <= 16) return C.ring
      return C.pinky
    }
    const SEGS = [
      { conn: [[0,1],[1,2],[2,3],[3,4]],        color: C.thumb  },
      { conn: [[0,5],[5,6],[6,7],[7,8]],        color: C.index  },
      { conn: [[0,9],[9,10],[10,11],[11,12]],   color: C.middle },
      { conn: [[0,13],[13,14],[14,15],[15,16]], color: C.ring   },
      { conn: [[0,17],[17,18],[18,19],[19,20]], color: C.pinky  },
      { conn: [[5,9],[9,13],[13,17]],           color: C.palm   },
    ]
    ctx.lineWidth = 3; ctx.lineCap = 'round'
    SEGS.forEach(({ conn, color }) => {
      ctx.strokeStyle = color
      conn.forEach(([a, b]) => {
        ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke()
      })
    })
    pts.forEach((p, i) => {
      const isTip = [4, 8, 12, 16, 20].includes(i)
      const col = jointColor(i)
      ctx.beginPath(); ctx.arc(p.x, p.y, isTip ? 6 : i === 0 ? 5 : 4, 0, Math.PI * 2)
      ctx.fillStyle = col
      ctx.shadowColor = col; ctx.shadowBlur = isTip ? 12 : 5
      ctx.fill(); ctx.shadowBlur = 0
    })
  }

  function classifyASL(lm) {
    const d = (a, b) => Math.sqrt((lm[a].x - lm[b].x) ** 2 + (lm[a].y - lm[b].y) ** 2)
    const sz = Math.max(d(0, 9), 0.1)
    const extUp  = (tip, pip, mcp) => lm[tip].y < lm[pip].y - 0.02  && lm[pip].y < lm[mcp].y - 0.015
    const extDown = (tip, pip, mcp) => lm[tip].y > lm[pip].y + 0.02 && lm[pip].y > lm[mcp].y + 0.015
    const curl = (tip, mcp)      => lm[tip].y > lm[mcp].y - 0.025
    const tight = (tip, pip)     => lm[tip].y > lm[pip].y - 0.01
    const hook = (tip, pip, mcp) => lm[tip].y > lm[pip].y - 0.01 && !curl(tip, mcp)
    const idx = extUp(8,6,5), mid = extUp(12,10,9), rng = extUp(16,14,13), pnk = extUp(20,18,17)
    const idxDown = extDown(8,6,5), midDown = extDown(12,10,9)
    const iC = curl(8,5), mC = curl(12,9), rC = curl(16,13), pC = curl(20,17)
    const pf = lm[5].x < lm[17].x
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
    if (!allTight && !thbOut && idxMostlyDown && midMostlyDown && !mid && rC && pC && thumbBetweenNormalized && d(8,12) > sz * 0.14) return done('P')
    if (!allTight && !thbOut && idxMostlyDown && mC && rC && pC && !thumbCrossesFist && !Pthumb) return done('Q')
    if (iC && mC && rC && pC) {
      const allTight = tight(8,6) && tight(12,10) && tight(16,14) && tight(20,18)
      if (allTight) {
        const thumbBetweenIM = (lm[4].x - lm[8].x) * (lm[4].x - lm[12].x) <= 0
        const thumbNearIndex = d(4,6) < sz * 0.34
        const thumbAshape2 = !thumbBetweenIM && d(4,8) < sz * 0.28 && d(4,5) > sz * 0.24
        if (thumbAshape2) add('A')
        if (thbOut && d(4,5) > sz * 0.28 && !thumbBetweenIM) return done('A')
        if (!thbOut) {
          if (thumbBetweenIM && thumbNearIndex) add('T')
          if (thumbAcrossFront && !thumbBetweenIM) add('S')
          add('M')
          add('N')

          if (thumbBetweenIM && thumbNearIndex && d(4,12) < sz * 0.28 && lm[4].y < lm[6].y + sz * 0.04) return done('T')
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
    if (hook(8,6,5) && hook(12,10,9) && hook(16,14,13) && hook(20,18,17) && !thbOut) return done('E')
    if (idx && mid && rng && pnk && !thbOut) return done('B')
    if (idx && mid && rng && !pnk) return done('W')
    if (!idx && mid && rng && pnk && d(4,8) < sz*0.30) return done('F')
    if (idx && mid && !rng && !pnk) {
      const horz = Math.abs(lm[8].x - lm[5].x) > Math.abs(lm[8].y - lm[5].y) * 1.3
      if (horz) return done('H')
      const thumbBetween = (lm[4].x - lm[6].x) * (lm[4].x - lm[10].x) <= 0
      const thumbExtended = d(4,2) > sz * 0.32
      if (thumbBetween && thumbExtended) return done('K')
      const sp = d(8,12)
      return done(sp < sz*0.12 ? 'R' : sp > sz*0.27 ? 'V' : 'U')
    }
    if (idx && !mid && !rng && !pnk) {
      if (thumbBetweenIM && d(8,12) > sz * 0.14 && rC && pC && lm[12].y > lm[8].y - sz * 0.02) return done('P')
      if (thbOut && d(4,8) > sz * 0.26 && lm[8].y < lm[6].y - sz * 0.01 && !thumbBetweenIM && Math.abs(idxDeltaY) < Math.abs(idxDeltaX) * 1.0) return done('L')
      const horz = Math.abs(lm[8].x - lm[5].x) > Math.abs(lm[8].y - lm[5].y) * 1.3
      if (horz) return done('G')
      if (mC && rC && pC && !thumbBetweenNormalized) return done('D')
      return candidates.length ? done(candidates[0]) : null
    }
    if (!idx && !mid && !rng && pnk) return done(thbOut ? 'Y' : 'I')
    if (!idx && !mid && !rng && !pnk && d(4,8) < sz * 0.38 && d(4,12) < sz * 0.44 && d(8,12) < sz * 0.32) return done('O')
    if (!idx && !mid && !rng && !pnk && thbOut && !thumbBetweenIM && d(4,8) > sz * 0.25 && d(4,8) < sz * 0.65 && d(4,12) < sz * 0.60) return done('C')
    if (!idx && hook(8,6,5) && !hook(12,10,9) && mC && rC && pC) return done('X')
    return candidates.length ? done(candidates[0]) : null
  }

  const circumference = 125.7
  const arcOffset = circumference * (1 - arcPct / 100)

  return (
    <div className="spell-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg" />

      <div className="spell-topbar">
        <NavBar cursor={cursor} isPinching={isPinching} />
        <div className="spell-progress-wrap">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.max(2, progress)}%` }}>
              {progress >= 18 && <span>{progress}% complete</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="spell-word-row">
        {currentWord.split('').map((letter, i) => (
          <div
            key={i}
            className={`spell-letter-box${i === letterIdx ? ' spell-letter-box--curr' : ''}${i < letterIdx || done.has(currentWord) ? ' spell-letter-box--done' : ''}`}
          >
            {letter}
          </div>
        ))}
      </div>

      <div className="spell-main">
        <div className="spell-cam-panel">
          <video ref={videoRef} autoPlay playsInline muted className="spell-video" />
          <canvas ref={canvasRef} className="spell-skeleton" />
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
          <svg className="spell-arc" viewBox="0 0 52 52" style={{ opacity: holdPct > 0 ? 1 : 0 }}>
            <circle cx="26" cy="26" r="20" fill="none" stroke="rgba(255,132,0,0.2)" strokeWidth="4" />
            <circle cx="26" cy="26" r="20" fill="none" stroke="#ff8400" strokeWidth="4"
              strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={arcOffset}
              transform="rotate(-90 26 26)" />
          </svg>
          {!cameraReady && (
            <div className="spell-loading">
              <div className="spell-spinner" />
              <p>{loadMsg}</p>
            </div>
          )}
        </div>

        <div className="spell-right">
          <div className="spell-tut-card">
            <div className="spell-tut-pill">
              <span className="spell-tut-label">Detecting:</span>
              <span className="spell-tut-detected">{detecting}</span>
              <span className="spell-tut-label" style={{ marginLeft: 12 }}>Target:</span>
              <span className="spell-tut-detected">{currentLetter}</span>
            </div>
            <div className="spell-tut-content">
              <div className="spell-tut-ref">
                <img src={`/alphabet/gif/${currentLetter}.gif`} alt={`Sign ${currentLetter}`} key={currentLetter} />
                <span className="spell-ref-label">Reference</span>
              </div>
              <div className="spell-tut-body">
                <p className="spell-tut-hint"><strong>How to sign {currentLetter}:</strong></p>
                <p className="spell-tut-hint">{HINTS[currentLetter] || '—'}</p>
              </div>
            </div>
          </div>

          <div className={`spell-feedback spell-feedback--${feedback.type}`}>
            {feedback.msg}
          </div>
          <div className="spell-holdbar">
            <div className="spell-holdbar-fill" style={{ width: `${holdPct}%` }} />
          </div>

          <div className="spell-wordlist">
            {words.map((w, i) => (
              <div
                key={w}
                className={`spell-word-chip${i === wordIdx ? ' spell-word-chip--curr' : ''}${done.has(w) ? ' spell-word-chip--done' : ''}`}
              >
                {w}
              </div>
            ))}
          </div>

        </div>
      </div>
      {categoryDone && (
        <div className="catdone-overlay">
          <HandCursor cursor={cursor} isPinching={isPinching} />
          <img src={DEFAULT_CONFETTI} className="catdone-confetti" alt="" />

          <div className="catdone-content">
            <div className="catdone-trophy">🏆</div>
            <div className="catdone-category">{(cat || 'animals').toUpperCase()}</div>
            <div className="catdone-label">Complete!</div>
            <div className="catdone-words">
              {words.map(w => (
                <span key={w} className="catdone-word-chip">{w}</span>
              ))}
            </div>
          </div>

          <div className="catdone-topbar">
            <NavBar cursor={cursor} isPinching={isPinching} />
          </div>

          <div className="catdone-actions">
            <button
              ref={catHomeRef}
              className={`celeb-redo-btn${catHover === 'home' ? ' celeb-btn--hovered' : ''}`}
            >Home 🏠</button>
            <button
              ref={catBackRef}
              className={`celeb-next-btn${catHover === 'back' ? ' celeb-btn--hovered' : ''}`}
            >Back to categories →</button>
          </div>
        </div>
      )}

      {celebration && (() => {
        const fig = FIGMA_WORDS[celebration.word]
        return (
          <div className="celeb-overlay">
            {/* Full-screen character image (FISH / BIRD / FROG) */}
            {fig?.charImg && (
              <img src={fig.charImg} className="celeb-char-img" alt="" />
            )}

            {/* Confetti layer */}
            <img
              src={fig?.confetti || DEFAULT_CONFETTI}
              className="celeb-confetti"
              alt=""
            />

            {/* BIRD: pixel-art word image + wing dashes */}
            {fig?.wings && (
              <div className="celeb-wings">
                <div className="celeb-wing celeb-wing--left" />
                <div className="celeb-wing celeb-wing--right" />
              </div>
            )}
            {fig?.wordImg && (
              <img src={fig.wordImg} className="celeb-word-img" alt={celebration.word} />
            )}

            {/* FISH / FROG: individual styled letter images */}
            {fig?.letters && (
              <div className="celeb-letters">
                {fig.letters.map((src, i) => (
                  <img key={i} src={src} className="celeb-letter" alt="" />
                ))}
              </div>
            )}

            {/* Generic words: emoji + word text */}
            {!fig && (
              <div className="celeb-generic">
                <div className="celeb-emoji-lg">{celebration.emoji}</div>
                <div className="celeb-word-lg">{celebration.word}!</div>
              </div>
            )}

            {/* Top bar */}
            <div className="celeb-topbar">
              <NavBar cursor={cursor} isPinching={isPinching} />
              <button
                ref={celebRedoRef}
                className={`celeb-redo-btn${celebHover === 'redo' ? ' celeb-btn--hovered' : ''}`}
              >Re-do word ↺</button>
            </div>

            {/* Action buttons */}
            <div className="celeb-actions">
              <button
                ref={celebNextRef}
                className={`celeb-next-btn${celebHover === 'next' ? ' celeb-btn--hovered' : ''}`}
              >Next word →</button>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
