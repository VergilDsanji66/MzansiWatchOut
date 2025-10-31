import React from 'react';

const About: React.FC = () => {
  return (
    <div className="bg-white min-h-screen py-12 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-4xl font-bold text-black mb-4">About Watch Out Mzansi</h1>
        <p className="text-gray-600 mb-8">
          Watch Out Mzansi is a community-driven platform for reporting and verifying incidents in South Africa.
          Our goal is to keep communities safe by sharing real-time information about local events and risks.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-gray-50 p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-semibold text-black mb-2">Report Incidents</h3>
            <p className="text-gray-600">Submit reports of incidents in your area to help others stay informed.</p>
          </div>
          <div className="bg-gray-50 p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-semibold text-black mb-2">Verify Alerts</h3>
            <p className="text-gray-600">Community verification ensures the accuracy of reported incidents.</p>
          </div>
          <div className="bg-gray-50 p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-semibold text-black mb-2">Stay Safe</h3>
            <p className="text-gray-600">Access verified information to make informed decisions about your safety.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
