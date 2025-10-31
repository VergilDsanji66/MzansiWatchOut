import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleMap, Marker, useJsApiLoader } from '@react-google-maps/api';

interface LocationPickerProps {
  // Called when the marker is moved or initialized
  onChange: (data: { latitude: number; longitude: number; addressText: string }) => void;
}

const containerStyle = { width: '100%', height: '320px' };
const defaultCenter = { lat: -23.9045, lng: 29.4689 }; // Limpopo region

const LocationPicker: React.FC<LocationPickerProps> = ({ onChange }) => {
  const googleMapsApiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: googleMapsApiKey ?? '',
  });

  const [center, setCenter] = useState(defaultCenter);
  const [markerPos, setMarkerPos] = useState(defaultCenter);
  const geocoderRef = useRef<any>(null);

  useEffect(() => {
    if (isLoaded && (window as any).google && !(geocoderRef.current)) {
      geocoderRef.current = new (window as any).google.maps.Geocoder();
    }
  }, [isLoaded]);

  // Try to center on the user's current location once map loads
  useEffect(() => {
    if (!isLoaded || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCenter(coords);
        setMarkerPos(coords);
        reverseGeocode(coords.lat, coords.lng);
      },
      () => {
        // keep default center, still emit default
        reverseGeocode(defaultCenter.lat, defaultCenter.lng);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [isLoaded]);

  const reverseGeocode = useCallback((lat: number, lng: number) => {
    const geocoder = geocoderRef.current;
    if (!geocoder) {
      onChange({ latitude: lat, longitude: lng, addressText: `${lat.toFixed(6)},${lng.toFixed(6)}` });
      return;
    }
    geocoder.geocode({ location: { lat, lng } }, (results: any[], status: string) => {
      if (status === 'OK' && results && results.length > 0) {
        onChange({ latitude: lat, longitude: lng, addressText: results[0].formatted_address });
      } else {
        onChange({ latitude: lat, longitude: lng, addressText: `${lat.toFixed(6)},${lng.toFixed(6)}` });
      }
    });
  }, [onChange]);

  const onDragEnd = useCallback((e: any) => {
    const latLng = e?.latLng;
    const lat = latLng?.lat?.();
    const lng = latLng?.lng?.();
    if (typeof lat === 'number' && typeof lng === 'number') {
      const pos = { lat, lng };
      setMarkerPos(pos);
      reverseGeocode(lat, lng);
    }
  }, [reverseGeocode]);

  if (loadError) {
    return (
      <div className="text-red-700 bg-red-50 border border-red-200 rounded-md p-3">
        Failed to load Google Maps. Ensure VITE_GOOGLE_MAPS_API_KEY is set.
      </div>
    );
  }

  if (!isLoaded) {
    return <div className="text-gray-600">Loading map…</div>;
  }

  return (
    <div className="space-y-2">
      <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={14}>
        <Marker position={markerPos} draggable onDragEnd={onDragEnd} />
      </GoogleMap>
      <div className="text-xs text-gray-600">Drag the marker to the exact location of the incident.</div>
    </div>
  );
};

export default LocationPicker;
