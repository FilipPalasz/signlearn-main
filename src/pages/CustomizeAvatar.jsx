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
  const { videoRef, cursor, isPinching, cameras, selectedCamera, switchCamera } = useHandNav()

  const cardRefs = useRef([])
  const saveRef = useRef(null)
  const [hoveredIdx, setHoveredIdx] = useState(-1)
  const [saveHovered, setSaveHovered] = useState(false)
  const prevPinching = useRef(false)

  const current = AVATARS.find(a => a.id === selected) || AVATARS[0]

  // Map cursor to avatar cards and save button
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

  // Pinch to select avatar or save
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
        <NavBar cursor={cursor} isPinching={isPinching} />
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
        <div className="customize-hint-info">
          <img src={imgPinch} alt="Pinch" style={{ width: 48, height: 48, transform: 'rotate(90deg)' }} />
          <p>Pinch to<br/>select!</p>
        </div>
      </div>
    </div>
  )
}
