import { LayoutDashboard, Users, UserCheck, Home, Settings, FileText, MessageSquare, Star } from 'lucide-react'
import PortalLayout from './PortalLayout'

const items = [
  { name: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Students', path: '/admin/students', icon: Users },
  { name: 'Staff', path: '/admin/staff', icon: UserCheck },
  { name: 'Blocks', path: '/admin/blocks', icon: Home },
  { name: 'Service types', path: '/admin/service-types', icon: Settings },
  { name: 'Requests', path: '/admin/requests', icon: FileText },
  { name: 'Complaints', path: '/admin/complaints', icon: MessageSquare },
  { name: 'Feedback', path: '/admin/feedback', icon: Star },
]

export default function AdminLayout({ children }) {
  return <PortalLayout title="Admin" items={items}>{children}</PortalLayout>
}
