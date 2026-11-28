import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  GitMerge,
  Layers,
  Menu,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HERO_IMG = '/src/assets/images/hero_msme_factory_1795839028923.jpg';
const MSME_IMG = '/src/assets/images/msme_workshop_owner_1795839028596.jpg';
const BUYER_IMG = '/src/assets/images/buyer_procurement_meeting_1795839029075.jpg';
const ADMIN_IMG = '/src/assets/images/admin_vdp_analytics_1795839029411.jpg';
const MENTOR_IMG = '/src/assets/images/mentorship_industrial_session_1795839029790.jpg';
const WAREHOUSE_IMG = '/src/assets/images/warehouse_logistics_dispatch_1795839030566.jpg';

function PublicHeader() {
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur border-b border-slate-800/80 text-white">
      <div className="max-w-[1360px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single wordmark */}
        <Link to="/" className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          VendorBridge
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <Link to="/about" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            About
          </Link>
          <Link to="/how-it-works" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            How It Works
          </Link>
          <Link to="/solutions" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Solutions
          </Link>
          <Link to="/contact" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Contact
          </Link>
          <Link to="/login" className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0">
            Sign In
          </Link>
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/register"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 hover:from-teal-400 hover:to-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            Get Started
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenu(!mobileMenu)}
            className="md:hidden p-2 rounded-lg border border-slate-700 text-slate-200"
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenu && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-6 py-4 space-y-3 text-sm">
          <Link to="/about" onClick={() => setMobileMenu(false)} className="block text-slate-200 py-1">About</Link>
          <Link to="/how-it-works" onClick={() => setMobileMenu(false)} className="block text-slate-200 py-1">How It Works</Link>
          <Link to="/solutions" onClick={() => setMobileMenu(false)} className="block text-slate-200 py-1">Solutions</Link>
          <Link to="/contact" onClick={() => setMobileMenu(false)} className="block text-slate-200 py-1">Contact</Link>
          <Link to="/login" onClick={() => setMobileMenu(false)} className="block text-teal-300 font-semibold py-1">Sign In</Link>
        </div>
      )}
    </header>
  );
}

function PublicFooter() {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-[1360px] mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <p className="font-display text-lg font-bold text-white">VendorBridge</p>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            From Vendor Development to Actual Procurement. Structured supplier readiness, mentoring, matching, and outcome tracking.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white mb-3">Platform</p>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/solutions" className="hover:text-white">Solutions Overview</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
            <li><Link to="/register" className="hover:text-white">MSME & Buyer Registration</Link></li>
            <li><Link to="/login" className="hover:text-white">Portal Sign In</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white mb-3">Governance & Legal</p>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/about" className="hover:text-white">Ecosystem Positioning</Link></li>
            <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms of Use</Link></li>
            <li><Link to="/contact" className="hover:text-white">Support & Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white mb-3">Ecosystem Notice</p>
          <p className="text-xs text-slate-400 leading-relaxed">
            VendorBridge complements GeM, Udyam Registration, MSME Sambandh, NSIC, and MSME Samadhaan. It does not replace official government portals or claim unauthorised live portal integrations.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-800/80 py-5 px-6 max-w-[1360px] mx-auto flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-slate-500">
        <span>© 2026 VendorBridge Enterprise Procurement Platform. All rights reserved.</span>
        <span>Built for MSMEs, Institutional Buyers & VDP Organisers</span>
      </div>
    </footer>
  );
}

const PREVIEW_TABS = [
  {
    id: 'msme',
    label: 'MSME Readiness',
    accent: 'from-emerald-700 to-teal-700',
    title: 'MSME Readiness & Capability Workspace',
    description: 'Suppliers track dynamic readiness scores calculated directly from stored business profiles, active products, and verified compliance certificates.',
    metrics: [
      { label: 'Profile Completion', value: '92%' },
      { label: 'Readiness Score', value: '84 / 100' },
      { label: 'Active Mentor Tasks', value: '3 Open' },
      { label: 'Matched Requirements', value: '5 Published' },
    ],
    image: MSME_IMG,
  },
  {
    id: 'buyer',
    label: 'Buyer Discovery',
    accent: 'from-blue-800 to-indigo-800',
    title: 'Institutional Buyer Discovery & RFQ Matrix',
    description: 'Procurement teams publish technical specifications, mandatory certification gates, and capacity floors to discover verified MSME vendors.',
    metrics: [
      { label: 'Published RFQs', value: '8 Active' },
      { label: 'Qualified Suppliers', value: '24 Verified' },
      { label: 'Pending Introductions', value: '4 Requests' },
      { label: 'Active Opportunities', value: '12 Pipelines' },
    ],
    image: BUYER_IMG,
  },
  {
    id: 'matching',
    label: 'Matching Formula',
    accent: 'from-indigo-700 to-cyan-700',
    title: 'Explainable Rules-Based Matching Engine',
    description: 'Transparent weighted formula M = 0.30P + 0.25C + 0.20D + 0.10L + 0.15T paired with strict mandatory-condition gates that high scores never override.',
    metrics: [
      { label: 'Product Compatibility (P)', value: '30% Weight' },
      { label: 'Production Capacity (C)', value: '25% Weight' },
      { label: 'Documents (D) & Delivery (T)', value: '35% Combined' },
      { label: 'Mandatory Gate Check', value: 'Enforced' },
    ],
    image: WAREHOUSE_IMG,
  },
  {
    id: 'pipeline',
    label: 'Procurement Pipeline',
    accent: 'from-slate-800 to-amber-700',
    title: '14-Stage Auditable Procurement Lifecycle',
    description: 'Track every engagement from Opportunity Identified through Technical Discussion, Quotation, Evaluation, Order Award, Delivery, and Outcome Verification.',
    metrics: [
      { label: 'Pipeline Stages', value: '14 Tracked' },
      { label: 'Evidence Tiers', value: '5 Statuses' },
      { label: 'Stage Audit History', value: 'Immutable' },
      { label: 'Buyer Confirmation', value: 'Attributable' },
    ],
    image: MENTOR_IMG,
  },
  {
    id: 'admin',
    label: 'Admin Oversight',
    accent: 'from-purple-800 to-slate-900',
    title: 'VDP Programme & Outcome Analytics Console',
    description: 'Organisers manage cohorts, session attendance, mentor assignments, compliance document reviews, outcome evidence verification, and CSV/PDF reports.',
    metrics: [
      { label: 'VDP Cohorts', value: '3 Managed' },
      { label: 'Verified Outcomes', value: 'Live DB Count' },
      { label: 'Compliance Queue', value: 'Role-Gated' },
      { label: 'Audit Trail', value: 'Append-Only' },
    ],
    image: ADMIN_IMG,
  },
];

import type { PublicOpportunity } from '../types/vendorbridge';

export function PublicOpportunitiesSection() {
  const [opps, setOpps] = useState<PublicOpportunity[]>([]);

  useEffect(() => {
    fetch('/api/public-opportunities')
      .then((res) => res.json())
      .then((data: { publicOpportunities: PublicOpportunity[] }) => setOpps(data.publicOpportunities || []))
      .catch(() => {});
  }, []);

  if (opps.length === 0) return null;

  return (
    <section className="max-w-[1360px] mx-auto px-6 py-16 space-y-8 bg-slate-50/80 border-y border-slate-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="text-xs font-semibold tracking-wider text-teal-800 uppercase">
            Official Public Tender Integration
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            LIVE PUBLIC OPPORTUNITIES
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Authentic public tender exports from GeM All Bids, Central Public Procurement Portal (CPPP), MSME Sambandh, and OGD India.
          </p>
        </div>
        <span className="text-xs font-mono font-medium px-3 py-1.5 rounded-lg bg-teal-100/80 text-teal-900 border border-teal-300 shrink-0">
          PROVENANCE-VERIFIED RECORDS
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {opps.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 hover:border-teal-500/50 transition-colors shadow-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-800">{o.ref_number}</span>
                <span className="text-slate-500 font-sans truncate">{o.source_name}</span>
              </div>
              <h3 className="font-display text-sm font-bold text-slate-900 leading-snug line-clamp-2">{o.title}</h3>
              <p className="text-xs text-slate-600 font-medium">{o.procuring_entity}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-500">
                <span>Category: <strong className="text-slate-800">{o.category}</strong></span>
                <span>Closing: <strong className="text-amber-800 font-mono">{o.closing_date}</strong></span>
              </div>
              <p className="text-[11px] text-slate-400 italic truncate">{o.provenance_note}</p>
              <a
                href={o.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 pt-1"
              >
                <span>View Official Source Portal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LandingPage() {
  const [activePreview, setActivePreview] = useState(PREVIEW_TABS[0].id);
  const currentTab = PREVIEW_TABS.find((t) => t.id === activePreview) ?? PREVIEW_TABS[0];

  const workflowSteps = [
    { step: '01', title: 'Register', desc: 'MSME or Buyer organisation onboards with role verification.' },
    { step: '02', title: 'Build Profile', desc: 'Catalogue products, monthly capacity, delivery zones & certificates.' },
    { step: '03', title: 'Improve Readiness', desc: 'Close gaps via automated recommendations & VDP mentors.' },
    { step: '04', title: 'Match', desc: 'Explainable formula evaluates buyer requirements & mandatory checks.' },
    { step: '05', title: 'Connect', desc: 'Structured introduction requests with permissioned document access.' },
    { step: '06', title: 'Track Outcomes', desc: 'Follow 14 procurement stages through verified order closure.' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicHeader />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <img
          src={HERO_IMG}
          alt="Indian MSME precision manufacturing workshop floor"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/92 via-blue-950/82 to-teal-950/85" />

        <div className="relative max-w-[1360px] mx-auto px-6 py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-semibold tracking-wider text-teal-300 uppercase">
              VendorBridge · MSME Vendor Development & Procurement Lifecycle Platform
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold leading-[1.1] tracking-tight text-white [text-wrap:balance]">
              Turn Vendor Development into Real Procurement Opportunities.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Prepare your business, connect with relevant buyers and track your journey from vendor development to procurement — all in one organised system.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 font-semibold text-sm hover:from-teal-400 hover:to-emerald-400 transition-colors whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-slate-500/70 bg-slate-900/60 text-white font-semibold text-sm hover:bg-slate-800/80 transition-colors whitespace-nowrap"
              >
                <span>Explore How It Works</span>
              </Link>
            </div>
          </div>

          {/* Workflow Summary Visual */}
          <div className="lg:col-span-5 bg-slate-900/85 border border-slate-700/80 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="font-display text-sm font-semibold text-white">Connected Procurement Lifecycle</span>
              <span className="text-xs font-mono text-teal-300">11 Stages</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                '01. VDP Participation & Cohort',
                '02. Supplier Profile & Products',
                '03. Readiness & Gap Diagnosis',
                '04. Industrial Mentorship Tasks',
                '05. Rules-Based Buyer Matching',
                '06. Permissioned Introductions',
                '07. Technical & Quotation Stage',
                '08. Verified Order & Closure',
              ].map((item) => (
                <div key={item} className="px-3 py-2.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-slate-200 font-medium">
                  {item}
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed pt-1">
              Complements GeM, Udyam Registration, MSME Sambandh, NSIC, and MSME Samadhaan with pre-tender readiness and post-programme follow-up.
            </p>
          </div>
        </div>
      </section>

      {/* Trust & Purpose Strip */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <ClipboardCheck className="w-6 h-6 text-emerald-700 mb-3" />
            <h2 className="font-display text-lg font-bold text-slate-900">Build procurement readiness</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Identify missing technical specifications, monthly capacity declarations, and compliance documents before buyer screening begins.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <GitMerge className="w-6 h-6 text-blue-700 mb-3" />
            <h2 className="font-display text-lg font-bold text-slate-900">Connect with relevant buyers</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Match institutional procurement requirements against verified supplier capabilities with mandatory requirement checks enforced transparently.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <TrendingUp className="w-6 h-6 text-purple-700 mb-3" />
            <h2 className="font-display text-lg font-bold text-slate-900">Track measurable outcomes</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Give VDP programme organisers an auditable pipeline from training attendance through buyer introductions and verified contract closure.
            </p>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold tracking-wider text-blue-800 uppercase">The Post-Programme Gap</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight [text-wrap:balance]">
            Vendor Development Should Not End After the Programme.
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Thousands of MSMEs attend vendor development workshops every year, yet institutional buyers still struggle to qualify suppliers and organisers lack visibility into actual orders.
          </p>
          <div className="space-y-3 pt-2">
            {[
              'Supplier readiness gaps remain unmeasured after training events conclude.',
              'Documentation challenges and expired certificates stall technical evaluations.',
              'Buyers lack structured capability filters to discover reliable regional MSMEs.',
              'Limited post-programme follow-up leaves introductions untracked in spreadsheets.',
              'No connected evidence trail separates unverified claims from confirmed procurement outcomes.',
            ].map((point) => (
              <div key={point} className="flex items-start gap-3 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-6">
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
            <img
              src={MENTOR_IMG}
              alt="Industrial advisor mentoring an MSME entrepreneur over quality checklists"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Solution Modules */}
      <section className="bg-slate-950 text-white py-20">
        <div className="max-w-[1360px] mx-auto px-6 space-y-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-amber-400 uppercase">Three Integrated Modules</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2 [text-wrap:balance]">
              Built for Supplier Preparation, Buyer Qualification, and Programme Governance
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <article className="rounded-2xl overflow-hidden border border-emerald-500/30 bg-gradient-to-b from-emerald-950/90 to-slate-900 flex flex-col">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={MSME_IMG} alt="MSME quality inspection" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-emerald-300">Smart Vendor Readiness</h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Prepare suppliers through structured profiles, product capability sheets, private compliance document vaults, automated gap recommendations, and assigned mentorship tasks.
                  </p>
                </div>
                <Link to="/solutions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300 hover:text-emerald-200">
                  <span>Explore MSME Capabilities</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>

            <article className="rounded-2xl overflow-hidden border border-blue-500/30 bg-gradient-to-b from-blue-950/90 to-slate-900 flex flex-col">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={BUYER_IMG} alt="Corporate procurement team reviewing supplier dossiers" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-cyan-300">Intelligent Buyer-Vendor Matching</h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Connect procurement requirements with relevant supplier capabilities using an explainable weighted score and hard mandatory-certification checks.
                  </p>
                </div>
                <Link to="/solutions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300 hover:text-cyan-200">
                  <span>Inspect Matching Formula</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>

            <article className="rounded-2xl overflow-hidden border border-purple-500/30 bg-gradient-to-b from-purple-950/90 to-slate-900 flex flex-col">
              <div className="aspect-[4/3] overflow-hidden">
                <img src={ADMIN_IMG} alt="Vendor development programme cohort session" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-purple-300">VDP & Procurement Lifecycle</h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Track vendor-development cohorts, attendance, introductions, 14-stage procurement opportunities, and evidence-verified order outcomes.
                  </p>
                </div>
                <Link to="/solutions" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-300 hover:text-purple-200">
                  <span>View Organiser Controls</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Live Public Opportunities Feed */}
      <PublicOpportunitiesSection />

      {/* How It Works */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 space-y-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">Step-By-Step Workflow</p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-2">
            From Onboarding to Verified Procurement Outcomes
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {workflowSteps.map((s) => (
            <div key={s.step} className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <span className="font-mono text-xs font-semibold text-teal-700">{s.step}</span>
                <h3 className="font-display text-base font-bold text-slate-900 mt-2">{s.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Product Preview Section */}
      <section className="bg-slate-100 border-y border-slate-200 py-20">
        <div className="max-w-[1360px] mx-auto px-6 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-indigo-800 uppercase">Interactive Platform Tour</p>
              <h2 className="font-display text-3xl font-bold text-slate-900 mt-1">
                Role-Specific Workspaces Built for Real Operations
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePreview(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    activePreview === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className={`inline-block px-3 py-1 rounded-md bg-gradient-to-r ${currentTab.accent} text-white text-xs font-semibold`}>
                  {currentTab.label}
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-900">{currentTab.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{currentTab.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {currentTab.metrics.map((m) => (
                  <div key={m.label} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-xs text-slate-500">{m.label}</p>
                    <p className="font-mono text-lg font-bold text-slate-900 mt-1 tabular-nums">{m.value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6 min-h-[300px]">
              <img src={currentTab.image} alt={currentTab.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Benefits by Stakeholder */}
      <section className="max-w-[1360px] mx-auto px-6 py-20 space-y-10">
        <h2 className="font-display text-3xl font-bold text-slate-900">Value Across Every Stakeholder</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-7 space-y-4">
            <Building2 className="w-6 h-6 text-emerald-700" />
            <h3 className="font-display text-xl font-bold text-emerald-950">For MSMEs</h3>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li>• Structured business & capability profiles</li>
              <li>• Clear gap-driven improvement recommendations</li>
              <li>• Private, expiry-tracked compliance document vault</li>
              <li>• Assigned industrial mentorship & task guidance</li>
              <li>• Transparent buyer discovery & pipeline tracking</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-7 space-y-4">
            <Layers className="w-6 h-6 text-blue-800" />
            <h3 className="font-display text-xl font-bold text-blue-950">For Institutional Buyers</h3>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li>• Multi-filter structured supplier discovery</li>
              <li>• Explainable capability-based requirement matching</li>
              <li>• Permissioned document visibility after acceptance</li>
              <li>• Auditable introduction request & response threads</li>
              <li>• Structured 6-dimension supplier interaction feedback</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-7 space-y-4">
            <UserCheck className="w-6 h-6 text-purple-800" />
            <h3 className="font-display text-xl font-bold text-purple-950">For VDP Organisers</h3>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li>• End-to-end VDP cohort & participant management</li>
              <li>• Session-wise & programme-wise attendance records</li>
              <li>• Mentor assignment & compliance document verification</li>
              <li>• Continuous post-programme procurement follow-up</li>
              <li>• Evidence-tiered outcome verification & CSV exports</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-gradient-to-r from-slate-950 via-blue-950 to-teal-950 text-white py-20">
        <div className="max-w-[1100px] mx-auto px-6 text-center space-y-6">
          <h2 className="font-display text-3xl sm:text-4xl font-bold [text-wrap:balance]">
            Build Stronger Supplier Connections. Create Better Procurement Outcomes.
          </h2>
          <p className="text-slate-300 max-w-2xl mx-auto text-base">
            Select your workspace portal role to onboard your MSME manufacturing unit, procurement organisation, or VDP programme cohort.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/register?role=msme"
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-bold text-sm hover:from-emerald-400 hover:to-teal-400 transition-colors cursor-pointer"
            >
              MSME / Supplier Registration
            </Link>
            <Link
              to="/register?role=buyer"
              className="px-6 py-3.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-500 transition-colors cursor-pointer"
            >
              Buyer / Procurement Registration
            </Link>
            <Link
              to="/login?role=admin"
              className="px-6 py-3.5 rounded-xl bg-slate-800 text-purple-200 border border-purple-500/40 font-bold text-sm hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Programme Manager / Admin Portal
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicHeader />
      <main className="flex-1 max-w-[1100px] mx-auto px-6 py-16 space-y-10">
        <div className="space-y-4">
          <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">About VendorBridge</p>
          <h1 className="font-display text-4xl font-bold text-slate-900">From Vendor Development to Actual Procurement</h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            VendorBridge bridges the operational gap between vendor-development workshops and real institutional procurement contracts. It equips MSMEs with measurable readiness workflows while giving buyers transparent qualification dossiers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <img src={WAREHOUSE_IMG} alt="Warehouse dispatch readiness" referrerPolicy="no-referrer" className="rounded-2xl border border-slate-200 aspect-[4/3] object-cover" />
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">Clear Ecosystem Positioning</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              VendorBridge is designed as a complementary preparation and lifecycle-tracking platform. It is not a replacement for GeM, Udyam Registration, MSME Sambandh, NSIC, or MSME Samadhaan, and makes no unauthorised claims of live government portal integration.
            </p>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-2">
              <p className="font-semibold text-slate-900">Core Commitments</p>
              <p>• Organisation-isolated data access and private document storage</p>
              <p>• Transparent rules-based matching with mandatory gate enforcement</p>
              <p>• Auditable procurement stage history and outcome evidence tiers</p>
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function HowItWorksPage() {
  const steps = [
    { n: '01', t: 'VDP Participation & Onboarding', d: 'Organisers launch VDP cohorts, onboard MSMEs, track attendance, and assign mentors.' },
    { n: '02', t: 'Supplier Dossier & Private Vault', d: 'MSMEs maintain verified company profiles, technical product specs, capacity metrics, and compliance documents.' },
    { n: '03', t: 'Dynamic Readiness & Mentoring', d: 'Readiness percentages calculate directly from stored records; mentors assign and review improvement tasks.' },
    { n: '04', t: 'Requirement Publishing & Matching', d: 'Buyers publish requirements with mandatory certifications; the weighted formula scores and explains supplier fit.' },
    { n: '05', t: 'Structured Introductions', d: 'Buyers request introductions; once accepted, private compliance documents become accessible for evaluation.' },
    { n: '06', t: '14-Stage Pipeline & Outcome Verification', d: 'Every stage transition and order evidence tier (Supplier-reported, Buyer-confirmed, Document-verified) is recorded.' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicHeader />
      <main className="flex-1 max-w-[1160px] mx-auto px-6 py-16 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-wider text-blue-800 uppercase">Operational Blueprint</p>
          <h1 className="font-display text-4xl font-bold text-slate-900">How VendorBridge Connects the Lifecycle</h1>
          <p className="text-slate-600 text-base">Six connected stages ensuring vendor development translates into measurable commercial readiness.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div key={s.n} className="p-6 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
              <span className="font-mono text-xs font-bold text-teal-700">{s.n}</span>
              <h2 className="font-display text-lg font-bold text-slate-900">{s.t}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function SolutionsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicHeader />
      <main className="flex-1 max-w-[1200px] mx-auto px-6 py-16 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold tracking-wider text-purple-800 uppercase">Platform Capabilities</p>
          <h1 className="font-display text-4xl font-bold text-slate-900">Three Role-Dedicated Workspaces</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-2xl border border-emerald-200 bg-emerald-50/30 space-y-3">
            <h2 className="font-display text-xl font-bold text-emerald-950">MSME Supplier Suite</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              11-section profile editor, product catalog, private document vault, live readiness scores, gap recommendations, mentor task workspace, and opportunity pipeline.
            </p>
            <Link to="/register?role=msme" className="inline-block text-sm font-semibold text-emerald-700 hover:underline pt-2">
              Register as MSME →
            </Link>
          </div>
          <div className="p-7 rounded-2xl border border-blue-200 bg-blue-50/30 space-y-3">
            <h2 className="font-display text-xl font-bold text-blue-950">Buyer Procurement Suite</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Requirement builder, multi-filter supplier discovery, explainable rules-based matching (M = 0.30P + 0.25C + 0.20D + 0.10L + 0.15T), introduction requests, and structured feedback.
            </p>
            <Link to="/register?role=buyer" className="inline-block text-sm font-semibold text-blue-800 hover:underline pt-2">
              Register as Buyer →
            </Link>
          </div>
          <div className="p-7 rounded-2xl border border-purple-200 bg-purple-50/30 space-y-3">
            <h2 className="font-display text-xl font-bold text-purple-950">VDP Organiser Console</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              User & organisation governance, VDP programme cohorts, participant approvals, attendance logs, document verification, outcome verification, CSV reports, and audit logs.
            </p>
            <Link to="/login?role=admin" className="inline-block text-sm font-semibold text-purple-800 hover:underline pt-2">
              Organiser Sign In →
            </Link>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function ContactPage() {
  const { apiFetch } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [roleInterest, setRoleInterest] = useState('MSME Supplier');
  const [message, setMessage] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, organisation, roleInterest, message }),
      });
      setStatusMsg({ type: 'ok', text: res.message });
      setName('');
      setEmail('');
      setOrganisation('');
      setMessage('');
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Submission failed' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <PublicHeader />
      <main className="flex-1 max-w-[900px] w-full mx-auto px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">Contact & Onboarding Desk</p>
            <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">Get in Touch with VendorBridge</h1>
            <p className="text-sm text-slate-600 mt-2">
              Inquire about hosting a Vendor Development Programme cohort, institutional buyer onboarding, or enterprise deployment.
            </p>
          </div>

          {statusMsg && (
            <div className={`p-4 rounded-xl text-sm border ${statusMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
              {statusMsg.text}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email *</label>
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Organisation</label>
                <input value={organisation} onChange={(e) => setOrganisation(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Inquiry Type</label>
                <select value={roleInterest} onChange={(e) => setRoleInterest(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white">
                  <option>MSME Supplier</option>
                  <option>Institutional Buyer</option>
                  <option>VDP Programme Organiser</option>
                  <option>Technical / Security Inquiry</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message *</label>
              <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function LegalPage({ type }: { type: 'privacy' | 'terms' }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicHeader />
      <main className="flex-1 max-w-[900px] mx-auto px-6 py-16 space-y-6">
        <div className="flex items-center gap-2 text-teal-700">
          <ShieldCheck className="w-5 h-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">VendorBridge Governance</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-slate-900">
          {type === 'privacy' ? 'Privacy & Data Protection Policy' : 'Platform Terms of Use'}
        </h1>
        <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
          {type === 'privacy' ? (
            <>
              <p>VendorBridge enforces organisation-level access control and private document storage. Supplier compliance documents are never exposed publicly and are accessible only to authorised organisation members, programme administrators, and buyers with an accepted introduction.</p>
              <p>In development demonstration mode, all sample MSMEs, buyers, and procurement transactions are synthetic records created strictly for evaluation.</p>
            </>
          ) : (
            <>
              <p>VendorBridge provides structured supplier readiness diagnostics, rules-based capability matching, and procurement lifecycle tracking. Readiness scores and match scores are advisory tools and do not constitute legal certification or guaranteed tender awards.</p>
              <p>Users must provide accurate capability records. Misrepresentation of certificates or procurement outcomes is subject to administrative audit and account suspension.</p>
            </>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
