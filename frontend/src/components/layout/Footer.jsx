import Brand from './Brand'
import { ArrowUp } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="frame">
        <Brand homeAnchor />
        <span>© {new Date().getFullYear()} CampusCare</span>
        <a href="#home">Back to top <ArrowUp size={16} /></a>
      </div>
    </footer>
  )
}
