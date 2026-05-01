// src/pages/admin/AdminWaitingList.jsx
import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';
import { MdAutoAwesome } from 'react-icons/md';

const AdminWaitingList = () => {
  const [waitingList, setWaitingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiRecommendations, setAiRecommendations] = useState([]);
  const [showAI, setShowAI] = useState(false);
  const [availableDate, setAvailableDate] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [services, setServices] = useState([]);

  useEffect(() => {
    fetchWaitingList();
    fetchServices();
  }, []);

  const fetchWaitingList = async () => {
    try {
      const response = await api.get('/waiting-list/');
      setWaitingList(response.data);
    } catch (error) {
      console.error('Failed to load waiting list:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await api.get('/services/');
      setServices(response.data);
    } catch (error) {
      console.error('Failed to load services:', error);
    }
  };

  const getAIRecommendations = async () => {
    if (!availableDate || !selectedService) {
      toast.error('Please select date and service');
      return;
    }

    try {
      const response = await api.get(`/waiting-list/recommendations/?date=${availableDate}&service_id=${selectedService}`);
      setAiRecommendations(response.data.recommendations);
      setShowAI(true);
    } catch (error) {
      toast.error('Failed to get AI recommendations');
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
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Waiting List Management</h1>
      
      {/* AI Recommendation Section */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-6 mb-8">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <MdAutoAwesome className="text-purple-600" /> AI-Powered Recommendations
        </h2>
        <div className="flex gap-4">
          <input
            type="date"
            value={availableDate}
            onChange={(e) => setAvailableDate(e.target.value)}
            className="input-field"
            min={new Date().toISOString().split('T')[0]}
          />
          <select
            value={selectedService}
            onChange={(e) => setSelectedService(e.target.value)}
            className="input-field"
          >
            <option value="">Select Service</option>
            {services.map(s => (
              <option key={s.id} value={s.id}>{s.display_name}</option>
            ))}
          </select>
          <button onClick={getAIRecommendations} className="btn-primary">Get AI Recommendations</button>
        </div>
        
        {showAI && aiRecommendations.length > 0 && (
          <div className="mt-4 p-4 bg-white rounded-lg">
            <h3 className="font-semibold mb-2">Recommended Patients:</h3>
            <div className="space-y-2">
              {aiRecommendations.map((rec, idx) => (
                <div key={idx} className="p-3 border rounded-lg">
                  <div className="flex justify-between">
                    <span className="font-medium">{rec.patient_name}</span>
                    <span className="text-sm text-purple-600">Score: {(rec.ai_score * 100).toFixed(0)}%</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{rec.ai_reasoning}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      
      {/* Waiting List Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Preferred Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">AI Score</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Added On</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {waitingList.map((entry) => (
              <tr key={entry.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="font-medium text-gray-900">{entry.patient_name}</div>
                  <div className="text-sm text-gray-500">{entry.patient_email}</div>
                </td>
                <td className="px-6 py-4">{entry.service_name}</td>
                <td className="px-6 py-4">{formatDate(entry.preferred_date)}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    entry.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                    entry.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                    entry.priority === 'normal' ? 'bg-green-100 text-green-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {entry.priority}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {entry.ai_priority_score > 0 ? `${(entry.ai_priority_score * 100).toFixed(0)}%` : '—'}
                </td>
                <td className="px-6 py-4">{formatDate(entry.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {waitingList.length === 0 && (
          <div className="text-center py-12 text-gray-500">No patients on waiting list</div>
        )}
      </div>
    </div>
  );
};

export default AdminWaitingList;