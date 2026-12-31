import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, UserCheck, FileText, MessageCircleWarning, ArrowUpRight } from 'lucide-react'
import { getDashboardStats } from '../../services/admin.service'
import Loader from '../../components/common/Loader'

const colors = ['#16644e','#b75226','#8b6612','#af4944','#346d8d','#888242','#985676']

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    getDashboardStats().then(response => setStats(response.data)).catch(() => setError(true))
  }, [])

  if (error) return <p role="alert" className="panel">Couldn’t load the dashboard. Please reload the page.</p>
  if (!stats) return <div className="grid h-96 place-items-center"><Loader size="lg" /></div>

  const metrics = [
    ['Students', stats.totalStudents, Users, 'students'],
    ['Staff', stats.totalStaff, UserCheck, 'staff'],
    ['Requests', stats.totalRequests, FileText, 'requests'],
    ['Open complaints', stats.activeComplaints, MessageCircleWarning, 'complaints'],
  ]
  const total = stats.totalRequests
  const completed = stats.completedRequests ?? stats.requestStatusCounts?.COMPLETED ?? 0
  const categories = stats.requestsByServiceType || []
  const statuses = Object.entries(stats.requestStatusCounts || {})

  return (
    <div className="space-y-6">
      <div className="welcome rounded-3xl text-white">
        <div>
          <p className="text-sm font-semibold text-indigo-100">Administration</p>
          <h2 className="my-2 font-extrabold">Campus overview</h2>
          <p>{stats.activeRequests ?? 0} active {stats.activeRequests === 1 ? 'request' : 'requests'} · {completed} completed</p>
        </div>
      </div>
      <div className="overview-metrics">
        {metrics.map(([label,count,Icon,route],i) => (
          <Link className="panel" key={label} to={'/admin/' + route}>
            <span style={{ color:colors[i] }}><Icon size={22} /></span>
            <ArrowUpRight size={18} />
            <strong>{count ?? '—'}</strong>
            {label}
          </Link>
        ))}
      </div>
      <div className="summary-panels">
        <section className="panel">
          <h3>Request status</h3>
          <div className="status-ring" style={{ '--progress': total ? completed / total * 360 + 'deg' : '0deg' }}>
            <strong>{total ? Math.round(completed / total * 100) + '%' : '—'}</strong>
            Complete
          </div>
          {!statuses.length && <p>No requests yet.</p>}
          {statuses.map(([status,count]) => (
            <p className="status-line" key={status}>
              <i style={{ background:status === 'COMPLETED' ? '#1c7655' : '#aab9ab' }} />
              {status.toLowerCase().replaceAll('_',' ')}<strong>{count}</strong>
            </p>
          ))}
        </section>
        <section className="panel">
          <h3>Requests by service</h3>
          {!categories.length && <p>No service requests yet.</p>}
          {categories.map(({name,count},i) => (
            <div className="usage" key={name}>
              <p>{name}<strong>{count}</strong></p>
              <div><span style={{ background:colors[i % colors.length], width:(total ? count / total * 100 : 0) + '%' }} /></div>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
