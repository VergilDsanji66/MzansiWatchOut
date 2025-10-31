import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import {
  GoogleMap,
  Marker,
  HeatmapLayer,
  DirectionsService,
  DirectionsRenderer,
  Autocomplete,
  useJsApiLoader,
  Circle,
} from "@react-google-maps/api";
import { useReports } from "../contexts/ReportsContext";

const containerStyle = { width: "100%", height: "80vh" };
const center = { lat: -23.9045, lng: 29.4689 };

// ---- Detection tuning ----
const SAMPLE_EVERY_METERS = 50;      // sampling along polyline
const HOTSPOT_RADIUS_METERS = 1000;  // 1 km detection radius

// cluster knobs
const HIGH_HOTSPOT_MIN = 2;
const MEDIUM_HOTSPOT_MIN = 5;

export default function Maps() {
  const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey,
    libraries: ["visualization", "places", "geometry"],
  });

  // ---------------- Pull reports ----------------
  const { reports } = useReports();

  const toNum = (v) => {
    if (typeof v === "number") return v;
    if (typeof v === "string") {
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : undefined;
    }
    return undefined;
  };

  const reportsWithCoords = useMemo(() => {
    return (reports || [])
      .map((r) => ({
        ...r,
        latitude: toNum(r && r.latitude),
        longitude: toNum(r && r.longitude),
      }))
      .filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude));
  }, [reports]);

  const riskWeight = (risk) => (risk === "high" ? 3 : risk === "medium" ? 2 : 1);

  const hotspotPoints = useMemo(
    () =>
      reportsWithCoords.map((r) => ({
        lat: r.latitude,
        lng: r.longitude,
        w: riskWeight(r.riskLevel),
        name: r.location || r.type,
        risk: r.riskLevel,
      })),
    [reportsWithCoords]
  );

  // Handle reports without coordinates (optional geocoding kept as-is but silent)
  const missingReports = useMemo(
    () => (reports || []).filter((r) => !toNum(r && r.latitude) && !toNum(r && r.longitude) && r && r.location),
    [reports]
  );

  const geocoderRef = useRef(null);
  const [geocodedPoints, setGeocodedPoints] = useState([]);

  useEffect(() => {
    if (isLoaded && window.google && !geocoderRef.current) {
      geocoderRef.current = new window.google.maps.Geocoder();
    }
  }, [isLoaded]);

  const geocodeAddress = (address) =>
    new Promise((resolve) => {
      try {
        if (!geocoderRef.current) return resolve(null);
        geocoderRef.current.geocode({ address }, (results, status) => {
          if (status === "OK" && results && results[0] && results[0].geometry && results[0].geometry.location) {
            resolve({
              lat: results[0].geometry.location.lat(),
              lng: results[0].geometry.location.lng(),
            });
          } else {
            resolve(null);
          }
        });
      } catch {
        resolve(null);
      }
    });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!isLoaded || !window.google || !missingReports.length) return;
      const batch = missingReports.slice(0, 20);
      const newPoints = [];
      for (const r of batch) {
        const addr = String(r.location).trim();
        if (!addr) continue;
        const cacheKey = `geo:${addr.toLowerCase()}`;
        let cached = null;
        try {
          cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
        } catch {}
        let coords = cached;
        if (!coords) {
          coords = await geocodeAddress(addr);
          if (coords) {
            try {
              localStorage.setItem(cacheKey, JSON.stringify(coords));
            } catch {}
          }
        }
        if (coords) {
          newPoints.push({
            lat: coords.lat,
            lng: coords.lng,
            w: riskWeight(r.riskLevel),
            name: r.location || r.type,
            risk: r.riskLevel,
          });
        }
        if (cancelled) break;
      }
      if (!cancelled && newPoints.length) {
        setGeocodedPoints((prev) => {
          const all = [...prev, ...newPoints];
          const seen = new Set();
          return all.filter((p) => {
            const key = `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, missingReports]);

  const allPoints = useMemo(() => [...hotspotPoints, ...geocodedPoints], [hotspotPoints, geocodedPoints]);

  // ---------------- Map helpers ----------------
  const heatmapData = useMemo(() => {
    if (!window.google) return [];
    return allPoints.map((p) => ({
      location: new window.google.maps.LatLng(p.lat, p.lng),
      weight: p.w ?? 1,
    }));
  }, [allPoints]);

  const mapRef = useRef(null);

  const fitToPoints = useCallback(() => {
    try {
      if (!window.google || !mapRef.current) return;
      const points = allPoints;
      if (!points.length) return;
      const bounds = new window.google.maps.LatLngBounds();
      points.forEach((p) => bounds.extend(new window.google.maps.LatLng(p.lat, p.lng)));
      mapRef.current.fitBounds(bounds);
    } catch {}
  }, [allPoints]);

  const handleMapLoad = useCallback((map) => {
    mapRef.current = map;
    fitToPoints();
  }, [fitToPoints]);

  useEffect(() => {
    fitToPoints();
  }, [fitToPoints]);

  // Geometry helpers
  const toLatLng = (p) => new window.google.maps.LatLng(p.lat, p.lng);
  const dist = (a, b) => window.google.maps.geometry.spherical.computeDistanceBetween(a, b);

  // Cluster/centers by risk
  const computeHotspots = useCallback((points, risk, radius, minCount) => {
    if (!points || !points.length) return [];
    const candidates = points.filter((p) => p.risk === risk);
    const out = [];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const cLL = toLatLng(c);
      let count = 0;
      for (let j = 0; j < candidates.length; j++) {
        const dLL = toLatLng(candidates[j]);
        if (dist(cLL, dLL) <= radius) count++;
      }
      if ((risk === "high" && count > minCount) || (risk === "medium" && count > minCount)) {
        const isNearExisting = out.some((h) => dist(toLatLng(h), cLL) <= radius / 2);
        if (!isNearExisting) out.push({ lat: c.lat, lng: c.lng, risk });
      }
    }
    return out;
  }, []);

  const highHotspots = useMemo(() => {
    if (!isLoaded || !window.google) return [];
    return computeHotspots(allPoints, "high", HOTSPOT_RADIUS_METERS, HIGH_HOTSPOT_MIN);
  }, [isLoaded, allPoints, computeHotspots]);

  const mediumHotspots = useMemo(() => {
    if (!isLoaded || !window.google) return [];
    return computeHotspots(allPoints, "medium", HOTSPOT_RADIUS_METERS, MEDIUM_HOTSPOT_MIN);
  }, [isLoaded, allPoints, computeHotspots]);

  // Treat every single high-risk report as an avoid spot too
  const highReportZones = useMemo(
    () => allPoints.filter((p) => p.risk === "high").map((p) => ({ lat: p.lat, lng: p.lng, risk: "high" })),
    [allPoints]
  );

  const highZones = useMemo(() => {
    const z = [...highHotspots, ...highReportZones];
    if (!z.length || !window.google) return z;
    const merged = [];
    for (const candidate of z) {
      const near = merged.some(
        (m) => dist(new window.google.maps.LatLng(m.lat, m.lng), new window.google.maps.LatLng(candidate.lat, candidate.lng)) <= 50
      );
      if (!near) merged.push(candidate);
    }
    return merged;
  }, [highHotspots, highReportZones]);

  // Route metrics
  const routeDistance = (route) =>
    (route.legs || []).reduce((sum, leg) => sum + ((leg.distance && leg.distance.value) || 0), 0);
  const routeEta = (route) =>
    (route.legs || []).reduce((sum, leg) => sum + ((leg.duration && leg.duration.value) || 0), 0);

  // Check if a route passes near zones (sampled in meters)
  const isRouteNearZones = (route, zones, radius) => {
    const path = route.overview_path;
    if (!path || !path.length || !zones || !zones.length) return false;

    for (let i = 0; i < path.length - 1; i++) {
      const start = path[i];
      const end = path[i + 1];
      const segLen = dist(start, end);
      const steps = Math.max(1, Math.floor(segLen / SAMPLE_EVERY_METERS));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const p = window.google.maps.geometry.spherical.interpolate(start, end, t);
        for (const z of zones) {
          if (dist(p, toLatLng(z)) <= radius) return true;
        }
      }
    }
    return false;
  };

  // ---------------- Inputs & Directions ----------------
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [directions, setDirections] = useState(null);

  // Route indices we will display simultaneously (up to 3)
  const [displayRouteIndices, setDisplayRouteIndices] = useState([]);

  const originAuto = useRef(null);
  const destAuto = useRef(null);

  const handleOriginChanged = () => {
    const place = originAuto.current && originAuto.current.getPlace && originAuto.current.getPlace();
    if (place && place.geometry && place.geometry.location) {
      setOrigin({ lat: place.geometry.location.lat(), lng: place.geometry.location.lng() });
      setDirections(null);
      setDisplayRouteIndices([]);
    }
  };
  const handleDestChanged = () => {
    const place = destAuto.current && destAuto.current.getPlace && destAuto.current.getPlace();
    if (place && place.geometry && place.geometry.location) {
      setDestination({ lat: place.geometry.location.lat(), lng: place.geometry.location.lng() });
      setDirections(null);
      setDisplayRouteIndices([]);
    }
  };

  // Build request
  const buildRequest = () => ({
    origin,
    destination,
    travelMode: window.google.maps.TravelMode.DRIVING,
    provideRouteAlternatives: true,
  });

  // Classify & pick up to 3 routes: fastest (may be risky) + up to two safest
  const handleDirectionsCallback = useCallback(
    (response) => {
      if (!response || response.status !== "OK") {
        console.error("Directions request failed:", response);
        return;
      }
      const routes = response.routes || [];
      if (!routes.length) {
        setDirections(response);
        setDisplayRouteIndices([]);
        return;
      }

      // Annotate routes
      const annotated = routes.map((r, i) => ({
        index: i,
        distance: routeDistance(r),
        eta: routeEta(r),
        risky: isRouteNearZones(r, highZones, HOTSPOT_RADIUS_METERS),
      }));

      // Fastest overall
      annotated.sort((a, b) => a.distance - b.distance || a.eta - b.eta);
      const fastest = annotated[0];

      // Safest (avoid hotspots), excluding the fastest if it's already safe or not
      const safeCandidates = annotated.filter((x) => !x.risky && x.index !== fastest.index);
      const safestTwo = safeCandidates.slice(0, 2);

      // Build display list: fastest first (blue), then up to two safest (greens)
      let indices = [fastest.index, ...safestTwo.map((x) => x.index)];

      // If we have < 3, add the next best distinct routes (even if risky) until we have up to 3
      if (indices.length < 3) {
        for (const r of annotated) {
          if (indices.includes(r.index)) continue;
          indices.push(r.index);
          if (indices.length === 3) break;
        }
      }

      setDirections(response);
      setDisplayRouteIndices(indices);
    },
    [highZones]
  );

  if (loadError) return <div>Failed to load Google Maps.</div>;
  if (!isLoaded) return <div>Loading map...</div>;

  return (
    <div className="relative w-full">
      {/* Search UI - Positioned absolutely on the map like Google Maps */}
      <div className="absolute top-4 left-4 z-10 bg-white rounded-lg shadow-lg p-4 max-w-md">
        <form className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-blue-500 flex-shrink-0"></div>
            <Autocomplete onLoad={(a) => (originAuto.current = a)} onPlaceChanged={handleOriginChanged}>
              <input 
                type="text" 
                placeholder="Enter origin" 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </Autocomplete>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0"></div>
            <Autocomplete onLoad={(a) => (destAuto.current = a)} onPlaceChanged={handleDestChanged}>
              <input 
                type="text" 
                placeholder="Enter destination" 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </Autocomplete>
          </div>

          <div className="flex space-x-2 pt-2">
            <button
              type="button"
              onClick={() => {
                if (origin && destination) {
                  // This will trigger the directions service
                  setDirections(null);
                  setDisplayRouteIndices([]);
                }
              }}
              className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition duration-200 text-sm font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={!origin || !destination}
            >
              Get Routes
            </button>
            
            <button
              type="button"
              onClick={() => {
                setOrigin(null);
                setDestination(null);
                setDirections(null);
                setDisplayRouteIndices([]);
                // Clear input fields
                if (originAuto.current) originAuto.current = null;
                if (destAuto.current) destAuto.current = null;
              }}
              className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition duration-200 text-sm font-medium"
            >
              Clear
            </button>
          </div>
        </form>

        {/* Legend inside search box */}
        {directions && displayRouteIndices.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <div className="text-xs text-gray-600 font-medium mb-2">Route Legend:</div>
            <div className="space-y-1">
              <div className="flex items-center text-xs">
                <div className="w-4 h-1 bg-[#ff8c00] mr-2"></div>
                <span>Fastest (may pass hotspots)</span>
              </div>
              <div className="flex items-center text-xs">
                <div className="w-4 h-1 bg-[#00b300] mr-2"></div>
                <span>Safer alternative</span>
              </div>
              <div className="flex items-center text-xs">
                <div className="w-4 h-1 bg-[#00b3b3] mr-2"></div>
                <span>Safer alternative 2</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Map Container */}
      <GoogleMap 
        mapContainerStyle={containerStyle} 
        center={center} 
        zoom={13} 
        onLoad={handleMapLoad}
        options={{
          // Optional: Add some padding to prevent markers from being hidden under search box
          gestureHandling: "greedy",
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
          fullscreenControlOptions: {
            position: window.google?.maps?.ControlPosition?.LEFT_BOTTOM
          }
        }}
      >
        {/* Heatmap from reports */}
        {heatmapData.length > 0 && <HeatmapLayer data={heatmapData} options={{ radius: 35, opacity: 0.7 }} />}

        
        {/* Medium risk hotspots */}
        {mediumHotspots.map((h, i) => (
          <Circle
            key={`mh-${i}`}
            center={{ lat: h.lat, lng: h.lng }}
            radius={HOTSPOT_RADIUS_METERS}
            options={{ fillColor: "#ff8c00", fillOpacity: 0.15, strokeColor: "#ff8c00", strokeOpacity: 0.8, strokeWeight: 2 }}
          />
        ))}

        {/* Mark raw points (optional) */}
        {allPoints.map((p, i) => (
          <Marker 
            key={i} 
            position={{ lat: p.lat, lng: p.lng }} 
            title={`${p.name || "Reported incident"} (${p.risk || ""})`}
            icon={{
              url: `data:image/svg+xml;base64,${btoa(`
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="10" cy="10" r="8" fill="${p.risk === 'high' ? '#dc2626' : p.risk === 'medium' ? '#f59e0b' : '#10b981'}" stroke="white" stroke-width="2"/>
                </svg>
              `)}`,
              scaledSize: new window.google.maps.Size(20, 20),
            }}
          />
        ))}

        {/* Request directions when both ends present */}
        {origin && destination && !directions && (
          <DirectionsService options={buildRequest()} callback={handleDirectionsCallback} />
        )}

        {/* Render up to 3 routes simultaneously */}
        {directions &&
          displayRouteIndices.map((idx, i) => (
            <DirectionsRenderer
              key={`route-${idx}`}
              options={{
                directions,
                routeIndex: idx,
                suppressMarkers: false,
                polylineOptions: {
                  strokeColor: i === 0 ? "#ff8c00" : i === 1 ? "#00b300" : "#00b3b3",
                  strokeOpacity: 0.95,
                  strokeWeight: 6,
                },
                markerOptions: {
                  opacity: 0.8,
                }
              }}
            />
          ))}
      </GoogleMap>

      {/* Bottom info panel */}
      <div className="absolute bottom-4 left-4 z-10 bg-white rounded-lg shadow-lg px-4 py-2 text-sm text-gray-600">
        {allPoints.length === 0 ? (
          "No geotagged reports yet."
        ) : (
          `${allPoints.length} incident reports loaded • ${highZones.length} high-risk zones`
        )}
      </div>
    </div>
  );
}