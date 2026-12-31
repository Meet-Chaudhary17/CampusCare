import { Inbox } from 'lucide-react'

export default function EmptyState({
  title = 'No records found', description = 'There are no active records in this list.',
  icon: Icon = Inbox, children
}) {
  return (
    <div className="empty-state">
      <span><Icon size={26} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {children}
    </div>
  )
}
