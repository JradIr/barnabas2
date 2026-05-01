import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, CheckCircle, XCircle, Clock, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = ['all', 'pending', 'confirmed', 'cancelled', 'completed'];

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => { fetchAppointments(); }, []);

  useEffect(() => {
    let data = appointments;
    if (statusFilter !== 'all') data = data.filter(a => a.status === statusFilter);
    if (search) data = data.filter(a =>
      a.patient_name?.toLowerCase().includes(search.toLowerCase()) ||
      a.service_name?.toLowerCase().includes(search.toLowerCase())
    );
    setFiltered(data);
  }, [appointments, statusFilter, search]);

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments/');
      setAppointments(res.data);
    } catch { toast.error('Failed to load appointments'); }
    finally { setLoading(false); }
  };

  const updateStatus = async (id, newStatus) => {
    setActionLoading(true);
    try {
      await api.patch(`/appointments/${id}/`, { status: newStatus, admin_notes: adminNotes });
      toast.success(`Appointment ${newStatus}!`);
      fetchAppointments();
      setSelected(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed');
    } finally { setActionLoading(false); }
  };

  const BADGE = {
    pending: 'badge-pending', confirmed: 'badge-confirmed',
    cancelled: 'badge-cancelled', completed: 'badge-completed', no_show: 'badge-cancelled'
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white">Appointments</h1>
        <p className="text-slate-400 mt-1">Manage and confirm patient appointments</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} className="input pl-9" placeholder="Search patient or service..." />
        </div>
        <div className="flex gap-2">
          {STATUS_OPTIONS.map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-all capitalize ${statusFilter === s ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-800/80">
              <tr className="text-left text-slate-400">
                <th className="px-5 py-4 font-medium">Patient</th>
                <th className="px-5 py-4 font-medium">Service</th>
                <th className="px-5 py-4 font-medium">Date</th>
                <th className="px-5 py-4 font-medium">Time</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}><td colSpan={6} className="px-5 py-4"><div className="h-4 bg-slate-700 animate-pulse rounded" /></td></tr>
                ))
              ) : filtered.map(appt => (
                <motion.tr
                  key={appt.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="hover:bg-slate-700/20 transition-colors"
                >
                  <td className="px-5 py-4">
                    <div>
                      <p className="text-white font-medium">{appt.patient_name}</p>
                      <p className="text-slate-500 text-xs">{appt.patient_email}</p>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-300">{appt.service_name}</td>
                  <td className="px-5 py-4 text-slate-300">{format(new Date(appt.appointment_date), 'MMM d, yyyy')}</td>
                  <td className="px-5 py-4 text-slate-300">{appt.start_time} - {appt.end_time}</td>
                  <td className="px-5 py-4">
                    <span className={BADGE[appt.status] || 'badge-pending'}>{appt.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-2">
                      {appt.status === 'pending' && (
                        <>
                          <button onClick={() => updateStatus(appt.id, 'confirmed')} className="p-1.5 text-teal-400 hover:bg-teal-900/30 rounded-lg transition-all" title="Confirm">
                            <CheckCircle size={16} />
                          </button>
                          <button onClick={() => updateStatus(appt.id, 'cancelled')} className="p-1.5 text-red-400 hover:bg-red-900/30 rounded-lg transition-all" title="Cancel">
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                      {appt.status === 'confirmed' && (
                        <button onClick={() => updateStatus(appt.id, 'completed')} className="p-1.5 text-blue-400 hover:bg-blue-900/30 rounded-lg transition-all" title="Mark Complete">
                          <Clock size={16} />
                        </button>
                      )}
                      <button onClick={() => { setSelected(appt); setAdminNotes(appt.admin_notes || ''); }} className="text-slate-400 hover:text-teal-400 text-xs px-2 py-1 bg-slate-700 rounded-lg hover:bg-slate-600 transition-all">
                        View
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">No appointments found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={e => e.stopPropagation()}
            className="card max-w-lg w-full"
          >
            <h3 className="text-lg font-bold text-white mb-4">Appointment Details</h3>
            <div className="space-y-3 text-sm mb-4">
              <div className="flex justify-between"><span className="text-slate-400">Patient</span><span className="text-white">{selected.patient_name}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Email</span><span className="text-white">{selected.patient_email}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Service</span><span className="text-white">{selected.service_name}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Date</span><span className="text-white">{format(new Date(selected.appointment_date), 'MMMM d, yyyy')}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Time</span><span className="text-white">{selected.start_time} - {selected.end_time}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Status</span><span className={BADGE[selected.status]}>{selected.status}</span></div>
              {selected.notes && <div className="pt-2"><span className="text-slate-400 block mb-1">Patient Notes</span><p className="text-white bg-slate-900 rounded-lg p-3">{selected.notes}</p></div>}
            </div>
            <div className="mb-4">
              <label className="label">Admin Notes</label>
              <textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} className="input h-20 resize-none" placeholder="Add admin notes..." />
            </div>
            <div className="flex gap-3">
              {selected.status === 'pending' && (
                <>
                  <button onClick={() => updateStatus(selected.id, 'confirmed')} disabled={actionLoading} className="btn-primary flex-1">Confirm</button>
                  <button onClick={() => updateStatus(selected.id, 'cancelled')} disabled={actionLoading} className="btn-danger flex-1">Cancel</button>
                </>
              )}
              {selected.status === 'confirmed' && (
                <button onClick={() => updateStatus(selected.id, 'completed')} disabled={actionLoading} className="btn-primary flex-1">Mark Completed</button>
              )}
              <button onClick={() => setSelected(null)} className="btn-secondary">Close</button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}