// src/pages/admin/AdminBilling.jsx
import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { formatDate, formatCurrency, getStatusBadgeClass } from '../../utils/formatters';
import toast from 'react-hot-toast';

const AdminBilling = () => {
  const [billings, setBillings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBilling, setSelectedBilling] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  useEffect(() => {
    fetchBillings();
  }, []);

  const fetchBillings = async () => {
    try {
      const response = await api.get('/billing/');
      setBillings(response.data);
    } catch (error) {
      console.error('Failed to load billings:', error);
      toast.error('Failed to load billings');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      await api.post('/payments/', {
        billing: selectedBilling.id,
        amount: parseFloat(paymentAmount),
        payment_method: paymentMethod,
        notes: '',
      });
      toast.success('Payment recorded successfully');
      setSelectedBilling(null);
      setPaymentAmount('');
      fetchBillings();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to record payment');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  const unpaidBillings = billings.filter(b => b.status !== 'paid');

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Billing Management</h1>
      
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Patient</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Paid</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Balance</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {billings.map((billing) => (
              <tr key={billing.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="font-medium text-gray-900">{billing.patient_name}</div>
                </td>
                <td className="px-6 py-4">{billing.service_name}</td>
                <td className="px-6 py-4">{formatDate(billing.appointment_date)}</td>
                <td className="px-6 py-4">{formatCurrency(billing.total_amount)}</td>
                <td className="px-6 py-4">{formatCurrency(billing.amount_paid)}</td>
                <td className="px-6 py-4 font-semibold">{formatCurrency(billing.balance)}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeClass(billing.status)}`}>
                    {billing.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {billing.status !== 'paid' && (
                    <button
                      onClick={() => setSelectedBilling(billing)}
                      className="text-green-600 hover:text-green-800"
                    >
                      Record Payment
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Payment Modal */}
      {selectedBilling && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Record Payment</h2>
            <div className="space-y-4">
              <p><span className="font-medium">Patient:</span> {selectedBilling.patient_name}</p>
              <p><span className="font-medium">Service:</span> {selectedBilling.service_name}</p>
              <p><span className="font-medium">Total Amount:</span> {formatCurrency(selectedBilling.total_amount)}</p>
              <p><span className="font-medium">Amount Paid:</span> {formatCurrency(selectedBilling.amount_paid)}</p>
              <p><span className="font-medium">Remaining Balance:</span> {formatCurrency(selectedBilling.balance)}</p>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount</label>
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="input-field"
                  placeholder="Enter amount"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="input-field"
                >
                  <option value="cash">Cash</option>
                  <option value="gcash">GCash</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setSelectedBilling(null)} className="btn-secondary">Cancel</button>
              <button onClick={handlePayment} className="btn-primary">Record Payment</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBilling;