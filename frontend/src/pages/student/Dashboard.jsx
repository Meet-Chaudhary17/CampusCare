import ServiceArt from '../../components/ServiceArt';
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Plus, 
  History, 
  AlertCircle, 
  CheckCircle2, 
  MessageSquare, 
  Star,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { getStudentDashboard } from '../../services/student.service';
import { formatDate, getStatusBadgeClass } from '../../utils/helpers';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [complaintCount, setComplaintCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dashboard Aggregates
  const [activeCount, setActiveCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [avgRating, setAvgRating] = useState('N/A');

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const { data } = await getStudentDashboard();
        const counts = Object.fromEntries(data.requestStats.map(row => [row.requestStatus,row._count._all]));
        setRequests(data.recentRequests);
        setActiveCount((counts.PENDING || 0) + (counts.ASSIGNED || 0) + (counts.IN_PROGRESS || 0));
        setCompletedCount(counts.COMPLETED || 0);
        setAvgRating(data.averageRating > 0 ? data.averageRating.toFixed(1) : '—');
        setComplaintCount(data.complaintCount);
      } catch {
        setError('Failed to load dashboard metrics. Please reload.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const serviceCategories = ['Cleaning', 'Electrical', 'Plumbing', 'AC Maintenance', 'Furniture'];

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (error) return <p className="panel flex gap-2" role="alert"><AlertCircle size={18} />{error}</p>;

  return (
    <div className="space-y-6">
      {/* Welcome Banner Card */}
      <div className="welcome rounded-3xl text-white shadow-xl shadow-indigo-100 flex flex-col justify-between">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-100">Student portal</p>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            Welcome back, {(user?.name || user?.fullName || user?.full_name || 'Student').split(' ')[0]}
          </h1>
          <p className="text-xs text-indigo-100 font-semibold max-w-sm leading-normal">
            {activeCount} active {activeCount === 1 ? 'request' : 'requests'} · {completedCount} completed
          </p>
        </div>

        <div className="flex items-center gap-3 mt-6">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => navigate('/student/services')}
            className="bg-white text-indigo-600 border-white hover:bg-indigo-50 font-bold"
          >
            <Plus className="w-4 h-4" />
            New Request
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/student/history')}
            className="text-white hover:bg-white/10 font-bold border border-white/20"
          >
            <History className="w-4 h-4" />
            View History
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Requests */}
        <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Requests</p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">{activeCount}</p>
            <p className="text-[10px] font-medium text-slate-400 mt-0.5">Open requests</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        {/* Completed */}
        <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed</p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">{completedCount}</p>
            <p className="text-[10px] font-medium text-slate-400 mt-0.5">All time</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Complaints */}
        <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Complaints</p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">{complaintCount}</p>
            <p className="text-[10px] font-medium text-slate-400 mt-0.5">Submitted</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Average Rating */}
        <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Average rating given</p>
            <p className="text-2xl font-extrabold text-slate-800 mt-1">{avgRating}</p>
            <p className="text-[10px] font-medium text-slate-400 mt-0.5">{avgRating === '—' ? 'No ratings yet' : 'Out of 5'}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-700 flex items-center justify-center">
            <Star className="w-5 h-5" fill={avgRating === '—' ? 'none' : 'currentColor'} />
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Requests & Request a Service */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Requests List */}
        <div className="lg:col-span-2 p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Recent Requests</h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Your latest service requests</p>
            </div>
            <Link to="/student/history">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {requests.length === 0 ? (
              <p className="text-xs text-slate-400 font-semibold py-4 text-center">No service requests created yet.</p>
            ) : (
              requests.slice(0, 3).map((req) => (
                <div 
                  key={req.id} 
                  className="p-4 border border-slate-100 rounded-xl hover:border-slate-200 transition-all flex items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 text-[9px] font-bold text-slate-500 bg-slate-100 rounded-full">
                        #{req.id}
                      </span>
                      <span className="px-2 py-0.5 text-[9px] font-bold text-indigo-600 bg-indigo-50 rounded-full">
                        {req.category?.categoryName || 'Service'}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-800 truncate">{req.title}</p>
                    <p className="text-[10px] text-slate-400 font-medium">
                      {formatDate(req.createdAt)} · {req.assignedStaff?.fullName || 'Unassigned'}
                    </p>
                  </div>

                  <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full border ${getStatusBadgeClass(req.requestStatus || req.status)}`}>
                    {(req.requestStatus || req.status || '').replace('_', ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Request a Service Selector Grid */}
        <div className="p-6 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Request a Service</h3>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Choose a service category to get started</p>
          </div>

          <div className="quick-list">
            {serviceCategories.map((category, index) => (
              <button key={category} className={"service-" + index}
                onClick={() => navigate("/student/services", { state: { category } })}>
                <ServiceArt index={index} />
                {category}
                <ArrowUpRight size={17} />
              </button>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}