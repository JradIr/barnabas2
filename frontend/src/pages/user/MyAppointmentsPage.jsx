// src/pages/user/MyAppointmentsPage.jsx
import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatDate, formatTime, getStatusBadgeClass } from '../../utils/formatters';
import { MdCancel, MdInfo } from 'react-icons/md';
import toast from 'react-hot-toast';

const MyAppointmentsPage = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await api.get('/appointments/');
      setAppointments(response.data);
    } catch (error) {
      console.error('Failed to load appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
      await api.patch(`/appointments/${id}/`, { status: 'cancelled' });
      toast.success('Appointment cancelled');
      fetchAppointments();
    } catch (error) {
      toast.error('Failed to cancel appointment');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">My Appointments</h1>
      
      {appointments.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-500 mb-4">You have no appointments yet.</p>
          <a href="/book" className="btn-primary inline-block">Book an Appointment</a>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <div key={appt.id} className="card">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold">{appt.service_name}</h3>
                  <p className="text-gray-600">{formatDate(appt.appointment_date)} at {formatTime(appt.start_time)}</p>
                  <p className="text-sm text-gray-500 mt-1">Price: ₱{appt.service_price}</p>
                  {appt.notes && <p className="text-sm text-gray-500 mt-1">Notes: {appt.notes}</p>}
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(appt.status)}`}>
                    {appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}
                  </span>
                  {appt.status === 'pending' && (
                    <button
                      onClick={() => handleCancel(appt.id)}
                      className="ml-3 text-red-600 hover:text-red-700"
                    >
                      <MdCancel size={20} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyAppointmentsPage;