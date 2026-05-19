import { RefreshCw, Server, Wifi, WifiOff, Zap, Plug, Activity } from 'lucide-react';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';
import { useStationAccess } from '../hooks/useStationAccess';

interface Station {
  id: string;
  isOnline: boolean;
  chargePointVendor: string | null;
}

interface Transaction {
  id: number;
  stationId: string;
  isActive: boolean;
  totalKwh: number | null;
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

export default function Information() {
  const { data, loading, error, refetch } =
    useGraphQL<DashboardData>(QUERIES.GET_DASHBOARD_STATS);
  const { filterStations, filterByStationId } = useStationAccess();

  const stations = filterStations(data?.ChargingStations || []);
  const transactions = filterByStationId(data?.Transactions || []);
  const evses = filterByStationId(data?.Evses || []);

  const onlineStations = stations.filter((s) => s.isOnline).length;
  const offlineStations = stations.length - onlineStations;
  const activeEvses = evses.filter((e) => !e.removed).length;
  const activeTransactions = transactions.filter((t) => t.isActive).length;
  const totalEnergy = transactions.reduce((sum, t) => sum + (t.totalKwh || 0), 0);

  const onlinePercent = stations.length > 0 ? Math.round((onlineStations / stations.length) * 100) : 0;
  const offlinePercent = stations.length > 0 ? Math.round((offlineStations / stations.length) * 100) : 0;

  const vendorBreakdown = stations.reduce<Record<string, number>>((acc, s) => {
    const vendor = s.chargePointVendor || 'Unknown';
    acc[vendor] = (acc[vendor] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Information</h2>
          <p className="text-sm text-slate-500 mt-0.5">System overview and infrastructure breakdown</p>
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
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Managing card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-5">
          <Server className="w-5 h-5 text-slate-500" />
          <h3 className="text-base font-semibold text-slate-900">Managing</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-900">
              {loading ? <span className="inline-block w-8 h-8 bg-slate-100 rounded animate-pulse" /> : stations.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">Stations</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-900">
              {loading ? <span className="inline-block w-8 h-8 bg-slate-100 rounded animate-pulse" /> : activeEvses}
            </p>
            <p className="text-xs text-slate-400 mt-1">Outlets</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-teal-600">
              {loading ? <span className="inline-block w-8 h-8 bg-slate-100 rounded animate-pulse" /> : activeTransactions}
            </p>
            <p className="text-xs text-slate-400 mt-1">In Use</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-slate-400">
              {loading ? <span className="inline-block w-8 h-8 bg-slate-100 rounded animate-pulse" /> : (activeEvses - activeTransactions)}
            </p>
            <p className="text-xs text-slate-400 mt-1">Not In Use</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Station Availability */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Station Availability</h3>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <div className="flex items-center gap-2">
                  <Wifi className="w-4 h-4 text-emerald-500" />
                  <span className="text-slate-700">Online</span>
                </div>
                <span className="font-semibold text-slate-900">{onlineStations}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${onlinePercent}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">{onlinePercent}%</p>
            </div>
            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <div className="flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-red-400" />
                  <span className="text-slate-700">Offline</span>
                </div>
                <span className="font-semibold text-slate-900">{offlineStations}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-400 rounded-full transition-all duration-500"
                  style={{ width: `${offlinePercent}%` }}
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">{offlinePercent}%</p>
            </div>
          </div>
        </div>

        {/* Vendor breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-4">Vendors</h3>
          {Object.keys(vendorBreakdown).length === 0 ? (
            <p className="text-sm text-slate-400">No data available</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(vendorBreakdown).map(([vendor, count]) => (
                <div key={vendor} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-teal-500" />
                    <span className="text-sm text-slate-700">{vendor}</span>
                  </div>
                  <span className="text-sm font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Energy consumed */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-amber-500" />
          <h3 className="text-base font-semibold text-slate-900">Consumed</h3>
        </div>
        <div className="flex items-baseline gap-2">
          <p className="text-4xl font-bold text-slate-900">
            {loading ? <span className="inline-block w-24 h-10 bg-slate-100 rounded animate-pulse" /> : totalEnergy.toFixed(1)}
          </p>
          <span className="text-lg text-slate-400">kWh</span>
        </div>
        <p className="text-xs text-slate-400 mt-1">Total energy delivered across all transactions</p>
      </div>

      {/* Outlet breakdown */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Plug className="w-5 h-5 text-blue-500" />
          <h3 className="text-base font-semibold text-slate-900">Outlets by Station</h3>
        </div>
        {evses.length === 0 ? (
          <p className="text-sm text-slate-400">No EVSEs registered</p>
        ) : (
          <div className="space-y-2">
            {Object.entries(
              evses.reduce<Record<string, number>>((acc, e) => {
                if (!e.removed) {
                  acc[e.stationId] = (acc[e.stationId] || 0) + 1;
                }
                return acc;
              }, {})
            ).map(([stationId, count]) => (
              <div key={stationId} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-slate-50 transition-colors">
                <span className="text-sm text-slate-700">{stationId}</span>
                <span className="text-sm font-semibold text-slate-900">{count} outlets</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
