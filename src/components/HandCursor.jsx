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
