import { Link } from 'react-router-dom'
import Brand from '../components/layout/Brand'
import { Stamp } from '../components/CampusScene'

export default function NotFound({ forbidden = false }) {
  return (
    <main className="error-page">
      <Brand />
      <Stamp />
      <h1>{forbidden ? '403 · Access restricted' : '404 · Page not found'}</h1>
      <p>{forbidden ? 'Your account doesn’t have access to this page.' : 'This page may have moved or the link may be incorrect.'}</p>
      <Link className="action primary" to="/">Back to CampusCare</Link>
    </main>
  )
}
