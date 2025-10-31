import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Report {
  id: number;
  type: string;
  description: string;
  location: string;
  latitude?: number;
  longitude?: number;
  date: string;
  image?: string;
  riskLevel: 'high' | 'medium' | 'low';
  blockIndex?: number;
  hash?: string;
}

export interface Alert extends Report {
  upvotes: number;
  downvotes: number;
  verified: boolean;
}

interface ReportsContextType {
  reports: Report[];
  alerts: Alert[];
  addReport: (report: Omit<Report, 'id' | 'date' | 'riskLevel' | 'blockIndex' | 'hash'>) => Promise<void>;
  updateAlertReactions: (alertId: number, upvotes: number, downvotes: number) => void;
  loading: boolean;
  fetchReports: () => Promise<void>;
}

const ReportsContext = createContext<ReportsContextType | undefined>(undefined);

export const useReports = () => {
  const context = useContext(ReportsContext);
  if (!context) {
    throw new Error('useReports must be used within a ReportsProvider');
  }
  return context;
};

const assignRiskLevel = (type: string): 'high' | 'medium' | 'low' => {
  const highRisk = ['Robbery', 'Assault'];
  const mediumRisk = ['Vandalism', 'Accident'];
  if (highRisk.includes(type)) return 'high';
  if (mediumRisk.includes(type)) return 'medium';
  return 'low';
};

const API_BASE_URL = 'http://localhost:3000';

export const ReportsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch reports from the blockchain database
  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/chain?includeMedia=true`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();
      const blockchain = Array.isArray(result) ? result : result.chain;
      
      // Transform blockchain data to Report format
      const fetchedReports: Report[] = blockchain.map((block: any, index: number) => ({
        id: block.index || index,
        type: block.data?.reportType || 'incident',
        description: block.data?.description || '',
        location: block.data?.location || block.locationDetails?.locationText || '',
        latitude: block.locationDetails?.latitude ?? undefined,
        longitude: block.locationDetails?.longitude ?? undefined,
        date: new Date(block.timestamp).toISOString(),
        riskLevel: (block.riskLevel as 'high' | 'medium' | 'low') || assignRiskLevel(block.data?.reportType || 'incident'),
        blockIndex: block.index,
        hash: block.hash,
        image: block.media && block.media.length > 0 ? block.media[0].fileUrl : undefined
      }));
      
      setReports(fetchedReports);
    } catch (error) {
      console.error('Error fetching reports:', error);
      // Fallback to localStorage if server is unavailable
      const storedReports = localStorage.getItem('reports');
      if (storedReports) {
        setReports(JSON.parse(storedReports));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    // Backup to localStorage
    localStorage.setItem('reports', JSON.stringify(reports));
    const derivedAlerts: Alert[] = reports.map(report => ({
      ...report,
      upvotes: 0,
      downvotes: 0,
      verified: false,
    }));
    setAlerts(derivedAlerts);
  }, [reports]);

  const addReport = async (newReport: Omit<Report, 'id' | 'date' | 'riskLevel' | 'blockIndex' | 'hash'>) => {
    try {
      setLoading(true);
      
      // Prepare form data for the server
      const formData = new FormData();
      formData.append('reporter', 'Anonymous User');
      formData.append('location', newReport.location);
      formData.append('description', newReport.description);
      formData.append('reportType', newReport.type);
      if (typeof newReport.latitude === 'number') {
        formData.append('latitude', String(newReport.latitude));
      }
      if (typeof newReport.longitude === 'number') {
        formData.append('longitude', String(newReport.longitude));
      }
      
      // Add image if provided
      if (newReport.image) {
        // Convert base64 image to file if needed
        if (typeof newReport.image === 'string' && newReport.image.startsWith('data:')) {
          const response = await fetch(newReport.image);
          const blob = await response.blob();
          formData.append('media', blob, 'report-image.jpg');
        }
      }
      
      const response = await fetch(`${API_BASE_URL}/report`, {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      console.log('Report submitted successfully:', result);
      
      // Refresh the reports list to include the new report
      await fetchReports();
      
    } catch (error) {
      console.error('Error submitting report:', error);
      
      // Fallback: Add to local state if server submission fails
      const report: Report = {
        ...newReport,
        id: Date.now(),
        date: new Date().toISOString(),
        riskLevel: assignRiskLevel(newReport.type),
      };
      setReports(prev => [...prev, report]);
      
      throw error; // Re-throw to allow UI to handle the error
    } finally {
      setLoading(false);
    }
  };

  const updateAlertReactions = (alertId: number, upvotes: number, downvotes: number) => {
    setAlerts(prev => prev.map(alert =>
      alert.id === alertId
        ? { ...alert, upvotes, downvotes, verified: upvotes >= 2 }
        : alert
    ));
  };

  return (
    <ReportsContext.Provider value={{ reports, alerts, addReport, updateAlertReactions, loading, fetchReports }}>
      {children}
    </ReportsContext.Provider>
  );
};
