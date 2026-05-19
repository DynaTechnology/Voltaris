import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Search, RefreshCw, ChevronRight, Wifi, WifiOff, Server } from 'lucide-react';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';
import { useStationAccess } from '../hooks/useStationAccess';

interface Station {
  id: string;
  pkId: number;
  isOnline: boolean;
  chargePointVendor: string | null;
  chargePointModel: string | null;
  firmwareVersion: string | null;
  protocol: string | null;
  createdAt: string;
  updatedAt: string;
  latestOcppMessageTimestamp: string | null;
}

interface Boot {
  id: string;
  status: string;
  lastBootTime: string | null;
}

interface StationsData {
  ChargingStations: Station[];
}

interface BootsData {
  Boots: Boot[];
}

export default function Stations() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'online' | 'offline'>('all');
  const { filterStations } = useStationAccess();

  const { data: stationsData, loading, error, refetch } =
    useGraphQL<StationsData>(QUERIES.GET_CHARGING_STATIONS);
  const { data: bootsData } = useGraphQL<BootsData>(QUERIES.GET_BOOTS);

  const stations = filterStations(stationsData?.ChargingStations || []);
  const boots = bootsData?.Boots || [];

  const getBootStatus = (stationId: string) => {
    return boots.find((b) => b.id === stationId);
  };

  const filteredStations = stations.filter((station) => {
    const matchesSearch =
      station.id.toLowerCase().includes(search.toLowerCase()) ||
      (station.chargePointVendor || '').toLowerCase().includes(search.toLowerCase()) ||
      (station.chargePointModel || '').toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'online' && station.isOnline) ||
      (filter === 'offline' && !station.isOnline);
    return matchesSearch && matchesFilter;
  });

  const onlineCount = stations.filter((s) => s.isOnline).length;
  const offlineCount = stations.filter((s) => !s.isOnline).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Charging Stations</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {stations.length} stations — {onlineCount} online, {offlineCount} offline
          </p>
        </div>
        <button
          onClick={refetch}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm self-start"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Quick stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
            <Server className="w-5 h-5 text-slate-500" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{stations.length}</p>
            <p className="text-[11px] text-slate-400">Total</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
            <Wifi className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-emerald-600">{onlineCount}</p>
            <p className="text-[11px] text-slate-400">Online</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
            <WifiOff className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <p className="text-xl font-bold text-red-500">{offlineCount}</p>
            <p className="text-[11px] text-slate-400">Offline</p>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by station ID, vendor, or model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
          />
        </div>
        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {(['all', 'online', 'offline'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-all ${
                filter === f
                  ? 'bg-teal-50 text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Station cards */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filteredStations.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Zap className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-slate-500 mt-3">No stations found</p>
          <p className="text-sm text-slate-400 mt-1">
            {search ? 'Try a different search term' : 'No stations have been registered yet'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredStations.map((station) => {
            const boot = getBootStatus(station.id);
            return (
              <Link
                key={station.id}
                to={`/stations/${encodeURIComponent(station.id)}`}
                className="group bg-white rounded-xl border border-slate-200 p-5 hover:shadow-lg hover:border-slate-300 transition-all duration-200"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-lg flex items-center justify-center ${
                        station.isOnline
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {station.isOnline ? (
                        <Wifi className="w-5 h-5" />
                      ) : (
                        <WifiOff className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                        {station.id}
                      </p>
                      <span
                        className={`inline-flex items-center text-xs font-medium mt-0.5 ${
                          station.isOnline ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            station.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
                          }`}
                        />
                        {station.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 group-hover:translate-x-0.5 transition-all" />
                </div>

                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-y-2.5 gap-x-4">
                  {station.chargePointVendor && (
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">Vendor</p>
                      <p className="text-xs font-medium text-slate-700 mt-0.5 truncate">{station.chargePointVendor}</p>
                    </div>
                  )}
                  {station.chargePointModel && (
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">Model</p>
                      <p className="text-xs font-medium text-slate-700 mt-0.5 truncate">{station.chargePointModel}</p>
                    </div>
                  )}
                  {station.protocol && (
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">Protocol</p>
                      <p className="text-xs font-medium text-slate-700 mt-0.5">{station.protocol}</p>
                    </div>
                  )}
                  {boot && (
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wide">Boot</p>
                      <p className="text-xs font-medium text-slate-700 mt-0.5">{boot.status}</p>
                    </div>
                  )}
                  {!station.chargePointVendor && !station.protocol && (
                    <div className="col-span-2">
                      <p className="text-[10px] text-slate-400">
                        Last seen: {station.latestOcppMessageTimestamp
                          ? new Date(station.latestOcppMessageTimestamp).toLocaleString()
                          : new Date(station.updatedAt).toLocaleString()}
                      </p>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
