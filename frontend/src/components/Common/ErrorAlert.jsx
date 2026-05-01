// src/components/Common/ErrorAlert.jsx
import React from 'react';
import { MdError } from 'react-icons/md';

const ErrorAlert = ({ message, onClose }) => {
  if (!message) return null;
  
  return (
    <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg relative mb-4">
      <div className="flex items-center gap-2">
        <MdError className="text-red-500" />
        <span>{message}</span>
      </div>
      {onClose && (
        <button onClick={onClose} className="absolute top-2 right-3 text-red-500">
          ×
        </button>
      )}
    </div>
  );
};

export default ErrorAlert;