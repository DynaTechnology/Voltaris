import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  ArrowLeftRight,
  Menu,
  X,
  BatteryCharging,
  ChevronRight,
  Search,
  Bell,
  Info,
  Users,
  LogOut,
  Shield,
  MapPin,
  Plug,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const getNavigation = (isAdmin: boolean) => {
  const sections = [
    {
      section: 'DASHBOARD',
      items: [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        { name: 'Information', href: '/information', icon: Info },
      ],
    },
    {
      section: 'MANAGEMENT',
      items: [
        { name: 'Locations', href: '/locations', icon: MapPin },
        { name: 'Chargers', href: '/chargers', icon: Plug },
        { name: 'Stations', href: '/stations', icon: Zap },
        { name: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
      ],
    },
  ];

  if (isAdmin) {
    sections.push({
      section: 'ADMIN',
      items: [
        { name: 'User Management', href: '/users', icon: Users },
      ],
    });
  }

  return sections;
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { profile, isAdmin, signOut } = useAuth();

  const navigation = getNavigation(isAdmin);

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    return location.pathname.startsWith(href);
  };

  const getPageTitle = () => {
    for (const group of navigation) {
      for (const item of group.items) {
        if (isActive(item.href)) return item.name;
      }
    }
    if (location.pathname.includes('/stations/')) return 'Station Detail';
    if (location.pathname.includes('/transactions/')) return 'Transaction Detail';
    if (location.pathname.includes('/locations')) return 'Locations';
    if (location.pathname.includes('/chargers')) return 'Chargers';
    return 'Voltaris';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[260px] bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 h-16 px-5 border-b border-slate-100 flex-shrink-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-sm">
            <BatteryCharging className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-base font-bold text-slate-900 tracking-tight">Voltaris</span>
            <p className="text-[10px] text-slate-400 -mt-0.5">EV Charging Management</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin">
          {navigation.map((group) => (
            <div key={group.section} className="mb-5">
              <p className="px-3 mb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {group.section}
              </p>
              {group.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 mb-0.5 rounded-lg text-[13px] font-medium transition-all duration-150 group ${
                      active
                        ? 'bg-teal-50 text-teal-700 shadow-sm shadow-teal-100'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <item.icon
                      className={`w-[18px] h-[18px] transition-colors ${
                        active ? 'text-teal-600' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    {item.name}
                    {active && (
                      <ChevronRight className="w-3.5 h-3.5 ml-auto text-teal-400" />
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User panel at bottom */}
        <div className="flex-shrink-0 p-3 border-t border-slate-100">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-slate-50">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              isAdmin
                ? 'bg-gradient-to-br from-blue-400 to-blue-600'
                : 'bg-gradient-to-br from-slate-500 to-slate-700'
            }`}>
              {isAdmin ? (
                <Shield className="w-3.5 h-3.5 text-white" />
              ) : (
                <span className="text-xs font-medium text-white">
                  {(profile?.full_name || profile?.email || 'U').charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-slate-700 truncate">
                {profile?.full_name || profile?.email || 'User'}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {isAdmin ? 'Administrator' : 'User'}
              </p>
            </div>
            <button
              onClick={signOut}
              className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-xl border-b border-slate-200 flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-lg font-semibold text-slate-900">{getPageTitle()}</h1>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center relative">
              <Search className="absolute left-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                className="w-48 pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-400 transition-all"
              />
            </div>
            <button className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors relative">
              <Bell className="w-5 h-5" />
            </button>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              isAdmin
                ? 'bg-gradient-to-br from-blue-500 to-blue-700'
                : 'bg-gradient-to-br from-slate-600 to-slate-800'
            }`}>
              <span className="text-xs font-medium text-white">
                {(profile?.full_name || profile?.email || 'U').charAt(0).toUpperCase()}
              </span>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
