// src/pages/admin/AdminPatientDetail.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { formatDate, formatTime, getStatusBadgeClass, formatCurrency } from '../../utils/formatters';

const AdminPatientDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPatientDetail();
  }, [id]);

  const fetchPatientDetail = async () => {
    try {
      const response = await api.get(`/patients/${id}/`);
      setPatient(response.data);
    } catch (error) {
      console.error('Failed to load patient:', error);
      navigate('/admin/patients');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!patient) return null;

  return (
    <div className="p-6">
      <button onClick={() => navigate('/admin/patients')} className="text-green-600 hover:text-green-800 mb-4">
        ← Back to Patients
      </button>
      
      <div className="grid md:grid-cols-2 gap-6">
        {/* Personal Information */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold mb-4">Personal Information</h2>
          <div className="space-y-3">
            <p><span className="font-medium">Name:</span> {patient.user.full_name}</p>
            <p><span className="font-medium">Email:</span> {patient.user.email}</p>
            <p><span className="font-medium">Phone:</span> {patient.profile.phone || '—'}</p>
            <p><span className="font-medium">Address:</span> {patient.profile.address || '—'}</p>
            <p><span className="font-medium">Date of Birth:</span> {patient.profile.date_of_birth ? formatDate(patient.profile.date_of_birth) : '—'}</p>
            <p><span className="font-medium">Gender:</span> {patient.profile.gender || '—'}</p>
          </div>
        </div>
        
        {/* Medical Information */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold mb-4">Medical Information</h2>
          <div className="space-y-3">
            <p><span className="font-medium">Allergies:</span> {patient.profile.allergies || 'None'}</p>
            <p><span className="font-medium">Medical Conditions:</span> {patient.profile.medical_conditions || 'None'}</p>
            <p><span className="font-medium">Dental Issues:</span> {patient.profile.dental_issues || 'None'}</p>
            <p><span className="font-medium">Emergency Contact:</span> {patient.profile.emergency_contact_name || '—'}</p>
            <p><span className="font-medium">Emergency Phone:</span> {patient.profile.emergency_contact_phone || '—'}</p>
          </div>
        </div>
        
        {/* Appointment History */}
        <div className="bg-white rounded-lg shadow-sm p-6 md:col-span-2">
          <h2 className="text-xl font-bold mb-4">Appointment History</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Service</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {patient.appointments.map((appt) => (
                  <tr key={appt.id}>
                    <td className="px-4 py-2">{formatDate(appt.appointment_date)} at {formatTime(appt.start_time)}</td>
                    <td className="px-4 py-2">{appt.service_name}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(appt.status)}`}>
                        {appt.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* Billing History */}
        <div className="bg-white rounded-lg shadow-sm p-6 md:col-span-2">
          <h2 className="text-xl font-bold mb-4">Billing History</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Date</th>
                  <th className="px-4 py-2 text-left">Service</th>
                  <th className="px-4 py-2 text-left">Total</th>
                  <th className="px-4 py-2 text-left">Paid</th>
                  <th className="px-4 py-2 text-left">Balance</th>
                  <th className="px-4 py-2 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {patient.billings.map((bill) => (
                  <tr key={bill.id}>
                    <td className="px-4 py-2">{formatDate(bill.appointment_date)}</td>
                    <td className="px-4 py-2">{bill.service_name}</td>
                    <td className="px-4 py-2">{formatCurrency(bill.total_amount)}</td>
                    <td className="px-4 py-2">{formatCurrency(bill.amount_paid)}</td>
                    <td className="px-4 py-2">{formatCurrency(bill.balance)}</td>
                    <td className="px-4 py-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(bill.status)}`}>
                        {bill.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPatientDetail;