import './Avatar.css'
import { AVATAR_COLOR_COUNT, avatarColorIndex, initialOf } from '../../lib/avatar'

interface AvatarProps {
  name: string
  size?: number
}

// Círculo colorido com a inicial do nome. O nome em si aparece ao lado, por isso fica oculto aqui.
function Avatar({ name, size = 40 }: AvatarProps) {
  const colorIndex = avatarColorIndex(name, AVATAR_COLOR_COUNT)

  return (
    <div
      className="avatar"
      data-color={colorIndex}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden="true"
    >
      {initialOf(name)}
    </div>
  )
}

export default Avatar
