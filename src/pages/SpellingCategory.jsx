import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
  const { cat: activeCat } = useParams()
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
      navigate(`/spelling/${CATEGORIES[hoveredIdx].id}`)
    }
    prevPinching.current = isPinching
  }, [isPinching, hoveredIdx, navigate])

  return (
    <div className="spellcat-page">
      <HandCursor cursor={cursor} isPinching={isPinching} />
      <div className="sl-bg" />

      <div className="spellcat-nav">
        <NavBar cursor={cursor} isPinching={isPinching} />
      </div>

      <h1 className="spellcat-title">Choose a category</h1>

      <div className="spellcat-grid">
        {CATEGORIES.map((cat, i) => (
          <div
            key={cat.id}
            ref={el => cardRefs.current[i] = el}
            className={`cat-wrapper${hoveredIdx === i ? ' cat-wrapper--hover' : ''}${activeCat === cat.id ? ' cat-wrapper--active' : ''}`}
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
        <div className="spellcat-hint-info">
          <img src={imgPinch} alt="Pinch" style={{ width: 48, height: 48, transform: 'rotate(90deg)' }} />
          <p>Pinch to<br />select!</p>
        </div>
      </div>
    </div>
  )
}
