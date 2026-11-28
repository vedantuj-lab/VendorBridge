import React, { useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, Clock, Database, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { NotificationItem, ProcurementOpportunity, ProcurementStage } from '../types/vendorbridge';

export const ALL_PROCUREMENT_STAGES: ProcurementStage[] = [
  'Opportunity identified',
  'Introduction requested',
  'Introduction accepted',
  'Technical discussion',
  'Quotation requested',
  'Quotation submitted',
  'Bid submitted',
  'Under evaluation',
  'Order awarded',
  'Order not awarded',
  'Withdrawn',
  'Cancelled',
  'Delivered',
  'Closed',
];

export function getStageColorClass(stage: string): string {
  if (stage === 'Opportunity identified') return 'bg-slate-100 text-slate-700 border-slate-200';
  if (['Introduction requested', 'Introduction accepted', 'Quotation requested', 'Quotation submitted', 'Bid submitted'].includes(stage)) {
    return 'bg-blue-50 text-blue-800 border-blue-200';
  }
  if (['Technical discussion', 'Under evaluation'].includes(stage)) {
    return 'bg-purple-50 text-purple-800 border-purple-200';
  }
  if (stage === 'Order awarded') return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  if (['Order not awarded', 'Withdrawn', 'Cancelled'].includes(stage)) return 'bg-red-50 text-red-800 border-red-200';
  if (['Delivered', 'Closed'].includes(stage)) return 'bg-teal-50 text-teal-800 border-teal-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

export async function downloadPrivateDocument(token: string | null, docId: string, fileName: string): Promise<void> {
  const res = await fetch(`/api/documents/${encodeURIComponent(docId)}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(String((err as Record<string, unknown>).error || 'Unable to download document'));
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function NotificationsView() {
  const { apiFetch } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [prefs, setPrefs] = useState({
    in_app_enabled: 1,
    email_digest_enabled: 0,
    match_alerts: 1,
    introduction_alerts: 1,
    document_alerts: 1,
    mentorship_alerts: 1,
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ notifications: NotificationItem[]; preferences: typeof prefs }>('/api/notifications');
      setItems(data.notifications);
      if (data.preferences) setPrefs(data.preferences);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markRead = async (id: string) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'POST' });
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setMsg('All notifications marked as read.');
  };

  const savePrefs = async () => {
    await apiFetch('/api/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
    setMsg('Notification preferences saved.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Notification Centre</h2>
          <p className="text-sm text-slate-500">Live workflow updates for introductions, documents, mentorship, and procurement stages.</p>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" />
          <span>Mark All as Read</span>
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No notifications yet.</div>
          ) : (
            items.map((n) => (
              <div key={n.id} className={`p-5 flex items-start justify-between gap-4 ${n.is_read ? 'bg-white' : 'bg-blue-50/40'}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-slate-500" />
                    <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                    {!n.is_read && <span className="text-[11px] font-semibold text-amber-700">· Unread</span>}
                  </div>
                  <p className="text-xs text-slate-600">{n.body}</p>
                  <p className="text-[11px] font-mono text-slate-400">{new Date(n.created_at).toLocaleString()}</p>
                </div>
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Read</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit">
          <h3 className="font-display text-base font-bold text-slate-900">Notification Preferences</h3>
          <div className="space-y-3 text-sm">
            {(
              [
                ['in_app_enabled', 'In-app notifications'],
                ['match_alerts', 'New buyer/supplier match alerts'],
                ['introduction_alerts', 'Introduction status updates'],
                ['document_alerts', 'Document verification decisions'],
                ['mentorship_alerts', 'Mentorship task assignments'],
                ['email_digest_enabled', 'Email notifications (requires SMTP/Resend)'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-xs text-slate-700">{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(prefs[key])}
                  onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked ? 1 : 0 }))}
                  className="rounded border-slate-300"
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            onClick={savePrefs}
            className="w-full py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsView() {
  const { user, config } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <ShieldCheck className="w-5 h-5 text-teal-700" />
          <h2 className="font-display text-lg font-bold">Account & Organisation Security</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Account Holder</p>
            <p className="font-semibold text-slate-900 mt-0.5">{user.name}</p>
            <p className="text-xs text-slate-600 mt-1">{user.email}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500">Organisation & Verified Role</p>
            <p className="font-semibold text-slate-900 mt-0.5">{user.org_name}</p>
            <p className="text-xs text-slate-600 mt-1">
              Role: {user.role.toUpperCase()} · Verification: {user.org_verification_status}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Database className="w-5 h-5 text-indigo-700" />
          <h2 className="font-display text-lg font-bold">Backend Environment & Integration Status</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl border border-slate-200">
            <p className="text-slate-500">Active Persistence Engine</p>
            <p className="font-semibold text-slate-900 mt-1">
              {config?.supabaseConfigured ? 'Supabase PostgreSQL Connected' : 'Local Persistent SQLite (Development Mode)'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200">
            <p className="text-slate-500">Private Document Storage</p>
            <p className="font-semibold text-slate-900 mt-1">
              {config?.storageProvider === 'supabase_storage' ? 'Supabase Private Storage Bucket' : 'Local Access-Controlled Private Disk'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200">
            <p className="text-slate-500">Outbound Email Provider</p>
            <p className="font-semibold text-slate-900 mt-1">
              {config?.emailProviderConfigured ? 'Configured' : 'Not configured (SMTP_HOST / RESEND_API_KEY unset)'}
            </p>
          </div>
          <div className="p-3.5 rounded-xl border border-slate-200">
            <p className="text-slate-500">Government Portal Connections</p>
            <p className="font-semibold text-slate-900 mt-1">
              Standalone complementary platform (No live GeM/Udyam API claimed)
            </p>
          </div>
        </div>
        {!config?.supabaseConfigured && (
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
            To switch to hosted PostgreSQL & Supabase Auth/Storage, configure <code className="font-mono">VITE_SUPABASE_URL</code>, <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, and <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> in your environment and apply <code className="font-mono">/supabase/migrations/001_vendorbridge_schema.sql</code>.
          </p>
        )}
      </div>
    </div>
  );
}

export function OpportunityHistoryModal({
  opportunity,
  onClose,
}: {
  opportunity: ProcurementOpportunity | null;
  onClose: () => void;
}) {
  if (!opportunity) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs text-slate-500">Procurement Stage History</p>
            <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">{opportunity.title}</h3>
          </div>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer">
            Close
          </button>
        </div>
        <div className="space-y-3">
          {opportunity.stage_history.map((h, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-md text-xs font-semibold border ${getStageColorClass(h.new_stage)}`}>
                  {h.previous_stage ? `${h.previous_stage} → ${h.new_stage}` : h.new_stage}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500">
                  <Clock className="w-3 h-3" />
                  {new Date(h.date).toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-slate-700">{h.notes}</p>
              <p className="text-[11px] text-slate-500">
                Updated by {h.user_name} ({h.user_role.toUpperCase()}) · Evidence: {h.supporting_evidence || 'None attached'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
