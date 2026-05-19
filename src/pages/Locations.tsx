import { useState, useEffect, useCallback, useMemo } from 'react';
import { MapPin, Plus, Search, RefreshCw, CreditCard as Edit2, Trash2, X, CheckCircle, AlertCircle, Building2, Phone, Mail, Map as MapIcon } from 'lucide-react';
import { APIProvider, Map, AdvancedMarker, InfoWindow, useMap } from '@vis.gl/react-google-maps';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface Location {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude: number | null;
  longitude: number | null;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface LocationForm {
  name: string;
  address: string;
  city: string;
  state: string;
  country: string;
  zip_code: string;
  latitude: string;
  longitude: string;
  contact_name: string;
  contact_phone: string;
  contact_email: string;
  notes: string;
  is_active: boolean;
}

const emptyForm: LocationForm = {
  name: '',
  address: '',
  city: '',
  state: '',
  country: '',
  zip_code: '',
  latitude: '',
  longitude: '',
  contact_name: '',
  contact_phone: '',
  contact_email: '',
  notes: '',
  is_active: true,
};

function LocationMarkers({ locations, onMarkerClick }: { locations: Location[]; onMarkerClick: (loc: Location) => void }) {
  const [activeMarker, setActiveMarker] = useState<string | null>(null);

  const locationsWithCoords = locations.filter(
    (loc) => loc.latitude != null && loc.longitude != null
  );

  return (
    <>
      {locationsWithCoords.map((loc) => (
        <AdvancedMarker
          key={loc.id}
          position={{ lat: loc.latitude!, lng: loc.longitude! }}
          onClick={() => setActiveMarker(loc.id)}
        >
          <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg border-2 border-white ${
            loc.is_active ? 'bg-teal-500' : 'bg-slate-400'
          }`}>
            <MapPin className="w-4 h-4 text-white" />
          </div>
        </AdvancedMarker>
      ))}
      {activeMarker && (() => {
        const loc = locationsWithCoords.find((l) => l.id === activeMarker);
        if (!loc) return null;
        return (
          <InfoWindow
            position={{ lat: loc.latitude!, lng: loc.longitude! }}
            onCloseClick={() => setActiveMarker(null)}
          >
            <div className="p-1 min-w-[180px]">
              <p className="font-semibold text-slate-900 text-sm">{loc.name}</p>
              {(loc.address || loc.city) && (
                <p className="text-xs text-slate-500 mt-1">
                  {[loc.address, loc.city, loc.state].filter(Boolean).join(', ')}
                </p>
              )}
              <button
                onClick={() => {
                  onMarkerClick(loc);
                  setActiveMarker(null);
                }}
                className="mt-2 text-xs font-medium text-teal-600 hover:text-teal-700"
              >
                View Details
              </button>
            </div>
          </InfoWindow>
        );
      })()}
    </>
  );
}

function MapBoundsUpdater({ locations }: { locations: Location[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    const locationsWithCoords = locations.filter(
      (loc) => loc.latitude != null && loc.longitude != null
    );
    if (locationsWithCoords.length === 0) return;

    if (locationsWithCoords.length === 1) {
      map.setCenter({
        lat: locationsWithCoords[0].latitude!,
        lng: locationsWithCoords[0].longitude!,
      });
      map.setZoom(14);
      return;
    }

    const bounds = new google.maps.LatLngBounds();
    locationsWithCoords.forEach((loc) => {
      bounds.extend({ lat: loc.latitude!, lng: loc.longitude! });
    });
    map.fitBounds(bounds, { top: 50, bottom: 50, left: 50, right: 50 });
  }, [map, locations]);

  return null;
}

export default function Locations() {
  const { isAdmin, user } = useAuth();
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LocationForm>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

  const fetchLocations = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('locations')
      .select('*')
      .order('name');
    if (err) {
      setError(err.message);
    } else {
      setLocations(data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const filtered = locations.filter((loc) => {
    const q = search.toLowerCase();
    return (
      loc.name.toLowerCase().includes(q) ||
      loc.city.toLowerCase().includes(q) ||
      loc.address.toLowerCase().includes(q) ||
      loc.state.toLowerCase().includes(q)
    );
  });

  const activeCount = locations.filter((l) => l.is_active).length;
  const locationsWithCoords = useMemo(
    () => locations.filter((loc) => loc.latitude != null && loc.longitude != null),
    [locations]
  );

  const defaultCenter = useMemo(() => {
    if (locationsWithCoords.length > 0) {
      return { lat: locationsWithCoords[0].latitude!, lng: locationsWithCoords[0].longitude! };
    }
    return { lat: 24.8607, lng: 67.0742 };
  }, [locationsWithCoords]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (loc: Location) => {
    setForm({
      name: loc.name,
      address: loc.address,
      city: loc.city,
      state: loc.state,
      country: loc.country,
      zip_code: loc.zip_code,
      latitude: loc.latitude?.toString() || '',
      longitude: loc.longitude?.toString() || '',
      contact_name: loc.contact_name,
      contact_phone: loc.contact_phone,
      contact_email: loc.contact_email,
      notes: loc.notes,
      is_active: loc.is_active,
    });
    setEditingId(loc.id);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      country: form.country.trim(),
      zip_code: form.zip_code.trim(),
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
      contact_name: form.contact_name.trim(),
      contact_phone: form.contact_phone.trim(),
      contact_email: form.contact_email.trim(),
      notes: form.notes.trim(),
      is_active: form.is_active,
    };

    let err;
    if (editingId) {
      ({ error: err } = await supabase
        .from('locations')
        .update(payload)
        .eq('id', editingId));
    } else {
      ({ error: err } = await supabase
        .from('locations')
        .insert({ ...payload, created_by: user?.id }));
    }

    setSubmitting(false);
    if (err) {
      setError(err.message);
    } else {
      setShowModal(false);
      setSuccessMessage(editingId ? 'Location updated' : 'Location created');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchLocations();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this location?')) return;
    const { error: err } = await supabase.from('locations').delete().eq('id', id);
    if (err) {
      setError(err.message);
    } else {
      setSuccessMessage('Location deleted');
      setTimeout(() => setSuccessMessage(null), 3000);
      fetchLocations();
    }
  };

  const handleMarkerClick = (loc: Location) => {
    setSelectedLocation(loc);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Locations</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {locations.length} locations — {activeCount} active
          </p>
        </div>
        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() => setShowMap(!showMap)}
            className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg text-sm font-medium transition-all shadow-sm ${
              showMap
                ? 'bg-teal-50 border-teal-200 text-teal-700 hover:bg-teal-100'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            Map
          </button>
          <button
            onClick={fetchLocations}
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
              Add Location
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

      {/* Google Maps Overview */}
      {showMap && GOOGLE_MAPS_API_KEY && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
            <div className="h-[400px] w-full relative">
              <Map
                defaultCenter={defaultCenter}
                defaultZoom={locationsWithCoords.length > 0 ? 12 : 5}
                mapId="locations-overview"
                gestureHandling="cooperative"
                disableDefaultUI={false}
                zoomControl={true}
                mapTypeControl={false}
                streetViewControl={false}
                fullscreenControl={true}
              >
                <LocationMarkers locations={filtered} onMarkerClick={handleMarkerClick} />
                <MapBoundsUpdater locations={filtered} />
              </Map>
              {locationsWithCoords.length === 0 && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-sm text-slate-500 mt-2">No locations with coordinates yet</p>
                    <p className="text-xs text-slate-400 mt-1">Add latitude and longitude to see pins on the map</p>
                  </div>
                </div>
              )}
            </div>
          </APIProvider>
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, city, or address..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
        />
      </div>

      {/* Locations grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-52 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <MapPin className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-slate-500 mt-3">No locations found</p>
          <p className="text-sm text-slate-400 mt-1">
            {search ? 'Try a different search term' : 'Add your first location to get started'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((loc) => (
            <div
              key={loc.id}
              className={`bg-white rounded-xl border p-5 hover:shadow-md transition-all duration-200 ${
                selectedLocation?.id === loc.id
                  ? 'border-teal-300 shadow-md ring-1 ring-teal-200'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${
                    loc.is_active ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{loc.name}</p>
                    <span className={`inline-flex items-center text-xs font-medium mt-0.5 ${
                      loc.is_active ? 'text-emerald-600' : 'text-slate-400'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        loc.is_active ? 'bg-emerald-500' : 'bg-slate-300'
                      }`} />
                      {loc.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(loc)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(loc.id)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                {(loc.address || loc.city) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                    <p className="text-xs text-slate-600">
                      {[loc.address, loc.city, loc.state, loc.zip_code].filter(Boolean).join(', ')}
                    </p>
                  </div>
                )}
                {loc.contact_name && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <p className="text-xs text-slate-600">{loc.contact_name} {loc.contact_phone && `- ${loc.contact_phone}`}</p>
                  </div>
                )}
                {loc.contact_email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <p className="text-xs text-slate-600 truncate">{loc.contact_email}</p>
                  </div>
                )}
              </div>

              {/* Mini map for location card */}
              {loc.latitude != null && loc.longitude != null && GOOGLE_MAPS_API_KEY && (
                <div className="mt-3 rounded-lg overflow-hidden border border-slate-100 h-[120px]">
                  <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
                    <Map
                      defaultCenter={{ lat: loc.latitude, lng: loc.longitude }}
                      defaultZoom={15}
                      mapId={`loc-${loc.id}`}
                      gestureHandling="none"
                      disableDefaultUI={true}
                      clickableIcons={false}
                    >
                      <AdvancedMarker position={{ lat: loc.latitude, lng: loc.longitude }}>
                        <div className="w-6 h-6 rounded-full bg-teal-500 flex items-center justify-center shadow-md border-2 border-white">
                          <MapPin className="w-3 h-3 text-white" />
                        </div>
                      </AdvancedMarker>
                    </Map>
                  </APIProvider>
                </div>
              )}

              {loc.notes && (
                <p className="mt-3 text-[11px] text-slate-400 line-clamp-2">{loc.notes}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Selected location detail panel */}
      {selectedLocation && (
        <div className="fixed bottom-6 right-6 bg-white rounded-xl border border-slate-200 shadow-xl p-5 w-80 z-40 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-slate-900">{selectedLocation.name}</h4>
            <button
              onClick={() => setSelectedLocation(null)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {(selectedLocation.address || selectedLocation.city) && (
            <p className="text-xs text-slate-600 mb-2">
              {[selectedLocation.address, selectedLocation.city, selectedLocation.state, selectedLocation.country].filter(Boolean).join(', ')}
            </p>
          )}
          {selectedLocation.latitude != null && selectedLocation.longitude != null && (
            <p className="text-xs text-slate-400 mb-3">
              {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
            </p>
          )}
          {isAdmin && (
            <button
              onClick={() => {
                openEdit(selectedLocation);
                setSelectedLocation(null);
              }}
              className="w-full px-3 py-2 text-xs font-medium text-teal-700 bg-teal-50 rounded-lg hover:bg-teal-100 transition-colors"
            >
              Edit Location
            </button>
          )}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-100 flex items-center justify-between rounded-t-2xl">
              <h3 className="text-lg font-semibold text-slate-900">
                {editingId ? 'Edit Location' : 'New Location'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Location Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Downtown Parking Garage"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  required
                />
              </div>

              {/* Address row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Street address"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Country</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">ZIP Code</label>
                  <input
                    type="text"
                    value={form.zip_code}
                    onChange={(e) => setForm({ ...form, zip_code: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
              </div>

              {/* Coordinates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Latitude</label>
                  <input
                    type="text"
                    value={form.latitude}
                    onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                    placeholder="e.g. 40.7128"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Longitude</label>
                  <input
                    type="text"
                    value={form.longitude}
                    onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                    placeholder="e.g. -74.0060"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
              </div>

              {/* Map preview in form */}
              {form.latitude && form.longitude && GOOGLE_MAPS_API_KEY && (
                <div className="rounded-lg overflow-hidden border border-slate-200 h-[200px]">
                  <APIProvider apiKey={GOOGLE_MAPS_API_KEY}>
                    <Map
                      defaultCenter={{ lat: parseFloat(form.latitude), lng: parseFloat(form.longitude) }}
                      center={{ lat: parseFloat(form.latitude), lng: parseFloat(form.longitude) }}
                      defaultZoom={15}
                      mapId="form-preview"
                      gestureHandling="cooperative"
                      disableDefaultUI={true}
                      zoomControl={true}
                    >
                      <AdvancedMarker position={{ lat: parseFloat(form.latitude), lng: parseFloat(form.longitude) }}>
                        <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center shadow-lg border-2 border-white">
                          <MapPin className="w-4 h-4 text-white" />
                        </div>
                      </AdvancedMarker>
                    </Map>
                  </APIProvider>
                </div>
              )}

              {/* Contact info */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Contact Name</label>
                  <input
                    type="text"
                    value={form.contact_name}
                    onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Contact Phone</label>
                  <input
                    type="text"
                    value={form.contact_phone}
                    onChange={(e) => setForm({ ...form, contact_phone: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Contact Email</label>
                  <input
                    type="email"
                    value={form.contact_email}
                    onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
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
                  {submitting ? 'Saving...' : editingId ? 'Update Location' : 'Create Location'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
