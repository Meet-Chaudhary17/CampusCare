import { useState, useEffect } from 'react'
import { ClipboardList, History, Star } from 'lucide-react'
import { getProfile } from '../../services/staff.service'
import PortalLayout from './PortalLayout'

const items = [
  { name: 'Work queue', path: '/staff/dashboard', icon: ClipboardList },
  { name: 'History', path: '/staff/history', icon: History },
  { name: 'Feedback & ratings', path: '/staff/feedback', icon: Star },
]

function Rating() {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    const refresh = () => getProfile().then(res => setStats(res.data)).catch(() => setStats(null))
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])
  if (!stats) return null
  return (
    <div className="staff-rating">
      <Star size={21} fill={stats.feedbackCount ? '#ffbd36' : 'none'} color="#ffbd36" />
      <strong>{stats.feedbackCount && stats.ratingAverage > 0 ? Number(stats.ratingAverage).toFixed(1) : '—'}</strong>
      <span>{stats.feedbackCount ? stats.feedbackCount + (stats.feedbackCount === 1 ? ' rating' : ' ratings') : 'No ratings yet'}</span>
    </div>
  )
}

export default function StaffLayout({ children }) {
  return <PortalLayout title="Staff" items={items} widget={<Rating />}>{children}</PortalLayout>
}
