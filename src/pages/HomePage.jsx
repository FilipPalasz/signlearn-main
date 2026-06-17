import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../AppContext'
import { useHandNav } from '../hooks/useHandNav'
import HandCursor from '../components/HandCursor'
import './HomePage.css'

const imgTitleAlphabet   = 'https://www.figma.com/api/mcp/asset/abc1a84e-5ca1-4428-8bf2-dd7471411fdb'
const imgTitleSpelling   = 'https://www.figma.com/api/mcp/asset/83987c68-25d2-4d82-a6d8-195a4637dba3'
const imgTitleWords      = 'https://www.figma.com/api/mcp/asset/d931456a-8111-4ee0-b8ac-dd870223b281'
const imgTitleSentences  = 'https://www.figma.com/api/mcp/asset/43a3011a-96d6-430d-9e32-6ff2a41f1efc'
const imgTitleConversations = 'https://www.figma.com/api/mcp/asset/5a162299-877a-43b5-9e16-87e06d8fe2be'
const imgSettings        = 'https://www.figma.com/api/mcp/asset/4955613b-586f-4a77-8f57-e2909e9daac7'
const imgPinch           = 'https://www.figma.com/api/mcp/asset/a7ec156f-06c3-4269-8e3a-8daa5e7339f5'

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
  const { videoRef, cursor, isPinching, cameras, selectedCamera, switchCamera } = useHandNav()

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
          {cameras.length > 1 && (
            <select
              className="cam-select cam-select--sm"
              value={selectedCamera}
              onChange={e => switchCamera(e.target.value)}
            >
              {cameras.map((c, i) => (
                <option key={c.deviceId} value={c.deviceId}>{c.label || `Camera ${i + 1}`}</option>
              ))}
            </select>
          )}
        </div>
        <div className="home-hint-info">
          <img src={imgPinch} alt="Pinch" style={{ width: 52, height: 52, transform: 'rotate(90deg)' }} />
          <p>Pinch to<br />select!</p>
        </div>
      </div>
    </div>
  )
}
