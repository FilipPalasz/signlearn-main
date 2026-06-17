// ============================================================
//  S I G N L E A R N  —  FULL CODEBASE REVIEW
// ============================================================
//
//  Sections:
//   1. src/hooks/useHandNav.js
//   2. src/components/HandCursor.jsx
//   3. src/components/HandCursor.css
//   4. src/pages/HomePage.jsx
//   5. src/pages/HomePage.css
//   6. src/pages/SpellingCategory.jsx
//   7. src/pages/SpellingCategory.css
//   8. src/pages/AlphabetPage.jsx
//   9. src/pages/AlphabetPage.css
//  10. src/pages/CustomizeAvatar.jsx
//  11. src/pages/CustomizeAvatar.css
//
// ============================================================


// ============================================================
//  1.  src/hooks/useHandNav.js
// ============================================================

import { useEffect, useRef, useState } from 'react'

export function useHandNav() {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const handsRef = useRef(null)
  const cameraRef = useRef(null)
  const pinchingRef = useRef(false)

  const [cursor, setCursor] = useState(null)
  const [isPinching, setIsPinching] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [loadMsg, setLoadMsg] = useState('Starting camera…')

  useEffect(() => {
    let cancelled = false

    async function start() {
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      } catch {
        setLoadMsg('Camera denied — allow camera and refresh.')
        return
      }
      if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await new Promise(r => { videoRef.current.onloadedmetadata = r })
        await videoRef.current.play()
      }

      if (!window.Hands) { setLoadMsg('Hand model not loaded.'); return }
      setLoadMsg('Loading hand tracking…')

      const hands = new window.Hands({
        locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
      })
      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6
      })
      hands.onResults(results => {
        if (cancelled) return
        if (!results.multiHandLandmarks?.length) {
          setCursor(null)
          if (pinchingRef.current) { pinchingRef.current = false; setIsPinching(false) }
          return
        }
        const lm = results.multiHandLandmarks[0]
        const x = 1 - lm[8].x   // mirrored
        const y = lm[8].y
        setCursor({ x, y })

        const dx = lm[4].x - lm[8].x
        const dy = lm[4].y - lm[8].y
        const pinching = Math.sqrt(dx * dx + dy * dy) < 0.06
        if (pinching !== pinchingRef.current) {
          pinchingRef.current = pinching
          setIsPinching(pinching)
        }
      })

      await hands.initialize()
      if (cancelled) return
      handsRef.current = hands
      setCameraReady(true)

      const cam = new window.Camera(videoRef.current, {
        onFrame: async () => {
          if (handsRef.current) await handsRef.current.send({ image: videoRef.current })
        },
        width: 640,
        height: 480
      })
      cam.start()
      cameraRef.current = cam
    }

    start()

    return () => {
      cancelled = true
      if (cameraRef.current) try { cameraRef.current.stop() } catch {}
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      handsRef.current = null
    }
  }, [])

  return { videoRef, cursor, isPinching, cameraReady, loadMsg }
}


// ============================================================
//  2.  src/components/HandCursor.jsx
// ============================================================

import './HandCursor.css'

export default function HandCursor({ cursor, isPinching }) {
  if (!cursor) return null
  return (
    <div
      className={`hand-cursor${isPinching ? ' hand-cursor--pinch' : ''}`}
      style={{
        left: cursor.x * window.innerWidth,
        top: cursor.y * window.innerHeight,
      }}
    />
  )
}


// ============================================================
//  3.  src/components/HandCursor.css
// ============================================================
/*
.hand-cursor {
  position: fixed;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 3px solid #057c72;
  background: rgba(5, 124, 114, 0.18);
  transform: translate(-50%, -50%);
  pointer-events: none;
  z-index: 9999;
  transition: background 0.1s, border-color 0.1s, transform 0.08s;
}

.hand-cursor--pinch {
  background: rgba(255, 132, 0, 0.45);
  border-color: #ff8400;
  transform: translate(-50%, -50%) scale(0.55);
}
*/


// ============================================================
//  4.  src/pages/HomePage.jsx
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../AppContext'
import { useHandNav } from '../hooks/useHandNav'
import HandCursor from '../components/HandCursor'
import './HomePage.css'

const imgTitleAlphabet      = 'https://www.figma.com/api/mcp/asset/abc1a84e-5ca1-4428-8bf2-dd7471411fdb'
const imgTitleSpelling      = 'https://www.figma.com/api/mcp/asset/83987c68-25d2-4d82-a6d8-195a4637dba3'
const imgTitleWords         = 'https://www.figma.com/api/mcp/asset/d931456a-8111-4ee0-b8ac-dd870223b281'
const imgTitleSentences     = 'https://www.figma.com/api/mcp/asset/43a3011a-96d6-430d-9e32-6ff2a41f1efc'
const imgTitleConversations = 'https://www.figma.com/api/mcp/asset/5a162299-877a-43b5-9e16-87e06d8fe2be'
const imgSettings           = 'https://www.figma.com/api/mcp/asset/4955613b-586f-4a77-8f57-e2909e9daac7'
const imgPinch              = 'https://www.figma.com/api/mcp/asset/a7ec156f-06c3-4269-8e3a-8daa5e7339f5'

const MODULES = [
  { id: 'alphabet',      label: 'Alphabet',       img: imgTitleAlphabet,      route: '/alphabet', unlocked: true  },
  { id: 'spelling',      label: 'Spelling',        img: imgTitleSpelling,      route: '/spelling', unlocked: true  },
  { id: 'words',         label: 'Words',           img: imgTitleWords,         route: '/words',    unlocked: false },
  { id: 'sentences',     label: 'Basic sentences', img: imgTitleSentences,     route: '/sentences',unlocked: false },
  { id: 'conversations', label: 'Conversations',   img: imgTitleConversations, route: '/convo',    unlocked: false },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { avatar } = useApp()
  const { videoRef, cursor, isPinching } = useHandNav()

  const cardRefs = useRef([])
  const [hoveredIdx, setHoveredIdx] = useState(-1)
  const prevPinching = useRef(false)

  useEffect(() => {
    if (!cursor) { setHoveredIdx(-1); return }
    const px = cursor.x * window.innerWidth
    const py = cursor.y * window.innerHeight
    let found = -1
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) found = i
    })
    setHoveredIdx(found)
  }, [cursor])

  useEffect(() => {
    if (isPinching && !prevPinching.current && hoveredIdx >= 0) {
      const m = MODULES[hoveredIdx]
      if (m?.unlocked) navigate(m.route)
    }
    prevPinching.current = isPinching
  }, [isPinching, hoveredIdx, navigate])

  return (
    <div className="home-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg" />

      <div className="home-topbar">
        <button className="btn-dark" onClick={() => navigate('/customize')}>
          Customize Avatar
        </button>
        <button className="nav-btn" title="Settings">
          <img src={imgSettings} alt="Settings" style={{ width: 28, height: 28 }} />
        </button>
      </div>

      <div className="home-greeting">
        <div className="home-avatar-circle">
          {avatar?.image
            ? <img src={avatar.image} alt={avatar.name} className="home-avatar-img" />
            : <div className="home-avatar-placeholder" />
          }
        </div>
        <h1 className="home-name">Hi, Hanna!</h1>
      </div>

      <div className="home-modules">
        {MODULES.map((m, i) => (
          <div
            key={m.id}
            ref={el => cardRefs.current[i] = el}
            className={`module-card${!m.unlocked ? ' module-card--locked' : ''}${hoveredIdx === i ? ' module-card--hand-hover' : ''}`}
            onClick={() => m.unlocked && navigate(m.route)}
          >
            <div className="module-card__img-wrap">
              <img src={m.img} alt={m.label} />
              {!m.unlocked && (
                <div className="module-card__lock">
                  <svg viewBox="0 0 24 24" fill="white" width="64" height="64">
                    <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
                  </svg>
                </div>
              )}
            </div>
            <p className="module-card__label">{m.label}</p>
          </div>
        ))}
      </div>

      <div className="home-hint">
        <div className="home-hint-cam">
          <video ref={videoRef} autoPlay playsInline muted className="home-hint-video" />
        </div>
        <div className="home-hint-info">
          <img src={imgPinch} alt="Pinch" style={{ width: 52, height: 52, transform: 'rotate(90deg)' }} />
          <p>Pinch to<br />select!</p>
        </div>
      </div>
    </div>
  )
}


// ============================================================
//  5.  src/pages/HomePage.css
// ============================================================
/*
.home-page {
  position: relative; z-index: 1;
  width: 100vw; height: 100vh;
  overflow: hidden;
  padding: 24px 40px;
  display: grid;
  grid-template-rows: auto auto 1fr auto;
  grid-template-columns: 1fr;
  gap: 0;
}
.home-topbar {
  position: absolute; top: 24px; right: 40px;
  display: flex; gap: 16px; align-items: center;
  z-index: 2;
}
.home-greeting {
  display: flex; flex-direction: column; align-items: center;
  padding-top: 20px; gap: 8px;
}
.home-avatar-circle {
  width: 160px; height: 160px;
  border-radius: 50%; background: #dfd1e6;
  overflow: hidden; display: flex; align-items: center; justify-content: center;
  box-shadow: 0 0 0 4px var(--darkgreen), 0 0 0 6px #dfd1e6;
}
.home-avatar-img { width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
.home-avatar-placeholder { width: 100%; height: 100%; background: #c5b5d0; }
.home-name {
  font-family: 'Black Han Sans', sans-serif;
  font-size: 2.4rem; font-weight: 400; color: var(--black);
  text-decoration: underline; text-decoration-color: var(--orange);
  text-underline-offset: 4px; text-decoration-thickness: 3px;
}
.home-modules {
  display: flex; align-items: center; justify-content: center;
  gap: 40px; padding: 12px 0;
}
.module-card { display: flex; flex-direction: column; align-items: center; gap: 10px; cursor: pointer; width: 180px; }
.module-card--locked { cursor: not-allowed; }
.module-card__img-wrap {
  width: 180px; height: 180px;
  border-radius: var(--radius-sm); overflow: hidden;
  box-shadow: var(--shadow-md); position: relative; background: var(--green);
}
.module-card__img-wrap img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s; }
.module-card:hover:not(.module-card--locked) .module-card__img-wrap img { transform: scale(1.04); }
.module-card--locked .module-card__img-wrap img { opacity: 0.4; filter: grayscale(30%); }
.module-card__lock {
  position: absolute; inset: 0; background: rgba(20,20,20,0.45);
  display: flex; align-items: center; justify-content: center;
}
.module-card__label { font-size: 1.1rem; font-weight: 600; text-align: center; color: var(--black); }
.home-hint { position: absolute; bottom: 20px; left: 40px; display: flex; align-items: center; gap: 8px; }
.home-hint-cam { width: 220px; height: 120px; border-radius: var(--radius-sm); overflow: hidden; box-shadow: var(--shadow-sm); }
.home-hint-cam img, .home-hint-cam video { width: 100%; height: 100%; object-fit: cover; }
.home-hint-video { transform: scaleX(-1); }
.module-card--hand-hover .module-card__img-wrap { box-shadow: 0 0 0 3px var(--orange), var(--shadow-md); }
.module-card--hand-hover .module-card__img-wrap img { transform: scale(1.04); }
.home-hint-info { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.home-hint-info p { font-size: 0.85rem; font-weight: 200; text-align: center; line-height: 1.4; }
*/


// ============================================================
//  6.  src/pages/SpellingCategory.jsx
// ============================================================

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import CategoryCard from '../components/CategoryCard'
import { useHandNav } from '../hooks/useHandNav'
import HandCursor from '../components/HandCursor'
import './SpellingCategory.css'

const imgPinch = 'https://www.figma.com/api/mcp/asset/f61cd42d-7176-40f0-af32-834025653a0f'

const CATEGORIES = [
  { id: 'greeting', label: 'Greeting', img: 'https://www.figma.com/api/mcp/asset/b4a782a7-d96b-4053-bdad-069f39085c8c', completed: false },
  { id: 'plants',   label: 'Plants',   img: 'https://www.figma.com/api/mcp/asset/ec51f9b5-d746-40cd-85b3-b0161d5c3108', completed: true  },
  { id: 'animals',  label: 'Animals',  img: 'https://www.figma.com/api/mcp/asset/909607ef-583e-4ca9-acd0-65e520b96485', completed: false },
  { id: 'food',     label: 'Food',     img: 'https://www.figma.com/api/mcp/asset/b8edf253-4086-4270-81f9-ec4245287170', completed: false },
  { id: 'school',   label: 'School',   img: 'https://www.figma.com/api/mcp/asset/ecf56066-f486-4111-8c89-100131aa0fa3', completed: true  },
  { id: 'drinks',   label: 'Drinks',   img: 'https://www.figma.com/api/mcp/asset/a63a3af8-4ff8-4003-ab5a-af3c0779139b', completed: false },
  { id: 'travel',   label: 'Travel',   img: 'https://www.figma.com/api/mcp/asset/2c124399-bd1d-4fed-959d-1ccb15bd8475', completed: false },
  { id: 'more',     label: 'More',     img: null,                                                                        completed: false },
]

export default function SpellingCategory() {
  const navigate = useNavigate()
  const { videoRef, cursor, isPinching } = useHandNav()

  const cardRefs = useRef([])
  const [hoveredIdx, setHoveredIdx] = useState(-1)
  const prevPinching = useRef(false)

  useEffect(() => {
    if (!cursor) { setHoveredIdx(-1); return }
    const px = cursor.x * window.innerWidth
    const py = cursor.y * window.innerHeight
    let found = -1
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) found = i
    })
    setHoveredIdx(found)
  }, [cursor])

  useEffect(() => {
    if (isPinching && !prevPinching.current && hoveredIdx >= 0) {
      navigate(`/spelling/${CATEGORIES[hoveredIdx].id}`)
    }
    prevPinching.current = isPinching
  }, [isPinching, hoveredIdx, navigate])

  return (
    <div className="spellcat-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg" />

      <div className="spellcat-nav">
        <NavBar />
      </div>

      <h1 className="spellcat-title">Choose a category</h1>

      <div className="spellcat-grid">
        {CATEGORIES.map((cat, i) => (
          <div
            key={cat.id}
            ref={el => cardRefs.current[i] = el}
            className={`cat-wrapper${hoveredIdx === i ? ' cat-wrapper--hover' : ''}`}
          >
            <CategoryCard
              image={cat.img}
              label={cat.label}
              completed={cat.completed}
              locked={false}
              onClick={() => navigate(`/spelling/${cat.id}`)}
            />
          </div>
        ))}
      </div>

      <div className="spellcat-hint">
        <div className="spellcat-hint-cam">
          <video ref={videoRef} autoPlay playsInline muted className="spellcat-hint-video" />
        </div>
        <div className="spellcat-hint-info">
          <img src={imgPinch} alt="Pinch" style={{ width: 48, height: 48, transform: 'rotate(90deg)' }} />
          <p>Pinch to<br />select!</p>
        </div>
      </div>
    </div>
  )
}


// ============================================================
//  7.  src/pages/SpellingCategory.css
// ============================================================
/*
.spellcat-page { position: relative; z-index: 1; width: 100vw; height: 100vh; overflow: hidden; padding: 24px 40px; }
.spellcat-nav { position: absolute; top: 24px; left: 40px; z-index: 2; }
.spellcat-title {
  font-family: 'Black Han Sans', sans-serif;
  font-size: 2.8rem; font-weight: 400; text-align: center;
  text-decoration: underline; text-decoration-color: var(--orange);
  text-underline-offset: 4px; text-decoration-thickness: 3px;
  margin-top: 80px; margin-bottom: 28px;
}
.spellcat-grid { display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; max-width: 1100px; margin: 0 auto; }
.spellcat-hint { position: absolute; bottom: 20px; left: 40px; display: flex; align-items: center; gap: 8px; }
.spellcat-hint-cam { width: 200px; height: 110px; border-radius: var(--radius-sm); overflow: hidden; box-shadow: var(--shadow-sm); }
.spellcat-hint-cam img, .spellcat-hint-cam video { width: 100%; height: 100%; object-fit: cover; }
.spellcat-hint-video { transform: scaleX(-1); }
.cat-wrapper { display: flex; }
.cat-wrapper--hover .cat-card__img-wrap { box-shadow: 0 0 0 3px #ff8400; }
.spellcat-hint-info { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.spellcat-hint-info p { font-size: 0.82rem; font-weight: 200; text-align: center; line-height: 1.4; }
*/


// ============================================================
//  8.  src/pages/AlphabetPage.jsx
// ============================================================

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import HandCursor from '../components/HandCursor'
import './AlphabetPage.css'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

const HINTS = {
  A:'Fist, thumb beside', B:'4 fingers up, thumb in', C:'Curved C shape',
  D:'Index up, others curl to thumb', E:'Fingers hooked, tips toward thumb', F:'Index+thumb circle, 3 fingers up',
  G:'Index points sideways', H:'Index+middle point sideways', I:'Pinky only up',
  J:'Hold pinky up like I, then trace a J in the air (motion letter)', K:'Index+middle up, thumb between', L:'L shape',
  M:'3 fingers over thumb', N:'2 fingers over thumb', O:'All tips form O',
  P:'Like K, pointing down', Q:'Like G, pointing down', R:'Index+middle crossed',
  S:'Fist, thumb over fingers', T:'Thumb between index+middle', U:'2 fingers together',
  V:'2 fingers spread apart', W:'3 fingers spread', X:'Index hooked',
  Y:'Thumb+pinky out', Z:'Point index finger and trace a Z in the air (motion letter)'
}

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

  const [cursor, setCursor] = useState(null)
  const [isPinching, setIsPinching] = useState(false)
  const [gridHoveredIdx, setGridHoveredIdx] = useState(-1)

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
  const currentIdxRef = useRef(0)   // always holds live value — avoids stale closure in onResults

  const current = ALPHABET[currentIdx]
  const progress = Math.round((done.size / 26) * 100)

  useEffect(() => { startCamera(); return () => stopCamera() }, [])
  useEffect(() => { currentIdxRef.current = currentIdx }, [currentIdx])

  async function startCamera() {
    try {
      setLoadMsg('Starting camera…')
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await new Promise(r => { videoRef.current.onloadedmetadata = r })
        await videoRef.current.play()
      }
    } catch(e) { setLoadMsg('Camera denied — allow camera and refresh.'); return }

    setLoadMsg('Loading hand tracking…')
    if (!window.Hands) { setLoadMsg('Hand model failed.'); return }

    const hands = new window.Hands({ locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}` })
    hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.7, minTrackingConfidence: 0.65 })
    hands.onResults(onResults)
    await hands.initialize()
    handsRef.current = hands
    setCameraReady(true)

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
    const target = ALPHABET[currentIdxRef.current]   // ref, not stale state
    votes.current.push(pred?.l === target ? 1 : 0)
    if (votes.current.length > 6) votes.current.shift()
    const conf = votes.current.reduce((a,b) => a+b, 0) / votes.current.length
    setDetecting(pred?.l || '–')

    if (conf >= 0.55) {
      const now = Date.now()
      if (!holdStart.current) { holdStart.current = now; setFeedback({ type: 'hold', msg: `Hold "${target}" steady…` }) }
      else {
        const el = now - holdStart.current
        const pct = Math.min(100, el / 900 * 100)
        setHoldPct(pct); setArcPct(pct)
        if (el >= 900) confirmLetter()
        else setFeedback({ type: 'hold', msg: `Hold! ${((900-el)/1000).toFixed(1)}s…` })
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
    if (isPinching && !prevPinchAlpha.current && gridHoveredIdx >= 0) {
      setCurrentIdx(gridHoveredIdx)
      holdStart.current = null
      votes.current = []
      setHoldPct(0)
      setArcPct(0)
    }
    prevPinchAlpha.current = isPinching
  }, [isPinching, gridHoveredIdx])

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
    const CONN = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17]]
    ctx.strokeStyle = 'rgba(1,59,54,0.6)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'
    CONN.forEach(([a,b]) => { ctx.beginPath(); ctx.moveTo(pts[a].x,pts[a].y); ctx.lineTo(pts[b].x,pts[b].y); ctx.stroke() })
    pts.forEach((p,i) => {
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI*2)
      if ([4,8,12,16,20].includes(i)) { ctx.fillStyle='#057c72'; ctx.shadowColor='#057c72'; ctx.shadowBlur=8 }
      else if (i===0) { ctx.fillStyle='#ff8400' }
      else { ctx.fillStyle='rgba(1,59,54,0.9)' }
      ctx.fill(); ctx.shadowBlur=0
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

  function skipLetter() {
    if (currentIdx < 25) { setCurrentIdx(i => i+1); holdStart.current = null; votes.current = []; setHoldPct(0) }
  }

  // Pure geometric ASL classifier — returns null when ambiguous (no false positives)
  function classifyASL(lm) {
    const d = (a, b) => Math.sqrt((lm[a].x-lm[b].x)**2 + (lm[a].y-lm[b].y)**2)
    const sz = Math.max(d(0, 9), 0.1)   // wrist→middle-MCP = hand scale reference

    // finger EXTENDED: tip clearly above pip AND pip clearly above mcp
    const ext  = (tip, pip, mcp) => lm[tip].y < lm[pip].y - 0.02  && lm[pip].y < lm[mcp].y - 0.015
    // finger CURLED: tip at or below mcp level
    const curl = (tip, mcp)      => lm[tip].y > lm[mcp].y - 0.025
    // finger HOOKED: tip below pip but not tight to mcp (E-style)
    const hook = (tip, pip, mcp) => lm[tip].y > lm[pip].y - 0.01 && !curl(tip, mcp)

    const idx = ext(8,6,5),  mid = ext(12,10,9), rng = ext(16,14,13), pnk = ext(20,18,17)
    const iC  = curl(8,5),   mC  = curl(12,9),   rC  = curl(16,13),   pC  = curl(20,17)

    const pf     = lm[5].x < lm[17].x   // palm facing camera
    const thbOut = pf ? lm[4].x < lm[3].x - 0.025 : lm[4].x > lm[3].x + 0.025

    // P / Q — wrist bent forward, fingers point down
    const idxDown = lm[8].y > lm[5].y + sz * 0.08
    const midDown = lm[12].y > lm[9].y + sz * 0.08
    if (idxDown && midDown && thbOut && rC && pC)    return { l: 'P' }
    if (idxDown && !midDown && thbOut && mC && rC && pC) return { l: 'Q' }

    // Tight fist — all 4 fingers curled
    if (iC && mC && rC && pC) {
      const ot = [8,12,16].filter(t => lm[t].y > lm[4].y + 0.01).length
      if (ot >= 3) return { l: 'M' }
      if (ot === 2) return { l: 'N' }
      if (!thbOut && d(4,6) < sz*0.32 && d(4,10) < sz*0.42 && lm[4].y < lm[5].y + 0.03) return { l: 'T' }
      if (thbOut && d(4,5) > sz*0.40)  return { l: 'A' }
      if (!thbOut && d(4,8) < sz*0.50) return { l: 'S' }
      return null
    }

    // E — all 4 hooked (bent at pip, not tight)
    if (hook(8,6,5) && hook(12,10,9) && hook(16,14,13) && hook(20,18,17) && !thbOut) return { l: 'E' }

    // B — all 4 straight up, thumb tucked
    if (idx && mid && rng && pnk && !thbOut) return { l: 'B' }

    // W — index + middle + ring up
    if (idx && mid && rng && !pnk) return { l: 'W' }

    // F — middle/ring/pinky up, index+thumb pinch
    if (!idx && mid && rng && pnk && d(4,8) < sz*0.30) return { l: 'F' }

    // 2-finger group — index + middle up
    if (idx && mid && !rng && !pnk) {
      const horz = Math.abs(lm[8].x-lm[5].x) > Math.abs(lm[8].y-lm[5].y) * 1.3
      if (horz) return { l: 'H' }
      if (thbOut && d(4,10) < sz*0.36) return { l: 'K' }
      const sp = d(8,12)
      if (sp < sz*0.12) return { l: 'R' }
      return sp > sz*0.27 ? { l: 'V' } : { l: 'U' }
    }

    // Index-only
    if (idx && !mid && !rng && !pnk) {
      if (thbOut) return { l: 'L' }
      const horz = Math.abs(lm[8].x-lm[5].x) > Math.abs(lm[8].y-lm[5].y) * 1.3
      if (horz) return { l: 'G' }
      if (mC && rC && pC) return { l: 'D' }
      return null
    }

    // Pinky-only
    if (!idx && !mid && !rng && pnk) return thbOut ? { l: 'Y' } : { l: 'I' }

    // O — rounded circle, all tips close
    if (!idx && !mid && d(4,8) < sz*0.26 && d(4,12) < sz*0.32 && d(8,12) < sz*0.22) return { l: 'O' }

    // C — all fingers half-open + thumb out
    if (!idx && !mid && !rng && !pnk && !iC && !mC && !rC && !pC && thbOut && d(4,8) > sz*0.32) return { l: 'C' }

    // X — index hooked, all others curled
    if (!idx && hook(8,6,5) && !hook(12,10,9) && mC && rC && pC) return { l: 'X' }

    return null
  }

  const circumference = 125.7
  const arcOffset = circumference * (1 - arcPct / 100)
  const tutSteps = STEPS[current]

  return (
    <div className="alpha-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg"/>

      <div className="alpha-topbar">
        <NavBar />
        <div className="alpha-progress-wrap">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.max(5, progress)}%` }}>
              <span>{progress}% complete</span>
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

          <div className={`alpha-feedback alpha-feedback--${feedback.type}`}>
            {feedback.msg}
          </div>
          <div className="alpha-holdbar">
            <div className="alpha-holdbar-fill" style={{ width: `${holdPct}%` }}/>
          </div>

          <div className="alpha-grid">
            {ALPHABET.map((l, i) => (
              <button
                key={l}
                ref={el => gridCellRefs.current[i] = el}
                className={`alpha-cell${l === current ? ' alpha-cell--curr' : ''}${done.has(l) ? ' alpha-cell--done' : ''}${gridHoveredIdx === i && l !== current ? ' alpha-cell--nav-hover' : ''}`}
                onClick={() => { setCurrentIdx(i); holdStart.current = null; votes.current = [] }}
              >
                {l}
              </button>
            ))}
          </div>

          <button className="alpha-skip-btn" onClick={skipLetter}>Skip →</button>
        </div>
      </div>
    </div>
  )
}


// ============================================================
//  9.  src/pages/AlphabetPage.css
// ============================================================
/*
.alpha-page { position: relative; z-index: 1; width: 100vw; height: 100vh; overflow: hidden; padding: 16px 24px; display: flex; flex-direction: column; gap: 10px; }
.alpha-topbar { display: flex; align-items: center; gap: 16px; flex-shrink: 0; }
.alpha-progress-wrap { flex: 1; }
.alpha-target-row { display: flex; align-items: center; gap: 12px; justify-content: flex-end; flex-shrink: 0; }
.alpha-target-label { font-size: 0.95rem; font-weight: 300; }
.alpha-target-letter { font-size: 3.2rem; font-weight: 800; color: var(--black); line-height: 1; text-decoration: underline; text-decoration-color: var(--orange); text-underline-offset: 3px; }
.alpha-main { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 16px; min-height: 0; }
.alpha-cam-panel { position: relative; border-radius: var(--radius-sm); overflow: hidden; background: #000; }
.alpha-video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); }
.alpha-skeleton { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2; }
.alpha-arc { position: absolute; top: 12px; right: 12px; width: 52px; height: 52px; z-index: 5; transition: opacity 0.2s; }
.alpha-loading { position: absolute; inset: 0; z-index: 10; background: rgba(1,38,34,0.9); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; border-radius: var(--radius-sm); }
.alpha-spinner { width: 36px; height: 36px; border: 2.5px solid rgba(255,255,255,0.2); border-top-color: var(--orange); border-radius: 50%; animation: spin 0.85s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
.alpha-loading p { color: rgba(255,255,255,0.6); font-size: 0.8rem; font-weight: 300; text-align: center; }
.alpha-right { display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow: hidden; }
.alpha-tut-card { background: var(--darkgreen); border-radius: var(--radius-sm); overflow: hidden; flex-shrink: 0; box-shadow: var(--shadow-sm); }
.alpha-tut-hint-pill { background: var(--green); display: flex; align-items: center; justify-content: center; gap: 8px; padding: 8px 16px; }
.alpha-tut-label { font-size: 0.85rem; font-weight: 300; color: white; }
.alpha-tut-detected { font-size: 0.95rem; font-weight: 700; color: white; }
.alpha-tut-steps { padding: 12px 16px; display: flex; flex-direction: column; gap: 6px; }
.alpha-tut-step { font-size: 0.88rem; color: white; font-weight: 300; line-height: 1.5; }
.alpha-tut-list { padding-left: 18px; display: flex; flex-direction: column; gap: 4px; }
.alpha-tut-list .alpha-tut-step { list-style: decimal; }
.alpha-tut-step strong { font-weight: 700; }
.alpha-feedback { border-radius: 10px; padding: 8px 14px; font-size: 0.82rem; font-weight: 500; text-align: center; flex-shrink: 0; transition: all 0.2s; }
.alpha-feedback--idle   { background: rgba(1,38,34,0.07); color: var(--darkgreen); border: 1px dashed rgba(1,38,34,0.2); }
.alpha-feedback--hold   { background: rgba(255,132,0,0.1); color: var(--orange); border: 1px solid rgba(255,132,0,0.3); }
.alpha-feedback--ok     { background: rgba(5,124,114,0.12); color: var(--midgreen); border: 1px solid rgba(5,124,114,0.3); }
.alpha-feedback--wrong  { background: rgba(180,30,30,0.06); color: #b41e1e; border: 1px solid rgba(180,30,30,0.15); }
.alpha-feedback--nohand { background: rgba(1,38,34,0.05); color: var(--darkgreen); border: 1px dashed rgba(1,38,34,0.15); }
.alpha-holdbar { height: 4px; background: rgba(1,38,34,0.1); border-radius: 2px; overflow: hidden; flex-shrink: 0; }
.alpha-holdbar-fill { height: 100%; background: var(--orange); border-radius: 2px; transition: width 0.05s linear; }
.alpha-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; overflow-y: auto; flex: 1; }
.alpha-cell { aspect-ratio: 1; border-radius: 8px; background: var(--darkgreen); color: white; font-size: 1rem; font-weight: 200; display: flex; align-items: center; justify-content: center; transition: transform 0.15s, background 0.15s; box-shadow: var(--shadow-sm); }
.alpha-cell:hover { transform: scale(1.06); background: var(--green); }
.alpha-cell--done { background: #4db6ac; font-weight: 500; }
.alpha-cell--curr { background: var(--orange); font-weight: 700; animation: cellpulse 1s ease-in-out infinite; }
@keyframes cellpulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.08)} }
.alpha-cell--nav-hover { box-shadow: 0 0 0 3px var(--orange), 0 0 0 5px rgba(255,132,0,0.25); }
.alpha-skip-btn { background: transparent; border: 1.5px solid var(--darkgreen); color: var(--darkgreen); border-radius: 8px; padding: 6px 16px; font-size: 0.78rem; font-weight: 500; transition: all 0.2s; flex-shrink: 0; }
.alpha-skip-btn:hover { background: var(--darkgreen); color: white; }
*/


// ============================================================
//  10. src/pages/CustomizeAvatar.jsx
// ============================================================

import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import AvatarCard from '../components/AvatarCard'
import { useApp } from '../AppContext'
import { useHandNav } from '../hooks/useHandNav'
import HandCursor from '../components/HandCursor'
import './CustomizeAvatar.css'

const AVATARS = [
  { id: 'jellyboop',   name: 'JellyBoop',    image: 'https://www.figma.com/api/mcp/asset/34c1bf20-3da7-4f31-a341-3557f6d72c3c' },
  { id: 'nibbles',     name: 'Nibbles',       image: 'https://www.figma.com/api/mcp/asset/e99f8294-1afc-4e23-a9a6-80c05fe723a6' },
  { id: 'sploosh',     name: 'Sploosh',       image: 'https://www.figma.com/api/mcp/asset/e7d03e0a-8627-4dbc-a496-fb3da9add995' },
  { id: 'flarry',      name: 'Flarry',        image: 'https://www.figma.com/api/mcp/asset/227b0358-5dea-4634-a193-9f6419ef3887' },
  { id: 'puffzor',     name: 'Puffzor',       image: 'https://www.figma.com/api/mcp/asset/179f29fa-8309-49aa-8545-58ca29a374a3' },
  { id: 'chompychest', name: 'Chompy Chest',  image: 'https://www.figma.com/api/mcp/asset/b286eb0d-0ad7-48ed-ab0e-996283fe1239' },
  { id: 'waddles',     name: 'Waddles',       image: 'https://www.figma.com/api/mcp/asset/060d7d66-97c6-422f-9b8b-408a6824fddc' },
  { id: 'stormy',      name: 'Stormy',        image: 'https://www.figma.com/api/mcp/asset/91b96e4a-2267-438d-b976-5a9a928aa6c5' },
  { id: 'mossy',       name: 'Mossy',         image: 'https://www.figma.com/api/mcp/asset/9d60d0a1-567a-4ebe-a38f-1442c1ab9568' },
  { id: 'buzzwig',     name: 'Buzzwig',       image: 'https://www.figma.com/api/mcp/asset/1923d486-fb66-44f6-80ea-c6f52c4be200' },
  { id: 'leafymcbeef', name: 'Leafy McBeef',  image: 'https://www.figma.com/api/mcp/asset/53fba669-4be6-47d3-90b2-10e5a2ec9410' },
  { id: 'droplet',     name: 'Droplet',       image: 'https://www.figma.com/api/mcp/asset/e4a0d03a-ba0f-4b0a-907e-c777f37101ae' },
]

const imgEllipse1 = 'https://www.figma.com/api/mcp/asset/794119b4-79f4-46c3-9fa7-7e47785eeee7'
const imgEllipse2 = 'https://www.figma.com/api/mcp/asset/219e10ac-722d-4116-8840-5d50f51eb821'
const imgBubbles  = 'https://www.figma.com/api/mcp/asset/98eb5cfd-b390-4e5b-8f52-2a623fadd455'
const imgPinch    = 'https://www.figma.com/api/mcp/asset/ecfe4ca0-cf37-4a02-bb4b-ec5bf220da4f'

export default function CustomizeAvatar() {
  const navigate = useNavigate()
  const { avatar, setAvatar } = useApp()
  const [selected, setSelected] = useState(avatar?.id || 'jellyboop')
  const { videoRef, cursor, isPinching } = useHandNav()

  const cardRefs = useRef([])
  const saveRef = useRef(null)
  const [hoveredIdx, setHoveredIdx] = useState(-1)
  const [saveHovered, setSaveHovered] = useState(false)
  const prevPinching = useRef(false)

  const current = AVATARS.find(a => a.id === selected) || AVATARS[0]

  useEffect(() => {
    if (!cursor) { setHoveredIdx(-1); setSaveHovered(false); return }
    const px = cursor.x * window.innerWidth
    const py = cursor.y * window.innerHeight
    let found = -1
    cardRefs.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) found = i
    })
    setHoveredIdx(found)
    if (saveRef.current) {
      const r = saveRef.current.getBoundingClientRect()
      setSaveHovered(px >= r.left && px <= r.right && py >= r.top && py <= r.bottom)
    }
  }, [cursor])

  useEffect(() => {
    if (isPinching && !prevPinching.current) {
      if (hoveredIdx >= 0) {
        setSelected(AVATARS[hoveredIdx].id)
      } else if (saveHovered) {
        setAvatar(current)
        navigate('/')
      }
    }
    prevPinching.current = isPinching
  }, [isPinching, hoveredIdx, saveHovered, current, navigate, setAvatar])

  function handleSave() {
    setAvatar(current)
    navigate('/')
  }

  return (
    <div className="customize-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg" />

      <div className="customize-nav">
        <NavBar />
      </div>

      <div className="customize-main">
        <div className="avatar-preview">
          <div className="avatar-preview__circle-wrap">
            <img src={imgEllipse1} className="avatar-preview__ring1" alt="" />
            <div className="avatar-preview__char">
              <img src={current.image} alt={current.name} />
            </div>
            <img src={imgEllipse2} className="avatar-preview__ring2" alt="" />
            <img src={imgBubbles}  className="avatar-preview__bubbles" alt="" />
          </div>
          <div className="avatar-preview__nametag">
            {current.name}
          </div>
        </div>

        <div className="avatar-grid">
          {AVATARS.map((av, i) => (
            <div
              key={av.id}
              ref={el => cardRefs.current[i] = el}
              className={`av-wrapper${hoveredIdx === i ? ' av-wrapper--hover' : ''}`}
            >
              <AvatarCard
                image={av.image}
                name={av.name}
                selected={selected === av.id}
                onClick={() => setSelected(av.id)}
              />
            </div>
          ))}
        </div>
      </div>

      <button
        ref={saveRef}
        className={`btn-orange customize-save${saveHovered ? ' customize-save--hover' : ''}`}
        onClick={handleSave}
      >
        Save avatar →
      </button>

      <div className="customize-hint">
        <div className="customize-hint-cam">
          <video ref={videoRef} autoPlay playsInline muted className="customize-hint-video" />
        </div>
        <div className="customize-hint-info">
          <img src={imgPinch} alt="Pinch" style={{ width: 48, height: 48, transform: 'rotate(90deg)' }} />
          <p>Pinch to<br/>select!</p>
        </div>
      </div>
    </div>
  )
}


// ============================================================
//  11. src/pages/CustomizeAvatar.css
// ============================================================
/*
.customize-page { position: relative; z-index: 1; width: 100vw; height: 100vh; overflow: hidden; padding: 24px 40px; }
.customize-nav { position: absolute; top: 24px; left: 40px; z-index: 2; }
.customize-main { display: flex; align-items: center; gap: 64px; padding-top: 80px; height: calc(100% - 80px); }
.avatar-preview { display: flex; flex-direction: column; align-items: center; gap: 0; flex-shrink: 0; width: 320px; }
.avatar-preview__circle-wrap { position: relative; width: 300px; height: 300px; }
.avatar-preview__ring1, .avatar-preview__ring2 { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
.avatar-preview__ring2 { z-index: 3; }
.avatar-preview__char { position: absolute; inset: 10%; z-index: 2; display: flex; align-items: center; justify-content: center; }
.avatar-preview__char img { width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }
.avatar-preview__bubbles { position: absolute; top: -5%; left: 5%; width: 55%; pointer-events: none; z-index: 4; }
.avatar-preview__nametag { width: 100%; background: var(--green); color: white; text-align: center; padding: 12px 16px; border-radius: var(--radius-sm); font-size: 1.6rem; font-weight: 500; margin-top: -8px; }
.avatar-grid { display: grid; grid-template-columns: repeat(4, 130px); gap: 16px; overflow-y: auto; max-height: calc(100vh - 120px); padding-right: 4px; }
.customize-save { position: absolute; bottom: 32px; right: 40px; font-size: 1.1rem; height: 60px; padding: 0 36px; }
.customize-hint { position: absolute; bottom: 24px; left: 40px; display: flex; align-items: center; gap: 8px; }
.customize-hint-cam { width: 200px; height: 110px; border-radius: var(--radius-sm); overflow: hidden; box-shadow: var(--shadow-sm); }
.customize-hint-cam img, .customize-hint-cam video { width: 100%; height: 100%; object-fit: cover; }
.customize-hint-video { transform: scaleX(-1); }
.av-wrapper { display: flex; }
.av-wrapper--hover .avatar-card { box-shadow: 0 0 0 3px #ff8400, var(--shadow-sm); }
.customize-save--hover { box-shadow: 0 0 0 3px rgba(255,132,0,0.5), var(--shadow-sm); transform: translateY(-2px); }
.customize-hint-info { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.customize-hint-info p { font-size: 0.82rem; font-weight: 200; text-align: center; line-height: 1.4; }
*/
