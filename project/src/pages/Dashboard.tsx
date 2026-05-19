import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Activity,
  TrendingUp,
  RefreshCw,
  AlertCircle,
  Plug,
  ChevronRight,
  Clock,
  Battery,
  MapPin,
} from 'lucide-react';
import { APIProvider, Map, AdvancedMarker, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';
import { useStationAccess } from '../hooks/useStationAccess';
import { supabase } from '../lib/supabase';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface Station {
  id: string;
  isOnline: boolean;
  chargePointVendor: string | null;
}

interface Transaction {
  id: number;
  stationId: string;
  transactionId: string;
  isActive: boolean;
  chargingState: string | null;
  totalKwh: number | null;
  totalCost: number | null;
  timeSpentCharging: number | null;
  startTime: string | null;
  endTime: string | null;
  createdAt: string;
}

interface Evse {
  id: number;
  stationId: string;
  removed: boolean | null;
}

interface DashboardData {
  ChargingStations: Station[];
  Transactions: Transaction[];
  Evses: Evse[];
}

interface LocationData {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
}

function DashboardMapBounds({ locations }: { locations: LocationData[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const withCoords = locations.filter((l) => l.latitude != null && l.longitude != null);
    if (withCoords.length === 0) return;

    if (withCoords.length === 1) {
      map.setCenter({ lat: withCoords[0].latitude!, lng: withCoords[0].longitude! });
      map.setZoom(14);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    withCoords.forEach((l) => bounds.extend({ lat: l.latitude!, lng: l.longitude! }));
    map.fitBounds(bounds, { top: 40, bottom: 40, left: 40, right: 40 });
  }, [map, locations]);

  return null;
}

export default function Dashboard() {
  const { data, loading, error, refetch } =
    useGraphQL<DashboardData>(QUERIES.GET_DASHBOARD_STATS);
  const { filterStations, filterByStationId } = useStationAccess();

  const [locations, setLocations] = useState<LocationData[]>([]);
  const [activeInfoWindow, setActiveInfoWindow] = useState<string | null>(null);

  const fetchLocations = useCallback(async () => {
    const { data: locs } = await supabase
      .from('locations')
      .select('id, name, address, city, state, latitude, longitude, is_active')
      .order('name');
    setLocations(locs || []);
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const locationsWithCoords = useMemo(
    () => locations.filter((l) => l.latitude != null && l.longitude != null),
    [locations]
  );

  const defaultCenter = useMemo(() => {
    if (locationsWithCoords.length > 0) {
      return { lat: locationsWithCoords[0].latitude!, lng: locationsWithCoords[0].longitude! };
    }
    return { lat: 24.8607, lng: 67.0742 };
  }, [locationsWithCoords]);

  const stations = filterStations(data?.ChargingStations || []);
  const transactions = filterByStationId(data?.Transactions || []);
  const evses = filterByStationId(data?.Evses || []);

  const onlineStations = stations.filter((s) => s.isOnline).length;
  const offlineStations = stations.length - onlineStations;
  const activeTransactions = transactions.filter((t) => t.isActive);
  const completedTransactions = transactions.filter((t) => !t.isActive);
  const totalEnergy = transactions.reduce((sum, t) => sum + (t.totalKwh || 0), 0);
  const activeEvses = evses.filter((e) => !e.removed).length;
  const inUseEvses = new Set(activeTransactions.map((t) => `${t.stationId}-${t}`)).size;

  const onlinePercent = stations.length > 0 ? Math.round((onlineStations / stations.length) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
          <p className="text-sm text-slate-500 mt-0.5">Real-time charging infrastructure overview</p>
        </div>
        <button
          onClick={refetch}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-red-800">Connection Error</p>
            <p className="text-sm text-red-600 mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Top stat cards - matching the EV Admin reference */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Chargers */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Total Chargers</h3>
            <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center group-hover:bg-teal-100 transition-colors">
              <Zap className="w-4.5 h-4.5 text-teal-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {loading ? <span className="inline-block w-12 h-8 bg-slate-100 rounded animate-pulse" /> : stations.length}
          </p>
          <div className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-500 rounded-full transition-all duration-500"
              style={{ width: `${onlinePercent}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">{onlinePercent}% online</p>
        </div>

        {/* Available / Online */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Available</h3>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
              <Plug className="w-4.5 h-4.5 text-emerald-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {loading ? <span className="inline-block w-12 h-8 bg-slate-100 rounded animate-pulse" /> : onlineStations}
          </p>
          <div className="mt-3 flex items-center gap-4 text-xs">
            <span className="text-emerald-600 font-medium">{onlineStations} Online</span>
            <span className="text-slate-400">{offlineStations} Offline</span>
          </div>
        </div>

        {/* Currently Charging */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Currently</h3>
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
              <Activity className="w-4.5 h-4.5 text-blue-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {loading ? <span className="inline-block w-12 h-8 bg-slate-100 rounded animate-pulse" /> : activeTransactions.length}
          </p>
          <div className="mt-3 flex items-center gap-4 text-xs">
            <span className="text-blue-600 font-medium">{activeTransactions.length} In Use</span>
            <span className="text-slate-400">{activeEvses - inUseEvses} Available</span>
          </div>
        </div>

        {/* Energy Consumed */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow group">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-500">Consumed</h3>
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
              <TrendingUp className="w-4.5 h-4.5 text-amber-600" />
            </div>
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {loading ? <span className="inline-block w-12 h-8 bg-slate-100 rounded animate-pulse" /> : totalEnergy.toFixed(1)}
          </p>
          <p className="text-xs text-slate-400 mt-3">kWh total delivered</p>
        </div>
      </div>

      {/* Locations Map */}
      {GOOGLE_MAPS_API_KEY && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-semibold text-slate-900">Locations</h3>
              {locationsWithCoords.length > 0 && (
                <span className="text-xs text-slate-400 ml-1">{locationsWithCoords.length} pinned</span>
              )}
            </div>
            <Link
              to="/locations"
              className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
            >
              View All <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
            <div className="h-[300px] w-full relative">
              <Map
                defaultCenter={defaultCenter}
                defaultZoom={locationsWithCoords.length > 1 ? 10 : 15}
                mapId="dashboard-locations"
                gestureHandling="cooperative"
                disableDefaultUI={false}
                zoomControl={true}
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={true}
              >
                {locationsWithCoords.map((loc) => (
                  <AdvancedMarker
                    key={loc.id}
                    position={{ lat: loc.latitude!, lng: loc.longitude! }}
                    onClick={() => setActiveInfoWindow(loc.id)}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shadow-lg border-2 border-white ${
                      loc.is_active ? 'bg-teal-500' : 'bg-slate-400'
                    }`}>
                      <MapPin className="w-3.5 h-3.5 text-white" />
                    </div>
                  </AdvancedMarker>
                ))}
                {activeInfoWindow && (() => {
                  const loc = locationsWithCoords.find((l) => l.id === activeInfoWindow);
                  if (!loc) return null;
                  return (
                    <InfoWindow
                      position={{ lat: loc.latitude!, lng: loc.longitude! }}
                      onCloseClick={() => setActiveInfoWindow(null)}
                    >
                      <div className="p-1 min-w-[160px]">
                        <p className="font-semibold text-slate-900 text-sm">{loc.name}</p>
                        {(loc.address || loc.city) && (
                          <p className="text-xs text-slate-500 mt-1">
                            {[loc.address, loc.city, loc.state].filter(Boolean).join(', ')}
                          </p>
                        )}
                        <Link
                          to="/locations"
                          className="mt-2 inline-block text-xs font-medium text-teal-600 hover:text-teal-700"
                        >
                          View Locations
                        </Link>
                      </div>
                    </InfoWindow>
                  );
                })()}
                {locationsWithCoords.length > 0 && (
                  <DashboardMapBounds locations={locationsWithCoords} />
                )}
              </Map>
              {locationsWithCoords.length === 0 && (
                <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-sm text-slate-500 mt-2 font-medium">No locations pinned yet</p>
                    <p className="text-xs text-slate-400 mt-1">Add coordinates to locations to see them here</p>
                  </div>
                </div>
              )}
            </div>
          </APIProvider>
        </div>
      )}

      {/* Two-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Charging Stations summary */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Charging Stations</h3>
            <Link
              to="/stations"
              className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
            >
              View All <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-14 bg-slate-50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="p-4 space-y-1.5">
              <div className="grid grid-cols-3 gap-4 px-3 py-3 bg-slate-50 rounded-lg mb-3">
                <div className="text-center">
                  <p className="text-xl font-bold text-slate-900">{stations.length}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Total</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-emerald-600">{onlineStations}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Online</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-slate-400">{offlineStations}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Offline</p>
                </div>
              </div>
              {stations.slice(0, 5).map((station) => (
                <Link
                  key={station.id}
                  to={`/stations/${encodeURIComponent(station.id)}`}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
                >
                  <div
                    className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                      station.isOnline ? 'bg-emerald-500 shadow-sm shadow-emerald-200' : 'bg-slate-300'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800 truncate group-hover:text-teal-700 transition-colors">
                      {station.id}
                    </p>
                    <p className="text-[11px] text-slate-400">{station.chargePointVendor || 'Unknown'}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition-colors" />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transactions / Charging History */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Charging History</h3>
            <Link
              to="/transactions"
              className="text-xs text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
            >
              View All <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-16 bg-slate-50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="p-12 text-center">
              <Activity className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500 mt-2">No transactions found</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {transactions.slice(0, 6).map((tx) => (
                <Link
                  key={tx.id}
                  to={`/transactions/${tx.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors group"
                >
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      tx.isActive
                        ? 'bg-teal-50 text-teal-600'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {tx.isActive ? (
                      <Battery className="w-5 h-5" />
                    ) : (
                      <Clock className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {tx.stationId}
                      </p>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${
                          tx.isActive
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {tx.isActive ? 'Charging' : 'Done'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(tx.createdAt).toLocaleDateString()} — {tx.timeSpentCharging ? `${Math.round(tx.timeSpentCharging / 60)} min` : '--'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-semibold text-slate-700">
                      {tx.totalKwh ? `${tx.totalKwh.toFixed(1)} kWh` : '--'}
                    </p>
                    {tx.totalCost != null && (
                      <p className="text-xs text-emerald-600 font-medium">${tx.totalCost.toFixed(2)}</p>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition-colors flex-shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* EVSEs / Outlets summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center">
              <Plug className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{activeEvses}</p>
              <p className="text-xs text-slate-400">Total Outlets</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <Activity className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{activeTransactions.length}</p>
              <p className="text-xs text-slate-400">In Use</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-slate-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{completedTransactions.length}</p>
              <p className="text-xs text-slate-400">Completed Sessions</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
