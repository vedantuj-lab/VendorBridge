import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Building2, Check, Eye, EyeOff, Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/vendorbridge';

export interface RoleCardSpec {
  role: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  borderActive: string;
  bgActive: string;
  btnStyle: string;
  accentText: string;
  image: string;
  bullets: string[];
}

export const OFFICIAL_ROLE_CARDS: RoleCardSpec[] = [
  {
    role: 'msme',
    title: 'MSME / Supplier',
    description: 'Manage your supplier profile, products, readiness checklist, buyer opportunities and progress.',
    icon: Building2,
    borderActive: 'border-emerald-600 ring-2 ring-emerald-600/25',
    bgActive: 'bg-emerald-50/90',
    btnStyle: 'bg-emerald-800 hover:bg-emerald-700 text-white',
    accentText: 'text-emerald-950',
    image: '/src/assets/images/msme_workshop_owner_1795839028596.jpg',
    bullets: [
      'Requirement-specific readiness checklists and missing certificate actions',
      'Catalogue active products, capacity limits & delivery zones',
      'Live public tender feeds & direct buyer introduction requests',
    ],
  },
  {
    role: 'buyer',
    title: 'Buyer / Procurement',
    description: 'Create procurement requirements, discover suitable suppliers, compare capabilities and manage introductions.',
    icon: Briefcase,
    borderActive: 'border-blue-600 ring-2 ring-blue-600/25',
    bgActive: 'bg-blue-50/90',
    btnStyle: 'bg-blue-800 hover:bg-blue-700 text-white',
    accentText: 'text-blue-950',
    image: '/src/assets/images/buyer_procurement_meeting_1795839029075.jpg',
    bullets: [
      'Weighted capability matching (30% Product, 25% Capacity, 20% Docs)',
      'Mandatory certificate checks that high capability scores never override',
      'Structured introduction messaging and 6-dimension supplier feedback',
    ],
  },
  {
    role: 'admin',
    title: 'Programme Manager / Admin',
    description: 'Manage VDP programmes, participants, follow-up actions, mentoring progress and procurement outcomes.',
    icon: ShieldCheck,
    borderActive: 'border-purple-700 ring-2 ring-purple-600/25',
    bgActive: 'bg-purple-50/90',
    btnStyle: 'bg-purple-900 hover:bg-purple-800 text-white',
    accentText: 'text-purple-950',
    image: '/src/assets/images/admin_vdp_analytics_1795839029411.jpg',
    bullets: [
      'VDP cohort rosters, attendance verification and mentor desks',
      'Follow-up action queues for overdue supplier readiness steps',
      'Multi-stage procurement pipeline oversight and outcome evidence audits',
    ],
  },
];

export function RoleSelectionCards({
  selectedRole,
  onSelectRole,
}: {
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {OFFICIAL_ROLE_CARDS.map((card) => {
        const Icon = card.icon;
        const active = selectedRole === card.role;
        return (
          <div
            key={card.role}
            onClick={() => onSelectRole(card.role)}
            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
              active
                ? `${card.borderActive} ${card.bgActive}`
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-xl ${active ? 'bg-white shadow-xs' : 'bg-slate-100 text-slate-700'}`}>
                  <Icon className={`w-5 h-5 ${active ? card.accentText : ''}`} />
                </div>
                {active && (
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs">
                    <Check className="w-3 h-3" />
                  </span>
                )}
              </div>
              <div>
                <h3 className={`font-display text-sm font-bold ${card.accentText}`}>{card.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.description}</p>
              </div>
            </div>

            <button
              type="button"
              className={`w-full mt-4 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                active ? card.btnStyle : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              {active ? `Active: ${card.title.split(' / ')[0]}` : `Select ${card.title.split(' / ')[0]}`}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// Inline Registration Modal rendered directly on the same authentication page
function InlineRegisterModal({
  role,
  onClose,
  onSuccess,
}: {
  role: UserRole;
  onClose: () => void;
  onSuccess: (authedRole: UserRole) => void;
}) {
  const [name, setName] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('Pune');
  const [businessCategory, setBusinessCategory] = useState('Packaging');
  const [udyamNumber, setUdyamNumber] = useState('');
  const [industry, setIndustry] = useState('Heavy Engineering & Manufacturing');
  const [organisationType, setOrganisationType] = useState('Corporate Buyer');
  const [designation, setDesignation] = useState('Procurement Manager');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { register } = useAuth();
  const activeCard = OFFICIAL_ROLE_CARDS.find((c) => c.role === role) ?? OFFICIAL_ROLE_CARDS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'admin') {
      setError('Programme Manager / Admin accounts require an administrative invite code or setup.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const authed = await register({
        role,
        name,
        organisationName,
        email,
        phone,
        password,
        state,
        district,
        businessCategory,
        udyamNumber,
        industry,
        organisationType,
        designation,
      });
      onSuccess(authed.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-5 my-8 shadow-2xl relative">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Inline Account Creation
            </span>
            <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
              Create {activeCard.title} Account
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">
            {error}
          </div>
        )}

        {role === 'admin' ? (
          <div className="p-6 rounded-2xl bg-purple-50 border border-purple-200 text-center space-y-3">
            <Lock className="w-8 h-8 text-purple-900 mx-auto" />
            <h3 className="font-display text-base font-bold text-purple-950">
              Admin Accounts Require Invitation Setup
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed">
              Public self-registration is restricted for Programme Manager / Admin roles. Use the "Admin Setup" tab on the main authentication screen to enter your invite code.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-purple-900 text-white text-xs font-semibold hover:bg-purple-800"
            >
              Return to Auth Screen
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === 'msme' ? 'Owner / Contact Name *' : 'Procurement Contact Name *'}
                </label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {role === 'msme' ? 'Business Name *' : 'Organisation Name *'}
                </label>
                <input required value={organisationName} onChange={(e) => setOrganisationName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Official Email *</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91-98..." className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                <input required value={state} onChange={(e) => setState(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                <input required value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>

            {role === 'msme' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Business Category *</label>
                  <select value={businessCategory} onChange={(e) => setBusinessCategory(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">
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
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Udyam Number (optional)</label>
                  <input value={udyamNumber} onChange={(e) => setUdyamNumber(e.target.value)} placeholder="UDYAM-MH-00-0000000" className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Industry *</label>
                  <input required value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Organisation Type *</label>
                  <select value={organisationType} onChange={(e) => setOrganisationType(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white">
                    <option>Corporate Buyer</option>
                    <option>Institutional Consortium</option>
                    <option>PSU-Style Industrial Buyer</option>
                    <option>EPC Contractor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                  <input required value={designation} onChange={(e) => setDesignation(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password (8+ chars) *</label>
                <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                <input required minLength={8} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="submit" disabled={busy} className={`flex-1 py-3 rounded-xl text-xs font-semibold cursor-pointer ${activeCard.btnStyle}`}>
                {busy ? 'Creating Account...' : `Register & Sign In as ${activeCard.title.split(' / ')[0]}`}
              </button>
              <button type="button" onClick={onClose} className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialRole = (['msme', 'buyer', 'admin'].includes(String(searchParams.get('role')))
    ? searchParams.get('role')
    : 'msme') as UserRole;

  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleMsg, setGoogleMsg] = useState<string | null>(null);
  const [showInlineRegister, setShowInlineRegister] = useState(false);
  const [busy, setBusy] = useState(false);

  // Admin controlled bootstrap / invite claim state
  const [showAdminClaim, setShowAdminClaim] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimOrg, setClaimOrg] = useState('VendorBridge Programme Directorate');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  const { login, demoLogin, claimAdmin, config } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setError(null);
    setGoogleMsg(null);
    setShowAdminClaim(false);
  }, [selectedRole]);

  const activeCard = OFFICIAL_ROLE_CARDS.find((c) => c.role === selectedRole) ?? OFFICIAL_ROLE_CARDS[0];

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const authed = await login(email, password, selectedRole);
      navigate(`/${authed.role}/dashboard`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuthClick = () => {
    setGoogleMsg('Google OAuth is not configured in current environment variables (GOOGLE_CLIENT_ID). Please sign in using registered Email credentials, Create an Account inline, or launch a Demo Workspace.');
  };

  const handleDemoSession = async (roleToUse: UserRole = selectedRole) => {
    setError(null);
    setBusy(true);
    try {
      const authed = await demoLogin(roleToUse);
      navigate(`/${authed.role}/dashboard`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo session failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const authed = await claimAdmin({
        name: claimName,
        organisationName: claimOrg,
        email: claimEmail,
        password: claimPassword,
        inviteCode,
      });
      navigate(`/${authed.role}/dashboard`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin setup failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900">
      {/* Top Header */}
      <header className="bg-slate-950 text-white border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-display text-xl font-bold text-white tracking-tight">
          VendorBridge
        </Link>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Landing Page</span>
        </Link>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 py-8 lg:py-12 space-y-8">
        {/* Section 1: Explicit 3-Role Selection Header */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Step 1: Select Workspace Role
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Select Your Official VendorBridge Portal Role
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              All three roles are compulsory and provide dedicated, role-specific operations workspaces.
            </p>
          </div>

          <RoleSelectionCards selectedRole={selectedRole} onSelectRole={setSelectedRole} />
        </div>

        {/* Section 2: Unified Auth Panel (OAuth, Login, Inline Register, Demo) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Visual Summary */}
          <div className="lg:col-span-5 bg-slate-950 text-white rounded-3xl overflow-hidden relative min-h-[380px] p-8 flex flex-col justify-between">
            <img
              src={activeCard.image}
              alt={activeCard.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />

            <div className="relative z-10 space-y-3">
              <span className="inline-block px-3 py-1 rounded-md bg-white/10 text-white text-xs font-mono font-semibold">
                {activeCard.title} Workspace
              </span>
              <h2 className="font-display text-2xl font-bold text-white">{activeCard.title} Portal Access</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{activeCard.description}</p>
            </div>

            <div className="relative z-10 space-y-3 pt-6 border-t border-white/15 text-xs text-slate-200">
              <p className="font-semibold text-white">Authorized Operations & Capabilities:</p>
              <ul className="space-y-2">
                {activeCard.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Single Authentication Card */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
            <div>
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Step 2: Authenticate & Access Workspace
              </span>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                Sign In as {activeCard.title}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Choose your preferred authentication route below.
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 leading-relaxed">
                {error}
              </div>
            )}

            {googleMsg && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                {googleMsg}
              </div>
            )}

            {/* Direct Option 1: Continue with Google */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleAuthClick}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
                  or login with email
                </span>
              </div>
            </div>

            {/* Direct Option 2: Login with Email */}
            {!showAdminClaim ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={`Enter ${activeCard.title.toLowerCase()} email`}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-700">Password *</label>
                    <Link to={`/forgot-password?role=${selectedRole}`} className="text-xs font-semibold text-slate-600 hover:text-slate-900">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Remember active session in memory during this visit</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${activeCard.btnStyle}`}
                  >
                    {busy ? 'Verifying Credentials...' : `Sign In as ${activeCard.title.split(' / ')[0]}`}
                  </button>

                  {/* Direct Option 3: Create Account Inline */}
                  {selectedRole !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => setShowInlineRegister(true)}
                      className="px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-bold cursor-pointer transition-colors"
                    >
                      Create Account
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <form onSubmit={handleAdminClaim} className="space-y-4 border-t border-slate-200 pt-4">
                <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900">
                  <p className="font-semibold">Programme Manager / Admin Setup Desk</p>
                  <p className="mt-0.5">Admin accounts are provisioned via administrative setup code or invite token.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    value={claimName}
                    onChange={(e) => setClaimName(e.target.value)}
                    placeholder="Siddharth Verma"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Directorate / VDP Organisation *</label>
                  <input
                    required
                    value={claimOrg}
                    onChange={(e) => setClaimOrg(e.target.value)}
                    placeholder="VendorBridge Programme Directorate"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Official Admin Email *</label>
                  <input
                    required
                    type="email"
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    placeholder="admin.official@vendorbridge.gov.in"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Create Password (8+ chars) *</label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                {config?.adminInviteRequired && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Server Admin Invite Code *</label>
                    <input
                      required
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="Enter invite code"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                )}
                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 py-2.5 rounded-xl bg-purple-900 text-white text-xs font-semibold hover:bg-purple-800 cursor-pointer"
                  >
                    {busy ? 'Activating Account...' : 'Activate Programme Manager Account'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdminClaim(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Direct Option 4: Explore Demo Account Buttons for All 3 Roles */}
            {config?.demoModeEnabled && (
              <div className="border-t border-slate-200 pt-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-900">Explore Demo Workspace (No Password Required)</span>
                  <span className="text-slate-500 font-mono text-[11px]">Synthetic Seed Active</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoSession('msme')}
                    className="py-2.5 px-3 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-xs font-bold transition-colors cursor-pointer text-center"
                  >
                    Demo MSME
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoSession('buyer')}
                    className="py-2.5 px-3 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-950 text-xs font-bold transition-colors cursor-pointer text-center"
                  >
                    Demo Buyer
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDemoSession('admin')}
                    className="py-2.5 px-3 rounded-xl border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-950 text-xs font-bold transition-colors cursor-pointer text-center"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            )}

            {/* Role-Specific Account Registration Links */}
            <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 flex flex-col gap-2">
              {selectedRole === 'admin' ? (
                <div className="space-y-1.5">
                  <p className="text-slate-500">
                    Public registration for Programme Manager / Admin is restricted to maintain governance security.
                  </p>
                  {(config?.adminClaimAvailable || config?.adminInviteRequired) && !showAdminClaim && (
                    <button
                      type="button"
                      onClick={() => setShowAdminClaim(true)}
                      className="text-purple-900 font-bold hover:underline cursor-pointer"
                    >
                      {config.adminInviteRequired ? 'Enter Admin Invite Code →' : 'Complete First-Run Admin Setup →'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span>Need an account?</span>
                  <button
                    type="button"
                    onClick={() => setShowInlineRegister(true)}
                    className="font-bold text-slate-900 hover:underline cursor-pointer"
                  >
                    Create {activeCard.title} Account Inline →
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Render Inline Registration Modal when active */}
      {showInlineRegister && (
        <InlineRegisterModal
          role={selectedRole}
          onClose={() => setShowInlineRegister(false)}
          onSuccess={(authedRole) => navigate(`/${authedRole}/dashboard`)}
        />
      )}
    </div>
  );
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = (['msme', 'buyer', 'admin'].includes(String(searchParams.get('role')))
    ? searchParams.get('role')
    : 'msme') as UserRole;

  const [role, setRole] = useState<UserRole>(initialRole);
  const [name, setName] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('Pune');
  const [businessCategory, setBusinessCategory] = useState('Packaging');
  const [udyamNumber, setUdyamNumber] = useState('');
  const [industry, setIndustry] = useState('Heavy Engineering & Manufacturing');
  const [organisationType, setOrganisationType] = useState('Corporate Buyer');
  const [designation, setDesignation] = useState('Procurement Manager');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const activeCard = OFFICIAL_ROLE_CARDS.find((c) => c.role === role) ?? OFFICIAL_ROLE_CARDS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'admin') {
      navigate('/login?role=admin');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const authed = await register({
        role,
        name,
        organisationName,
        email,
        phone,
        password,
        state,
        district,
        businessCategory,
        udyamNumber,
        industry,
        organisationType,
        designation,
      });
      navigate(`/${authed.role}/dashboard`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900">
      <header className="bg-slate-950 text-white border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-display text-xl font-bold text-white tracking-tight">
          VendorBridge
        </Link>
        <Link to="/login" className="text-xs font-semibold text-slate-300 hover:text-white">
          Already registered? Sign In
        </Link>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 py-8 lg:py-12 space-y-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Step 1: Select Organisation Role
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Create VendorBridge Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Select your role to load the correct registration workflow.
            </p>
          </div>

          <RoleSelectionCards selectedRole={role} onSelectRole={setRole} />
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Step 2: Registration Details
            </span>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {role === 'admin' ? 'Programme Manager / Admin Registration Policy' : `Register as ${activeCard.title}`}
            </h2>
          </div>

          {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>}

          {role === 'admin' ? (
            <div className="p-8 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-4 text-center max-w-2xl mx-auto">
              <Lock className="w-8 h-8 text-purple-900 mx-auto" />
              <h3 className="font-display text-lg font-bold text-purple-950">
                Programme Manager / Admin Accounts Require Administrative Invite Setup
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                To preserve ecosystem security, public self-registration is disabled for Programme Manager / Admin roles. Admin accounts must be created using a server invite code or during first-run system setup.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link
                  to="/login?role=admin"
                  className="px-5 py-2.5 rounded-xl bg-purple-900 text-white text-xs font-semibold hover:bg-purple-800"
                >
                  Proceed to Admin Setup / Sign In →
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {role === 'msme' ? 'Owner / Contact Name *' : 'Procurement Contact Name *'}
                  </label>
                  <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {role === 'msme' ? 'Business Name *' : 'Organisation Name *'}
                  </label>
                  <input required value={organisationName} onChange={(e) => setOrganisationName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {role === 'msme' ? 'Business Email *' : 'Official Email *'}
                  </label>
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91-98..." className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                  <input required value={state} onChange={(e) => setState(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                  <input required value={district} onChange={(e) => setDistrict(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>

              {role === 'msme' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Business Category *</label>
                    <select value={businessCategory} onChange={(e) => setBusinessCategory(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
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
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Udyam Number (if available)</label>
                    <input value={udyamNumber} onChange={(e) => setUdyamNumber(e.target.value)} placeholder="UDYAM-MH-00-0000000" className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Industry *</label>
                    <input required value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Organisation Type *</label>
                    <select value={organisationType} onChange={(e) => setOrganisationType(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                      <option>Corporate Buyer</option>
                      <option>Institutional Consortium</option>
                      <option>PSU-Style Industrial Buyer</option>
                      <option>EPC Contractor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Designation *</label>
                    <input required value={designation} onChange={(e) => setDesignation(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password (8+ characters) *</label>
                  <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                  <input required minLength={8} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
              </div>

              <button type="submit" disabled={busy} className={`w-full py-3.5 rounded-xl text-sm font-semibold cursor-pointer ${activeCard.btnStyle}`}>
                {busy ? 'Creating Account...' : `Create ${activeCard.title} Account`}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const initialRole = (['msme', 'buyer', 'admin'].includes(String(searchParams.get('role')))
    ? searchParams.get('role')
    : 'msme') as UserRole;

  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const { apiFetch } = useAuth();
  const [email, setEmail] = useState('');
  const [responseMsg, setResponseMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResponseMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email, selectedRole }),
      });
      setResponseMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery request failed.');
    }
  };

  const activeCard = OFFICIAL_ROLE_CARDS.find((c) => c.role === selectedRole) ?? OFFICIAL_ROLE_CARDS[0];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col text-slate-900">
      <header className="bg-slate-950 text-white border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-display text-xl font-bold text-white tracking-tight">
          VendorBridge
        </Link>
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 py-8 lg:py-12 space-y-8">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Step 1: Select Role for Recovery
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Account Password Recovery
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Select your role to request account access recovery.
            </p>
          </div>

          <RoleSelectionCards selectedRole={selectedRole} onSelectRole={setSelectedRole} />
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 max-w-2xl mx-auto shadow-xs">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Recovery Request for {activeCard.title}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter your registered email address to receive password reset instructions.
            </p>
          </div>

          {error && <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>}
          {responseMsg && <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">{responseMsg}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Email *</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`Enter registered ${activeCard.title.toLowerCase()} email`}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
            <button
              type="submit"
              className={`w-full py-3 rounded-xl text-xs font-semibold cursor-pointer ${activeCard.btnStyle}`}
            >
              Submit Recovery Request for {activeCard.title.split(' / ')[0]}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
