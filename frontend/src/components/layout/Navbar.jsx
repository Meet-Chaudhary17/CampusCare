import { useState, useEffect } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import Brand from './Brand'

const links = [
  ['services', 'Services'], ['how-it-works', 'How it works'],
  ['about', 'Our team'], ['faq', 'FAQ'],
]

export default function Navbar({ dashboard }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')
  useEffect(() => {
    const sections = [['home'], ...links].map(([id]) => document.getElementById(id))
    function update() {
      const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      setActive(bottom ? 'faq' : sections.findLast(el => el.getBoundingClientRect().top <= 130)?.id || 'home')
    }
    function escape(e) {
      if (e.key === 'Escape') setOpen(false)
    }
    const anchor = sections.find(el => '#' + el.id === window.location.hash)
    anchor?.scrollIntoView({ behavior:'instant' })
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('keydown', escape)
    }
  }, [])

  return (
    <header className="topbar">
      <div className="frame bar-inner">
        <Brand homeAnchor onClick={() => setOpen(false)} />
        <nav id="site-menu" className={open ? 'site-nav is-open' : 'site-nav'} aria-label="Main">
          {links.map(([id, text]) => (
            <a key={id} href={'#' + id} onClick={() => setOpen(false)}
              aria-current={active === id ? 'location' : undefined}>{text}</a>
          ))}
          <Link className="mobile-start" to={dashboard || '/register'} onClick={() => setOpen(false)}>
            {dashboard ? 'Dashboard' : 'Get started'} <ArrowUpRight size={17} />
          </Link>
        </nav>
        <div className="top-actions">
          {!dashboard && <Link className="signin" to="/login">Sign in</Link>}
          <Link className="action primary small" to={dashboard || '/register'}>
            {dashboard ? 'Dashboard' : 'Get started'} <ArrowUpRight size={17} strokeWidth={2.4} />
          </Link>
          <button className="menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
