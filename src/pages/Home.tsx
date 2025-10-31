import React, { useEffect, useState } from 'react';
import { ExclamationTriangleIcon, CheckCircleIcon, ArrowTrendingUpIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import Maps from '../components/Maps.jsx';
import { useReports } from '../contexts/ReportsContext';

const API_BASE_URL = 'http://localhost:3000';

const Home: React.FC = () => {
  const { reports, alerts } = useReports();
  const [stats, setStats] = useState<any>(null);
  const [highRiskTotal, setHighRiskTotal] = useState<number | null>(null);
  const [validReports, setValidReports] = useState<number | null>(null);
  const [totalFromVerify, setTotalFromVerify] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/stats`);
        if (!res.ok) throw new Error(String(res.status));
        const s = await res.json();
        if (!cancelled) setStats(s);
      } catch {
        if (!cancelled) setStats(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Fetch high-risk total via server-side filtering to mirror Alerts logic
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/chain/filter?risk=high&limit=1`);
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        const total = typeof data?.total === 'number' ? data.total : null;
        if (!cancelled) setHighRiskTotal(total);
      } catch {
        if (!cancelled) setHighRiskTotal(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Fetch valid/total blocks from /verify
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/verify`);
        if (!res.ok) throw new Error(String(res.status));
        const v = await res.json();
        const total = typeof v?.totalBlocks === 'number' ? v.totalBlocks : null;
        const tampered = typeof v?.tamperedBlocks === 'number' ? v.tamperedBlocks : null;
        const valid = total != null && tampered != null ? Math.max(0, total - tampered) : null;
        if (!cancelled) {
          setTotalFromVerify(total);
          setValidReports(valid);
        }
      } catch {
        if (!cancelled) {
          setTotalFromVerify(null);
          setValidReports(null);
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Totals per requirement:
  // - Total Reports => total blocks in blockchain
  // - Verified Alerts => valid blocks (total - tampered)
  const totalReports = (stats?.totalBlocks as number | undefined) ?? totalFromVerify ?? reports.length;
  const verifiedAlerts = validReports ?? alerts.length;
  const highRiskCount = highRiskTotal ?? (stats?.riskCounts?.high as number | undefined) ?? reports.filter(r => r.riskLevel === 'high').length;

  return (
    <div className="bg-white min-h-screen bg">
      {/* Hero Section */}
      <section id='heroSec' className="relative h-screen px-6 text-center bg-[url('/background.jpg')] bg-cover bg-center bg-fixed flex flex-col justify-center">
      
      
        <div className="max-w-4xl mx-auto mb-[100px] relative z-10 flex flex-col items-center justify-center backdrop-blur-[10px] p-10 rounded-2xl shadow-2xl text-center border border-white/20">
          <ShieldCheckIcon className="w-16 h-16 mx-auto mb-6 text-white" />
          <h1 className="text-5xl font-bold text-white mb-4">Stay Safe, Stay Informed</h1>
          <p className="text-xl text-gray-200 mb-8 max-w-2xl mx-auto">
            Community-driven safety reporting platform for Limpopo. Report incidents, view alerts, and help keep our community secure.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/report"
              className="bg-white text-black px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition duration-300 hover:scale-105"
            >
              Report Incident
            </Link>
            <button
              onClick={() => document.getElementById('map-section')?.scrollIntoView({ behavior: 'smooth' })}
              className="bg-white text-black px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition duration-300 hover:scale-105"
            >
              View Map
            </button>
          </div>
        </div>
        <div className="absolute inset-0 backdrop-blur-sm -z-10"></div>
        <div className="absolute inset-0 bg-black bg-opacity-20 -z-10"></div>
        
      </section>

      {/* Stats Section */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-black text-center mb-12">Community Safety Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white text-black rounded-xl shadow-md p-6 text-center border border-gray-200 hover:shadow-md transition duration-300 hover:scale-105">
              <ExclamationTriangleIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
              <div className="text-4xl font-bold mb-2">{totalReports}</div>
              <div className="text-lg text-gray-600">Total Reports</div>
            </div>

            <div className="bg-white text-black rounded-xl shadow-sm p-6 text-center border border-gray-200 hover:shadow-md transition duration-300 hover:scale-105">
              <CheckCircleIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
              <div className="text-4xl font-bold mb-2">{verifiedAlerts}</div>
              <div className="text-lg text-gray-600">Verified Alerts</div>
            </div>

            <div className="bg-white text-black rounded-xl shadow-sm p-6 text-center border border-gray-200 hover:shadow-md transition duration-300 hover:scale-105">
              <ArrowTrendingUpIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
              <div className="text-4xl font-bold mb-2">{highRiskCount}</div>
              <div className="text-lg text-gray-600">High-Risk Alerts</div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Reports Section */}
      <section className="py-16 px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-black text-center mb-12">Recent Reports</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.slice(0, 5).map(report => (
              <div key={report.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition duration-300 hover:scale-105">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-500 uppercase tracking-wide">{report.type}</span>
                </div>
                <p className="text-gray-700 mb-2">{report.location}</p>
                <div className="text-xs text-gray-500">ID: {report.id}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section id="map-section" className="py-16 px-6">
        <Maps/>
      </section>

      {/* Call-to-Action Section */}
      <section className="py-16 px-6 bg-black text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Join the Community</h2>
          <p className="text-xl text-gray-300 mb-8">Report incidents. Stay safe.</p>
          <Link
            to="/report"
            className="bg-white text-black px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition duration-300 hover:scale-105 inline-block"
          >
            Get Started
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
