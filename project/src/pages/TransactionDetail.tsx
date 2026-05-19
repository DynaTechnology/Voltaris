import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Activity,
  Clock,
  Zap,
  Battery,
  RefreshCw,
  Gauge,
  BarChart3,
} from 'lucide-react';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';

interface MeterValue {
  id: number;
  sampledValue: unknown;
  timestamp: string | null;
  connectorId: number | null;
  createdAt: string;
}

interface TransactionEvent {
  id: number;
  createdAt: string;
}

interface TransactionDetailData {
  Transactions_by_pk: {
    id: number;
    stationId: string;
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
    remoteStartId: number | null;
    createdAt: string;
    updatedAt: string;
    MeterValues: MeterValue[];
    TransactionEvents: TransactionEvent[];
  } | null;
}

function formatSampledValue(sampledValue: unknown): Array<{ measurand: string; value: string; unit: string }> {
  if (!sampledValue) return [];
  try {
    const arr = Array.isArray(sampledValue) ? sampledValue : [sampledValue];
    return arr.map((sv: Record<string, unknown>) => ({
      measurand: (sv.measurand as string) || 'Energy.Active.Import.Register',
      value: String(sv.value || '0'),
      unit: (sv.unitOfMeasure as Record<string, string>)?.unit || (sv.unit as string) || 'Wh',
    }));
  } catch {
    return [];
  }
}

export default function TransactionDetail() {
  const { id } = useParams<{ id: string }>();
  const txId = Number(id);

  const { data, loading, error, refetch } = useGraphQL<TransactionDetailData>(
    QUERIES.GET_TRANSACTION_DETAIL,
    { id: txId }
  );

  const tx = data?.Transactions_by_pk;

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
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

  if (error || !tx) {
    return (
      <div className="space-y-4 animate-fade-in">
        <Link to="/transactions" className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
          <ArrowLeft className="w-4 h-4" />
          Back to Transactions
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 font-medium">{error || 'Transaction not found'}</p>
        </div>
      </div>
    );
  }

  const duration = tx.timeSpentCharging ? Math.round(tx.timeSpentCharging / 60) : null;
  const meterValues = tx.MeterValues || [];
  const events = tx.TransactionEvents || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/transactions"
            className="text-sm text-slate-500 hover:text-teal-600 transition-colors"
          >
            Transactions
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <Link
            to={`/stations/${encodeURIComponent(tx.stationId)}`}
            className="text-sm text-slate-500 hover:text-teal-600 transition-colors"
          >
            {tx.stationId}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
          <h2 className="text-lg font-bold text-slate-900">
            {tx.transactionId?.slice(0, 12) || `Transaction #${tx.id}`}
          </h2>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              tx.isActive
                ? 'bg-teal-50 text-teal-700 border border-teal-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                tx.isActive ? 'bg-teal-500 animate-pulse' : 'bg-slate-400'
              }`}
            />
            {tx.isActive ? 'Charging' : tx.stoppedReason || 'Completed'}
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

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-teal-500 mb-2">
            <Battery className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Energy</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {tx.totalKwh != null ? tx.totalKwh.toFixed(2) : '--'}
            <span className="text-sm font-normal text-slate-400 ml-1">kWh</span>
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-blue-500 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Duration</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {duration != null ? duration : '--'}
            <span className="text-sm font-normal text-slate-400 ml-1">min</span>
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-emerald-500 mb-2">
            <Zap className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Cost</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {tx.totalCost != null ? `$${tx.totalCost.toFixed(2)}` : '--'}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-amber-500 mb-2">
            <Gauge className="w-4 h-4" />
            <span className="text-[11px] font-medium uppercase tracking-wide">Meter Start</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {tx.meterStart != null ? tx.meterStart.toFixed(1) : '--'}
            <span className="text-sm font-normal text-slate-400 ml-1">Wh</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Meter Values - the deepest drilldown */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-900">
                Meter Values ({meterValues.length})
              </h3>
            </div>
            {meterValues.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No meter values recorded for this transaction
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left text-[11px] font-medium text-slate-500 uppercase tracking-wider px-5 py-2.5">
                        Timestamp
                      </th>
                      <th className="text-left text-[11px] font-medium text-slate-500 uppercase tracking-wider px-5 py-2.5">
                        Measurand
                      </th>
                      <th className="text-right text-[11px] font-medium text-slate-500 uppercase tracking-wider px-5 py-2.5">
                        Value
                      </th>
                      <th className="text-left text-[11px] font-medium text-slate-500 uppercase tracking-wider px-5 py-2.5">
                        Connector
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {meterValues.map((mv) => {
                      const samples = formatSampledValue(mv.sampledValue);
                      if (samples.length === 0) {
                        return (
                          <tr key={mv.id} className="hover:bg-slate-50 transition-colors">
                            <td className="px-5 py-3 text-sm text-slate-600">
                              {mv.timestamp ? new Date(mv.timestamp).toLocaleString() : '--'}
                            </td>
                            <td className="px-5 py-3 text-sm text-slate-400">--</td>
                            <td className="px-5 py-3 text-sm text-slate-400 text-right">--</td>
                            <td className="px-5 py-3 text-sm text-slate-400">{mv.connectorId ?? '--'}</td>
                          </tr>
                        );
                      }
                      return samples.map((sample, idx) => (
                        <tr key={`${mv.id}-${idx}`} className="hover:bg-slate-50 transition-colors">
                          {idx === 0 && (
                            <td className="px-5 py-3 text-sm text-slate-600" rowSpan={samples.length}>
                              {mv.timestamp ? new Date(mv.timestamp).toLocaleString() : '--'}
                            </td>
                          )}
                          <td className="px-5 py-3">
                            <span className="text-xs font-mono text-slate-600 bg-slate-50 px-2 py-0.5 rounded">
                              {sample.measurand}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-sm font-medium text-slate-900 text-right">
                            {sample.value} <span className="text-slate-400 text-xs">{sample.unit}</span>
                          </td>
                          {idx === 0 && (
                            <td className="px-5 py-3 text-sm text-slate-500" rowSpan={samples.length}>
                              {mv.connectorId ?? '--'}
                            </td>
                          )}
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Transaction Events */}
          {events.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
                <Activity className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Transaction Events ({events.length})
                </h3>
              </div>
              <div className="p-5">
                <div className="relative pl-6 space-y-4">
                  <div className="absolute left-[7px] top-2 bottom-2 w-px bg-slate-200" />
                  {events.map((event) => (
                    <div key={event.id} className="relative flex items-center gap-3">
                      <div className="absolute left-[-17px] w-3 h-3 rounded-full bg-teal-500 border-2 border-white shadow-sm" />
                      <div>
                        <p className="text-sm text-slate-700">Event #{event.id}</p>
                        <p className="text-xs text-slate-400">{new Date(event.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right sidebar - transaction info */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Transaction Details</h3>
            <dl className="space-y-3">
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Transaction ID</dt>
                <dd className="text-sm font-mono text-slate-800 mt-0.5 break-all">{tx.transactionId || `#${tx.id}`}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Station</dt>
                <dd className="mt-0.5">
                  <Link
                    to={`/stations/${encodeURIComponent(tx.stationId)}`}
                    className="text-sm text-teal-600 hover:text-teal-700 font-medium"
                  >
                    {tx.stationId}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">EVSE ID</dt>
                <dd className="text-sm text-slate-800 mt-0.5">{tx.evseId ?? '--'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Connector ID</dt>
                <dd className="text-sm text-slate-800 mt-0.5">{tx.connectorId ?? '--'}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Charging State</dt>
                <dd className="text-sm text-slate-800 mt-0.5">{tx.chargingState || '--'}</dd>
              </div>
              {tx.stoppedReason && (
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Stop Reason</dt>
                  <dd className="text-sm text-slate-800 mt-0.5">{tx.stoppedReason}</dd>
                </div>
              )}
              {tx.remoteStartId != null && (
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Remote Start ID</dt>
                  <dd className="text-sm text-slate-800 mt-0.5">{tx.remoteStartId}</dd>
                </div>
              )}
              <div className="pt-3 border-t border-slate-100">
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Started</dt>
                <dd className="text-sm text-slate-700 mt-0.5">
                  {tx.startTime ? new Date(tx.startTime).toLocaleString() : new Date(tx.createdAt).toLocaleString()}
                </dd>
              </div>
              {tx.endTime && (
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Ended</dt>
                  <dd className="text-sm text-slate-700 mt-0.5">{new Date(tx.endTime).toLocaleString()}</dd>
                </div>
              )}
              <div>
                <dt className="text-[11px] text-slate-400 uppercase tracking-wide">Last Updated</dt>
                <dd className="text-sm text-slate-700 mt-0.5">{new Date(tx.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
