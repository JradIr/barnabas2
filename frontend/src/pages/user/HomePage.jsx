// src/pages/user/HomePage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import { MdLocalHospital, MdPeople, MdAccessTime, MdStar } from 'react-icons/md';

const HomePage = () => {
  const features = [
    { icon: <MdLocalHospital size={40} />, title: 'Modern Facility', desc: 'State-of-the-art dental equipment' },
    { icon: <MdPeople size={40} />, title: 'Expert Dentists', desc: 'Experienced and caring professionals' },
    { icon: <MdAccessTime size={40} />, title: 'Flexible Hours', desc: '9:00 AM - 6:00 PM, Monday to Saturday' },
  ];

  return (
    <div>
      <section className="bg-gradient-to-r from-green-50 to-blue-50 py-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold text-gray-800 mb-4">
            Your Smile, Our Priority
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Experience quality dental care with modern technology and compassionate professionals.
          </p>
          <Link to="/book" className="btn-primary text-lg px-8 py-3">
            Book Appointment
          </Link>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose Us</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, idx) => (
              <div key={idx} className="text-center p-6">
                <div className="text-green-600 flex justify-center mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;