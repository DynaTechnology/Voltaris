import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Activity,
  Clock,
  Plug,
  RefreshCw,
  ChevronRight,
  Battery,
  Info,
  Shield,
} from 'lucide-react';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';
import { useAuth } from '../contexts/AuthContext';

interface StationDetailData {
  ChargingStations_by_pk: {
    id: string;
    pkId: number;
    isOnline: boolean;
    chargePointVendor: string | null;
    chargePointModel: string | null;
    chargePointSerialNumber: string | null;
    firmwareVersion: string | null;
    protocol: string | null;
    iccid: string | null;
    imsi: string | null;
    meterType: string | null;
    meterSerialNumber: string | null;
    createdAt: string;
    updatedAt: string;
    latestOcppMessageTimestamp: string | null;
  } | null;
  Evses: Array<{
    id: number;
    evseId: string | null;
    physicalReference: string | null;
    removed: boolean | null;
    createdAt: string;
    updatedAt: string;
  }>;
  Transactions: Array<{
    id: number;
    transactionId: string;
    isActive: boolean;
    chargingState: string | null;
    evseId: number | null;
    connectorId: number | null;
    timeSpentCharging: number | null;
    totalKwh: number | null;
    totalCost: number | null;
    meterStart: number | null;
    startTime: string | null;
    endTime: string | null;
    stoppedReason: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
}

export default function StationDetail() {
  const { id } = useParams<{ id: string }>();
  const { canAccessStation } = useAuth();
  const { data, loading, error, refetch } = useGraphQL<StationDetailData>(
    QUERIES.GET_STATION_DETAIL,
    { id }
  );

  if (id && !loading && !canAccessStation(id)) {
    return (
      <div className="flex items-center justify-center h-64 animate-fade-in">
        <div className="text-center">
          <Shield className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-slate-500 mt-3 font-medium">Access Denied</p>
          <p className="text-sm text-slate-400 mt-1">You don't have permission to view this station.</p>
          <Link to="/stations" className="text-sm text-teal-600 hover:text-teal-700 mt-3 inline-block">
            Back to Stations
          </Link>
        </div>
      </div>
    );
  }

  const station = data?.ChargingStations_by_pk;
  const evses = data?.Evses || [];
  const transactions = data?.Transactions || [];
  const activeTransactions = transactions.filter((t) => t.isActive);
  const completedTransactions = transactions.filter((t) => !t.isActive);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-40 bg-white rounded-xl border border-slate-200 animate-pulse" />
            ))}
          </div>
          <div className="h-72 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !station) {
    return (
      <div className="space-y-4 animate-fade-in">
        <Link to="/stations" className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="w-4 h-4" />
          Back to Stations
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 font-medium">{error || 'Station not found'}</p>
        </div>
      </div>
    );
  }

  const infoFields = [
    { label: 'Station ID', value: station.id },
    { label: 'Vendor', value: station.chargePointVendor },
    { label: 'Model', value: station.chargePointModel },
    { label: 'Serial', value: station.chargePointSerialNumber },
    { label: 'Firmware', value: station.firmwareVersion },
    { label: 'Protocol', value: station.protocol },
    { label: 'ICCID', value: station.iccid },
    { label: 'IMSI', value: station.imsi },
    { label: 'Meter Type', value: station.meterType },
    { label: 'Meter Serial', value: station.meterSerialNumber },
  ].filter((f) => f.value);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/stations"
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-teal-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Stations
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <h2 className="text-lg font-bold text-slate-900">{station.id}</h2>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              station.isOnline
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                station.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
              }`}
            />
            {station.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
        <button
          onClick={refetch}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Quick stats for this station */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <Plug className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">EVSEs</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{evses.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-teal-500 mb-2">
            <Activity className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Active</span>
          </div>
          <p className="text-2xl font-bold text-teal-600">{activeTransactions.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-400 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Completed</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">{completedTransactions.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-amber-500 mb-2">
            <Battery className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Energy</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {transactions.reduce((sum, t) => sum + (t.totalKwh || 0), 0).toFixed(1)}
            <span className="text-sm font-normal text-slate-400 ml-1">kWh</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content - left 2/3 */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active charging sessions */}
          {activeTransactions.length > 0 && (
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-teal-800 flex items-center gap-2 mb-3">
                <Activity className="w-4 h-4" />
                Active Charging Sessions ({activeTransactions.length})
              </h3>
              <div className="space-y-2">
                {activeTransactions.map((tx) => (
                  <Link
                    key={tx.id}
                    to={`/transactions/${tx.id}`}
                    className="flex items-center justify-between bg-white rounded-lg p-3 border border-teal-100 hover:shadow-sm transition-shadow group"
                  >
                    <div>
                      <span className="text-sm font-mono font-medium text-slate-900">
                        {tx.transactionId?.slice(0, 12) || `#${tx.id}`}
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5">
                        EVSE {tx.evseId || '--'} / Connector {tx.connectorId || '--'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-teal-700 font-medium">
                        {tx.totalKwh ? `${tx.totalKwh.toFixed(2)} kWh` : 'Starting...'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-teal-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* EVSEs / Connectors */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Plug className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900">
                EVSEs & Connectors ({evses.length})
              </h3>
            </div>
            {evses.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No EVSEs registered for this station
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {evses.map((evse) => (
                  <div key={evse.id} className="px-5 py-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        evse.removed ? 'bg-red-50' : 'bg-teal-50'
                      }`}>
                        <Plug className={`w-4 h-4 ${evse.removed ? 'text-red-400' : 'text-teal-600'}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          EVSE {evse.evseId || `#${evse.id}`}
                        </p>
                        <p className="text-xs text-slate-400">
                          {evse.physicalReference ? `Ref: ${evse.physicalReference}` : `DB ID: ${evse.id}`}
                          {evse.removed && ' (removed)'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(evse.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Transaction history - drilldown to individual transactions */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900">
                Transaction History ({transactions.length})
              </h3>
            </div>
            {transactions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No transactions for this station
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {transactions.map((tx) => (
                  <Link
                    key={tx.id}
                    to={`/transactions/${tx.id}`}
                    className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors group"
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      tx.isActive ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-400'
                    }`}>
                      {tx.isActive ? <Activity className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-mono font-medium text-slate-800">
                          {tx.transactionId?.slice(0, 10) || `#${tx.id}`}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            tx.isActive
                              ? 'bg-teal-50 text-teal-700 border border-teal-200'
                              : tx.stoppedReason
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {tx.isActive ? 'Active' : tx.stoppedReason || 'Completed'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {tx.startTime ? new Date(tx.startTime).toLocaleString() : new Date(tx.createdAt).toLocaleString()}
                        {tx.timeSpentCharging ? ` — ${Math.round(tx.timeSpentCharging / 60)} min` : ''}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-medium text-slate-700">
                        {tx.totalKwh ? `${tx.totalKwh.toFixed(2)} kWh` : '--'}
                      </p>
                      {tx.totalCost != null && (
                        <p className="text-xs text-emerald-600">${tx.totalCost.toFixed(2)}</p>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 transition-colors flex-shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar - right 1/3 */}
        <div className="space-y-6">
          {/* Station info card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-slate-400" />
              Station Information
            </h3>
            <dl className="space-y-3">
              {infoFields.map((field) => (
                <div key={field.label}>
                  <dt className="text-[11px] text-slate-400 uppercase tracking-wide">{field.label}</dt>
                  <dd className="text-sm font-medium text-slate-800 mt-0.5 break-all">{field.value}</dd>
                </div>
              ))}
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Registered</dt>
                <dd className="text-sm text-slate-700 mt-0.5">{new Date(station.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Last Update</dt>
                <dd className="text-sm text-slate-700 mt-0.5">{new Date(station.updatedAt).toLocaleString()}</dd>
              </div>
              {station.latestOcppMessageTimestamp && (
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Last OCPP Message</dt>
                  <dd className="text-sm text-slate-700 mt-0.5">
                    {new Date(station.latestOcppMessageTimestamp).toLocaleString()}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
