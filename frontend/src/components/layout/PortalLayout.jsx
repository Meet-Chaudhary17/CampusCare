import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronRight, LogOut, Menu, X } from 'lucide-react'
import useAuth from '../../hooks/useAuth'
import useNotification from '../../hooks/useNotification'
import Brand from './Brand'

function Notifications({ base }) {
  const { unreadCount } = useNotification()
  return (
    <Link className="portal-bell" to={base + '/notifications'} aria-label={'Notifications, ' + unreadCount + ' unread'}>
      <Bell size={20} />
      {unreadCount > 0 && <span>{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </Link>
  )
}

export default function PortalLayout({ items, title, children, widget }) {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const base = '/' + pathname.split('/')[1]
  const admin = base === '/admin'
  const name = user?.name || user?.fullName || user?.full_name || user?.username || user?.email || title
  const initials = name.split(' ').slice(0,2).map(word => word[0]).join('').toUpperCase()
  const page = items.find(item => item.path === pathname)?.name ||
    (pathname.endsWith('/profile') ? 'Profile' : 'Notifications')
  const block = user?.block?.name || user?.blockId || user?.block_id
  const room = user?.roomNumber || user?.room_number
  const profile = (
    <>
      <span className="avatar">{initials}</span>
      <div><strong>{name}</strong><small>{admin ? 'Administrator' : 'View profile'}</small></div>
    </>
  )

  return (
    <div className="workspace" onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      {open && <button aria-label="Dismiss menu" className="nav-shade" onClick={() => setOpen(false)} />}
      <aside className={'rail' + (open ? ' expanded' : '')} id="portal-menu">
        <div className="rail-head">
          <Brand />
          <button className="menu-toggle" aria-label="Close menu" onClick={() => setOpen(false)}><X /></button>
        </div>
        <span className="rail-caption">{title} portal</span>
        <nav aria-label={title}>
          {items.map(({ path, name: label, icon: Icon }) => (
            <NavLink key={path} to={path} onClick={() => setOpen(false)}>
              <Icon size={19} />{label}<ChevronRight size={16} />
            </NavLink>
          ))}
        </nav>
        <div className="rail-bottom">
          {widget}
          {(block || room) && <p>{[block && 'Block ' + block, room && 'Room ' + room].filter(Boolean).join(' · ')}</p>}
          <button onClick={async () => { await logout(); navigate('/login') }}><LogOut size={18} />Sign out</button>
        </div>
      </aside>
      <div className="portal-body">
        <header>
          <button className="menu-toggle" aria-label="Open menu" aria-expanded={open}
            aria-controls="portal-menu" onClick={() => setOpen(true)}><Menu /></button>
          <div className="page-title">
            <h1>{page}</h1>
            <small>{new Date().toLocaleDateString('en-US', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}</small>
          </div>
          {!admin && <Notifications base={base} />}
          {admin ? <div className="identity">{profile}</div> :
            <Link to={base + '/profile'} className="identity" aria-label="View profile">{profile}</Link>}
        </header>
        <main key={pathname}>{children}</main>
      </div>
    </div>
  )
}
