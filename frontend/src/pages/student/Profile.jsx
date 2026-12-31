import { Mail, BookOpen, Home, Calendar } from 'lucide-react';
import { useEffect, useState } from 'react';
import api from '../../services/axios';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/helpers';

export default function Profile() {
  const [user,setUser] = useState(null);
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/students/profile',{signal:controller.signal}).then(({data})=>setUser(data.data))
      .catch(()=>{ if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  if (failed) return <p role="alert">Unable to load your profile.</p>;
  if (!user) return <Loader />;

  const getInitials = (name) => {
    return name ? name.split(' ').map(n => n[0]).join('').toUpperCase() : '?';
  };

  return (
    <div className="max-w-2xl mx-auto bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
      {/* Profile Banner */}
      <div className="profile-illustration h-32 bg-indigo-600 relative flex items-end justify-center sm:justify-start px-6 pb-4">
        <div className="absolute top-1/2 left-6 sm:translate-y-2 translate-y-4">
          <div className="w-24 h-24 rounded-full border-4 border-white bg-indigo-100 flex items-center justify-center text-indigo-600 font-extrabold text-2xl shadow-md">
            {getInitials(user.fullName)}
          </div>
        </div>
      </div>

      {/* Profile Details */}
      <div className="pt-16 pb-8 px-6 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">{user.fullName || 'Student Profile'}</h2>
          <p className="text-xs font-semibold text-slate-400 mt-1">Hostel Student Resident</p>
        </div>

        <div className="border-t border-slate-100 pt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Email */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
            <Mail className="w-5 h-5 text-indigo-600" />
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Email</p>
              <p className="text-xs font-bold text-slate-700">{user?.email}</p>
            </div>
          </div>

          {/* Registration No */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Registration ID</p>
              <p className="text-xs font-bold text-slate-700">{user.registrationNumber}</p>
            </div>
          </div>

          {/* Room Coordinate */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
            <Home className="w-5 h-5 text-indigo-600" />
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Hostel room</p>
              <p className="text-xs font-bold text-slate-700">
                Room {user?.roomNumber || 'N/A'} · {user?.block?.blockName || user?.blockId || 'N/A'}
              </p>
            </div>
          </div>

          {/* Joined Date */}
          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
            <Calendar className="w-5 h-5 text-indigo-600" />
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Member Since</p>
              <p className="text-xs font-bold text-slate-700">{formatDate(user?.createdAt)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}