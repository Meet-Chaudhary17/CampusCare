import { LayoutDashboard, Wrench, MessageSquare, History, Star } from 'lucide-react'
import PortalLayout from './PortalLayout'

const items = [
  { name: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
  { name: 'Services', path: '/student/services', icon: Wrench },
  { name: 'Complaints', path: '/student/complaints', icon: MessageSquare },
  { name: 'History', path: '/student/history', icon: History },
  { name: 'Feedback', path: '/student/feedback', icon: Star },
]

export default function StudentLayout({ children }) {
  return <PortalLayout title="Student" items={items}>{children}</PortalLayout>
}
