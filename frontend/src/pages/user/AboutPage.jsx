// src/pages/user/AboutPage.jsx
import React from 'react';

const AboutPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-center mb-8">About Barnabas Dental Clinic</h1>
      
      <div className="prose prose-lg">
        <img 
          src="https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=800" 
          alt="Dental Clinic" 
          className="rounded-xl shadow-md mb-8 w-full"
        />
        
        <h2 className="text-2xl font-semibold mt-6 mb-3">Our Mission</h2>
        <p className="text-gray-600 mb-4">
          At Barnabas Dental Clinic, we are committed to providing exceptional dental care 
          in a comfortable and welcoming environment. We believe that everyone deserves 
          access to quality dental services, and we strive to make dental health accessible 
          to our community.
        </p>

        <h2 className="text-2xl font-semibold mt-6 mb-3">Our Team</h2>
        <p className="text-gray-600 mb-4">
          Our team consists of experienced dentists, hygienists, and support staff who are 
          dedicated to your oral health. We continuously update our skills and technology 
          to provide the best possible care.
        </p>

        <h2 className="text-2xl font-semibold mt-6 mb-3">Our Services</h2>
        <ul className="list-disc list-inside text-gray-600 mb-4">
          <li>Dental Cleaning and Prophylaxis</li>
          <li>Tooth Extraction</li>
          <li>Dental Fillings</li>
          <li>Orthodontic Braces</li>
          <li>Root Canal Treatment</li>
          <li>Dental Implants</li>
        </ul>

        <h2 className="text-2xl font-semibold mt-6 mb-3">Our Facilities</h2>
        <p className="text-gray-600">
          Our clinic is equipped with modern dental chairs, digital X-ray machines, and 
          sterilization equipment to ensure your safety and comfort during all procedures.
        </p>
      </div>
    </div>
  );
};

export default AboutPage;