import React from 'react';

interface Report {
  id: number;
  type: string;
  location: string;
  verified: boolean;
}

interface Alert {
  id: number;
  type: string;
  location: string;
}

interface MapComponentProps {
  reports?: Report[];
  alerts?: Alert[];
}

const MapComponent: React.FC<MapComponentProps> = ({ reports = [], alerts = [] }) => {
  const handlePinClick = (item: Report | Alert) => {
    alert(`${item.type} at ${item.location}`);
  };

  return (
    <div className="w-full h-64 bg-white rounded-xl relative overflow-hidden shadow-sm border border-gray-200">
      {/* Placeholder map background */}
      <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-300 opacity-50"></div>
      <div className="absolute inset-0 flex items-center justify-center text-gray-600 font-semibold">
        Limpopo Region Map
      </div>

      {/* Pins for reports - positioned randomly for demo */}
      {reports.map((report, index) => {
        // Simple positioning based on index for demo purposes
        const x = 20 + (index * 15) % 60; // Spread across map
        const y = 20 + (index * 13) % 60;
        return (
          <button
            key={`report-${report.id}`}
            onClick={() => handlePinClick(report)}
            className="absolute w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-md hover:bg-red-600 transition"
            style={{ left: `${x}%`, top: `${y}%` }}
            title={`${report.type} at ${report.location}`}
          ></button>
        );
      })}

      {/* Pins for alerts - positioned randomly for demo */}
      {alerts.map((alert, index) => {
        const x = 30 + (index * 17) % 50;
        const y = 30 + (index * 11) % 50;
        return (
          <button
            key={`alert-${alert.id}`}
            onClick={() => handlePinClick(alert)}
            className="absolute w-4 h-4 bg-orange-500 rounded-full border-2 border-white shadow-md hover:bg-orange-600 transition"
            style={{ left: `${x}%`, top: `${y}%` }}
            title={`${alert.type} at ${alert.location}`}
          ></button>
        );
      })}

      <div className="absolute bottom-2 left-2 text-xs text-gray-600">
        {reports.length} reports, {alerts.length} alerts
      </div>
    </div>
  );
};

export default MapComponent;
