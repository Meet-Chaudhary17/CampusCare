import { useState, useEffect } from 'react';
import { Settings, Power } from 'lucide-react';
import toast from 'react-hot-toast';
import { getServiceTypes, toggleServiceTypeStatus } from '../../services/admin.service';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';

export default function ServiceTypes() {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const fetchTypes = async () => {
    setLoading(true);
    try {
      const res = await getServiceTypes();
      setTypes(res.data.serviceTypes || []);
    } catch {
      toast.error('Failed to load service types.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = setTimeout(fetchTypes, 0);
    return () => clearTimeout(initial);
  }, []);

  const handleToggleStatus = async (typeId, currentActive) => {
    try {
      await toggleServiceTypeStatus(typeId, !currentActive);
      toast.success(currentActive ? 'Service type deactivated successfully!' : 'Service type activated successfully!');
      fetchTypes();
    } catch (err) {
      toast.error(err.message || 'Action failed.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="lg:col-span-2 bg-white p-6 border border-slate-100 rounded-3xl shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Service Types</h3>
          <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Each service matches one staff skill. Deactivate a service to pause new requests.</p>
        </div>

        {loading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader size="sm" />
          </div>
        ) : types.length === 0 ? (
          <EmptyState 
            title="No service types found" 
            description="No staff skills have been configured."
            icon={Settings}
          />
        ) : (
          <div className="space-y-3">
            {types.map((type) => (
              <div 
                key={type.id} 
                className="p-4 border border-slate-100 rounded-xl flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-800">{type.name}</p>
                    <span className={`
                      px-2 py-0.5 text-[9px] font-bold rounded-full border
                      ${type.isActive 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-rose-50 text-rose-700 border-rose-200'}
                    `}>
                      {type.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-semibold leading-normal">{type.description || 'No description provided'}</p>
                  <p className="text-[9px] text-slate-400 font-bold font-mono">ID: {type.id}</p>
                </div>

                <Button 
                  variant={type.isActive ? 'outline' : 'primary'} 
                  size="sm" 
                  onClick={() => handleToggleStatus(type.id, type.isActive)}
                  icon={Power}
                >
                  {type.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}