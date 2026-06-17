import { useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'

export default function NavBar({ onBack, cursor, isPinching }) {
  const navigate = useNavigate()
  const backRef = useRef(null)
  const homeRef = useRef(null)
  const prevPinch = useRef(false)
  const [hover, setHover] = useState(null)

  function goBack() { onBack ? onBack() : navigate(-1) }
  function goHome() { navigate('/') }

  useEffect(() => {
    if (!cursor) { setHover(null); prevPinch.current = !!isPinching; return }
    const px = cursor.x * window.innerWidth
    const py = cursor.y * window.innerHeight
    const over = (el) => {
      if (!el) return false
      const r = el.getBoundingClientRect()
      return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom
    }
    if (over(backRef.current)) setHover('back')
    else if (over(homeRef.current)) setHover('home')
    else setHover(null)

    if (isPinching && !prevPinch.current) {
      if (over(backRef.current)) goBack()
      else if (over(homeRef.current)) goHome()
    }
    prevPinch.current = !!isPinching
  }, [cursor, isPinching])

  return (
    <div className="nav-bar">
      <button
        ref={backRef}
        className={`nav-btn${hover === 'back' ? ' nav-btn--hover' : ''}`}
        onClick={goBack}
        title="Back"
      >
        <svg viewBox="0 0 24 24"><path d="M15.41 16.59L10.83 12l4.58-4.59L14 6l-6 6 6 6z"/></svg>
      </button>
      <button
        ref={homeRef}
        className={`nav-btn${hover === 'home' ? ' nav-btn--hover' : ''}`}
        onClick={goHome}
        title="Home"
      >
        <svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
      </button>
    </div>
  )
}
