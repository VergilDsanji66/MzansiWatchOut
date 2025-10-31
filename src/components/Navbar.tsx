import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldCheckIcon } from '@heroicons/react/24/solid';

const Navbar: React.FC = () => {
  const location = useLocation();

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Reports', path: '/report' },
    { name: 'Alerts', path: '/alerts' },
    { name: 'Blockchain', path: '/blockchain' }, // In-app Blockchain viewer route
    { name: 'About', path: '/about' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 bg-white text-black shadow-md z-50">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2">
          <ShieldCheckIcon className="w-7 h-7 text-black" />
          <span className="font-semibold text-lg tracking-wide">Watch Out Mzansi</span>
        </Link>

        {/* Navigation Links */}
        <div className="flex space-x-4">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                location.pathname === link.path
                  ? 'bg-black text-white'
                  : 'hover:bg-gray-200 hover:text-black'
              }`}
            >
              {link.name}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
