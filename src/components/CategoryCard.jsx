import './CategoryCard.css'

export default function CategoryCard({ image, label, completed, locked, onClick }) {
  return (
    <button
      className={`cat-card${locked ? ' cat-card--locked' : ''}${completed ? ' cat-card--done' : ''}`}
      onClick={!locked ? onClick : undefined}
      title={label}
    >
      <div className="cat-card__img-wrap">
        {image && <img src={image} alt={label} className="cat-card__img" />}
        {!image && <div className="cat-card__plus"><span/><span/></div>}
        {locked && (
          <div className="cat-card__lock-overlay">
            <svg viewBox="0 0 24 24" fill="white" width="48" height="48">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
            </svg>
          </div>
        )}
      </div>
      <div className="cat-card__label">
        <span>{label}</span>
        {completed && (
          <span className="cat-card__check">✓</span>
        )}
      </div>
    </button>
  )
}
