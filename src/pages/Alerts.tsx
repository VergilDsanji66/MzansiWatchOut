import React, { useEffect, useMemo, useState } from 'react';
import { ExclamationTriangleIcon, ShieldCheckIcon, CheckCircleIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { useReports } from '../contexts/ReportsContext';
import { appLaunchTime } from '../launchTime';

const API_BASE_URL = 'http://localhost:3000';

const Alerts: React.FC = () => {
  const { alerts: contextAlerts } = useReports();
  const [filterType, setFilterType] = useState('');
  const [filterRisk, setFilterRisk] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [serverAlerts, setServerAlerts] = useState<typeof contextAlerts>([]);
  const [totalAlertsFromServer, setTotalAlertsFromServer] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch totals once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/stats`);
        if (!res.ok) throw new Error(String(res.status));
        const stats = await res.json();
        if (!cancelled && typeof stats?.totalBlocks === 'number') {
          setTotalAlertsFromServer(stats.totalBlocks);
        }
      } catch {
        if (!cancelled) setTotalAlertsFromServer(null);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Poll server for filtered alerts
  useEffect(() => {
    let cancelled = false;

    const fetchFiltered = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (filterRisk) params.set('risk', filterRisk);
        if (filterType) params.set('type', filterType.toLowerCase());
        params.set('includeMedia', 'false');
        params.set('limit', '500');
        const url = `${API_BASE_URL}/chain/filter?${params.toString()}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        const chain = Array.isArray(data) ? data : data.chain;
        // Map to context Alert shape
        const mapped = (chain || []).map((b: any, idx: number) => ({
          id: b.index ?? idx,
          type: b?.data?.reportType || 'incident',
          description: b?.data?.description || '',
          location: b?.data?.location || b?.locationDetails?.locationText || '',
          date: new Date(b.timestamp).toISOString(),
          riskLevel: (b.riskLevel as 'high' | 'medium' | 'low') || 'low',
          upvotes: 0,
          downvotes: 0,
          verified: b.riskLevel === 'high' ? true : false,
        }));
        if (!cancelled) setServerAlerts(mapped);
      } catch (e) {
        // Fallback to context alerts
        if (!cancelled) setServerAlerts(contextAlerts);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    // initial fetch and periodic refresh every 15s
    fetchFiltered();
    const intervalId = setInterval(fetchFiltered, 15000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterRisk, filterType, contextAlerts]);

  const incidentTypes = useMemo(() => Array.from(new Set(serverAlerts.map(a => a.type))).sort(), [serverAlerts]);

  // Apply client-side search on server-filtered results
  const filteredAlerts = serverAlerts.filter(alert => {
    const matchesSearch =
      searchQuery === '' ||
      alert.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alert.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const totalAlertsDisplay = totalAlertsFromServer ?? contextAlerts.length;
  const highRiskAreas = useMemo(
    () => new Set(serverAlerts.filter(a => a.riskLevel === 'high').map(a => a.location)).size,
    [serverAlerts]
  );
  // Recently Verified: alerts since shared app launch time
  const recentlyVerified = serverAlerts.filter(a => new Date(a.date).getTime() >= appLaunchTime).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'Robbery': return <ExclamationTriangleIcon className="w-6 h-6 text-gray-600" />;
      case 'Assault': return <ShieldCheckIcon className="w-6 h-6 text-gray-600" />;
      case 'Vandalism': return <ExclamationTriangleIcon className="w-6 h-6 text-gray-600" />;
      case 'Accident': return <ShieldCheckIcon className="w-6 h-6 text-gray-600" />;
      case 'Lost Item': return <CheckCircleIcon className="w-6 h-6 text-gray-600" />;
      case 'Noise': return <CheckCircleIcon className="w-6 h-6 text-gray-600" />;
      default: return <CheckCircleIcon className="w-6 h-6 text-gray-600" />;
    }
  };

  const getRiskBadge = (risk: string) => {
    const icon = risk === 'high' ? '⚠️' : risk === 'medium' ? '⚪' : '⬤';
    if (risk === 'high') {
      return <span className="bg-black text-white px-2 py-1 rounded-full text-xs font-medium">{icon} High</span>;
    } else if (risk === 'medium') {
      return <span className="bg-gray-200 text-black px-2 py-1 rounded-full text-xs font-medium">{icon} Medium</span>;
    } else {
      return <span className="border border-gray-300 text-gray-600 px-2 py-1 rounded-full text-xs font-medium">{icon} Low</span>;
    }
  };

  return (
    <div className="bg-white min-h-screen py-12 px-6">
      {/* Header Section */}
      <header className="text-center mb-8">
        <h1 className="text-3xl font-bold text-black mb-2">Community Reports</h1>
        <p className="text-gray-600">View recent incidents and their risk levels.</p>
      </header>

      {/* Stats Section */}
      <section className="max-w-6xl mx-auto mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white text-black rounded-xl shadow-md p-6 text-center border border-gray-200 hover:shadow-lg transition duration-300 hover:scale-105">
            <ExclamationTriangleIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
            <div className="text-4xl font-bold mb-2">{totalAlertsDisplay}</div>
            <div className="text-lg text-gray-700">Total Alerts</div>
          </div>
          <div className="bg-white text-black rounded-xl shadow-md p-6 text-center border border-gray-200 hover:shadow-lg transition duration-300 hover:scale-105">
            <ShieldCheckIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
            <div className="text-4xl font-bold mb-2">{highRiskAreas}</div>
            <div className="text-lg text-gray-700">High-Risk Areas</div>
          </div>
          <div className="bg-white text-black rounded-xl shadow-md p-6 text-center border border-gray-200 hover:shadow-lg transition duration-300 hover:scale-105">
            <CheckCircleIcon className="w-12 h-12 mx-auto mb-4 text-gray-600" />
            <div className="text-4xl font-bold mb-2">{recentlyVerified}</div>
            <div className="text-lg text-gray-700">Recently Verified</div>
          </div>
        </div>
      </section>

      {/* Filters & Search */}
      <section className="max-w-6xl mx-auto mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="border border-gray-200 rounded-lg p-3 focus:ring-black focus:border-black"
          >
            <option value="">All Types</option>
            {incidentTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="border border-gray-200 rounded-lg p-3 focus:ring-black focus:border-black"
          >
            <option value="">All Risk Levels</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <div className="col-span-2 relative">
            <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search by location or type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="border border-gray-200 rounded-lg p-3 pl-10 w-full focus:ring-black focus:border-black"
            />
          </div>
        </div>
        {loading && (
          <div className="max-w-6xl mx-auto text-center text-gray-500 mt-3">Loading…</div>
        )}
      </section>

      {/* Alerts List */}
      <section className="max-w-6xl mx-auto">
        {filteredAlerts.length === 0 ? (
          <p className="text-center text-gray-500">No verified alerts match your filters.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAlerts.map(alert => (
              <div key={alert.id} className="bg-white shadow-md rounded-xl border border-gray-200 p-4 hover:shadow-lg transition-transform hover:scale-[1.02]">
                <div className="flex items-center justify-between mb-3">
                  {getIcon(alert.type)}
                  {getRiskBadge(alert.riskLevel)}
                </div>
                <h3 className="text-lg font-semibold text-black mb-1">{alert.type}</h3>
                <p className="text-gray-700 mb-2">{alert.location}</p>
                <p className="text-sm text-gray-600 mb-2">{alert.description.length > 100 ? alert.description.substring(0, 100) + '...' : alert.description}</p>
                <p className="text-sm text-gray-500">{new Date(alert.date).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Alerts;
