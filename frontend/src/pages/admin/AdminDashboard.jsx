import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Calendar, Clock, CreditCard, AlertCircle, CheckCircle, TrendingUp, ClipboardList } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { format } from 'date-fns';

function StatCard({ title, value, icon: Icon, color, sub }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card hover:border-teal-700/50 transition-all"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-${color}-500/20`}>
          <Icon size={20} className={`text-${color}-400`} />
        </div>
        {sub && <span className="text-xs text-slate-500">{sub}</span>}
      </div>
      <p className="text-3xl font-bold text-white mb-1">{value}</p>
      <p className="text-slate-400 text-sm">{title}</p>
    </motion.div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentAppts, setRecentAppts] = useState([]);

  useEffect(() => {
    api.get('/dashboard/stats/').then(res => setStats(res.data));
    api.get('/appointments/?limit=5').then(res => setRecentAppts(res.data.slice(0, 5)));
  }, []);

  const STATUS_BADGE = {
    pending: 'badge-pending', confirmed: 'badge-confirmed',
    cancelled: 'badge-cancelled', completed: 'badge-completed',
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      {stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard title="Total Patients" value={stats.total_patients} icon={Users} color="teal" />
          <StatCard title="Today's Appointments" value={stats.todays_appointments} icon={Calendar} color="blue" sub="today" />
          <StatCard title="Pending Approvals" value={stats.pending_appointments} icon={Clock} color="yellow" />
          <StatCard title="Waiting List" value={stats.waiting_list_count} icon={ClipboardList} color="purple" />
          <StatCard title="Confirmed Today" value={stats.confirmed_today} icon={CheckCircle} color="green" sub="today" />
          <StatCard title="Unpaid Billings" value={stats.unpaid_billings} icon={CreditCard} color="red" />
          <StatCard title="Revenue Today" value={`₱${Number(stats.total_revenue_today || 0).toLocaleString()}`} icon={TrendingUp} color="teal" sub="today" />
          <StatCard title="Alerts" value={Number(stats.pending_appointments) + Number(stats.waiting_list_count)} icon={AlertCircle} color="orange" />
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card h-28 animate-pulse bg-slate-800/40" />
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link to="/admin/appointments" className="card hover:border-teal-500/50 transition-all group">
          <Calendar size={24} className="text-teal-400 mb-3" />
          <h3 className="font-semibold text-white group-hover:text-teal-400 transition-colors">Manage Appointments</h3>
          <p className="text-slate-400 text-sm mt-1">Confirm, cancel, or view all appointments</p>
        </Link>
        <Link to="/admin/billing" className="card hover:border-teal-500/50 transition-all group">
          <CreditCard size={24} className="text-teal-400 mb-3" />
          <h3 className="font-semibold text-white group-hover:text-teal-400 transition-colors">Billing & Payments</h3>
          <p className="text-slate-400 text-sm mt-1">Record payments and view reports</p>
        </Link>
        <Link to="/admin/waiting-list" className="card hover:border-teal-500/50 transition-all group">
          <ClipboardList size={24} className="text-teal-400 mb-3" />
          <h3 className="font-semibold text-white group-hover:text-teal-400 transition-colors">AI Waiting List</h3>
          <p className="text-slate-400 text-sm mt-1">AI-powered patient recommendations</p>
        </Link>
      </div>

      {/* Recent Appointments */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-white">Recent Appointments</h2>
          <Link to="/admin/appointments" className="text-teal-400 text-sm hover:text-teal-300">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-700">
                <th className="pb-3 font-medium">Patient</th>
                <th className="pb-3 font-medium">Service</th>
                <th className="pb-3 font-medium">Date & Time</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {recentAppts.map(appt => (
                <tr key={appt.id} className="hover:bg-slate-700/20 transition-colors">
                  <td className="py-3 text-slate-200">{appt.patient_name}</td>
                  <td className="py-3 text-slate-400">{appt.service_name}</td>
                  <td className="py-3 text-slate-400">
                    {format(new Date(appt.appointment_date), 'MMM d, yyyy')} {appt.start_time}
                  </td>
                  <td className="py-3">
                    <span className={STATUS_BADGE[appt.status] || 'badge-pending'}>{appt.status}</span>
                  </td>
                </tr>
              ))}
              {recentAppts.length === 0 && (
                <tr><td colSpan={4} className="py-8 text-center text-slate-500">No appointments yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}