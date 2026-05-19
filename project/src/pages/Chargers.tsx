import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Plus, Search, RefreshCw, CreditCard as Edit2, Trash2, X, CheckCircle, AlertCircle, MapPin, Wifi, WifiOff, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';

interface Charger {
  id: string;
  station_id: string;
  location_id: string | null;
  display_name: string;
  serial_number: string;
  model: string;
  manufacturer: string;
  max_power_kw: number | null;
  connector_type: string;
  install_date: string | null;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface Location {
  id: string;
  name: string;
}

interface Station {
  id: string;
  isOnline: boolean;
  chargePointVendor: string | null;
  chargePointModel: string | null;
}

interface StationsData {
  ChargingStations: Station[];
}

interface ChargerForm {
  station_id: string;
  location_id: string;
  display_name: string;
  serial_number: string;
  model: string;
  manufacturer: string;
  max_power_kw: string;
  connector_type: string;
  install_date: string;
  notes: string;
  is_active: boolean;
}

const emptyForm: ChargerForm = {
  station_id: '',
  location_id: '',
  display_name: '',
  serial_number: '',
  model: '',
  manufacturer: '',
  max_power_kw: '',
  connector_type: '',
  install_date: '',
  notes: '',
  is_active: true,
};

export default function Chargers() {
  const { isAdmin, user } = useAuth();
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterLocation, setFilterLocation] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ChargerForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { data: stationsData } = useGraphQL<StationsData>(QUERIES.GET_CHARGING_STATIONS);
  const liveStations = stationsData?.ChargingStations || [];

  const fetchChargers = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('chargers')
      .select('*')
      .order('display_name');
    if (err) {
      setError(err.message);
    } else {
      setChargers(data || []);
    }
    setLoading(false);
  }, []);

  const fetchLocations = useCallback(async () => {
    const { data } = await supabase
      .from('locations')
      .select('id, name')
      .eq('is_active', true)
      .order('name');
    setLocations(data || []);
  }, []);

  useEffect(() => {
    fetchChargers();
    fetchLocations();
  }, [fetchChargers, fetchLocations]);

  const getStationStatus = (stationId: string) => {
    return liveStations.find((s) => s.id === stationId);
  };

  const getLocationName = (locationId: string | null) => {
    if (!locationId) return null;
    return locations.find((l) => l.id === locationId)?.name || null;
  };

  const filtered = chargers.filter((ch) => {
    const q = search.toLowerCase();
    const matchesSearch =
      ch.display_name.toLowerCase().includes(q) ||
      ch.station_id.toLowerCase().includes(q) ||
      ch.manufacturer.toLowerCase().includes(q) ||
      ch.model.toLowerCase().includes(q) ||
      ch.serial_number.toLowerCase().includes(q);
    const matchesLocation =
      filterLocation === 'all' ||
      (filterLocation === 'unassigned' && !ch.location_id) ||
      ch.location_id === filterLocation;
    return matchesSearch && matchesLocation;
  });

  const onlineCount = chargers.filter((ch) => getStationStatus(ch.station_id)?.isOnline).length;

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (ch: Charger) => {
    setForm({
      station_id: ch.station_id,
      location_id: ch.location_id || '',
      display_name: ch.display_name,
      serial_number: ch.serial_number,
      model: ch.model,
      manufacturer: ch.manufacturer,
      max_power_kw: ch.max_power_kw?.toString() || '',
      connector_type: ch.connector_type,
      install_date: ch.install_date || '',
      notes: ch.notes,
      is_active: ch.is_active,
    });
    setEditingId(ch.id);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.station_id.trim()) return;
    setSubmitting(true);

    const payload = {
      station_id: form.station_id.trim(),
      location_id: form.location_id || null,
      display_name: form.display_name.trim(),
      serial_number: form.serial_number.trim(),
      model: form.model.trim(),
      manufacturer: form.manufacturer.trim(),
      max_power_kw: form.max_power_kw ? parseFloat(form.max_power_kw) : null,
      connector_type: form.connector_type.trim(),
      install_date: form.install_date || null,
      notes: form.notes.trim(),
      is_active: form.is_active,
    };

    let err;
    if (editingId) {
      ({ error: err } = await supabase
        .from('chargers')
        .update(payload)
        .eq('id', editingId));
    } else {
      ({ error: err } = await supabase
        .from('chargers')
        .insert({ ...payload, created_by: user?.id }));
    }

    setSubmitting(false);
    if (err) {
      setError(err.message);
    } else {
      setShowModal(false);
      setSuccessMessage(editingId ? 'Charger updated' : 'Charger registered');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchChargers();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this charger?')) return;
    const { error: err } = await supabase.from('chargers').delete().eq('id', id);
    if (err) {
      setError(err.message);
    } else {
      setSuccessMessage('Charger deleted');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchChargers();
    }
  };

  const availableStations = liveStations.filter(
    (s) => !chargers.some((ch) => ch.station_id === s.id) || (editingId && chargers.find((ch) => ch.id === editingId)?.station_id === s.id)
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Chargers</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {chargers.length} registered — {onlineCount} online
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() => { fetchChargers(); fetchLocations(); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {isAdmin && (
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-lg text-sm font-medium hover:from-teal-600 hover:to-emerald-700 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Register Charger
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <p className="text-sm text-emerald-700">{successMessage}</p>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-4 h-4 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
            <Zap className="w-5 h-5 text-slate-500" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{chargers.length}</p>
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
            <p className="text-xl font-bold text-red-500">{chargers.length - onlineCount}</p>
            <p className="text-[11px] text-slate-400">Offline</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
            <MapPin className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-amber-600">
              {chargers.filter((ch) => !ch.location_id).length}
            </p>
            <p className="text-[11px] text-slate-400">Unassigned</p>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, station ID, manufacturer, or serial..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
          />
        </div>
        <select
          value={filterLocation}
          onChange={(e) => setFilterLocation(e.target.value)}
          className="px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
        >
          <option value="all">All Locations</option>
          <option value="unassigned">Unassigned</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>{loc.name}</option>
          ))}
        </select>
      </div>

      {/* Chargers list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Zap className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-slate-500 mt-3">No chargers found</p>
          <p className="text-sm text-slate-400 mt-1">
            {search ? 'Try a different search term' : 'Register a charger to link it to a location'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Charger</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Station ID</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider hidden md:table-cell">Location</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider hidden lg:table-cell">Power</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Status</th>
                  {isAdmin && (
                    <th className="text-right px-5 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((ch) => {
                  const station = getStationStatus(ch.station_id);
                  const locationName = getLocationName(ch.location_id);
                  return (
                    <tr key={ch.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            station?.isOnline ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                          }`}>
                            <Zap className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-slate-900">
                              {ch.display_name || ch.station_id}
                            </p>
                            {ch.manufacturer && (
                              <p className="text-[11px] text-slate-400">{ch.manufacturer} {ch.model}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/stations/${encodeURIComponent(ch.station_id)}`}
                          className="text-sm text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
                        >
                          {ch.station_id}
                          <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 hidden md:table-cell">
                        {locationName ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 px-2 py-1 rounded-md">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {locationName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 hidden lg:table-cell">
                        {ch.max_power_kw ? (
                          <span className="text-sm text-slate-700">{ch.max_power_kw} kW</span>
                        ) : (
                          <span className="text-xs text-slate-400">--</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md ${
                          station?.isOnline
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            station?.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
                          }`} />
                          {station?.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEdit(ch)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(ch.id)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between rounded-t-2xl">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingId ? 'Edit Charger' : 'Register Charger'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Station ID */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Station ID *
                </label>
                {editingId ? (
                  <input
                    type="text"
                    value={form.station_id}
                    disabled
                    className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed"
                  />
                ) : (
                  <select
                    value={form.station_id}
                    onChange={(e) => setForm({ ...form, station_id: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                    required
                  >
                    <option value="">Select a station...</option>
                    {availableStations.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} {s.chargePointVendor ? `(${s.chargePointVendor})` : ''}
                      </option>
                    ))}
                    <option value="__custom">Enter custom ID...</option>
                  </select>
                )}
                {!editingId && form.station_id === '__custom' && (
                  <input
                    type="text"
                    onChange={(e) => setForm({ ...form, station_id: e.target.value })}
                    placeholder="Enter station ID"
                    className="mt-2 w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                    required
                  />
                )}
              </div>

              {/* Location */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Location</label>
                <select
                  value={form.location_id}
                  onChange={(e) => setForm({ ...form, location_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                >
                  <option value="">No location assigned</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>{loc.name}</option>
                  ))}
                </select>
              </div>

              {/* Display name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Display Name</label>
                <input
                  type="text"
                  value={form.display_name}
                  onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                  placeholder="e.g. Charger A1"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                />
              </div>

              {/* Manufacturer & Model */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Manufacturer</label>
                  <input
                    type="text"
                    value={form.manufacturer}
                    onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Model</label>
                  <input
                    type="text"
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
              </div>

              {/* Serial & Power */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Serial Number</label>
                  <input
                    type="text"
                    value={form.serial_number}
                    onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Max Power (kW)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.max_power_kw}
                    onChange={(e) => setForm({ ...form, max_power_kw: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
              </div>

              {/* Connector & Install date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Connector Type</label>
                  <select
                    value={form.connector_type}
                    onChange={(e) => setForm({ ...form, connector_type: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  >
                    <option value="">Select...</option>
                    <option value="CCS1">CCS1</option>
                    <option value="CCS2">CCS2</option>
                    <option value="CHAdeMO">CHAdeMO</option>
                    <option value="Type 1">Type 1</option>
                    <option value="Type 2">Type 2</option>
                    <option value="Tesla">Tesla / NACS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Install Date</label>
                  <input
                    type="date"
                    value={form.install_date}
                    onChange={(e) => setForm({ ...form, install_date: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all resize-none"
                />
              </div>

              {/* Active toggle */}
              <label className="flex items-center gap-3 cursor-pointer">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-200 rounded-full peer-checked:bg-teal-500 transition-colors" />
                  <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-4 transition-transform" />
                </div>
                <span className="text-sm text-slate-700">Active</span>
              </label>

              {/* Submit */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-teal-500 to-emerald-600 rounded-lg hover:from-teal-600 hover:to-emerald-700 transition-all shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update Charger' : 'Register Charger'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
