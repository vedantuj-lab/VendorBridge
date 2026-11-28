import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  GitMerge,
  Handshake,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquarePlus,
  Package,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/vendorbridge';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  msme: [
    { to: '/msme/dashboard', label: 'My Business', icon: Building2 },
    { to: '/msme/readiness', label: 'Readiness Checklist', icon: ClipboardCheck },
    { to: '/msme/opportunities', label: 'Buyer Opportunities', icon: Compass },
    { to: '/msme/progress', label: 'My Progress', icon: Activity },
  ],
  buyer: [
    { to: '/buyer/dashboard', label: 'Create Requirement', icon: ClipboardCheck },
    { to: '/buyer/suppliers', label: 'Find Suppliers', icon: Search },
    { to: '/buyer/introductions', label: 'Introduction Tracker', icon: Handshake },
  ],
  admin: [
    { to: '/admin/dashboard', label: 'Programme & Cohorts', icon: Briefcase },
    { to: '/admin/actions', label: 'Follow-up Actions', icon: UserCheck },
    { to: '/admin/outcomes', label: 'Outcome Tracker', icon: CheckCircle2 },
  ],
};

function GaugeIcon({ className }: { className?: string }) {
  return <CheckCircle2 className={className} />;
}

const ROLE_THEME: Record<
  UserRole,
  {
    sidebarBg: string;
    sidebarBorder: string;
    activeItem: string;
    hoverItem: string;
    headerAccent: string;
    roleLabel: string;
    canvasBg: string;
  }
> = {
  msme: {
    sidebarBg: 'bg-gradient-to-b from-stone-900 via-emerald-950 to-stone-900 text-amber-50',
    sidebarBorder: 'border-emerald-800/60',
    activeItem: 'bg-gradient-to-r from-emerald-600/35 to-teal-600/25 text-amber-100 border border-emerald-400/40 font-semibold',
    hoverItem: 'text-amber-100/80 hover:bg-emerald-900/40 hover:text-white',
    headerAccent: 'text-emerald-900',
    roleLabel: 'MSME – My Vendor Journey',
    canvasBg: 'bg-amber-50/40',
  },
  buyer: {
    sidebarBg: 'bg-gradient-to-b from-slate-950 via-slate-900 to-blue-950 text-slate-100',
    sidebarBorder: 'border-slate-800',
    activeItem: 'bg-gradient-to-r from-blue-600/30 to-cyan-600/20 text-white border border-cyan-400/30 font-semibold',
    hoverItem: 'text-slate-200 hover:bg-slate-800/60 hover:text-white',
    headerAccent: 'text-blue-900',
    roleLabel: 'Buyer – Supplier Discovery Desk',
    canvasBg: 'bg-slate-50',
  },
  admin: {
    sidebarBg: 'bg-gradient-to-b from-slate-950 via-purple-950 to-stone-950 text-rose-50',
    sidebarBorder: 'border-purple-900/60',
    activeItem: 'bg-gradient-to-r from-purple-600/35 to-rose-600/25 text-white border border-purple-400/40 font-semibold',
    hoverItem: 'text-rose-100/80 hover:bg-purple-900/40 hover:text-white',
    headerAccent: 'text-purple-950',
    roleLabel: 'Programme Manager – VDP Command Centre',
    canvasBg: 'bg-stone-100/70',
  },
};

export function ShellLayout({ title, children }: { title: string; children: React.ReactNode }) {
  const { user, config, logout, apiFetch } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    suppliers: { id: string; name: string; industry: string; state: string }[];
    requirements: { id: string; title: string; category: string }[];
    products: { id: string; name: string; category: string }[];
    programmes: { id: string; name: string; status: string }[];
    opportunities: { id: string; title: string; current_stage: string }[];
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ unreadCount: number }>('/api/notifications')
      .then((d) => setUnreadCount(d.unreadCount))
      .catch(() => {});
  }, [user, location.pathname, apiFetch]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<typeof searchResults>(`/api/search?q=${encodeURIComponent(trimmed)}`)
        .then((data) => {
          setSearchResults(data);
          setSearchOpen(true);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, apiFetch]);

  if (!user) return null;

  const navItems = ROLE_NAV[user.role];
  const theme = ROLE_THEME[user.role];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className={`min-h-screen flex ${theme.canvasBg} text-slate-900`}>
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Role-Specific Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 flex flex-col ${theme.sidebarBg} border-r ${theme.sidebarBorder} transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } no-print`}
      >
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <Link to={`/${user.role}/dashboard`} className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            VendorBridge
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-white/70 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-white/10">
          <p className="text-xs font-medium text-white/60">{theme.roleLabel}</p>
          <p className="text-sm font-semibold text-white truncate mt-0.5">{user.org_name}</p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active ? theme.activeItem : theme.hoverItem
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs text-white/75">
            <p className="font-semibold text-white truncate">{user.name}</p>
            <p className="truncate text-white/60">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {(user.is_synthetic || config?.demoModeEnabled) && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 lg:px-8 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2">
              <span className="font-semibold">
                Demonstration Environment – Sample Data
              </span>
              <span className="text-amber-800 hidden sm:inline">
                ({config?.mode === 'supabase_postgres' ? 'Supabase PostgreSQL' : 'Local Persistent SQLite Mode'})
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-amber-800 text-[11px] hidden md:inline">
                Changes persist across session. Synthetic records never represent live official portals.
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiFetch('/api/demo/reset', { method: 'POST' });
                    window.location.reload();
                  } catch {
                    alert('Failed to reset demo environment.');
                  }
                }}
                className="px-2.5 py-1 rounded bg-amber-200/80 hover:bg-amber-300 text-amber-950 font-bold text-[11px] cursor-pointer transition-colors"
              >
                Reset Demo Data
              </button>
            </div>
          </div>
        )}

        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                VendorBridge <span aria-hidden="true">/</span> {user.role.toUpperCase()}
              </p>
              <h1 className={`font-display text-lg lg:text-xl font-bold truncate ${theme.headerAccent}`}>{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder="Search authorised records..."
                className="pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg w-56 lg:w-72 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
              {searchOpen && searchResults && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50 max-h-80 overflow-y-auto">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-600">Search Results</span>
                    <button
                      type="button"
                      onClick={() => setSearchOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    {searchResults.suppliers.map((s) => (
                      <div key={s.id} className="p-2 rounded-lg bg-slate-50">
                        <p className="font-semibold text-slate-900">{s.name}</p>
                        <p className="text-slate-500">Supplier · {s.industry} · {s.state}</p>
                      </div>
                    ))}
                    {searchResults.requirements.map((r) => (
                      <div key={r.id} className="p-2 rounded-lg bg-slate-50">
                        <p className="font-semibold text-slate-900">{r.title}</p>
                        <p className="text-slate-500">Requirement · {r.category}</p>
                      </div>
                    ))}
                    {searchResults.products.map((p) => (
                      <div key={p.id} className="p-2 rounded-lg bg-slate-50">
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-slate-500">Product · {p.category}</p>
                      </div>
                    ))}
                    {searchResults.programmes.map((pr) => (
                      <div key={pr.id} className="p-2 rounded-lg bg-slate-50">
                        <p className="font-semibold text-slate-900">{pr.name}</p>
                        <p className="text-slate-500">Programme · {pr.status}</p>
                      </div>
                    ))}
                    {searchResults.opportunities.map((op) => (
                      <div key={op.id} className="p-2 rounded-lg bg-slate-50">
                        <p className="font-semibold text-slate-900">{op.title}</p>
                        <p className="text-slate-500">Opportunity · {op.current_stage}</p>
                      </div>
                    ))}
                    {searchResults.suppliers.length +
                      searchResults.requirements.length +
                      searchResults.products.length +
                      searchResults.programmes.length +
                      searchResults.opportunities.length ===
                      0 && <p className="text-slate-500 py-2">No matching records found.</p>}
                  </div>
                </div>
              )}
            </div>

            <Link
              to={`/${user.role}/notifications`}
              className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              to={`/${user.role}/settings`}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
            >
              <span>{user.name.split(' ')[0]}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
