import { useEffect } from 'react'
import { warmApi } from '../../services/axios'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import Brand from './Brand'
import CampusScene from '../CampusScene'

export default function AuthLayout({ children, wide = false }) {
  useEffect(warmApi, [])
  return (
    <main className="auth-shell">
      <header><Brand /><Link className="back-home" to="/"><ArrowLeft size={17} /> Home</Link></header>
      <section className="auth-content">
        <div className={wide ? 'auth-form wide' : 'auth-form'}>{children}</div>
        <aside className="auth-art"><CampusScene /></aside>
      </section>
    </main>
  )
}
