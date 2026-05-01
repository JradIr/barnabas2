import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const GENDER_OPTIONS = ['male', 'female', 'other'];

export default function CompleteProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    date_of_birth: '', gender: '', phone: '', address: '',
    allergies: '', medical_conditions: '', dental_issues: '',
    emergency_contact_name: '', emergency_contact_phone: ''
  });
  const [loading, setLoading] = useState(false);

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/profile/', form);
      updateUser(res.data.user);
      toast.success('Profile completed! Welcome to Barnabas Dental.');
      navigate('/');
    } catch (err) {
      toast.error('Failed to save profile. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl">
        <div className="card">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-white">Complete Your Profile</h1>
            <p className="text-slate-400 mt-1">Help us provide you with the best dental care, {user?.first_name}.</p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Date of Birth</label>
                <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handle} className="input" />
              </div>
              <div>
                <label className="label">Gender</label>
                <select name="gender" value={form.gender} onChange={handle} className="input">
                  <option value="">Select gender</option>
                  {GENDER_OPTIONS.map(g => <option key={g} value={g} className="capitalize">{g.charAt(0).toUpperCase() + g.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Phone Number</label>
                <input name="phone" value={form.phone} onChange={handle} className="input" placeholder="09XX-XXX-XXXX" />
              </div>
              <div>
                <label className="label">Address</label>
                <input name="address" value={form.address} onChange={handle} className="input" placeholder="City, Province" />
              </div>
            </div>

            <div className="border-t border-slate-700 pt-4">
              <h3 className="font-semibold text-slate-300 mb-3">Medical Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Allergies</label>
                  <textarea name="allergies" value={form.allergies} onChange={handle} className="input h-20 resize-none" placeholder="e.g. Penicillin, Latex" />
                </div>
                <div>
                  <label className="label">Medical Conditions</label>
                  <textarea name="medical_conditions" value={form.medical_conditions} onChange={handle} className="input h-20 resize-none" placeholder="e.g. Hypertension, Diabetes" />
                </div>
                <div>
                  <label className="label">Dental Issues</label>
                  <textarea name="dental_issues" value={form.dental_issues} onChange={handle} className="input h-20 resize-none" placeholder="e.g. Tooth sensitivity" />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-700 pt-4">
              <h3 className="font-semibold text-slate-300 mb-3">Emergency Contact</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Contact Name</label>
                  <input name="emergency_contact_name" value={form.emergency_contact_name} onChange={handle} className="input" placeholder="Full name" />
                </div>
                <div>
                  <label className="label">Contact Phone</label>
                  <input name="emergency_contact_phone" value={form.emergency_contact_phone} onChange={handle} className="input" placeholder="09XX-XXX-XXXX" />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
                {loading ? 'Saving...' : 'Complete Profile'}
              </button>
              <button type="button" onClick={() => navigate('/')} className="btn-secondary px-6 py-3">
                Skip for now
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}