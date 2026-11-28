import React, { useEffect, useState } from 'react';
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
import { Download, Printer, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react';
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
  AttendanceRecord,
  AuditLogEntry,
  BuyerFeedbackRecord,
  EvidenceStatus,
  MatchResult,
  MentorProfile,
  MentorTask,
  ProcurementOpportunity,
  ProgrammeParticipant,
  VdpProgramme,
} from '../types/vendorbridge';

export function AdminDashboardPage() {
  const { user, apiFetch } = useAuth();
  const [data, setData] = useState<{
    metrics: Record<string, number>;
    charts: {
      readiness: { band: string; count: number }[];
      industryDistribution: { industry: string; count: number }[];
      pipeline: { stage: string; count: number }[];
      outcomeVerification: { status: string; count: number }[];
      mentoringCompletion: { status: string; count: number }[];
      matchingActivity: { classification: string; count: number }[];
      programmeParticipation: { name: string; participants: number }[];
    };
  } | null>(null);

  useEffect(() => {
    apiFetch<typeof data>('/api/admin/dashboard').then(setData).catch(() => {});
  }, [apiFetch]);

  const cardSpecs = data
    ? [
        { k: 'totalMsmes', label: 'Participating MSMEs', grad: 'from-stone-900 to-purple-950' },
        { k: 'totalProgrammes', label: 'Active VDP Cohorts', grad: 'from-purple-900 to-rose-950' },
        { k: 'totalParticipants', label: 'Total Participants', grad: 'from-rose-900 to-slate-900' },
        { k: 'activeMentors', label: 'Active Mentors', grad: 'from-purple-800 to-stone-900' },
        { k: 'buyerIntroductions', label: 'Buyer Introductions', grad: 'from-slate-900 to-purple-950' },
        { k: 'verifiedOutcomes', label: 'Verified Outcomes', grad: 'from-purple-950 to-stone-950' },
      ]
    : [];

  return (
    <ShellLayout title="VDP COMMAND CENTRE">
      {!data ? (
        <p className="text-sm text-slate-500">Aggregating live VDP command centre analytics...</p>
      ) : (
        <div className="space-y-6">
          {/* Welcome Banner for Programme Manager */}
          <div className="bg-gradient-to-r from-slate-950 via-purple-950 to-stone-950 text-white rounded-3xl p-6 sm:p-8 space-y-4 shadow-sm border border-purple-900/60">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                  Programme Directorate Command Centre
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  Welcome back, {user?.name || 'Programme Manager'}
                </h1>
                <p className="text-xs sm:text-sm text-rose-100/85 mt-1 max-w-2xl">
                  Govern VDP cohorts, assign follow-up tasks to missing supplier readiness items, and audit evidence-verified procurement outcomes.
                </p>
              </div>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {cardSpecs.map((c) => (
              <div key={c.k} className={`p-5 rounded-2xl bg-gradient-to-br ${c.grad} text-white shadow-xs`}>
                <p className="text-xs text-white/80 font-medium">{c.label}</p>
                <p className="font-mono text-2xl font-bold mt-2 tabular-nums">{data.metrics[c.k] ?? 0}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-xs">
              <h2 className="font-display text-base font-bold text-slate-900">Vendor Readiness Distribution</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.readiness}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#581c87" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 shadow-xs">
              <h2 className="font-display text-base font-bold text-slate-900">Outcome Verification Tiers</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.charts.outcomeVerification} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label>
                      {['#581c87', '#2563eb', '#d97706', '#dc2626', '#64748b'].map((c, idx) => <Cell key={idx} fill={c} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-900">MSME Industry Distribution</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.industryDistribution.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="industry" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-slate-900">Procurement Pipeline Stages</h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.pipeline}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#312e81" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </ShellLayout>
  );
}

export function AdminUsersOrgsPage({ view }: { view: 'users' | 'organisations' }) {
  const { apiFetch } = useAuth();
  const [users, setUsers] = useState<{ id: string; name: string; email: string; role: string; status: string; org_name: string; org_id: string }[]>([]);
  const [orgs, setOrgs] = useState<{ id: string; name: string; type: string; industry: string; state: string; verification_status: string; is_synthetic: number }[]>([]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [invite, setInvite] = useState({ name: '', email: '', role: 'msme', orgId: '', designation: '' });
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ users: typeof users; organisations: typeof orgs }>('/api/admin/users').then((d) => {
      setUsers(d.users);
      setOrgs(d.organisations);
      if (!invite.orgId && d.organisations[0]) setInvite((i) => ({ ...i, orgId: d.organisations[0].id }));
    });
  };
  useEffect(() => { load(); }, []);

  const changeUserStatus = async (id: string, status: string) => {
    await apiFetch(`/api/admin/users/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    setMsg(`User status updated to ${status}.`);
    load();
  };

  const verifyOrg = async (id: string, verificationStatus: string) => {
    await apiFetch(`/api/admin/organisations/${id}/verify`, { method: 'POST', body: JSON.stringify({ verificationStatus }) });
    setMsg(`Organisation verification updated to ${verificationStatus}.`);
    load();
  };

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/users/invite', { method: 'POST', body: JSON.stringify(invite) });
    setInvite({ ...invite, name: '', email: '' });
    setMsg('User invitation created in organisation.');
    load();
  };

  return (
    <ShellLayout title={view === 'users' ? 'User & Role Governance' : 'Registered Organisations'}>
      <div className="space-y-6">
        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}

        {view === 'users' ? (
          <>
            <form onSubmit={sendInvite} className="bg-white border border-purple-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <input required placeholder="Full Name" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <input required type="email" placeholder="Work Email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <select value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="msme">MSME</option>
                <option value="buyer">Buyer</option>
                <option value="admin">Admin</option>
              </select>
              <select value={invite.orgId} onChange={(e) => setInvite({ ...invite, orgId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">
                <UserPlus className="w-3.5 h-3.5" />
                <span>Invite User</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-3">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search user or email..." className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs" />
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs">
                <option value="all">All Roles</option>
                <option value="msme">MSME</option>
                <option value="buyer">Buyer</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Organisation</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Governance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => (roleFilter === 'all' || u.role === roleFilter) && `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))
                    .map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">{u.name}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{u.email}</td>
                        <td className="px-4 py-3 text-slate-700">{u.org_name}</td>
                        <td className="px-4 py-3 font-semibold uppercase">{u.role}</td>
                        <td className="px-4 py-3">{u.status}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button type="button" onClick={() => changeUserStatus(u.id, 'active')} className="px-2 py-1 rounded border border-emerald-200 text-emerald-800 cursor-pointer">Activate</button>
                          <button type="button" onClick={() => changeUserStatus(u.id, 'suspended')} className="px-2 py-1 rounded border border-amber-200 text-amber-800 cursor-pointer">Suspend</button>
                          <button type="button" onClick={() => changeUserStatus(u.id, 'deactivated')} className="px-2 py-1 rounded border border-red-200 text-red-700 cursor-pointer">Deactivate</button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Organisation</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Industry</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgs.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{o.name}</td>
                    <td className="px-4 py-3 uppercase">{o.type}</td>
                    <td className="px-4 py-3">{o.industry}</td>
                    <td className="px-4 py-3">{o.state}</td>
                    <td className="px-4 py-3 font-semibold">{o.verification_status}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button type="button" onClick={() => verifyOrg(o.id, 'verified')} className="px-2.5 py-1 rounded bg-emerald-700 text-white cursor-pointer">Verify</button>
                      <button type="button" onClick={() => verifyOrg(o.id, 'rejected')} className="px-2.5 py-1 rounded border border-red-200 text-red-700 cursor-pointer">Reject</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ShellLayout>
  );
}

export function AdminProgrammesPage() {
  const { apiFetch } = useAuth();
  const [programmes, setProgrammes] = useState<VdpProgramme[]>([]);
  const [form, setForm] = useState({ name: '', industry: 'Engineering', objectives: '', start_date: '2026-12-01', end_date: '2027-02-28', venue: 'Pune Trade Centre', mode: 'hybrid', participant_limit: 40 });
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ programmes: VdpProgramme[] }>('/api/admin/programmes').then((d) => setProgrammes(d.programmes));
  };
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/programmes', { method: 'POST', body: JSON.stringify(form) });
    setForm({ ...form, name: '', objectives: '' });
    setMsg('VDP programme created.');
    load();
  };

  const setStatus = async (id: string, status: string) => {
    await apiFetch(`/api/admin/programmes/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
    setMsg(`Programme status updated to ${status}.`);
    load();
  };

  return (
    <ShellLayout title="VDP Programme Management">
      <div className="space-y-6">
        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}
        <form onSubmit={create} className="bg-white border border-purple-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <h2 className="md:col-span-3 font-display text-base font-bold text-slate-900">Create VDP Programme</h2>
          <input required placeholder="Programme Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          <input required placeholder="Industry *" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          <input placeholder="Venue" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white">
            <option value="hybrid">Hybrid</option>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
          </select>
          <textarea placeholder="Programme Objectives" value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} className="md:col-span-2 px-3.5 py-2 rounded-lg border border-slate-300 text-sm" />
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-purple-800 text-white text-xs font-semibold hover:bg-purple-700 cursor-pointer h-fit">
            Launch VDP Programme
          </button>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {programmes.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">{p.industry} · {p.mode} · {p.start_date} to {p.end_date}</p>
                  <h3 className="font-display text-base font-bold text-slate-900 mt-0.5">{p.name}</h3>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-purple-50 text-purple-900 text-xs font-semibold">{p.status}</span>
              </div>
              <p className="text-xs text-slate-600">{p.objectives}</p>
              <p className="text-xs font-mono text-slate-600">Participants: {p.participant_count ?? 0} / {p.participant_limit} · Venue: {p.venue}</p>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setStatus(p.id, 'registration_open')} className="px-3 py-1.5 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">Open Registration</button>
                <button type="button" onClick={() => setStatus(p.id, 'in_progress')} className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-900 text-xs font-semibold cursor-pointer">In Progress</button>
                <button type="button" onClick={() => setStatus(p.id, 'completed')} className="px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-900 text-xs font-semibold cursor-pointer">Complete</button>
                <button type="button" onClick={() => setStatus(p.id, 'cancelled')} className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold cursor-pointer">Cancel</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ShellLayout>
  );
}

export function AdminParticipantsAttendancePage({ mode }: { mode: 'participants' | 'attendance' }) {
  const { apiFetch } = useAuth();
  const [participants, setParticipants] = useState<ProgrammeParticipant[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [programmes, setProgrammes] = useState<VdpProgramme[]>([]);
  const [orgs, setOrgs] = useState<{ id: string; name: string; type: string }[]>([]);
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [addForm, setAddForm] = useState({ programmeId: '', msmeOrgId: '', mentorId: '' });
  const [attForm, setAttForm] = useState({ programmeId: '', msmeOrgId: '', sessionName: 'Session 02: RFQ & Technical Dossier Lab', sessionDate: '2026-11-28', status: 'present', notes: '' });
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [pData, prData, uData, mData] = await Promise.all([
      apiFetch<{ participants: ProgrammeParticipant[]; attendance: AttendanceRecord[] }>('/api/admin/participants'),
      apiFetch<{ programmes: VdpProgramme[] }>('/api/admin/programmes'),
      apiFetch<{ organisations: { id: string; name: string; type: string }[] }>('/api/admin/users'),
      apiFetch<{ mentors: MentorProfile[] }>('/api/admin/mentors'),
    ]);
    setParticipants(pData.participants);
    setAttendance(pData.attendance);
    setProgrammes(prData.programmes);
    const msmes = uData.organisations.filter((o) => o.type === 'msme');
    setOrgs(msmes);
    setMentors(mData.mentors);
    if (!addForm.programmeId && prData.programmes[0]) {
      setAddForm((f) => ({ ...f, programmeId: prData.programmes[0].id, msmeOrgId: msmes[0]?.id || '', mentorId: mData.mentors[0]?.id || '' }));
      setAttForm((f) => ({ ...f, programmeId: prData.programmes[0].id, msmeOrgId: msmes[0]?.id || '' }));
    }
  };
  useEffect(() => { void load(); }, []);

  const addParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/participants', { method: 'POST', body: JSON.stringify(addForm) });
    setMsg('MSME participant added & mentor assigned.');
    void load();
  };

  const decide = async (id: string, decision: 'approved' | 'rejected') => {
    await apiFetch(`/api/admin/participants/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision }) });
    setMsg(`Participant ${decision}.`);
    void load();
  };

  const logAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/attendance', { method: 'POST', body: JSON.stringify(attForm) });
    setMsg('Session attendance recorded & confirmed.');
    void load();
  };

  return (
    <ShellLayout title={mode === 'participants' ? 'VDP Participant Management' : 'Session Attendance Records'}>
      <div className="space-y-6">
        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}

        {mode === 'participants' ? (
          <>
            <form onSubmit={addParticipant} className="bg-white border border-purple-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <select value={addForm.programmeId} onChange={(e) => setAddForm({ ...addForm, programmeId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select value={addForm.msmeOrgId} onChange={(e) => setAddForm({ ...addForm, msmeOrgId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <select value={addForm.mentorId} onChange={(e) => setAddForm({ ...addForm, mentorId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">Add / Assign Participant</button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">MSME</th>
                    <th className="px-4 py-3">Programme</th>
                    <th className="px-4 py-3">Assigned Mentor</th>
                    <th className="px-4 py-3">Application</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{p.msme_name}</td>
                      <td className="px-4 py-3 text-slate-600">{p.programme_name}</td>
                      <td className="px-4 py-3 text-slate-700">{p.mentor_name || 'Unassigned'}</td>
                      <td className="px-4 py-3 font-semibold">{p.application_status}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button type="button" onClick={() => decide(p.id, 'approved')} className="px-2.5 py-1 rounded bg-emerald-700 text-white cursor-pointer">Approve</button>
                        <button type="button" onClick={() => decide(p.id, 'rejected')} className="px-2.5 py-1 rounded border border-red-200 text-red-700 cursor-pointer">Reject</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <form onSubmit={logAttendance} className="bg-white border border-purple-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <select value={attForm.programmeId} onChange={(e) => setAttForm({ ...attForm, programmeId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {programmes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select value={attForm.msmeOrgId} onChange={(e) => setAttForm({ ...attForm, msmeOrgId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <input required value={attForm.sessionName} onChange={(e) => setAttForm({ ...attForm, sessionName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <select value={attForm.status} onChange={(e) => setAttForm({ ...attForm, status: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="excused">Excused</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">Confirm Attendance</button>
            </form>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">MSME</th>
                    <th className="px-4 py-3">Programme</th>
                    <th className="px-4 py-3">Session</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Confirmed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendance.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{a.msme_name}</td>
                      <td className="px-4 py-3 text-slate-600">{a.programme_name}</td>
                      <td className="px-4 py-3">{a.session_name}</td>
                      <td className="px-4 py-3 font-mono">{a.session_date}</td>
                      <td className="px-4 py-3 font-semibold uppercase">{a.status}</td>
                      <td className="px-4 py-3 text-slate-600">{a.confirmed_by}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </ShellLayout>
  );
}

export function AdminMentorsPage() {
  const { apiFetch } = useAuth();
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [tasks, setTasks] = useState<MentorTask[]>([]);
  const [msmes, setMsmes] = useState<{ id: string; name: string }[]>([]);
  const [assignForm, setAssignForm] = useState({ msmeOrgId: '', mentorId: '' });
  const [taskForm, setTaskForm] = useState({ msmeOrgId: '', mentorId: '', title: '', description: '', deadline: '2026-12-30', resourceTitle: 'Readiness Dossier Template', meetingInfo: 'Fridays 11:00 IST' });
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const [mData, uData] = await Promise.all([
      apiFetch<{ mentors: MentorProfile[]; tasks: MentorTask[] }>('/api/admin/mentors'),
      apiFetch<{ organisations: { id: string; name: string; type: string }[] }>('/api/admin/users'),
    ]);
    setMentors(mData.mentors);
    setTasks(mData.tasks);
    const msmeList = uData.organisations.filter((o) => o.type === 'msme');
    setMsmes(msmeList);
    if (!assignForm.msmeOrgId && msmeList[0] && mData.mentors[0]) {
      setAssignForm({ msmeOrgId: msmeList[0].id, mentorId: mData.mentors[0].id });
      setTaskForm((f) => ({ ...f, msmeOrgId: msmeList[0].id, mentorId: mData.mentors[0].id }));
    }
  };
  useEffect(() => { void load(); }, []);

  const assignMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/mentors/assign', { method: 'POST', body: JSON.stringify(assignForm) });
    setMsg('Mentor assigned and MSME notified.');
    void load();
  };

  const assignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/mentors/tasks', { method: 'POST', body: JSON.stringify(taskForm) });
    setTaskForm({ ...taskForm, title: '', description: '' });
    setMsg('Mentorship task assigned to MSME.');
    void load();
  };

  const reviewTask = async (id: string, status: string) => {
    await apiFetch(`/api/admin/mentors/tasks/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, mentorComments: `Reviewed by mentorship desk (${status})` }),
    });
    setMsg(`Task marked ${status}.`);
    void load();
  };

  return (
    <ShellLayout title="Mentorship & Task Oversight Desk">
      <div className="space-y-6">
        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={assignMentor} className="bg-white border border-purple-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-slate-900">Assign Mentor to MSME</h2>
            <select value={assignForm.msmeOrgId} onChange={(e) => setAssignForm({ ...assignForm, msmeOrgId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
              {msmes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <select value={assignForm.mentorId} onChange={(e) => setAssignForm({ ...assignForm, mentorId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
              {mentors.map((m) => <option key={m.id} value={m.id}>{m.name} — {m.expertise}</option>)}
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">Assign Mentor</button>
          </form>

          <form onSubmit={assignTask} className="bg-white border border-purple-200 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-slate-900">Assign Mentorship Task</h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={taskForm.msmeOrgId} onChange={(e) => setTaskForm({ ...taskForm, msmeOrgId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {msmes.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <select value={taskForm.mentorId} onChange={(e) => setTaskForm({ ...taskForm, mentorId: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white">
                {mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <input required placeholder="Task Title *" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={taskForm.deadline} onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-800 text-white text-xs font-semibold cursor-pointer">Create Task</button>
            </div>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">MSME</th>
                <th className="px-4 py-3">Mentor</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{t.title}</td>
                  <td className="px-4 py-3">{t.msme_name}</td>
                  <td className="px-4 py-3">{t.mentor_name}</td>
                  <td className="px-4 py-3 font-mono">{t.deadline}</td>
                  <td className="px-4 py-3 font-semibold">{t.status}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => reviewTask(t.id, 'completed')} className="px-2.5 py-1 rounded bg-emerald-700 text-white cursor-pointer">Close Completed</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ShellLayout>
  );
}

export function AdminReadinessDocsPage() {
  const { apiFetch, token } = useAuth();
  const [suppliers, setSuppliers] = useState<{ org_id: string; name: string; state: string; industry: string; profile_completion_pct: number; overall_score: number; document_score: number }[]>([]);
  const [docs, setDocs] = useState<{ id: string; msme_name: string; name: string; category: string; file_name: string; status: string; review_comments: string | null }[]>([]);
  const [commentMap, setCommentMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ suppliers: typeof suppliers; documents: typeof docs }>('/api/admin/readiness').then((d) => {
      setSuppliers(d.suppliers);
      setDocs(d.documents);
    });
  };
  useEffect(() => { load(); }, []);

  const reviewDoc = async (id: string, status: 'verified' | 'rejected') => {
    await apiFetch(`/api/admin/documents/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status, reviewComments: commentMap[id] || `Document ${status} by organiser.` }),
    });
    setMsg(`Document marked ${status} and MSME readiness recalculated.`);
    load();
  };

  return (
    <ShellLayout title="Readiness Monitoring & Document Verification Queue">
      <div className="space-y-6">
        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <div className="px-5 py-4 border-b border-slate-200 font-display text-sm font-bold text-slate-900">Document Verification Queue</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">MSME</th>
                <th className="px-4 py-3">Document</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Review Comment</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.slice(0, 30).map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{d.msme_name}</td>
                  <td className="px-4 py-3">{d.name}</td>
                  <td className="px-4 py-3">{d.category}</td>
                  <td className="px-4 py-3 font-semibold">{d.status}</td>
                  <td className="px-4 py-3">
                    <input
                      value={commentMap[d.id] ?? d.review_comments ?? ''}
                      onChange={(e) => setCommentMap({ ...commentMap, [d.id]: e.target.value })}
                      placeholder="Add compliance note..."
                      className="px-2.5 py-1 rounded border border-slate-300 text-xs w-44"
                    />
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => downloadPrivateDocument(token, d.id, d.file_name)} className="px-2 py-1 rounded border border-slate-200 text-slate-700 cursor-pointer">
                      <Download className="w-3 h-3 inline" />
                    </button>
                    <button type="button" onClick={() => reviewDoc(d.id, 'verified')} className="px-2.5 py-1 rounded bg-emerald-700 text-white cursor-pointer">Verify</button>
                    <button type="button" onClick={() => reviewDoc(d.id, 'rejected')} className="px-2.5 py-1 rounded border border-red-200 text-red-700 cursor-pointer">Reject</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <div className="px-5 py-4 border-b border-slate-200 font-display text-sm font-bold text-slate-900">Supplier Readiness Leaderboard</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">MSME Organisation</th>
                <th className="px-4 py-3">Industry</th>
                <th className="px-4 py-3">State</th>
                <th className="px-4 py-3 text-right">Profile %</th>
                <th className="px-4 py-3 text-right">Document %</th>
                <th className="px-4 py-3 text-right">Overall Readiness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suppliers.map((s) => (
                <tr key={s.org_id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                  <td className="px-4 py-3">{s.industry}</td>
                  <td className="px-4 py-3">{s.state}</td>
                  <td className="px-4 py-3 text-right font-mono">{s.profile_completion_pct}%</td>
                  <td className="px-4 py-3 text-right font-mono">{s.document_score}%</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-800">{s.overall_score}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ShellLayout>
  );
}

export function AdminMatchingOversightPage() {
  const { apiFetch } = useAuth();
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [weights, setWeights] = useState({ product: 0.3, capacity: 0.25, document: 0.2, location: 0.1, delivery: 0.15 });
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ matches: MatchResult[]; weights: typeof weights }>('/api/admin/matching').then((d) => {
      setMatches(d.matches);
      setWeights(d.weights);
    });
  };
  useEffect(() => { load(); }, []);

  const recalc = async () => {
    setMsg(null);
    try {
      const res = await apiFetch<{ totalEvaluations: number }>('/api/admin/matching/recalculate', {
        method: 'POST',
        body: JSON.stringify({ weights }),
      });
      setMsg(`Recalculated ${res.totalEvaluations} supplier-requirement evaluations.`);
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Recalculation error');
    }
  };

  return (
    <ShellLayout title="Matching Formula Oversight">
      <div className="space-y-6">
        <div className="bg-white border border-purple-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">Configurable Matching Weights (Sum must equal 1.0)</h2>
              <p className="text-xs text-slate-500">Mandatory requirement gates remain strictly enforced regardless of weight tuning.</p>
            </div>
            <button type="button" onClick={recalc} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recalculate All Matches</span>
            </button>
          </div>
          {msg && <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            {(
              [
                ['product', 'Product (P)'],
                ['capacity', 'Capacity (C)'],
                ['document', 'Documents (D)'],
                ['location', 'Location (L)'],
                ['delivery', 'Delivery (T)'],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <label className="block text-slate-600 mb-1">{label}</label>
                <input type="number" step="0.05" min="0" max="1" value={weights[k]} onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3">Buyer Requirement</th>
                <th className="px-4 py-3">MSME Supplier</th>
                <th className="px-4 py-3 text-right">Score</th>
                <th className="px-4 py-3">Mandatory Checks</th>
                <th className="px-4 py-3">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matches.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{m.requirement_title}</td>
                  <td className="px-4 py-3">{m.msme_name}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold">{m.overall_score}%</td>
                  <td className="px-4 py-3">{m.mandatory_passed ? 'All Passed' : 'Failed Gate'}</td>
                  <td className="px-4 py-3 font-semibold">{m.classification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ShellLayout>
  );
}

export function AdminPipelineOutcomesPage({ section }: { section: 'introductions' | 'opportunities' | 'outcomes' }) {
  const { apiFetch } = useAuth();
  const [opps, setOpps] = useState<ProcurementOpportunity[]>([]);
  const [intros, setIntros] = useState<{ id: string; buyer_org_name: string; msme_name: string; requirement_title: string; status: string; request_date: string }[]>([]);
  const [feedback, setFeedback] = useState<BuyerFeedbackRecord[]>([]);
  const [selectedOpp, setSelectedOpp] = useState<ProcurementOpportunity | null>(null);
  const [evidenceMap, setEvidenceMap] = useState<Record<string, EvidenceStatus>>({});
  const [stageMap, setStageMap] = useState<Record<string, string>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const load = () => {
    apiFetch<{ opportunities: ProcurementOpportunity[]; introductions: typeof intros; feedback: BuyerFeedbackRecord[] }>('/api/admin/pipeline').then((d) => {
      setOpps(d.opportunities);
      setIntros(d.introductions);
      setFeedback(d.feedback);
    });
  };
  useEffect(() => { load(); }, []);

  const verifyOutcome = async (o: ProcurementOpportunity) => {
    await apiFetch(`/api/admin/opportunities/${o.id}/verify-outcome`, {
      method: 'POST',
      body: JSON.stringify({
        evidenceStatus: evidenceMap[o.id] ?? o.evidence_status,
        currentStage: stageMap[o.id] ?? o.current_stage,
        evidenceNotes: notesMap[o.id] || 'Outcome evidence audited by administrator.',
      }),
    });
    setMsg(`Verified outcome updated for ${o.title}.`);
    load();
  };

  const resolveFeedback = async (id: string, disputeStatus: 'resolved' | 'disputed') => {
    await apiFetch(`/api/admin/feedback/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ disputeStatus, adminResolutionNotes: 'Reviewed by programme governance desk.' }),
    });
    setMsg(`Feedback marked ${disputeStatus}.`);
    load();
  };

  return (
    <ShellLayout title={section === 'introductions' ? 'Platform Introductions' : section === 'outcomes' ? 'Outcome Evidence Verification' : 'Procurement Pipeline Oversight'}>
      <div className="space-y-6">
        {msg && <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">{msg}</div>}

        {section === 'introductions' ? (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">MSME Supplier</th>
                  <th className="px-4 py-3">Requirement</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Requested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {intros.map((i) => (
                  <tr key={i.id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{i.buyer_org_name}</td>
                    <td className="px-4 py-3">{i.msme_name}</td>
                    <td className="px-4 py-3">{i.requirement_title}</td>
                    <td className="px-4 py-3 font-semibold">{i.status}</td>
                    <td className="px-4 py-3 font-mono">{new Date(i.request_date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-4">
            {opps.map((o) => (
              <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{o.buyer_org_name} → {o.msme_name}</p>
                    <h3 className="font-display text-base font-bold text-slate-900">{o.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${getStageColorClass(o.current_stage)}`}>{o.current_stage}</span>
                    <span className="font-mono text-xs font-semibold text-purple-900">{o.evidence_status}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <select value={stageMap[o.id] ?? o.current_stage} onChange={(e) => setStageMap({ ...stageMap, [o.id]: e.target.value })} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                    {ALL_PROCUREMENT_STAGES.map((st) => <option key={st}>{st}</option>)}
                  </select>
                  <select value={evidenceMap[o.id] ?? o.evidence_status} onChange={(e) => setEvidenceMap({ ...evidenceMap, [o.id]: e.target.value as EvidenceStatus })} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white">
                    {(['Supplier-reported', 'Buyer-confirmed', 'Document-verified', 'Disputed', 'Not verified'] as EvidenceStatus[]).map((ev) => (
                      <option key={ev}>{ev}</option>
                    ))}
                  </select>
                  <input value={notesMap[o.id] ?? ''} onChange={(e) => setNotesMap({ ...notesMap, [o.id]: e.target.value })} placeholder="Verification evidence notes..." className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  <button type="button" onClick={() => verifyOutcome(o)} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Save Verification</span>
                  </button>
                  <button type="button" onClick={() => setSelectedOpp(o)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">
                    History ({o.stage_history.length})
                  </button>
                </div>
              </div>
            ))}

            {section === 'outcomes' && feedback.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-slate-900">Buyer Feedback Moderation</h3>
                {feedback.map((f) => (
                  <div key={f.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{f.buyer_org_name} → {f.msme_name} ({f.dispute_status})</p>
                      <p className="text-slate-600">{f.general_feedback}</p>
                    </div>
                    <button type="button" onClick={() => resolveFeedback(f.id, 'resolved')} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer">
                      Mark Resolved
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <OpportunityHistoryModal opportunity={selectedOpp} onClose={() => setSelectedOpp(null)} />
    </ShellLayout>
  );
}

export function AdminReportsPage() {
  const { apiFetch, token } = useAuth();
  const [reportType, setReportType] = useState('msme_readiness');
  const [report, setReport] = useState<{ title: string; generatedAt: string; organisation: string; columns: string[]; rows: Record<string, unknown>[] } | null>(null);

  useEffect(() => {
    apiFetch<typeof report>(`/api/admin/reports?type=${encodeURIComponent(reportType)}`).then(setReport);
  }, [reportType, apiFetch]);

  const downloadCsv = async () => {
    const res = await fetch(`/api/admin/reports?type=${encodeURIComponent(reportType)}&format=csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vendorbridge_${reportType}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <ShellLayout title="Programme Reports & Exports">
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white">
            <option value="msme_readiness">MSME Readiness Report</option>
            <option value="programme_performance">VDP Programme Performance Report</option>
            <option value="participants">Participant Roster Report</option>
            <option value="mentorship">Mentorship Progress Report</option>
            <option value="buyer_introductions">Buyer Introductions Report</option>
            <option value="procurement_pipeline">Procurement Pipeline Report</option>
            <option value="outcome_verification">Outcome Verification Report</option>
          </select>
          <div className="flex gap-2">
            <button type="button" onClick={downloadCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-purple-800 text-white text-xs font-semibold cursor-pointer">
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer">
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {report && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="border-b border-slate-200 pb-4">
              <h2 className="font-display text-xl font-bold text-slate-900">{report.title}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Organisation: {report.organisation} · Generated: {new Date(report.generatedAt).toLocaleString()} · Records: {report.rows.length}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    {report.columns.map((c) => <th key={c} className="px-3 py-2.5">{c}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.rows.map((r, idx) => (
                    <tr key={idx}>
                      {report.columns.map((c) => <td key={c} className="px-3 py-2.5 text-slate-800">{String(r[c] ?? '—')}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </ShellLayout>
  );
}

export function AdminAuditLogsPage() {
  const { apiFetch } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    apiFetch<{ logs: AuditLogEntry[] }>('/api/admin/audit-logs').then((d) => setLogs(d.logs));
  }, [apiFetch]);

  return (
    <ShellLayout title="Immutable Security & Activity Audit Logs">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2.5 text-slate-500">{new Date(l.created_at).toLocaleString()}</td>
                <td className="px-4 py-2.5 text-slate-900">{l.actor_email}</td>
                <td className="px-4 py-2.5 uppercase">{l.actor_role}</td>
                <td className="px-4 py-2.5 font-semibold text-purple-900">{l.action}</td>
                <td className="px-4 py-2.5">{l.entity_type}:{l.entity_id}</td>
                <td className="px-4 py-2.5 text-slate-600">{JSON.stringify(l.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ShellLayout>
  );
}

export function AdminSettingsPage() {
  return (
    <ShellLayout title="Admin System & Security Settings">
      <SettingsView />
    </ShellLayout>
  );
}
