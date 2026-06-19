import React, { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { format } from 'date-fns';
import { Activity, Battery, Compass, MapPin, Signal, Wifi, Clock, Navigation } from 'lucide-react';
import Map from './components/Map';
import { ColotaLocation } from './types';

export default function App() {
  const [locations, setLocations] = useState<ColotaLocation[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // In dev, '/' connects to the Vite+Express server automatically over the same port
    const socket: Socket = io();

    socket.on('connect', () => {
      setConnected(true);
      console.log('Connected to backend WebSocket');
    });

    socket.on('disconnect', () => {
      setConnected(false);
      console.log('Disconnected from backend WebSocket');
    });

    socket.on('history_data', (history: ColotaLocation[]) => {
      setLocations(history);
    });

    socket.on('new_location', (newLocation: ColotaLocation) => {
      setLocations((prev) => {
        const updated = [...prev, newLocation];
        if (updated.length > 100) return updated.slice(updated.length - 100);
        return updated;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const latestLocation = locations[locations.length - 1];

  const renderStatCard = (title: string, value: string | number | undefined, Icon: React.ElementType, unit?: string) => (
    <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50 hover:bg-slate-800 transition-colors">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-slate-400 text-xs font-semibold tracking-wider uppercase">{title}</h3>
        <Icon className="w-4 h-4 text-slate-500" />
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-slate-100">{value !== undefined && value !== null ? value : '--'}</span>
        {unit && value !== undefined && value !== null && <span className="text-slate-400 text-sm font-medium">{unit}</span>}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] w-full bg-slate-950 text-slate-300 font-sans overflow-hidden selection:bg-blue-500/30">
      <aside className="w-full md:w-[340px] flex-shrink-0 border-t md:border-t-0 md:border-r border-slate-800 bg-slate-900/95 backdrop-blur-xl flex flex-col z-10 relative order-2 md:order-1 h-[55vh] md:h-auto shadow-2xl md:shadow-none">
        <header className="p-4 md:p-6 border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center border border-blue-500/30">
              <Navigation className="w-4 h-4 text-blue-400" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Colota Dashboard</h1>
          </div>
          <div className="flex items-center gap-2 mt-2 md:mt-3 pl-1">
            <span className="relative flex h-2.5 w-2.5">
              {connected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${connected ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
            </span>
            <span className="text-[11px] uppercase tracking-widest font-bold">
              {connected ? <span className="text-emerald-400">Server Connected</span> : <span className="text-rose-400">Server Offline</span>}
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-5 custom-scrollbar">
          {latestLocation ? (
            <div className="space-y-5 md:space-y-6">
              <div className="grid grid-cols-2 gap-3">
                {renderStatCard('Battery', latestLocation.battery ?? latestLocation.bat, Battery, '%')}
                {renderStatCard('Speed', latestLocation.speed ?? latestLocation.spd, Activity, 'km/h')}
                {renderStatCard('Altitude', latestLocation.altitude !== undefined ? Math.round(Number(latestLocation.altitude)) : undefined, MapPin, 'm')}
                {renderStatCard('Accuracy', latestLocation.accuracy !== undefined ? Math.round(Number(latestLocation.accuracy)) : undefined, Wifi, 'm')}
              </div>

              <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-800 mt-4 md:mt-6">
                <h3 className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                  <Compass className="w-4 h-4" />
                  Latest Coordinates
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Time (Local)</span>
                    <span className="font-mono text-slate-200">
                      {latestLocation.timestamp ? format(new Date(latestLocation.timestamp), 'HH:mm:ss') : '--:--:--'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Latitude</span>
                    <span className="font-mono text-slate-200">
                      {latestLocation.normalizedLat?.toFixed(6) ?? '--'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Longitude</span>
                    <span className="font-mono text-slate-200">
                      {latestLocation.normalizedLng?.toFixed(6) ?? '--'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-32 md:h-40 flex flex-col items-center justify-center text-center p-2 text-slate-500">
              <Signal className="w-8 h-8 mb-4 opacity-50" />
              <p className="text-sm">Standing by for location telemetry...</p>
            </div>
          )}

          {locations.length > 0 && (
            <div className="mt-6 md:mt-8 border-t border-slate-800 pt-5 md:pt-6">
              <h3 className="text-xs text-slate-500 uppercase tracking-widest font-bold mb-4 flex items-center gap-2">
                Ping History <span className="bg-slate-800 px-2 py-0.5 rounded-md text-slate-400">{locations.length}</span>
              </h3>
              <div className="space-y-2">
                {locations.slice().reverse().map((loc, i) => (
                  <div key={i} className="text-xs p-3 rounded-lg bg-slate-800/30 border border-slate-800 flex items-start gap-3 hover:bg-slate-800/60 transition-colors">
                    <div className="mt-0.5"><Clock className="w-3.5 h-3.5 text-blue-500/70" /></div>
                    <div className="flex-1">
                      <div className="font-mono text-slate-300 flex justify-between">
                        <span>{loc.timestamp ? format(new Date(loc.timestamp), 'HH:mm:ss') : '--'}</span>
                        <span className="text-slate-500">{loc.timestamp ? format(new Date(loc.timestamp), 'MMM d') : ''}</span>
                      </div>
                      <div className="text-slate-500 font-mono mt-1 w-full flex gap-2">
                        <span>{loc.normalizedLat?.toFixed(4)},</span>
                        <span>{loc.normalizedLng?.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 relative bg-[#0f172a] shadow-inner order-1 md:order-2 h-[45vh] md:h-auto">
        <Map locations={locations} />
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #334155;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #475569;
        }
      `}</style>
    </div>
  );
}
