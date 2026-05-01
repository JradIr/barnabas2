// src/pages/user/ServicesPage.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { formatCurrency } from '../../utils/formatters';
import { MdCleaningServices, MdMedicalServices, MdBuild, MdToys } from 'react-icons/md';

const iconMap = {
  cleaning: <MdCleaningServices size={40} className="text-green-600" />,
  extraction: <MdMedicalServices size={40} className="text-green-600" />,
  filling: <MdBuild size={40} className="text-green-600" />,
  braces: <MdToys size={40} className="text-green-600" />,
};

const ServicesPage = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const response = await api.get('/services/');
      setServices(response.data);
    } catch (error) {
      console.error('Failed to load services:', error);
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-center mb-4">Our Services</h1>
      <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
        We offer a comprehensive range of dental services to meet all your oral health needs.
      </p>
      
      <div className="grid md:grid-cols-2 gap-8">
        {services.map((service) => (
          <div key={service.id} className="card hover:shadow-lg transition-shadow">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                {iconMap[service.name] || <MdMedicalServices size={40} className="text-green-600" />}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold mb-2">{service.display_name}</h3>
                <p className="text-gray-600 mb-3">{service.description}</p>
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-2xl font-bold text-green-600">{formatCurrency(service.price)}</span>
                    <span className="text-gray-500 text-sm"> per session</span>
                  </div>
                  <Link to={`/book?service=${service.id}`} className="btn-primary">
                    Book Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ServicesPage;