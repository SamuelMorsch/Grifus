import './Avatar.css'
import { AVATAR_COLOR_COUNT, avatarColorIndex, initialOf } from '../../lib/avatar'
import { STATUS_LABELS } from '../../lib/members'
import type { UserStatus } from '../../types/chat'

interface AvatarProps {
  name: string
  size?: number
  status?: UserStatus
}

// Círculo colorido com a inicial do nome e, se pedido, a bolinha de status.
// O nome aparece ao lado do avatar, por isso a letra fica oculta para leitores de tela.
function Avatar({ name, size = 40, status }: AvatarProps) {
  const colorIndex = avatarColorIndex(name, AVATAR_COLOR_COUNT)
  const dotSize = Math.max(10, Math.round(size * 0.34))

  return (
    <div className="avatar-wrap" style={{ width: size, height: size }}>
      <div
        className="avatar"
        data-color={colorIndex}
        style={{ width: size, height: size, fontSize: size * 0.42 }}
        aria-hidden="true"
      >
        {initialOf(name)}
      </div>

      {status && (
        <span
          className="status-dot"
          data-status={status}
          style={{ width: dotSize, height: dotSize }}
          role="img"
          aria-label={STATUS_LABELS[status]}
        />
      )}
    </div>
  )
}

export default Avatar
