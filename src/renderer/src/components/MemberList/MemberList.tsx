import './MemberList.css'
import { useMemo } from 'react'
import Avatar from '../Avatar/Avatar'
import { groupMembersByStatus, membersOfServer } from '../../lib/members'
import { useChatStore } from '../../store/useChatStore'

function MemberList() {
  const users = useChatStore((state) => state.users)
  const memberships = useChatStore((state) => state.memberships)
  const selectedServerId = useChatStore((state) => state.selectedServerId)

  const groups = useMemo(
    () => groupMembersByStatus(membersOfServer(users, memberships, selectedServerId)),
    [users, memberships, selectedServerId]
  )

  return (
    <aside className="member-list" aria-label="Membros">
      {groups.map((group) => (
        <section key={group.status}>
          <h3 className="member-group-title">
            {group.label} — {group.users.length}
          </h3>

          <ul className="member-group">
            {group.users.map((user) => (
              <li
                key={user.id}
                className={user.status === 'offline' ? 'member is-offline' : 'member'}
              >
                <Avatar name={user.name} size={32} status={user.status} />
                <span className="member-name">{user.name}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </aside>
  )
}

export default MemberList
