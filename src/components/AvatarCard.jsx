import './AvatarCard.css'

export default function AvatarCard({ image, name, selected, onClick }) {
  return (
    <button
      className={`avatar-card${selected ? ' avatar-card--selected' : ''}`}
      onClick={onClick}
      title={name}
    >
      <img src={image} alt={name} className="avatar-card__img" />
    </button>
  )
}
