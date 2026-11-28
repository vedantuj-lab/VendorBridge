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
  AlertCircle,
  CheckCircle2,
  Download,
  Edit3,
  FileUp,
  Handshake,
  Lightbulb,
  Package,
  Plus,
  Send,
  Trash2,
  UserCheck,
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
  DocumentCategory,
  IntroductionRecord,
  MatchResult,
  MentorProfile,
  MentorTask,
  MsmeProfile,
  ProcurementOpportunity,
  ProductItem,
  ReadinessSnapshot,
  RecommendationItem,
  SupplierDocument,
} from '../types/vendorbridge';

export function MsmeDashboardPage() {
  const { user, apiFetch } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<{
    metrics: {
      profileCompletion: number;
      readinessScore: number;
      activeMentorTasks: number;
      buyerMatches: number;
      pendingIntroductions: number;
      activeOpportunities: number;
    };
    readiness: ReadinessSnapshot;
    pipelineChart: { stage: string; count: number }[];
    mentorshipChart: { status: string; count: number }[];
    recentActivity: { title: string; status: string; date: string; type: string }[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<typeof data>('/api/msme/dashboard')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'));
  }, [apiFetch]);

  return (
    <ShellLayout title="MY VENDOR JOURNEY">
      {error && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900 mb-6">{error}</div>}
      {!data ? (
        <div className="p-8 text-sm text-slate-500">Loading your MSME supplier workspace...</div>
      ) : (
        <div className="space-y-6">
          {/* Welcome & Profile Summary Header Banner */}
          <div className="bg-gradient-to-r from-stone-900 via-emerald-950 to-stone-900 text-white rounded-3xl p-6 sm:p-8 space-y-4 shadow-sm border border-emerald-800/50">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  MSME Supplier Operations Desk
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  Welcome back, {user?.org_name || 'Supplier Partner'}
                </h1>
                <p className="text-xs sm:text-sm text-amber-100/90 mt-1 max-w-2xl">
                  Manage your capability profile, requirement-specific readiness checklists, and active buyer opportunities.
                </p>
              </div>

              <div className="bg-emerald-900/60 border border-emerald-500/40 rounded-2xl p-4 text-center min-w-[160px]">
                <p className="text-xs font-medium text-emerald-200">Profile Completion</p>
                <p className="font-mono text-3xl font-bold text-white mt-1 tabular-nums">
                  {data.metrics.profileCompletion}%
                </p>
              </div>
            </div>
          </div>

          {/* Prominent Requirement-Specific Readiness Card */}
          <div className="bg-white border-2 border-emerald-600/80 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800 font-mono">
                  Primary Readiness Action Card
                </span>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  READINESS FOR: Industrial Packaging & Precision Components Tender
                </h2>
              </div>
              <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                1 Action Item Remaining
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1">
                <span className="font-semibold text-emerald-950">1. Product Information</span>
                <p className="text-emerald-800 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Complete (Active Listing)</span>
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1">
                <span className="font-semibold text-emerald-950">2. Manufacturing Capacity</span>
                <p className="text-emerald-800 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Complete (Declared)</span>
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-1">
                <span className="font-semibold text-amber-950">3. Quality Certification</span>
                <p className="text-amber-900 font-bold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Missing / Needs Upload</span>
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1">
                <span className="font-semibold text-emerald-950">4. Delivery Coverage</span>
                <p className="text-emerald-800 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Complete (Pan India)</span>
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Uploading your quality inspection or ISO certificate satisfies mandatory buyer gates for 3 open requirements.
              </p>
              <Link
                to="/msme/documents"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 text-white font-bold text-xs hover:bg-emerald-700 transition-colors"
              >
                <FileUp className="w-4 h-4" />
                <span>Complete Missing Information →</span>
              </Link>
            </div>
          </div>

          {/* 6 Overview Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
            {[
              { label: 'Profile Completion', value: `${data.metrics.profileCompletion}%`, grad: 'from-stone-900 to-emerald-950', link: '/msme/dashboard' },
              { label: 'Readiness Score', value: `${data.metrics.readinessScore}%`, grad: 'from-emerald-800 to-teal-900', link: '/msme/readiness' },
              { label: 'Active Mentor Tasks', value: String(data.metrics.activeMentorTasks), grad: 'from-purple-900 to-indigo-950', link: '/msme/progress' },
              { label: 'Buyer Matches', value: String(data.metrics.buyerMatches), grad: 'from-teal-800 to-emerald-950', link: '/msme/opportunities' },
              { label: 'Pending Introductions', value: String(data.metrics.pendingIntroductions), grad: 'from-amber-700 to-orange-900', link: '/msme/opportunities' },
              { label: 'Active Opportunities', value: String(data.metrics.activeOpportunities), grad: 'from-emerald-900 to-stone-900', link: '/msme/progress' },
            ].map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => navigate(c.link)}
                className={`text-left p-5 rounded-2xl bg-gradient-to-br ${c.grad} text-white hover:opacity-95 transition-opacity cursor-pointer`}
              >
                <p className="text-xs text-white/80 font-medium">{c.label}</p>
                <p className="font-mono text-2xl font-bold mt-2 tabular-nums">{c.value}</p>
              </button>
            ))}
          </div>

          {/* Quick Actions Bar */}
          <div className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div>
              <h2 className="font-display text-sm font-bold text-emerald-950">MSME Supplier Actions</h2>
              <p className="text-xs text-slate-500">Manage business information, products, documents, and opportunities</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/msme/dashboard" className="px-3.5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-700">Edit Profile</Link>
              <Link to="/msme/products" className="px-3.5 py-2 rounded-xl bg-teal-800 text-white text-xs font-semibold hover:bg-teal-700">Add Product</Link>
              <Link to="/msme/documents" className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">Upload Document</Link>
              <Link to="/msme/readiness" className="px-3.5 py-2 rounded-xl border border-emerald-300 text-emerald-950 text-xs font-semibold hover:bg-emerald-50">Readiness Checklist</Link>
              <Link to="/msme/opportunities" className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50">Buyer Opportunities</Link>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">Readiness Score Breakdown</h3>
                <p className="text-xs text-slate-500">Calculated directly from stored profile, product, and verified document records</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.readiness.breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="area" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="score" fill="#047857" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">Mentorship & Pipeline Progress</h3>
                <p className="text-xs text-slate-500">Live task distribution across assigned mentorship actions</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.mentorshipChart} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={85} label>
                      {['#94a3b8', '#0ea5e9', '#8b5cf6', '#10b981'].map((col, idx) => (
                        <Cell key={idx} fill={col} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900">Recent Supplier Activity</h3>
            {data.recentActivity.length === 0 ? (
              <p className="text-sm text-slate-500">No activity recorded yet. Start by completing your business profile or uploading a certificate.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentActivity.map((act, i) => (
                  <div key={i} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-800">{act.title}</span>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="font-semibold text-emerald-800">{act.status}</span>
                      <span className="font-mono">{new Date(act.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </ShellLayout>
  );
}

export function MsmeProfilePage() {
  const { apiFetch } = useAuth();
  const [profile, setProfile] = useState<MsmeProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = () => {
    apiFetch<{ profile: MsmeProfile }>('/api/msme/profile')
      .then((d) => setProfile(d.profile))
      .catch((e) => setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Load failed' }));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch('/api/msme/profile', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      setEditing(false);
      load();
      setMsg({ type: 'ok', text: 'Supplier profile saved and readiness score recalculated.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  const updateCommaField = (key: 'categories' | 'capabilities' | 'manufacturing_locations' | 'delivery_locations' | 'certifications', val: string) => {
    if (!profile) return;
    setProfile({
      ...profile,
      [key]: val.split(',').map((s) => s.trim()).filter(Boolean),
    });
  };

  return (
    <ShellLayout title="MSME Business & Capability Profile">
      {!profile ? (
        <p className="text-sm text-slate-500">Loading profile...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-white border border-emerald-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-500">Profile Completion (Verified Required Fields)</p>
              <div className="flex items-center gap-4">
                <div className="w-48 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-600 to-teal-500" style={{ width: `${profile.profile_completion_pct}%` }} />
                </div>
                <span className="font-mono text-sm font-bold text-emerald-900 tabular-nums">{profile.profile_completion_pct}%</span>
              </div>
            </div>
            <div className="flex gap-2">
              {!editing ? (
                <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer">
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer">
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" onClick={() => { setEditing(false); load(); }} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          {msg && (
            <div className={`p-3.5 rounded-xl text-xs border ${msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
              {msg.text}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name *</label>
              <input disabled={!editing} required value={profile.business_name} onChange={(e) => setProfile({ ...profile, business_name: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Owner / Contact Name *</label>
              <input disabled={!editing} required value={profile.owner_name} onChange={(e) => setProfile({ ...profile, owner_name: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Legal Form</label>
              <input disabled={!editing} value={profile.legal_form} onChange={(e) => setProfile({ ...profile, legal_form: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Udyam Registration Number</label>
              <input disabled={!editing} value={profile.udyam_number} onChange={(e) => setProfile({ ...profile, udyam_number: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Industry *</label>
              <input disabled={!editing} required value={profile.industry} onChange={(e) => setProfile({ ...profile, industry: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Turnover & Employees</label>
              <div className="grid grid-cols-2 gap-2">
                <input disabled={!editing} value={profile.annual_turnover} onChange={(e) => setProfile({ ...profile, annual_turnover: e.target.value })} placeholder="INR 4.5 Cr" className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
                <input disabled={!editing} type="number" value={profile.employees_count} onChange={(e) => setProfile({ ...profile, employees_count: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Overview (25+ chars required for completion)</label>
              <textarea disabled={!editing} rows={3} value={profile.overview} onChange={(e) => setProfile({ ...profile, overview: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">State & District</label>
              <div className="grid grid-cols-2 gap-2">
                <input disabled={!editing} value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
                <input disabled={!editing} value={profile.district} onChange={(e) => setProfile({ ...profile, district: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Production Capacity & Unit</label>
              <div className="grid grid-cols-2 gap-2">
                <input disabled={!editing} type="number" value={profile.production_capacity_monthly} onChange={(e) => setProfile({ ...profile, production_capacity_monthly: Number(e.target.value) })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
                <input disabled={!editing} value={profile.capacity_unit} onChange={(e) => setProfile({ ...profile, capacity_unit: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Categories (comma-separated)</label>
              <input disabled={!editing} value={profile.categories.join(', ')} onChange={(e) => updateCommaField('categories', e.target.value)} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Core Capabilities (comma-separated)</label>
              <input disabled={!editing} value={profile.capabilities.join(', ')} onChange={(e) => updateCommaField('capabilities', e.target.value)} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Manufacturing Locations</label>
              <input disabled={!editing} value={profile.manufacturing_locations.join(', ')} onChange={(e) => updateCommaField('manufacturing_locations', e.target.value)} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Serviceable Delivery Locations</label>
              <input disabled={!editing} value={profile.delivery_locations.join(', ')} onChange={(e) => updateCommaField('delivery_locations', e.target.value)} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Declared Certifications</label>
              <input disabled={!editing} value={profile.certifications.join(', ')} onChange={(e) => updateCommaField('certifications', e.target.value)} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email & Phone</label>
              <div className="grid grid-cols-2 gap-2">
                <input disabled={!editing} value={profile.contact_email} onChange={(e) => setProfile({ ...profile, contact_email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
                <input disabled={!editing} value={profile.contact_phone} onChange={(e) => setProfile({ ...profile, contact_phone: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Previous Industrial Supply Experience</label>
              <textarea disabled={!editing} rows={2} value={profile.previous_experience} onChange={(e) => setProfile({ ...profile, previous_experience: e.target.value })} className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm disabled:bg-slate-50" />
            </div>
            <div className="md:col-span-2">
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!editing}
                  checked={profile.consent_buyer_visibility}
                  onChange={(e) => setProfile({ ...profile, consent_buyer_visibility: e.target.checked })}
                />
                <span>Allow verified institutional buyers to discover my profile and match capabilities (private documents still require accepted introductions).</span>
              </label>
            </div>
          </div>
        </form>
      )}
    </ShellLayout>
  );
}

export function MsmeProductsPage() {
  const { apiFetch } = useAuth();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Packaging',
    description: '',
    technical_specs: '',
    available_capacity: 5000,
    capacity_unit: 'units/month',
    moq: 100,
    max_oq: 20000,
    lead_time_days: 14,
    delivery_locations: 'Maharashtra, Gujarat',
    certifications: 'ISO 9001:2015',
    price_range: 'INR 50 - 120 / unit',
    status: 'active' as 'active' | 'inactive',
  });
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ products: ProductItem[] }>('/api/msme/products').then((d) => setProducts(d.products));
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      delivery_locations: form.delivery_locations.split(',').map((s) => s.trim()).filter(Boolean),
      certifications: form.certifications.split(',').map((s) => s.trim()).filter(Boolean),
    };
    if (editingId) {
      await apiFetch(`/api/msme/products/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      setMsg('Product updated successfully.');
    } else {
      await apiFetch('/api/msme/products', { method: 'POST', body: JSON.stringify(payload) });
      setMsg('New product added to supplier catalogue.');
    }
    setShowForm(false);
    setEditingId(null);
    load();
  };

  const startEdit = (p: ProductItem) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      description: p.description,
      technical_specs: p.technical_specs,
      available_capacity: p.available_capacity,
      capacity_unit: p.capacity_unit,
      moq: p.moq,
      max_oq: p.max_oq,
      lead_time_days: p.lead_time_days,
      delivery_locations: p.delivery_locations.join(', '),
      certifications: p.certifications.join(', '),
      price_range: p.price_range,
      status: p.status,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/api/msme/products/${id}`, { method: 'DELETE' });
    setMsg('Product removed.');
    load();
  };

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];
  const filtered = products.filter(
    (p) =>
      (catFilter === 'All' || p.category === catFilter) &&
      (p.name.toLowerCase().includes(search.toLowerCase()) || p.technical_specs.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <ShellLayout title="Products & Service Capabilities">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or specs..."
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
            />
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm">
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button
            type="button"
            onClick={() => { setEditingId(null); setShowForm(!showForm); }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product / Service</span>
          </button>
        </div>

        {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>}

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white border border-emerald-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <h3 className="md:col-span-2 font-display text-base font-bold text-slate-900">{editingId ? 'Edit Product' : 'Add New Product'}</h3>
            <input required placeholder="Product Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input required placeholder="Category *" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <textarea required placeholder="Technical Specifications *" value={form.technical_specs} onChange={(e) => setForm({ ...form, technical_specs: e.target.value })} className="md:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="md:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input type="number" placeholder="Available Capacity" value={form.available_capacity} onChange={(e) => setForm({ ...form, available_capacity: Number(e.target.value) })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input placeholder="Capacity Unit" value={form.capacity_unit} onChange={(e) => setForm({ ...form, capacity_unit: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input type="number" placeholder="Min Order Qty (MOQ)" value={form.moq} onChange={(e) => setForm({ ...form, moq: Number(e.target.value) })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input type="number" placeholder="Max Order Qty" value={form.max_oq} onChange={(e) => setForm({ ...form, max_oq: Number(e.target.value) })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input type="number" placeholder="Lead Time (Days)" value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: Number(e.target.value) })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input placeholder="Indicative Price Range" value={form.price_range} onChange={(e) => setForm({ ...form, price_range: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <input placeholder="Delivery Locations (comma-separated)" value={form.delivery_locations} onChange={(e) => setForm({ ...form, delivery_locations: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'inactive' })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer">Save Product</button>
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                <img
                  src={p.image_url || '/src/assets/images/msme_workshop_owner_1795839028596.jpg'}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{p.category}</span>
                    <span className={p.status === 'active' ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>{p.status}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{p.name}</h3>
                  <p className="text-xs text-slate-600">{p.technical_specs}</p>
                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-600 font-mono">
                    <span>Cap: {p.available_capacity} {p.capacity_unit}</span>
                    <span>MOQ: {p.moq} · {p.lead_time_days}d</span>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs font-semibold text-slate-800">{p.price_range}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => startEdit(p)} className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer" aria-label="Edit product">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer" aria-label="Delete product">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="md:col-span-3 p-10 bg-white border border-slate-200 rounded-2xl text-center text-sm text-slate-500">
              <Package className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              No products found. Add your manufacturing products with technical specs to improve buyer matching.
            </div>
          )}
        </div>
      </div>
    </ShellLayout>
  );
}

const DOC_CATEGORIES: DocumentCategory[] = [
  'Udyam certificate',
  'GST documentation',
  'Business identity',
  'Quality certificates',
  'Product certifications',
  'Factory documentation',
  'Financial documents',
  'Previous work orders',
  'Other supporting documents',
];

export function MsmeDocumentsPage() {
  const { apiFetch, token } = useAuth();
  const [docs, setDocs] = useState<SupplierDocument[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('Udyam certificate');
  const [expiryDate, setExpiryDate] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiFetch<{ documents: SupplierDocument[] }>('/api/msme/documents').then((d) => setDocs(d.documents));
  };
  useEffect(() => { load(); }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setMsg({ type: 'err', text: 'Please select a PDF, PNG, JPEG, or TXT file.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const contentBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });
      await apiFetch('/api/msme/documents', {
        method: 'POST',
        body: JSON.stringify({
          name: name || file.name,
          category,
          fileName: file.name,
          mimeType: file.type || 'text/plain',
          contentBase64,
          expiryDate: expiryDate || null,
        }),
      });
      setName('');
      setExpiryDate('');
      setFile(null);
      load();
      setMsg({ type: 'ok', text: 'Document securely uploaded to private storage.' });
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setBusy(false);
    }
  };

  const submitForReview = async (id: string) => {
    await apiFetch(`/api/msme/documents/${id}/submit`, { method: 'POST' });
    load();
    setMsg({ type: 'ok', text: 'Document submitted to programme compliance reviewer.' });
  };

  const deleteDoc = async (id: string) => {
    try {
      await apiFetch(`/api/msme/documents/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Delete blocked' });
    }
  };

  return (
    <ShellLayout title="Private Compliance Document Vault">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold">Access-Controlled Supplier Document Vault</h2>
          <p className="text-xs text-teal-100 mt-1">
            Uploaded files are stored privately and never exposed publicly. Only your organisation, authorised reviewers, and buyers with an accepted introduction can access them.
          </p>
        </div>

        {msg && (
          <div className={`p-3.5 rounded-xl text-xs border ${msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
            {msg.text}
          </div>
        )}

        <form onSubmit={handleUpload} className="bg-white border border-teal-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Udyam Certificate 2026" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white">
              {DOC_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date (Optional)</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">File (PDF / PNG / JPG / TXT, max 5MB)</label>
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="w-full text-xs text-slate-600" />
          </div>
          <div className="md:col-span-4">
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white text-xs font-semibold hover:bg-teal-600 cursor-pointer">
              <FileUp className="w-4 h-4" />
              <span>{busy ? 'Uploading...' : 'Upload to Private Vault'}</span>
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="px-4 py-3">Document Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Reviewer Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {docs.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{d.name}</td>
                  <td className="px-4 py-3 text-slate-600">{d.category}</td>
                  <td className="px-4 py-3 font-semibold">
                    <span className={
                      d.status === 'verified' ? 'text-emerald-700' :
                      d.status === 'rejected' || d.status === 'expired' ? 'text-red-700' :
                      d.status === 'under_review' ? 'text-amber-700' : 'text-blue-700'
                    }>
                      {d.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{d.expiry_date || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{d.review_comments || '—'}</td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => downloadPrivateDocument(token, d.id, d.file_name).catch((e) => setMsg({ type: 'err', text: e.message }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                    {d.status === 'uploaded' && (
                      <button type="button" onClick={() => submitForReview(d.id)} className="px-2.5 py-1 rounded bg-teal-700 text-white hover:bg-teal-600 cursor-pointer">
                        Submit Review
                      </button>
                    )}
                    {d.status !== 'verified' && (
                      <button type="button" onClick={() => deleteDoc(d.id)} className="px-2.5 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {docs.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No documents uploaded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ShellLayout>
  );
}

export function MsmeReadinessPage() {
  const { apiFetch } = useAuth();
  const [readiness, setReadiness] = useState<ReadinessSnapshot | null>(null);

  useEffect(() => {
    apiFetch<{ readiness: ReadinessSnapshot }>('/api/msme/readiness').then((d) => setReadiness(d.readiness));
  }, [apiFetch]);

  return (
    <ShellLayout title="Smart Vendor Readiness Assessment">
      {!readiness ? (
        <p className="text-sm text-slate-500">Calculating readiness from stored records...</p>
      ) : (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-emerald-900 via-teal-800 to-emerald-800 text-white rounded-2xl p-7 flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">Live Server-Calculated Readiness</p>
              <h2 className="font-display text-2xl font-bold">Requirement-Oriented Procurement Readiness</h2>
              <p className="text-xs text-emerald-100 leading-relaxed">
                Calculated dynamically from your business profile, active products, capacity limits, and document verification status. This operational index does not represent a universal legal eligibility score.
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-5xl font-bold tabular-nums">{readiness.overall_score}%</span>
              <p className="text-xs text-emerald-200 mt-1">Updated {new Date(readiness.calculated_at).toLocaleTimeString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {readiness.breakdown.map((b) => (
              <div key={b.area} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-slate-900">{b.area}</h3>
                  <span className={`text-xs font-semibold ${
                    b.status === 'Verified' ? 'text-emerald-700' :
                    b.status === 'Expired' || b.status === 'Missing' ? 'text-red-700' :
                    b.status === 'Under review' ? 'text-amber-700' : 'text-blue-700'
                  }`}>
                    {b.status}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600" style={{ width: `${b.score}%` }} />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{b.detail}</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{b.score}%</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-emerald-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-emerald-950">Completed Requirements</h3>
              <ul className="space-y-2 text-xs text-slate-700">
                {readiness.completed_items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white border border-amber-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-amber-950">Missing / Action Needed</h3>
              {readiness.missing_items.length === 0 ? (
                <p className="text-xs text-emerald-700">All baseline readiness checks are satisfied.</p>
              ) : (
                <ul className="space-y-2 text-xs text-slate-700">
                  {readiness.missing_items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </ShellLayout>
  );
}

export function MsmeRecommendationsPage() {
  const { apiFetch } = useAuth();
  const [recs, setRecs] = useState<RecommendationItem[]>([]);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = () => {
    apiFetch<{ recommendations: RecommendationItem[] }>('/api/msme/recommendations').then((d) => setRecs(d.recommendations));
  };
  useEffect(() => { load(); }, []);

  const markComplete = async (id: string) => {
    setMsg(null);
    try {
      await apiFetch(`/api/msme/recommendations/${id}/complete`, { method: 'POST' });
      load();
      setMsg({ type: 'ok', text: 'Recommendation marked as completed.' });
    } catch (err) {
      load();
      setMsg({ type: 'err', text: err instanceof Error ? err.message : 'Verification pending' });
    }
  };

  return (
    <ShellLayout title="Improvement Recommendation Centre">
      <div className="space-y-5">
        {msg && (
          <div className={`p-3.5 rounded-xl text-xs border ${msg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
            {msg.text}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {recs.map((r) => (
            <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold uppercase ${r.priority === 'high' ? 'text-red-700' : r.priority === 'medium' ? 'text-amber-700' : 'text-slate-600'}`}>
                    {r.priority} priority
                  </span>
                  <span className="font-semibold text-slate-700">{r.status}</span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{r.title}</span>
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">{r.description}</p>
                <p className="text-xs text-slate-500">Why it matters: {r.reason} ({r.related_requirement})</p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <Link to={r.suggested_action} className="text-xs font-semibold text-emerald-700 hover:underline">
                  Open Action Page →
                </Link>
                {r.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={() => markComplete(r.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function MsmeMentorshipPage() {
  const { apiFetch } = useAuth();
  const [mentor, setMentor] = useState<(MentorProfile & { programme_name?: string }) | null>(null);
  const [tasks, setTasks] = useState<MentorTask[]>([]);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ mentor: typeof mentor; tasks: MentorTask[] }>('/api/msme/mentorship').then((d) => {
      setMentor(d.mentor);
      setTasks(d.tasks);
    });
  };
  useEffect(() => { load(); }, []);

  const updateTask = async (id: string, status: 'in_progress' | 'submitted') => {
    await apiFetch(`/api/msme/mentorship/tasks/${id}/update`, {
      method: 'POST',
      body: JSON.stringify({ status, submissionNotes: notesMap[id] ?? '' }),
    });
    setMsg(`Task status updated to ${status.replace('_', ' ')}.`);
    load();
  };

  return (
    <ShellLayout title="Mentorship & Capability Coaching">
      <div className="space-y-6">
        {mentor ? (
          <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-rose-900 text-white rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-200">Assigned Industrial Mentor</p>
              <h2 className="font-display text-2xl font-bold">{mentor.name}</h2>
              <p className="text-sm text-purple-100">{mentor.expertise} · {mentor.experience_years} years experience · {mentor.organisation}</p>
              <p className="text-xs text-purple-200 leading-relaxed">{mentor.bio}</p>
              {mentor.programme_name && <p className="text-xs font-mono text-rose-200 pt-1">Cohort: {mentor.programme_name}</p>}
            </div>
            <div className="lg:col-span-4 rounded-xl overflow-hidden border border-white/20 aspect-[4/3]">
              <img src="/src/assets/images/mentorship_industrial_session_1795839029790.jpg" alt="Mentorship session" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
          </div>
        ) : (
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-6 text-sm text-purple-950">
            No mentor assigned yet. Programme administrators assign mentors during VDP onboarding.
          </div>
        )}

        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}

        <div className="space-y-4">
          <h3 className="font-display text-lg font-bold text-slate-900">Assigned Mentorship Tasks ({tasks.length})</h3>
          {tasks.map((t) => (
            <div key={t.id} className="bg-white border border-purple-200/70 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-purple-700" />
                  <h4 className="font-display text-base font-bold text-slate-900">{t.title}</h4>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono text-slate-500">Due: {t.deadline}</span>
                  <span className={`px-2.5 py-0.5 rounded-md font-semibold ${
                    t.status === 'completed' ? 'bg-emerald-50 text-emerald-800' :
                    t.status === 'overdue' ? 'bg-red-50 text-red-800' :
                    'bg-purple-50 text-purple-800'
                  }`}>{t.status.replace(/_/g, ' ')}</span>
                </div>
              </div>
              <p className="text-xs text-slate-600">{t.description}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div><span className="font-semibold text-slate-700">Mentor Feedback:</span> {t.mentor_comments || '—'}</div>
                <div><span className="font-semibold text-slate-700">Session / Resource:</span> {t.meeting_info} · {t.resource_title}</div>
              </div>
              {t.status !== 'completed' && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    value={notesMap[t.id] ?? t.msme_submission_notes}
                    onChange={(e) => setNotesMap({ ...notesMap, [t.id]: e.target.value })}
                    placeholder="Add completion notes or reference..."
                    className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <button type="button" onClick={() => updateTask(t.id, 'in_progress')} className="px-3 py-2 rounded-lg border border-purple-300 text-purple-900 text-xs font-semibold hover:bg-purple-50 cursor-pointer">
                    In Progress
                  </button>
                  <button type="button" onClick={() => updateTask(t.id, 'submitted')} className="px-3 py-2 rounded-lg bg-purple-700 text-white text-xs font-semibold hover:bg-purple-600 cursor-pointer">
                    Submit for Mentor Review
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function MsmeMatchesPage() {
  const { apiFetch } = useAuth();
  const [matches, setMatches] = useState<MatchResult[]>([]);

  useEffect(() => {
    apiFetch<{ matches: MatchResult[] }>('/api/msme/matches').then((d) => setMatches(d.matches));
  }, [apiFetch]);

  return (
    <ShellLayout title="Buyer Requirement Matches">
      <div className="space-y-5">
        <div className="bg-gradient-to-r from-indigo-900 to-teal-900 text-white rounded-2xl p-5 text-xs">
          Transparent Matching Formula: <span className="font-mono font-semibold">M = 0.30P + 0.25C + 0.20D + 0.10L + 0.15T</span>. Mandatory buyer conditions are checked strictly and never overridden by score.
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {matches.map((m) => (
            <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{m.buyer_org_name}</p>
                  <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">{m.requirement_title}</h3>
                </div>
                <span className="font-mono text-2xl font-bold text-emerald-800 tabular-nums">{m.overall_score}%</span>
              </div>
              <p className={`text-xs font-semibold ${m.mandatory_passed ? 'text-emerald-700' : 'text-red-700'}`}>
                {m.classification}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">{m.explanation}</p>
              <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-mono bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div><p className="text-slate-500">Prod 30%</p><p className="font-bold">{m.product_score}</p></div>
                <div><p className="text-slate-500">Cap 25%</p><p className="font-bold">{m.capacity_score}</p></div>
                <div><p className="text-slate-500">Doc 20%</p><p className="font-bold">{m.document_score}</p></div>
                <div><p className="text-slate-500">Loc 10%</p><p className="font-bold">{m.location_score}</p></div>
                <div><p className="text-slate-500">Del 15%</p><p className="font-bold">{m.delivery_score}</p></div>
              </div>
              {m.missing_capabilities.length > 0 && (
                <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                  <p className="font-semibold">Gaps to Resolve:</p>
                  {m.missing_capabilities.map((g, idx) => <p key={idx}>• {g}</p>)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function MsmeIntroductionsPage() {
  const { apiFetch } = useAuth();
  const [intros, setIntros] = useState<IntroductionRecord[]>([]);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ introductions: IntroductionRecord[] }>('/api/msme/introductions').then((d) => setIntros(d.introductions));
  };
  useEffect(() => { load(); }, []);

  const respond = async (id: string, status: 'accepted' | 'rejected' | 'additional_info_required') => {
    await apiFetch(`/api/msme/introductions/${id}/respond`, {
      method: 'POST',
      body: JSON.stringify({ status, replyMessage: replyMap[id] ?? '' }),
    });
    setMsg(`Introduction updated to ${status.replace(/_/g, ' ')}.`);
    load();
  };

  return (
    <ShellLayout title="Buyer Introduction Requests">
      <div className="space-y-5">
        {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>}
        {intros.map((i) => (
          <div key={i.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">{i.buyer_org_name} · Requested {new Date(i.request_date).toLocaleDateString()}</p>
                <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 mt-0.5">
                  <Handshake className="w-4 h-4 text-emerald-700" />
                  <span>{i.requirement_title}</span>
                </h3>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-md bg-slate-100 text-slate-800">{i.status.replace(/_/g, ' ')}</span>
            </div>

            <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              {i.communication_history.map((m, idx) => (
                <div key={idx}>
                  <span className="font-semibold text-slate-900">{m.sender_name} ({m.sender_role.toUpperCase()}):</span>{' '}
                  <span className="text-slate-700">{m.message}</span>
                </div>
              ))}
            </div>

            {(i.status === 'requested' || i.status === 'additional_info_required') && (
              <div className="flex flex-wrap gap-2">
                <input
                  value={replyMap[i.id] ?? ''}
                  onChange={(e) => setReplyMap({ ...replyMap, [i.id]: e.target.value })}
                  placeholder="Write response message to buyer..."
                  className="flex-1 min-w-[220px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button type="button" onClick={() => respond(i.id, 'accepted')} className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer">
                  Accept Introduction
                </button>
                <button type="button" onClick={() => respond(i.id, 'additional_info_required')} className="px-4 py-2 rounded-lg border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-50 cursor-pointer">
                  Request More Info
                </button>
                <button type="button" onClick={() => respond(i.id, 'rejected')} className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer">
                  Decline
                </button>
              </div>
            )}
          </div>
        ))}
        {intros.length === 0 && (
          <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-sm text-slate-500">
            No buyer introduction requests received yet.
          </div>
        )}
      </div>
    </ShellLayout>
  );
}

export function MsmeOpportunitiesPage() {
  const { apiFetch } = useAuth();
  const [opps, setOpps] = useState<ProcurementOpportunity[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<ProcurementOpportunity | null>(null);
  const [stagePick, setStagePick] = useState<Record<string, string>>({});
  const [notesPick, setNotesPick] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ opportunities: ProcurementOpportunity[] }>('/api/msme/opportunities').then((d) => setOpps(d.opportunities));
  };
  useEffect(() => { load(); }, []);

  const updateStage = async (opp: ProcurementOpportunity) => {
    const newStage = stagePick[opp.id] || opp.current_stage;
    await apiFetch(`/api/msme/opportunities/${opp.id}/stage`, {
      method: 'POST',
      body: JSON.stringify({ newStage, notes: notesPick[opp.id] || 'Stage updated by supplier', supportingEvidence: 'Supplier milestone log' }),
    });
    setMsg(`Opportunity stage updated to ${newStage}.`);
    load();
  };

  return (
    <ShellLayout title="Procurement Opportunities Pipeline">
      <div className="space-y-5">
        {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>}
        {opps.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">Buyer: {o.buyer_org_name}</p>
                <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">{o.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-3 py-1 rounded-md text-xs font-semibold border ${getStageColorClass(o.current_stage)}`}>
                  {o.current_stage}
                </span>
                <span className="text-xs font-mono text-slate-600">Evidence: {o.evidence_status}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <select
                value={stagePick[o.id] ?? o.current_stage}
                onChange={(e) => setStagePick({ ...stagePick, [o.id]: e.target.value })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
              >
                {ALL_PROCUREMENT_STAGES.map((st) => <option key={st}>{st}</option>)}
              </select>
              <input
                value={notesPick[o.id] ?? ''}
                onChange={(e) => setNotesPick({ ...notesPick, [o.id]: e.target.value })}
                placeholder="Stage update notes..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <button type="button" onClick={() => updateStage(o)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer">
                <Send className="w-3.5 h-3.5" />
                <span>Update Stage</span>
              </button>
              <button type="button" onClick={() => setSelectedOpp(o)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                Stage History ({o.stage_history.length})
              </button>
            </div>
          </div>
        ))}
        {opps.length === 0 && (
          <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-sm text-slate-500">
            No procurement opportunities active yet. Accepted buyer introductions create trackable opportunities here.
          </div>
        )}
      </div>
      <OpportunityHistoryModal opportunity={selectedOpp} onClose={() => setSelectedOpp(null)} />
    </ShellLayout>
  );
}

export function MsmeNotificationsPage() {
  return (
    <ShellLayout title="MSME Notifications">
      <NotificationsView />
    </ShellLayout>
  );
}

export function MsmeSettingsPage() {
  return (
    <ShellLayout title="MSME Account Settings">
      <SettingsView />
    </ShellLayout>
  );
}

export function MsmeProgressPage() {
  const { apiFetch } = useAuth();
  const [tasks, setTasks] = useState<MentorTask[]>([]);
  const [opps, setOpps] = useState<ProcurementOpportunity[]>([]);

  useEffect(() => {
    apiFetch<{ tasks: MentorTask[] }>('/api/msme/mentorship').then((d) => setTasks(d.tasks || [])).catch(() => {});
    apiFetch<{ opportunities: ProcurementOpportunity[] }>('/api/msme/opportunities').then((d) => setOpps(d.opportunities || [])).catch(() => {});
  }, [apiFetch]);

  const journeySteps = [
    { num: '01', title: 'VDP Programme Participation', desc: 'Participate in regional vendor development cohort & training sessions.', status: 'Completed' },
    { num: '02', title: 'Supplier Profile & Catalogue', desc: 'Declare business overview, product specs, capacity & delivery zones.', status: 'Completed' },
    { num: '03', title: 'Readiness Action & Gap Diagnosis', desc: 'Close missing certification or technical documentation items.', status: 'In Progress' },
    { num: '04', title: 'Buyer Requirement Matching', desc: 'Matched against published buyer RFQs via transparent formula.', status: opps.length > 0 ? 'Completed' : 'Pending' },
    { num: '05', title: 'Introduction & Document Access', desc: 'Accept buyer introduction request and unlock permissioned vault.', status: opps.length > 0 ? 'Active' : 'Pending' },
    { num: '06', title: 'Technical Review & Quotation', desc: 'Submit technical specifications & commercial quotation to buyer.', status: opps.some((o) => o.current_stage.includes('Quotation')) ? 'Active' : 'Pending' },
    { num: '07', title: 'Procurement Order & Verified Outcome', desc: 'Receive order award and obtain document-verified order outcome.', status: opps.some((o) => o.current_stage.includes('Order')) ? 'Achieved' : 'Pending' },
  ];

  return (
    <ShellLayout title="My Progress – Vendor Journey Timeline">
      <div className="space-y-8">
        {/* Central Vendor Journey Timeline */}
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-6 space-y-6">
          <div>
            <span className="text-xs font-semibold tracking-wider text-emerald-800 uppercase">Connected Development Milestone</span>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">Vendor Development & Procurement Journey</h2>
            <p className="text-xs text-slate-500 mt-1">
              Your continuous development trail from initial VDP cohort registration through capability readiness and verified contract award.
            </p>
          </div>

          <div className="space-y-4">
            {journeySteps.map((s) => (
              <div key={s.num} className="p-4 rounded-xl bg-stone-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-[240px]">
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-emerald-100 text-emerald-900">{s.num}</span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">{s.title}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{s.desc}</p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    s.status === 'Completed' || s.status === 'Achieved'
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      : s.status === 'Active' || s.status === 'In Progress'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Assigned Mentorship Tasks */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-slate-900">Assigned Mentorship Action Queue</h3>
          <div className="space-y-3">
            {tasks.map((t) => (
              <div key={t.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs text-slate-500">Mentor: {t.mentor_name || 'Assigned Industrial Advisor'}</span>
                    <h4 className="font-display text-sm font-bold text-slate-900 mt-0.5">{t.title}</h4>
                  </div>
                  <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded bg-purple-100 text-purple-900">{t.status}</span>
                </div>
                <p className="text-xs text-slate-600">{t.description}</p>
              </div>
            ))}
            {tasks.length === 0 && <p className="text-xs text-slate-500 py-2">No active mentorship tasks assigned.</p>}
          </div>
        </div>
      </div>
    </ShellLayout>
  );
}
