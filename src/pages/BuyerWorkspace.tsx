import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  GitMerge,
  Handshake,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { ShellLayout } from '../components/ShellLayout';
import {
  ALL_PROCUREMENT_STAGES,
  downloadPrivateDocument,
  getStageColorClass,
  NotificationsView,
  OpportunityHistoryModal,
  SettingsView,
} from '../components/SharedWorkspaceViews';
import { useAuth } from '../context/AuthContext';
import type {
  BuyerFeedbackRecord,
  BuyerProfile,
  BuyerRequirement,
  IntroductionRecord,
  MatchResult,
  ProcurementOpportunity,
} from '../types/vendorbridge';

export function BuyerDashboardPage() {
  const { user, apiFetch } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<{
    metrics: {
      activeRequirements: number;
      suppliersDiscovered: number;
      potentialMatches: number;
      introductionRequests: number;
      pendingResponses: number;
      activeOpportunities: number;
    };
    requirementStatusChart: { status: string; count: number }[];
    matchQualityChart: { label: string; count: number }[];
    pipelineChart: { stage: string; count: number }[];
    recentActivity: { title: string; status: string; date: string }[];
  } | null>(null);

  useEffect(() => {
    apiFetch<typeof data>('/api/buyer/dashboard').then(setData).catch(() => {});
  }, [apiFetch]);

  return (
    <ShellLayout title="SUPPLIER DISCOVERY DESK">
      {!data ? (
        <div className="p-8 text-sm text-slate-500">Loading buyer procurement workspace...</div>
      ) : (
        <div className="space-y-6">
          {/* Welcome Header Banner for Buyer */}
          <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white rounded-3xl p-6 sm:p-8 space-y-4 shadow-sm border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Buyer Procurement Intelligence Hub
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  Welcome back, {user?.org_name || 'Procurement Team'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
                  Publish technical requirements, discover verified MSME suppliers, compare capabilities with mandatory checks, and manage introduction threads.
                </p>
              </div>

              <Link
                to="/buyer/requirements/create"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-bold text-xs hover:from-blue-500 hover:to-cyan-500 transition-colors shadow-md shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Procurement Requirement</span>
              </Link>
            </div>
          </div>

          {/* Metric Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
            {[
              { label: 'Active Requirements', value: data.metrics.activeRequirements, grad: 'from-slate-900 to-blue-950', to: '/buyer/dashboard' },
              { label: 'Suppliers Discovered', value: data.metrics.suppliersDiscovered, grad: 'from-blue-900 to-indigo-950', to: '/buyer/suppliers' },
              { label: 'Potential Matches', value: data.metrics.potentialMatches, grad: 'from-cyan-800 to-slate-900', to: '/buyer/suppliers' },
              { label: 'Introduction Requests', value: data.metrics.introductionRequests, grad: 'from-blue-800 to-cyan-900', to: '/buyer/introductions' },
              { label: 'Pending Responses', value: data.metrics.pendingResponses, grad: 'from-amber-700 to-slate-900', to: '/buyer/introductions' },
              { label: 'Active Opportunities', value: data.metrics.activeOpportunities, grad: 'from-slate-950 to-blue-900', to: '/buyer/introductions' },
            ].map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => navigate(c.to)}
                className={`text-left p-5 rounded-2xl bg-gradient-to-br ${c.grad} text-white hover:opacity-95 transition-opacity cursor-pointer shadow-xs`}
              >
                <p className="text-xs text-blue-100/90 font-medium">{c.label}</p>
                <p className="font-mono text-2xl font-bold mt-2 tabular-nums">{c.value}</p>
              </button>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900">Procurement Actions</h2>
              <p className="text-xs text-slate-500">Initiate RFQs, discover MSME suppliers, or manage introduction threads</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/buyer/requirements/create" className="px-3.5 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold hover:bg-blue-700">Create Requirement</Link>
              <Link to="/buyer/suppliers" className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">Find Suppliers</Link>
              <Link to="/buyer/introductions" className="px-3.5 py-2 rounded-xl border border-blue-300 text-blue-950 text-xs font-semibold hover:bg-blue-50">Introduction Tracker</Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900">Supplier Matching Classifications</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.matchQualityChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900">Requirement Lifecycle Status</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.requirementStatusChart} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={85} label>
                      {['#1d4ed8', '#64748b', '#0891b2', '#d97706'].map((col, idx) => (
                        <Cell key={idx} fill={col} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">Recent Buyer Activity</h3>
            <div className="divide-y divide-slate-100">
              {data.recentActivity.map((act, idx) => (
                <div key={idx} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">{act.title}</span>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-semibold text-blue-800">{act.status}</span>
                    <span className="font-mono text-slate-500">{new Date(act.date).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
              {data.recentActivity.length === 0 && <p className="text-sm text-slate-500">No recent procurement actions.</p>}
            </div>
          </div>
        </div>
      )}
    </ShellLayout>
  );
}

export function BuyerProfilePage() {
  const { apiFetch } = useAuth();
  const [profile, setProfile] = useState<BuyerProfile | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ profile: BuyerProfile }>('/api/buyer/profile').then((d) => setProfile(d.profile));
  }, [apiFetch]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    await apiFetch('/api/buyer/profile', { method: 'PUT', body: JSON.stringify(profile) });
    setMsg('Buyer organisation profile updated.');
  };

  return (
    <ShellLayout title="Buyer Organisation Profile">
      {!profile ? (
        <p className="text-sm text-slate-500">Loading profile...</p>
      ) : (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-w-4xl">
          {msg && <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">{msg}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Organisation Name</label>
              <input required value={profile.organisation_name} onChange={(e) => setProfile({ ...profile, organisation_name: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Organisation Type</label>
              <input value={profile.organisation_type} onChange={(e) => setProfile({ ...profile, organisation_type: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Industry</label>
              <input value={profile.industry} onChange={(e) => setProfile({ ...profile, industry: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Name & Designation</label>
              <div className="grid grid-cols-2 gap-2">
                <input value={profile.contact_name} onChange={(e) => setProfile({ ...profile, contact_name: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input value={profile.designation} onChange={(e) => setProfile({ ...profile, designation: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email & Phone</label>
              <div className="grid grid-cols-2 gap-2">
                <input value={profile.official_email} onChange={(e) => setProfile({ ...profile, official_email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State & District</label>
              <div className="grid grid-cols-2 gap-2">
                <input value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
                <input value={profile.district} onChange={(e) => setProfile({ ...profile, district: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Strategic Procurement Focus</label>
              <textarea rows={3} value={profile.procurement_focus} onChange={(e) => setProfile({ ...profile, procurement_focus: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-blue-800 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer">
            Save Organisation Profile
          </button>
        </form>
      )}
    </ShellLayout>
  );
}

export function BuyerRequirementsPage() {
  const { apiFetch } = useAuth();
  const [reqs, setReqs] = useState<BuyerRequirement[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ requirements: BuyerRequirement[] }>('/api/buyer/requirements').then((d) => setReqs(d.requirements));
  };
  useEffect(() => { load(); }, []);

  const changeStatus = async (id: string, status: string) => {
    await apiFetch(`/api/buyer/requirements/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    setMsg(`Requirement updated to ${status}.`);
    load();
  };

  return (
    <ShellLayout title="Procurement Requirements">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">Manage technical procurement specifications, mandatory certificates, and visibility.</p>
          <Link to="/buyer/requirements/create" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-800 text-white text-xs font-semibold hover:bg-blue-700">
            <Plus className="w-4 h-4" />
            <span>Create Requirement</span>
          </Link>
        </div>

        {msg && <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">{msg}</div>}

        <div className="space-y-4">
          {reqs.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{r.category} · {r.delivery_location} · Due {r.delivery_deadline}</p>
                  <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                    <ClipboardCheck className="w-4 h-4 text-blue-800" />
                    <span>{r.title}</span>
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-900">{r.status}</span>
              </div>
              <p className="text-xs text-slate-600">{r.description}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div><span className="font-semibold">Quantity:</span> <span className="font-mono">{r.quantity} {r.unit}</span></div>
                <div><span className="font-semibold">Min Supplier Capacity:</span> <span className="font-mono">{r.min_supplier_capacity}</span></div>
                <div><span className="font-semibold">Mandatory Certs:</span> {r.mandatory_certifications.join(', ') || 'None'}</div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {r.status !== 'published' && (
                  <button type="button" onClick={() => changeStatus(r.id, 'published')} className="px-3 py-1.5 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                    Publish & Run Matching
                  </button>
                )}
                {r.status === 'published' && (
                  <button type="button" onClick={() => changeStatus(r.id, 'closed')} className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer">
                    Close Requirement
                  </button>
                )}
                {r.status !== 'archived' && (
                  <button type="button" onClick={() => changeStatus(r.id, 'archived')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer">
                    Archive
                  </button>
                )}
                <Link to={`/buyer/matches?req=${r.id}`} className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-900 text-xs font-semibold">
                  Inspect Matches →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function BuyerCreateRequirementPage() {
  const { apiFetch } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    category: 'Packaging',
    description: '',
    technical_specs: '',
    quantity: 5000,
    unit: 'units',
    min_supplier_capacity: 5000,
    mandatory_certifications: 'Udyam, ISO 9001',
    preferred_certifications: 'FSC Packaging',
    delivery_location: 'Maharashtra',
    delivery_deadline: '2027-03-31',
    mandatory_conditions: 'Valid Udyam registration',
    preferred_conditions: 'Prior industrial supply experience',
    additional_documentation: 'Material Test Certificate',
    closing_date: '2027-03-10',
    visibility: 'public',
    status: 'published',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent, statusOverride?: 'draft' | 'published') => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/api/buyer/requirements', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          status: statusOverride ?? form.status,
          mandatory_certifications: form.mandatory_certifications.split(',').map((s) => s.trim()).filter(Boolean),
          preferred_certifications: form.preferred_certifications.split(',').map((s) => s.trim()).filter(Boolean),
          mandatory_conditions: form.mandatory_conditions.split(',').map((s) => s.trim()).filter(Boolean),
          preferred_conditions: form.preferred_conditions.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      navigate('/buyer/matches');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Creation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ShellLayout title="Create Procurement Requirement">
      <form onSubmit={(e) => submit(e, 'published')} className="bg-white border border-slate-200 rounded-2xl p-7 space-y-4 max-w-4xl">
        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Requirement Title *</label>
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Precision Machined Brass Bushings" className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option>Packaging</option>
              <option>Electrical components</option>
              <option>Engineering</option>
              <option>Textiles</option>
              <option>Industrial tools</option>
              <option>Food processing</option>
              <option>Fabrication</option>
              <option>Logistics support</option>
              <option>Renewable energy components</option>
              <option>Industrial safety products</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
            <textarea required rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Technical Specifications *</label>
            <textarea required rows={2} value={form.technical_specs} onChange={(e) => setForm({ ...form, technical_specs: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity & Unit</label>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Minimum Supplier Monthly Capacity</label>
            <input type="number" value={form.min_supplier_capacity} onChange={(e) => setForm({ ...form, min_supplier_capacity: Number(e.target.value) })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mandatory Certifications (comma-separated)</label>
            <input value={form.mandatory_certifications} onChange={(e) => setForm({ ...form, mandatory_certifications: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Certifications</label>
            <input value={form.preferred_certifications} onChange={(e) => setForm({ ...form, preferred_certifications: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Location *</label>
            <input required value={form.delivery_location} onChange={(e) => setForm({ ...form, delivery_location: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Deadline & Closing Date</label>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={form.delivery_deadline} onChange={(e) => setForm({ ...form, delivery_deadline: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
              <input type="date" value={form.closing_date} onChange={(e) => setForm({ ...form, closing_date: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mandatory Conditions</label>
            <input value={form.mandatory_conditions} onChange={(e) => setForm({ ...form, mandatory_conditions: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Visibility</label>
            <select value={form.visibility} onChange={(e) => setForm({ ...form, visibility: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="public">Public (All Verified Suppliers)</option>
              <option value="vdp_only">VDP Cohort Participants Only</option>
              <option value="invited">Invited Suppliers Only</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-lg bg-blue-800 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer">
            {busy ? 'Publishing...' : 'Publish & Evaluate Matches'}
          </button>
          <button type="button" disabled={busy} onClick={(e) => submit(e, 'draft')} className="px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
            Save as Draft
          </button>
        </div>
      </form>
    </ShellLayout>
  );
}

interface DiscoveredSupplier {
  org_id: string;
  name: string;
  industry: string;
  state: string;
  district: string;
  overview: string;
  categories: string[];
  production_capacity_monthly: number;
  capacity_unit: string;
  delivery_locations: string[];
  certifications: string[];
  readiness_score: number;
  vdp_participating: boolean;
  introduction_accepted: boolean;
  shared_documents: { id: string; name: string; category: string; status: string }[];
  products: { id: string; name: string; category: string }[];
}

export function BuyerSuppliersPage() {
  const { apiFetch, token } = useAuth();
  const [suppliers, setSuppliers] = useState<DiscoveredSupplier[]>([]);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [certFilter, setCertFilter] = useState('');
  const [minReadiness, setMinReadiness] = useState(0);
  const [vdpOnly, setVdpOnly] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ suppliers: DiscoveredSupplier[] }>('/api/buyer/suppliers').then((d) => setSuppliers(d.suppliers));
  }, [apiFetch]);

  const states = ['All', ...Array.from(new Set(suppliers.map((s) => s.state).filter(Boolean)))];
  const cats = ['All', ...Array.from(new Set(suppliers.map((s) => s.industry).filter(Boolean)))];

  const filtered = suppliers.filter((s) => {
    if (stateFilter !== 'All' && s.state !== stateFilter) return false;
    if (catFilter !== 'All' && s.industry !== catFilter) return false;
    if (vdpOnly && !s.vdp_participating) return false;
    if ((s.readiness_score ?? 0) < minReadiness) return false;
    if (certFilter && !s.certifications.some((c) => c.toLowerCase().includes(certFilter.toLowerCase()))) return false;
    if (search && !`${s.name} ${s.overview} ${s.products.map((p) => p.name).join(' ')}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <ShellLayout title="Structured MSME Supplier Discovery">
      <div className="space-y-6">
        {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">{err}</div>}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Keyword / Product</label>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search suppliers..." className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Industry / Category</label>
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
              {cats.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">State</label>
            <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
              {states.map((st) => <option key={st}>{st}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Certification</label>
            <input value={certFilter} onChange={(e) => setCertFilter(e.target.value)} placeholder="e.g. ISO 9001" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Min Readiness ({minReadiness}%)</label>
            <input type="range" min={0} max={90} step={10} value={minReadiness} onChange={(e) => setMinReadiness(Number(e.target.value))} className="w-full" />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pb-2 cursor-pointer">
            <input type="checkbox" checked={vdpOnly} onChange={(e) => setVdpOnly(e.target.checked)} />
            <span>VDP Cohort Only</span>
          </label>
        </div>

        <p className="text-xs text-slate-500">Showing <span className="font-mono font-bold text-slate-800">{filtered.length}</span> consenting suppliers</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((s) => (
            <div key={s.org_id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{s.industry} · {s.district}, {s.state}</p>
                  <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                    <Compass className="w-4 h-4 text-blue-700 shrink-0" />
                    <span>{s.name}</span>
                  </h3>
                </div>
                <span className="font-mono text-sm font-bold text-emerald-800 tabular-nums">{s.readiness_score ?? 0}% Ready</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{s.overview}</p>
              <div className="text-xs text-slate-700 space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <p><span className="font-semibold">Capacity:</span> {s.production_capacity_monthly} {s.capacity_unit}</p>
                <p><span className="font-semibold">Certifications:</span> {s.certifications.join(', ') || 'None declared'}</p>
                <p><span className="font-semibold">Products:</span> {s.products.map((p) => p.name).join(', ') || 'Pending catalogue'}</p>
              </div>
              {s.introduction_accepted ? (
                <div className="border-t border-slate-100 pt-3 space-y-1.5">
                  <p className="text-xs font-semibold text-blue-900">Permissioned Compliance Documents (Introduction Accepted):</p>
                  <div className="flex flex-wrap gap-2">
                    {s.shared_documents.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => downloadPrivateDocument(token, doc.id, `${doc.category}.txt`).catch((e) => setErr(e.message))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-blue-200 bg-blue-50 text-[11px] font-semibold text-blue-900 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>{doc.category} ({doc.status})</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">Private documents locked until supplier accepts an introduction request.</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function BuyerMatchesPage() {
  const { apiFetch } = useAuth();
  const [reqs, setReqs] = useState<BuyerRequirement[]>([]);
  const [selectedReqId, setSelectedReqId] = useState('');
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [introMsgMap, setIntroMsgMap] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const load = async (reqId?: string) => {
    const rData = await apiFetch<{ requirements: BuyerRequirement[] }>('/api/buyer/requirements');
    setReqs(rData.requirements);
    const activeReq = reqId || selectedReqId || rData.requirements[0]?.id || '';
    setSelectedReqId(activeReq);
    if (activeReq) {
      const mData = await apiFetch<{ matches: MatchResult[] }>(`/api/buyer/matches?requirementId=${encodeURIComponent(activeReq)}`);
      setMatches(mData.matches);
    }
  };

  useEffect(() => { void load(); }, []);

  const runEngine = async () => {
    if (!selectedReqId) return;
    const res = await apiFetch<{ evaluatedSuppliers: number }>('/api/buyer/matches/run', {
      method: 'POST',
      body: JSON.stringify({ requirementId: selectedReqId }),
    });
    setNotice(`Rules-based matching evaluated ${res.evaluatedSuppliers} suppliers.`);
    void load(selectedReqId);
  };

  const requestIntro = async (m: MatchResult) => {
    const message = introMsgMap[m.id] || `Requesting technical capability discussion for ${m.requirement_title}.`;
    await apiFetch('/api/buyer/introductions', {
      method: 'POST',
      body: JSON.stringify({ requirementId: m.requirement_id, msmeOrgId: m.msme_org_id, message }),
    });
    setNotice(`Introduction request sent to ${m.msme_name}. Opportunity created in pipeline.`);
  };

  return (
    <ShellLayout title="Explainable Vendor Matching Engine">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-indigo-950 via-blue-900 to-cyan-900 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Transparent Rules-Based Scoring</p>
            <p className="font-mono text-sm font-semibold">M = 0.30P + 0.25C + 0.20D + 0.10L + 0.15T</p>
            <p className="text-xs text-blue-100">
              Weighted scoring evaluates Product Compatibility (30%), Production Capacity (25%), Documentation (20%), Location (10%), and Delivery (15%). A high score never overrides a failed mandatory condition.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedReqId}
              onChange={(e) => { setSelectedReqId(e.target.value); void load(e.target.value); }}
              className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white max-w-xs"
            >
              {reqs.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
            <button type="button" onClick={runEngine} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-Evaluate Matches</span>
            </button>
          </div>
        </div>

        {notice && <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">{notice}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {matches.slice(0, 14).map((m) => (
            <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{m.msme_district}, {m.msme_state} · Evidence: {m.evidence_status}</p>
                  <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                    <GitMerge className="w-4 h-4 text-blue-800 shrink-0" />
                    <span>{m.msme_name}</span>
                  </h3>
                </div>
                <span className="font-mono text-2xl font-bold text-blue-900 tabular-nums">{m.overall_score}%</span>
              </div>

              <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                m.mandatory_passed ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'
              }`}>
                {m.mandatory_passed ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />}
                <div>
                  <p className="font-bold">{m.classification}</p>
                  <p className="mt-0.5">{m.explanation}</p>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-mono bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div><p className="text-slate-500">Prod 30%</p><p className="font-bold">{m.product_score}</p></div>
                <div><p className="text-slate-500">Cap 25%</p><p className="font-bold">{m.capacity_score}</p></div>
                <div><p className="text-slate-500">Doc 20%</p><p className="font-bold">{m.document_score}</p></div>
                <div><p className="text-slate-500">Loc 10%</p><p className="font-bold">{m.location_score}</p></div>
                <div><p className="text-slate-500">Del 15%</p><p className="font-bold">{m.delivery_score}</p></div>
              </div>

              <div className="space-y-1 text-xs">
                {m.mandatory_checks.map((chk, idx) => (
                  <p key={idx} className={chk.passed ? 'text-emerald-800' : 'text-red-700'}>
                    {chk.passed ? '✓' : '✕'} {chk.condition} — {chk.detail}
                  </p>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <input
                  value={introMsgMap[m.id] ?? ''}
                  onChange={(e) => setIntroMsgMap({ ...introMsgMap, [m.id]: e.target.value })}
                  placeholder="Optional introduction message..."
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => requestIntro(m)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  <Handshake className="w-3.5 h-3.5" />
                  <span>Request Introduction</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function BuyerIntroductionsPage() {
  const { apiFetch } = useAuth();
  const [intros, setIntros] = useState<IntroductionRecord[]>([]);

  useEffect(() => {
    apiFetch<{ introductions: IntroductionRecord[] }>('/api/buyer/introductions').then((d) => setIntros(d.introductions));
  }, [apiFetch]);

  return (
    <ShellLayout title="Supplier Introduction Requests">
      <div className="space-y-4">
        {intros.map((i) => (
          <div key={i.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">Requirement: {i.requirement_title}</p>
                <h3 className="font-display text-base font-bold text-slate-900">{i.msme_name}</h3>
              </div>
              <span className="px-3 py-1 rounded-md bg-blue-50 text-blue-900 text-xs font-semibold">{i.status.replace(/_/g, ' ')}</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
              {i.communication_history.map((m, idx) => (
                <p key={idx}><span className="font-semibold">{m.sender_name}:</span> {m.message}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ShellLayout>
  );
}

export function BuyerFeedbackPage() {
  const { apiFetch } = useAuth();
  const [intros, setIntros] = useState<IntroductionRecord[]>([]);
  const [feedbackList, setFeedbackList] = useState<BuyerFeedbackRecord[]>([]);
  const [introId, setIntroId] = useState('');
  const [scores, setScores] = useState({
    technical_suitability: 4,
    product_suitability: 4,
    capacity_suitability: 4,
    documentation_completeness: 4,
    delivery_suitability: 4,
    communication_rating: 5,
    general_feedback: '',
  });
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [iData, fData] = await Promise.all([
      apiFetch<{ introductions: IntroductionRecord[] }>('/api/buyer/introductions'),
      apiFetch<{ feedback: BuyerFeedbackRecord[] }>('/api/buyer/feedback'),
    ]);
    setIntros(iData.introductions);
    if (!introId && iData.introductions[0]) setIntroId(iData.introductions[0].id);
    setFeedbackList(fData.feedback);
  };
  useEffect(() => { void load(); }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/buyer/feedback', {
      method: 'POST',
      body: JSON.stringify({ introduction_id: introId, ...scores }),
    });
    setScores({ ...scores, general_feedback: '' });
    setMsg('Attributable supplier feedback recorded.');
    void load();
  };

  return (
    <ShellLayout title="Structured Buyer Feedback">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={submit} className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit">
          <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-800" />
            <span>Record Interaction Feedback</span>
          </h2>
          {msg && <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900">{msg}</div>}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier Introduction</label>
            <select value={introId} onChange={(e) => setIntroId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
              {intros.map((i) => <option key={i.id} value={i.id}>{i.msme_name} — {i.requirement_title}</option>)}
            </select>
          </div>
          {(
            [
              ['technical_suitability', 'Technical Suitability (1-5)'],
              ['product_suitability', 'Product Suitability (1-5)'],
              ['capacity_suitability', 'Capacity Suitability (1-5)'],
              ['documentation_completeness', 'Documentation Completeness (1-5)'],
              ['delivery_suitability', 'Delivery Suitability (1-5)'],
              ['communication_rating', 'Communication (1-5)'],
            ] as const
          ).map(([k, label]) => (
            <div key={k} className="flex items-center justify-between text-xs">
              <span className="text-slate-700">{label}</span>
              <input
                type="number"
                min={1}
                max={5}
                value={scores[k]}
                onChange={(e) => setScores({ ...scores, [k]: Number(e.target.value) })}
                className="w-16 px-2 py-1 rounded border border-slate-300 text-center font-mono"
              />
            </div>
          ))}
          <textarea
            required
            rows={3}
            placeholder="General attributable feedback..."
            value={scores.general_feedback}
            onChange={(e) => setScores({ ...scores, general_feedback: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
          />
          <button type="submit" className="w-full py-2.5 rounded-lg bg-blue-800 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer">
            Submit Auditable Feedback
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {feedbackList.map((f) => (
            <div key={f.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-slate-900">{f.msme_name}</h3>
                <span className="text-xs font-mono text-slate-500">Dispute Status: {f.dispute_status}</span>
              </div>
              <p className="text-xs text-slate-600">{f.general_feedback}</p>
              <p className="text-[11px] font-mono text-slate-500">
                Tech {f.technical_suitability}/5 · Prod {f.product_suitability}/5 · Cap {f.capacity_suitability}/5 · Doc {f.documentation_completeness}/5 · Del {f.delivery_suitability}/5
              </p>
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function BuyerOpportunitiesPage() {
  const { apiFetch } = useAuth();
  const [opps, setOpps] = useState<ProcurementOpportunity[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<ProcurementOpportunity | null>(null);
  const [stagePick, setStagePick] = useState<Record<string, string>>({});
  const [valPick, setValPick] = useState<Record<string, number>>({});
  const [notesPick, setNotesPick] = useState<Record<string, string>>({});
  const [confirmPick, setConfirmPick] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ opportunities: ProcurementOpportunity[] }>('/api/buyer/opportunities').then((d) => setOpps(d.opportunities));
  };
  useEffect(() => { load(); }, []);

  const updateStage = async (o: ProcurementOpportunity) => {
    const newStage = stagePick[o.id] || o.current_stage;
    await apiFetch(`/api/buyer/opportunities/${o.id}/stage`, {
      method: 'POST',
      body: JSON.stringify({
        newStage,
        estimatedValueInr: valPick[o.id] ?? o.estimated_value_inr,
        notes: notesPick[o.id] || `Buyer progressed stage to ${newStage}`,
        confirmOutcome: Boolean(confirmPick[o.id]),
      }),
    });
    setMsg(`Updated ${o.title} to ${newStage}.`);
    load();
  };

  return (
    <ShellLayout title="Buyer Procurement Pipeline">
      <div className="space-y-4">
        {msg && <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">{msg}</div>}
        {opps.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">Supplier: {o.msme_name}</p>
                <h3 className="font-display text-base font-bold text-slate-900">{o.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-3 py-1 rounded-md text-xs font-semibold border ${getStageColorClass(o.current_stage)}`}>{o.current_stage}</span>
                <span className="text-xs font-mono text-slate-600">Evidence: {o.evidence_status}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <select value={stagePick[o.id] ?? o.current_stage} onChange={(e) => setStagePick({ ...stagePick, [o.id]: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {ALL_PROCUREMENT_STAGES.map((st) => <option key={st}>{st}</option>)}
              </select>
              <input
                type="number"
                value={valPick[o.id] ?? o.estimated_value_inr}
                onChange={(e) => setValPick({ ...valPick, [o.id]: Number(e.target.value) })}
                placeholder="Value INR"
                className="w-32 px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
              <input
                value={notesPick[o.id] ?? ''}
                onChange={(e) => setNotesPick({ ...notesPick, [o.id]: e.target.value })}
                placeholder="Evaluation notes..."
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                <input type="checkbox" checked={Boolean(confirmPick[o.id])} onChange={(e) => setConfirmPick({ ...confirmPick, [o.id]: e.target.checked })} />
                <span>Buyer-Confirm</span>
              </label>
              <button type="button" onClick={() => updateStage(o)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                <Send className="w-3.5 h-3.5" />
                <span>Save Stage</span>
              </button>
              <button type="button" onClick={() => setSelectedOpp(o)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                History ({o.stage_history.length})
              </button>
            </div>
          </div>
        ))}
      </div>
      <OpportunityHistoryModal opportunity={selectedOpp} onClose={() => setSelectedOpp(null)} />
    </ShellLayout>
  );
}

export function BuyerNotificationsPage() {
  return (
    <ShellLayout title="Buyer Notifications">
      <NotificationsView />
    </ShellLayout>
  );
}

export function BuyerSettingsPage() {
  return (
    <ShellLayout title="Buyer Settings">
      <SettingsView />
    </ShellLayout>
  );
}
