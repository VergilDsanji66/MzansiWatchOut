const DBSCAN = require('density-clustering').DBSCAN;

class Analytics {
  // Run DBSCAN clustering on reports
  clusterReports(reports) {
    const dataset = reports.map(r => [r.coords.lng, r.coords.lat]);
    const dbscan = new DBSCAN();
    // Parameters: epsilon (distance), minPoints
    const clusters = dbscan.run(dataset, 0.01, 2); // Adjust epsilon for km distance
    return clusters;
  }

  // Mark verified reports based on clusters
  markVerified(reports, clusters) {
    const verifiedIds = new Set();
    clusters.forEach(cluster => {
      if (cluster.length >= 2) {
        cluster.forEach(pointIndex => {
          verifiedIds.add(reports[pointIndex].id);
        });
      }
    });
    return reports.map(r => ({ ...r, verified: verifiedIds.has(r.id) }));
  }

  // Simple risk prediction based on recent counts
  predictRisk(reports, days = 7) {
    const now = new Date();
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const recent = reports.filter(r => new Date(r.timestamp) > cutoff);
    const locationCounts = {};
    recent.forEach(r => {
      locationCounts[r.location] = (locationCounts[r.location] || 0) + 1;
    });
    return Object.entries(locationCounts).map(([location, count]) => ({
      location,
      riskLevel: count > 2 ? 'High' : count > 1 ? 'Medium' : 'Low',
      riskScore: count * 20, // Simple score
      trend: 'Stable' // For demo
    }));
  }

  // Aggregate coords for heatmap
  getHeatmapData(reports) {
    const heatmap = {};
    reports.forEach(r => {
      const key = `${r.coords.lat.toFixed(2)},${r.coords.lng.toFixed(2)}`;
      heatmap[key] = (heatmap[key] || 0) + 1;
    });
    return Object.entries(heatmap).map(([coord, count]) => ({
      coords: coord.split(',').map(Number),
      count
    }));
  }
}

module.exports = Analytics;
