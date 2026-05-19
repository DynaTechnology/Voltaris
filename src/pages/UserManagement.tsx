import { useState, useEffect } from 'react';
import {
  Users,
  RefreshCw,
  Plus,
  Shield,
  User,
  Zap,
  X,
  ChevronRight,
  AlertCircle,
  UserPlus,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useGraphQL } from '../hooks/useGraphQL';
import { QUERIES } from '../lib/graphql';

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'user';
  is_active: boolean;
  created_at: string;
}

interface Assignment {
  id: string;
  user_id: string;
  station_id: string;
  assigned_at: string;
}

interface Station {
  id: string;
  isOnline: boolean;
  chargePointVendor: string | null;
}

interface StationsData {
  ChargingStations: Station[];
}

export default function UserManagement() {
  const { isAdmin, session } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: stationsData } = useGraphQL<StationsData>(QUERIES.GET_CHARGING_STATIONS);
  const stations = stationsData?.ChargingStations || [];

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    if (profilesError) {
      setError(profilesError.message);
      setLoading(false);
      return;
    }

    const { data: assignmentsData, error: assignmentsError } = await supabase
      .from('station_assignments')
      .select('*');

    if (assignmentsError) {
      setError(assignmentsError.message);
      setLoading(false);
      return;
    }

    setUsers(profilesData || []);
    setAssignments(assignmentsData || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getUserAssignments = (userId: string) =>
    assignments.filter((a) => a.user_id === userId);

  const toggleRole = async (user: UserProfile) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    const { error: err } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', user.id);

    if (err) {
      setError(err.message);
    } else {
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: newRole } : u))
      );
    }
  };

  const toggleActive = async (user: UserProfile) => {
    const { error: err } = await supabase
      .from('profiles')
      .update({ is_active: !user.is_active })
      .eq('id', user.id);

    if (err) {
      setError(err.message);
    } else {
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, is_active: !u.is_active } : u))
      );
    }
  };

  const assignStation = async (userId: string, stationId: string) => {
    const { data, error: err } = await supabase
      .from('station_assignments')
      .insert({ user_id: userId, station_id: stationId, assigned_by: (await supabase.auth.getUser()).data.user?.id })
      .select()
      .maybeSingle();

    if (err) {
      if (err.code === '23505') {
        setError('Station already assigned to this user');
      } else {
        setError(err.message);
      }
    } else if (data) {
      setAssignments((prev) => [...prev, data]);
    }
  };

  const removeAssignment = async (assignmentId: string) => {
    const { error: err } = await supabase
      .from('station_assignments')
      .delete()
      .eq('id', assignmentId);

    if (err) {
      setError(err.message);
    } else {
      setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
    }
  };

  const createUser = async (email: string, password: string, fullName: string, role: 'admin' | 'user') => {
    const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`;
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session?.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, full_name: fullName, role }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to create user');
    }
    return data;
  };

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Shield className="w-12 h-12 text-slate-300 mx-auto" />
          <p className="text-slate-500 mt-3 font-medium">Admin access required</p>
          <p className="text-sm text-slate-400 mt-1">You don't have permission to manage users.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">User Management</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage users and their station access
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-lg text-sm font-medium hover:from-teal-600 hover:to-emerald-700 transition-all shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            Create User
          </button>
          <button
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-all shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center">
            <Users className="w-5 h-5 text-teal-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{users.length}</p>
            <p className="text-xs text-slate-400">Total Users</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
            <Shield className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{users.filter((u) => u.role === 'admin').length}</p>
            <p className="text-xs text-slate-400">Admins</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center">
            <Zap className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <p className="text-xl font-bold text-slate-900">{assignments.length}</p>
            <p className="text-xs text-slate-400">Assignments</p>
          </div>
        </div>
      </div>

      {/* Users list */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900">Users</h3>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-16 bg-slate-50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-slate-500 mt-3">No users found</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {users.map((user) => {
              const userAssignments = getUserAssignments(user.id);
              return (
                <div key={user.id} className="px-5 py-4">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      user.role === 'admin'
                        ? 'bg-blue-100 text-blue-600'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {user.role === 'admin' ? <Shield className="w-5 h-5" /> : <User className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-900">{user.full_name || user.email}</p>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase ${
                          user.role === 'admin'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}>
                          {user.role}
                        </span>
                        {!user.is_active && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-red-50 text-red-600 border border-red-200">
                            Disabled
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{user.email}</p>
                      {user.role === 'user' && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          {userAssignments.length} station{userAssignments.length !== 1 ? 's' : ''} assigned
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => toggleActive(user)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          user.is_active
                            ? 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        {user.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        onClick={() => toggleRole(user)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
                      >
                        {user.role === 'admin' ? 'Make User' : 'Make Admin'}
                      </button>
                      <button
                        onClick={() => { setSelectedUser(user); setShowAssignModal(true); }}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100 transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        Stations
                      </button>
                    </div>
                  </div>

                  {userAssignments.length > 0 && (
                    <div className="mt-3 ml-14 flex flex-wrap gap-2">
                      {userAssignments.map((a) => (
                        <span
                          key={a.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700"
                        >
                          <Zap className="w-3 h-3 text-teal-500" />
                          {a.station_id}
                          <button
                            onClick={() => removeAssignment(a.id)}
                            className="ml-1 text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Assign station modal */}
      {showAssignModal && selectedUser && (
        <AssignStationModal
          user={selectedUser}
          stations={stations}
          currentAssignments={getUserAssignments(selectedUser.id)}
          onAssign={assignStation}
          onClose={() => { setShowAssignModal(false); setSelectedUser(null); }}
        />
      )}

      {/* Create user modal */}
      {showCreateModal && (
        <CreateUserModal
          onSubmit={async (email, password, fullName, role) => {
            await createUser(email, password, fullName, role);
            await fetchData();
          }}
          onClose={() => setShowCreateModal(false)}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
}

function CreateUserModal({
  onSubmit,
  onClose,
  onError,
}: {
  onSubmit: (email: string, password: string, fullName: string, role: 'admin' | 'user') => Promise<void>;
  onClose: () => void;
  onError: (msg: string) => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'admin' | 'user'>('user');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      await onSubmit(email, password, fullName, role);
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create user';
      setLocalError(msg);
      onError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Create New User</h3>
            <p className="text-xs text-slate-400 mt-0.5">The user will be able to sign in immediately</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {localError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <p className="text-sm text-red-700">{localError}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="John Doe"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
              required
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRole('user')}
                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                  role === 'user'
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                User
              </button>
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                  role === 'admin'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                Admin
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-medium rounded-lg hover:from-teal-600 hover:to-emerald-700 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {submitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Create User
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

function AssignStationModal({
  user,
  stations,
  currentAssignments,
  onAssign,
  onClose,
}: {
  user: UserProfile;
  stations: Station[];
  currentAssignments: Assignment[];
  onAssign: (userId: string, stationId: string) => Promise<void>;
  onClose: () => void;
}) {
  const assignedIds = new Set(currentAssignments.map((a) => a.station_id));
  const unassigned = stations.filter((s) => !assignedIds.has(s.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Assign Stations</h3>
            <p className="text-xs text-slate-400 mt-0.5">{user.full_name || user.email}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {unassigned.length === 0 ? (
            <div className="py-8 text-center">
              <Zap className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500 mt-2">All stations are already assigned</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {unassigned.map((station) => (
                <button
                  key={station.id}
                  onClick={() => onAssign(user.id, station.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg border border-slate-200 hover:border-teal-300 hover:bg-teal-50 transition-all group text-left"
                >
                  <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                    station.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate group-hover:text-teal-700">
                      {station.id}
                    </p>
                    <p className="text-[11px] text-slate-400">{station.chargePointVendor || 'Unknown vendor'}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-teal-500" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
