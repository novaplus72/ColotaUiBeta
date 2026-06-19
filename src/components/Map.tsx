import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ColotaLocation } from '../types';

// Fix for default marker icon in Leaflet missing gracefully in Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const ChangeView = ({ positions }: { positions: [number, number][] }) => {
  const map = useMap();
  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      // Small timeout ensures container is fully rendered before fitting
      setTimeout(() => {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      }, 100);
    }
  }, [positions, map]);
  return null;
};

interface MapProps {
  locations: ColotaLocation[];
}

export default function Map({ locations }: MapProps) {
  const validLocations = locations.filter(loc => loc.normalizedLat !== undefined && loc.normalizedLng !== undefined);
  const positions: [number, number][] = validLocations.map(loc => [loc.normalizedLat!, loc.normalizedLng!]);
  
  if (positions.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-slate-900 border-l border-slate-800">
        <svg className="w-16 h-16 mb-4 opacity-30 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <p className="text-lg text-slate-300 mt-2">No location data available yet</p>
        <p className="text-sm opacity-60 mt-2 text-center max-w-sm">
          Awaiting payload from the Colota app on your mobile device.
          Make sure Colota is pointing its webhook to this server's /api/location endpoint.
        </p>
      </div>
    );
  }

  const latestPos = positions[positions.length - 1];
  const latestLoc = validLocations[validLocations.length - 1];

  return (
    <div className="w-full h-full relative z-0">
      <MapContainer
        center={latestPos}
        zoom={14}
        className="w-full h-full"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://osm.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles-dark" 
        />
        
        {positions.length > 1 && (
          <Polyline positions={positions} color="#3b82f6" weight={4} opacity={0.6} />
        )}
        
        <Marker position={latestPos}>
          <Popup>
            <div className="text-sm font-sans">
              <strong className="block mb-1 text-slate-800">Latest Ping</strong>
              {latestLoc.speed !== undefined && <div className="text-slate-600">Speed: {latestLoc.speed} {latestLoc.spd ? 'm/s' : ''}</div>}
              {latestLoc.battery !== undefined && <div className="text-slate-600">Battery: {latestLoc.battery}%</div>}
              {latestLoc.accuracy !== undefined && <div className="text-slate-600">Accuracy: {latestLoc.accuracy}m</div>}
            </div>
          </Popup>
        </Marker>
        
        <ChangeView positions={positions} />
      </MapContainer>
      
      {/* Dark mode filter for the map layer */}
      <style>{`
        .leaflet-container {
          background-color: #0f172a;
        }
        /* A classic mapbox-like dark filter for generic openstreetmap tiles */
        .map-tiles-dark {
          filter: brightness(0.6) invert(1) contrast(3) hue-rotate(200deg) saturate(0.3) brightness(0.7);
        }
        .leaflet-popup-content-wrapper {
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}
