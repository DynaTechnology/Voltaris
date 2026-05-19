import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Search, RefreshCw, Zap, Clock, ChevronRight, Activity } from 'lucide-react';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';
import { useStationAccess } from '../hooks/useStationAccess';

interface Transaction {
  id: number;
  stationId: string;
  transactionId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  chargingState: string | null;
  evseId: number | null;
  connectorId: number | null;
  timeSpentCharging: number | null;
  stoppedReason: string | null;
  totalKwh: number | null;
  totalCost: number | null;
  startTime: string | null;
  endTime: string | null;
}

interface TransactionsData {
  Transactions: Transaction[];
}

export default function Transactions() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const { filterByStationId } = useStationAccess();
  const { data, loading, error, refetch } = useGraphQL<TransactionsData>(QUERIES.GET_TRANSACTIONS);

  const transactions = filterByStationId(data?.Transactions || []);

  const filteredTransactions = transactions.filter((tx) => {
    const matchesSearch =
      tx.stationId.toLowerCase().includes(search.toLowerCase()) ||
      (tx.transactionId || '').toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'active' && tx.isActive) ||
      (filter === 'completed' && !tx.isActive);
    return matchesSearch && matchesFilter;
  });

  const activeCount = transactions.filter((t) => t.isActive).length;
  const completedCount = transactions.filter((t) => !t.isActive).length;
  const totalEnergy = transactions.reduce((sum, t) => sum + (t.totalKwh || 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Transactions</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {activeCount} active, {completedCount} completed — {totalEnergy.toFixed(1)} kWh total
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

      {/* Quick stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center">
            <Zap className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{activeCount}</p>
            <p className="text-xs text-slate-400">Active Now</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Clock className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{completedCount}</p>
            <p className="text-xs text-slate-400">Completed</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
            <ArrowLeftRight className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{totalEnergy.toFixed(1)}</p>
            <p className="text-xs text-slate-400">kWh Delivered</p>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by station or transaction ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
          />
        </div>
        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {(['all', 'active', 'completed'] as const).map((f) => (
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

      {/* Transactions list with drilldown */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-16 bg-slate-50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-12 text-center">
            <ArrowLeftRight className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-slate-500 mt-3">No transactions found</p>
            <p className="text-sm text-slate-400 mt-1">
              {search ? 'Try a different search term' : 'No charging sessions have occurred yet'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filteredTransactions.map((tx) => (
              <Link
                key={tx.id}
                to={`/transactions/${tx.id}`}
                className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors group"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  tx.isActive ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-400'
                }`}>
                  {tx.isActive ? <Activity className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-mono font-medium text-slate-800">
                      {tx.transactionId?.slice(0, 12) || `#${tx.id}`}
                    </p>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium ${
                        tx.isActive
                          ? 'bg-teal-50 text-teal-700 border border-teal-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1 ${
                          tx.isActive ? 'bg-teal-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      {tx.isActive ? 'Charging' : tx.chargingState || 'Completed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {tx.stationId} — EVSE {tx.evseId ?? '--'} — {tx.startTime
                      ? new Date(tx.startTime).toLocaleString()
                      : new Date(tx.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="text-right flex-shrink-0 hidden sm:block">
                  <p className="text-sm font-semibold text-slate-700">
                    {tx.totalKwh ? `${tx.totalKwh.toFixed(2)} kWh` : '--'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {tx.timeSpentCharging ? `${Math.round(tx.timeSpentCharging / 60)} min` : '--'}
                  </p>
                </div>

                {tx.totalCost != null && (
                  <div className="text-right flex-shrink-0 hidden md:block">
                    <p className="text-sm font-medium text-emerald-600">${tx.totalCost.toFixed(2)}</p>
                  </div>
                )}

                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
