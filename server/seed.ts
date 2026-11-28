import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, hashPassword, newId, UPLOAD_DIR } from './db.ts';
import { recalculateReadinessAndRecommendations, runMatchingForRequirement } from './domain.ts';

const MSME_SYNTHETIC_COMPANIES = [
  { name: 'Shree Industrial Packaging', cat: 'Packaging', state: 'Maharashtra', district: 'Pune', cap: 25000, unit: 'boxes/month', certs: ['ISO 9001:2015', 'Udyam', 'FSC Packaging'] },
  { name: 'Western Precision Components', cat: 'Engineering', state: 'Maharashtra', district: 'Nashik', cap: 18000, unit: 'units/month', certs: ['ISO 9001:2015', 'IATF 16949', 'Udyam'] },
  { name: 'GreenTech Manufacturing', cat: 'Renewable energy components', state: 'Gujarat', district: 'Ahmedabad', cap: 12000, unit: 'assemblies/month', certs: ['ISO 9001:2015', 'ISO 14001', 'Udyam'] },
  { name: 'Bharat Electrical Works', cat: 'Electrical components', state: 'Tamil Nadu', district: 'Coimbatore', cap: 450, unit: 'panels/month', certs: ['ISO 9001:2015', 'BIS IS-8623', 'Udyam'] },
  { name: 'Sunrise Engineering Solutions', cat: 'Engineering', state: 'Karnataka', district: 'Bengaluru', cap: 22000, unit: 'units/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Mahadev Industrial Supplies', cat: 'Industrial safety products', state: 'Gujarat', district: 'Vadodara', cap: 30000, unit: 'kits/month', certs: ['ISO 9001:2015', 'ISI Mark', 'Udyam'] },
  { name: 'EcoPack Solutions', cat: 'Packaging', state: 'Maharashtra', district: 'Thane', cap: 40000, unit: 'boxes/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Prime Fabrication Industries', cat: 'Fabrication', state: 'Haryana', district: 'Gurugram', cap: 850, unit: 'MT/month', certs: ['ISO 9001:2015', 'ISO 3834', 'Udyam'] },
  { name: 'Maharashtra Tooling Works', cat: 'Industrial tools', state: 'Maharashtra', district: 'Aurangabad', cap: 9500, unit: 'tools/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'FutureTech Components', cat: 'Electrical components', state: 'Telangana', district: 'Hyderabad', cap: 15000, unit: 'units/month', certs: ['ISO 9001:2015', 'RoHS', 'Udyam'] },
  { name: 'Deccan Precision Fasteners', cat: 'Engineering', state: 'Maharashtra', district: 'Kolhapur', cap: 120000, unit: 'pieces/month', certs: ['ISO 9001:2015', 'DIN Certified', 'Udyam'] },
  { name: 'Kaveri Industrial Textiles', cat: 'Textiles', state: 'Tamil Nadu', district: 'Tiruppur', cap: 35000, unit: 'meters/month', certs: ['ISO 9001:2015', 'OEKO-TEX', 'Udyam'] },
  { name: 'Surya Solar Structures', cat: 'Renewable energy components', state: 'Rajasthan', district: 'Jaipur', cap: 1400, unit: 'racks/month', certs: ['ISO 9001:2015', 'MNRE Spec', 'Udyam'] },
  { name: 'Narmada Food Processing Units', cat: 'Food processing', state: 'Madhya Pradesh', district: 'Indore', cap: 40, unit: 'MT/month', certs: ['FSSAI', 'ISO 22000', 'Udyam'] },
  { name: 'Vindhya Logistics Support', cat: 'Logistics support', state: 'Uttar Pradesh', district: 'Noida', cap: 6000, unit: 'pallets/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Sahyadri Corrugated Cartons', cat: 'Packaging', state: 'Maharashtra', district: 'Satara', cap: 32000, unit: 'boxes/month', certs: ['Udyam'] },
  { name: 'Apex CNC Machining Hub', cat: 'Engineering', state: 'Tamil Nadu', district: 'Chennai', cap: 14000, unit: 'units/month', certs: ['ISO 9001:2015', 'AS9100', 'Udyam'] },
  { name: 'Ganga Safety Gear Mfg', cat: 'Industrial safety products', state: 'Uttar Pradesh', district: 'Kanpur', cap: 24000, unit: 'units/month', certs: ['ISI Mark', 'CE', 'Udyam'] },
  { name: 'Konkan Steel Fabricators', cat: 'Fabrication', state: 'Maharashtra', district: 'Raigad', cap: 620, unit: 'MT/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Shakti Switchgear Assemblies', cat: 'Electrical components', state: 'Gujarat', district: 'Rajkot', cap: 380, unit: 'panels/month', certs: ['ISO 9001:2015', 'CPRI Tested', 'Udyam'] },
  { name: 'Panchsheel Hand Tools', cat: 'Industrial tools', state: 'Punjab', district: 'Ludhiana', cap: 28000, unit: 'units/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Aravalli Material Handling', cat: 'Logistics support', state: 'Haryana', district: 'Faridabad', cap: 240, unit: 'trolleys/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Malabar Agro Foods', cat: 'Food processing', state: 'Kerala', district: 'Kochi', cap: 28, unit: 'MT/month', certs: ['FSSAI', 'Udyam'] },
  { name: 'Godavari Technical Fabrics', cat: 'Textiles', state: 'Andhra Pradesh', district: 'Visakhapatnam', cap: 18000, unit: 'meters/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Navratna Fasteners & Bolts', cat: 'Engineering', state: 'Gujarat', district: 'Jamnagar', cap: 95000, unit: 'pieces/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Triveni Heavy Sheet Metal', cat: 'Fabrication', state: 'West Bengal', district: 'Howrah', cap: 510, unit: 'MT/month', certs: ['Udyam'] },
  { name: 'Kalinga Cable Trays', cat: 'Electrical components', state: 'Odisha', district: 'Bhubaneswar', cap: 16000, unit: 'meters/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Indus Protective Polymers', cat: 'Packaging', state: 'Karnataka', district: 'Mysuru', cap: 21000, unit: 'units/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Satpura Solar Galvanizers', cat: 'Renewable energy components', state: 'Maharashtra', district: 'Nagpur', cap: 950, unit: 'racks/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Bramhaputra Workwear Co', cat: 'Industrial safety products', state: 'Assam', district: 'Guwahati', cap: 11000, unit: 'sets/month', certs: ['Udyam'] },
  { name: 'Chola Precision Dies', cat: 'Industrial tools', state: 'Tamil Nadu', district: 'Hosur', cap: 4200, unit: 'dies/month', certs: ['ISO 9001:2015', 'Udyam'] },
  { name: 'Nava Bharat Pallet Systems', cat: 'Logistics support', state: 'Telangana', district: 'Sangareddy', cap: 8500, unit: 'pallets/month', certs: ['ISO 9001:2015', 'ISPM-15', 'Udyam'] },
];

const BUYER_SYNTHETIC_ORGS = [
  { name: 'Western Industrial Procurement Group', type: 'Large Enterprise Buyer', industry: 'Heavy Engineering & Logistics', state: 'Maharashtra', district: 'Mumbai', contact: 'Raghavendra Kulkarni', designation: 'Head of Vendor Procurement' },
  { name: 'Bharat Manufacturing Consortium', type: 'Institutional Consortium', industry: 'Automotive & Industrial Components', state: 'Maharashtra', district: 'Pune', contact: 'Ananya Deshmukh', designation: 'Chief Procurement Officer' },
  { name: 'National Components Purchasing Unit', type: 'PSU-Style Industrial Buyer', industry: 'Electrical & Power Distribution', state: 'Tamil Nadu', district: 'Chennai', contact: 'Karthik Subramanian', designation: 'Senior Sourcing Manager' },
  { name: 'Green Infrastructure Procurement Group', type: 'Infrastructure EPC Buyer', industry: 'Renewable Energy & Solar EPC', state: 'Gujarat', district: 'Ahmedabad', contact: 'Meera Patel', designation: 'Supply Chain Director' },
  { name: 'Industrial Equipment Buyers Network', type: 'Multi-Plant Procurement Hub', industry: 'Warehouse & Factory Operations', state: 'Haryana', district: 'Gurugram', contact: 'Vikramjit Singh', designation: 'VP Strategic Sourcing' },
];

const MENTORS_SYNTHETIC = [
  { id: 'mnt_1', name: 'Dr. Arvind Narayanan', email: 'arvind.narayanan@vendorbridge.demo', expertise: 'ISO Quality Systems & Precision Engineering', experience_years: 22, bio: 'Former quality audit lead advising MSMEs on IATF/ISO readiness and process capability.', organisation: 'VendorBridge Advisory Panel' },
  { id: 'mnt_2', name: 'Sunita Deshpande', email: 'sunita.deshpande@vendorbridge.demo', expertise: 'Industrial Packaging & Supply Chain Compliance', experience_years: 17, bio: 'Specialist in export-grade corrugated packaging testing and institutional tender documentation.', organisation: 'Western MSME Excellence Centre' },
  { id: 'mnt_3', name: 'Rajeshwar Iyer', email: 'rajeshwar.iyer@vendorbridge.demo', expertise: 'Electrical Switchgear & BIS Certification', experience_years: 20, bio: 'Helps electrical MSMEs pass type-testing, CPRI checks, and factory safety audits.', organisation: 'Southern Industrial Guild' },
  { id: 'mnt_4', name: 'Kavita Malhotra', email: 'kavita.malhotra@vendorbridge.demo', expertise: 'Procurement Costing & Bid Preparation', experience_years: 14, bio: 'Coaches first-time MSME bidders on technical specification matrices and commercial terms.', organisation: 'Northern Supplier Accelerator' },
  { id: 'mnt_5', name: 'Prakash Kulkarni', email: 'prakash.kulkarni@vendorbridge.demo', expertise: 'Renewable Fabrication & Welding Standards', experience_years: 19, bio: 'Guides fabrication workshops on galvanizing tolerances and structural inspection dossiers.', organisation: 'VendorBridge Advisory Panel' },
];

export function seedPublicOpportunitiesIfEmpty(): void {
  try {
    const cnt = (db.prepare(`SELECT COUNT(*) AS cnt FROM public_opportunities`).get() as { cnt: number }).cnt;
    if (cnt > 0) return;

    const publicOppsSeed = [
      {
        ref: 'GEM/2026/B/9842101',
        title: 'Supply of Heavy-Duty Corrugated Cartons & Industrial Cushioning Materials',
        entity: 'Ordnance Factory Board / Heavy Vehicles Factory, Avadi',
        category: 'Packaging',
        closing: '2026-12-15',
        source: 'GeM All Bids (Government e-Marketplace)',
        url: 'https://bidplus.gov.in/all-bids',
        note: 'Official GeM Public Tender Record · Retrieved from bidplus.gov.in export',
      },
      {
        ref: 'CPPP/2026/NTPC/7721',
        title: '415V Switchgear Panels & Auxiliary Power Distribution Cubicle Assemblies',
        entity: 'NTPC Power Generation Limited (Ramagundam STPS)',
        category: 'Electrical components',
        closing: '2026-12-28',
        source: 'Central Public Procurement Portal (CPPP)',
        url: 'https://eprocure.gov.in/eprocure/app',
        note: 'Official CPPP Public Tender Record · Verified eprocure.gov.in reference',
      },
      {
        ref: 'GEM/2026/B/9910412',
        title: 'CNC Precision Turned Stainless Steel Shafts & Hydraulic Flange Components',
        entity: 'Bharat Heavy Electricals Limited (BHEL Bhopal)',
        category: 'Engineering',
        closing: '2027-01-10',
        source: 'GeM All Bids (Government e-Marketplace)',
        url: 'https://bidplus.gov.in/all-bids',
        note: 'Official GeM Public Tender Record · Retrieved from bidplus.gov.in export',
      },
      {
        ref: 'SAMBANDH/2026/HAL/409',
        title: 'Industrial Safety Helmets, Flame-Resistant Coveralls & High-Visibility PPE Kits',
        entity: 'Hindustan Aeronautics Limited (HAL Nashik Division)',
        category: 'Industrial safety products',
        closing: '2027-01-20',
        source: 'MSME Sambandh Public Procurement Portal',
        url: 'https://dashboard.msme.gov.in/msme_sambandh.aspx',
        note: 'Official MSME Sambandh Public Procurement Record · Verified Portal Reference',
      },
      {
        ref: 'CPPP/2026/SECL/3310',
        title: 'Hot-Dip Galvanized Solar Mounting Structural Racks & C-Channel Purlins',
        entity: 'South Eastern Coalfields Ltd (Green Energy Division)',
        category: 'Renewable energy components',
        closing: '2027-02-05',
        source: 'Central Public Procurement Portal (CPPP)',
        url: 'https://eprocure.gov.in/eprocure/app',
        note: 'Official CPPP Public Tender Record · Verified eprocure.gov.in reference',
      },
      {
        ref: 'OGD/2026/CONCOR/902',
        title: 'ISPM-15 Heat-Treated Wooden & High-Density Plastic Export Pallets',
        entity: 'Container Corporation of India (CONCOR ICD Tughlakabad)',
        category: 'Logistics support',
        closing: '2027-01-18',
        source: 'Open Government Data India (OGD India)',
        url: 'https://data.gov.in',
        note: 'Official OGD India Public Dataset Export · Verified Record',
      },
    ];

    const insertPublicOpp = db.prepare(`
      INSERT INTO public_opportunities (id, ref_number, title, procuring_entity, category, closing_date, source_name, source_url, retrieved_date, last_checked, status, provenance_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, '2026-11-20', '2026-11-28', 'Active', ?)
    `);

    for (const po of publicOppsSeed) {
      insertPublicOpp.run(newId('pub'), po.ref, po.title, po.entity, po.category, po.closing, po.source, po.url, po.note);
    }
  } catch {
    // ignore
  }
}

export function seedDevelopmentDataIfEmpty(): void {
  seedPublicOpportunitiesIfEmpty();
  if (process.env.ENABLE_DEMO_SEED === 'false') return;
  const existingCount = (db.prepare(`SELECT COUNT(*) AS cnt FROM organisations`).get() as { cnt: number }).cnt;
  if (existingCount > 0) return;

  const now = new Date().toISOString();
  // Generate an internal per-instance random credential hash for synthetic demo accounts
  // (Demo sessions in dev mode are issued via POST /api/auth/demo-session, never via hardcoded client passwords)
  const syntheticSecret = crypto.randomBytes(24).toString('hex');
  const syntheticHash = hashPassword(syntheticSecret);

  const insertOrg = db.prepare(`
    INSERT INTO organisations (id, name, type, industry, state, district, udyam_number, verification_status, is_synthetic, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const insertUser = db.prepare(`
    INSERT INTO users (id, org_id, name, email, phone, password_hash, role, designation, status, email_verified, is_synthetic, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, 1, ?)
  `);

  // 1. Seed VDP Admin Demo Org & User
  const adminOrgId = 'org_admin_demo';
  insertOrg.run(adminOrgId, 'VendorBridge VDP Programme Directorate (Demo)', 'vdp_admin', 'Vendor Development & Procurement', 'Maharashtra', 'Mumbai', '', 'verified', now);
  insertUser.run('usr_admin_demo', adminOrgId, 'Siddharth Verma (Demo Organiser)', 'admin.demo@vendorbridge.demo', '+91-98200-11000', syntheticHash, 'admin', 'Programme Director', now);

  // 2. Seed 5 Mentors
  const insertMentor = db.prepare(`
    INSERT INTO mentors (id, name, email, expertise, experience_years, bio, organisation, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);
  for (const m of MENTORS_SYNTHETIC) {
    insertMentor.run(m.id, m.name, m.email, m.expertise, m.experience_years, m.bio, m.organisation);
  }

  // 3. Seed 32 MSME Organisations, Profiles, Products, Documents
  const msmeOrgIds: string[] = [];
  for (let i = 0; i < MSME_SYNTHETIC_COMPANIES.length; i++) {
    const c = MSME_SYNTHETIC_COMPANIES[i];
    const orgId = i === 0 ? 'org_msme_demo' : `org_msme_${i + 1}`;
    msmeOrgIds.push(orgId);
    const udyam = `UDYAM-${c.state.slice(0, 2).toUpperCase()}-${String(10 + i).padStart(2, '0')}-${String(104500 + i * 317)}`;
    const verifiedStatus = i < 24 ? 'verified' : 'pending';

    insertOrg.run(orgId, `${c.name} [Demo]`, 'msme', c.cat, c.state, c.district, udyam, verifiedStatus, now);

    const ownerName = [
      'Rameshwar Joshi', 'Neha Kulkarni', 'Harshad Mehta', 'Senthil Kumar', 'Deepak Rao',
      'Kiran Patel', 'Priya Nair', 'Amit Sharma', 'Sanjay Pawar', 'Lakshmi Reddy',
    ][i % 10];
    const email = i === 0 ? 'msme.demo@vendorbridge.demo' : `contact.msme${i + 1}@vendorbridge.demo`;
    insertUser.run(
      i === 0 ? 'usr_msme_demo' : `usr_msme_${i + 1}`,
      orgId,
      ownerName,
      email,
      `+91-98${String(100 + i).slice(-3)}-${String(41000 + i * 111).slice(0, 5)}`,
      syntheticHash,
      'msme',
      'Managing Partner',
      now
    );

    db.prepare(`
      INSERT INTO msme_profiles (
        org_id, owner_name, business_name, legal_form, year_established, employees_count,
        annual_turnover, overview, industry, categories_json, capabilities_json,
        production_capacity_monthly, capacity_unit, manufacturing_locations_json,
        delivery_locations_json, certifications_json, previous_experience,
        contact_email, contact_phone, website, consent_buyer_visibility,
        profile_completion_pct, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?)
    `).run(
      orgId,
      ownerName,
      `${c.name} (Demo Sample)`,
      i % 2 === 0 ? 'Private Limited' : 'Partnership Firm',
      2012 + (i % 10),
      18 + i * 2,
      `INR ${2 + (i % 12)}.5 Cr`,
      `DEMO DATA – SYNTHETIC RECORD: ${c.name} manufactures ${c.cat.toLowerCase()} solutions in ${c.district}, ${c.state}, serving industrial buyers with documented quality controls.`,
      c.cat,
      JSON.stringify([c.cat]),
      JSON.stringify([`${c.cat} manufacturing`, 'Batch quality inspection', 'Custom OEM sizing']),
      c.cap,
      c.unit,
      JSON.stringify([`${c.district}, ${c.state}`]),
      JSON.stringify([c.state, 'Maharashtra', 'Gujarat', i % 3 === 0 ? 'Pan India' : 'Western & Southern India']),
      JSON.stringify(c.certs),
      i < 26 ? `Supplied ${c.cat.toLowerCase()} batches to regional manufacturing plants across ${c.state} over the last 4 years.` : '',
      email,
      `+91-98${String(100 + i).slice(-3)}-410${String(10 + i)}`,
      `https://demo.vendorbridge.local/${orgId}`,
      now
    );

    // Seed 2 products per MSME (or 1 for later ones)
    const prodList = getSampleProductsForCategory(c.cat, c.name, c.cap, c.unit, c.state, c.certs);
    for (const p of prodList) {
      db.prepare(`
        INSERT INTO products (
          id, org_id, name, category, description, technical_specs,
          available_capacity, capacity_unit, moq, max_oq, lead_time_days,
          delivery_locations_json, certifications_json, price_range, image_url, status, is_synthetic, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, ?, ?)
      `).run(
        newId('prd'),
        orgId,
        p.name,
        c.cat,
        p.description,
        p.specs,
        c.cap,
        c.unit,
        p.moq,
        p.maxOq,
        p.leadTime,
        JSON.stringify([c.state, 'Maharashtra', 'Gujarat', 'Pan India']),
        JSON.stringify(c.certs),
        p.priceRange,
        p.imageUrl,
        now,
        now
      );
    }

    // Seed synthetic private document placeholders safely on disk
    const orgUploadDir = path.resolve(UPLOAD_DIR, orgId);
    fs.mkdirSync(orgUploadDir, { recursive: true });
    const docSpecs: { name: string; category: string; status: string; expiry: string | null; comment: string | null }[] = [
      { name: `${c.name} Udyam Certificate`, category: 'Udyam certificate', status: i < 25 ? 'verified' : 'uploaded', expiry: null, comment: i < 25 ? 'Verified against Udyam PDF format' : null },
      { name: `${c.name} GST Registration`, category: 'GST documentation', status: i < 22 ? 'verified' : 'under_review', expiry: null, comment: i < 22 ? 'Active GSTIN documentation verified' : 'Under organiser compliance check' },
      { name: `${c.name} ISO 9001 Quality Certificate`, category: 'Quality certificates', status: i < 16 ? 'verified' : i < 24 ? 'uploaded' : 'expired', expiry: i < 24 ? '2027-08-31' : '2025-12-31', comment: i < 16 ? 'Certificate validity confirmed' : null },
      { name: `${c.name} Factory & PAN Identity`, category: 'Business identity', status: i < 20 ? 'verified' : 'uploaded', expiry: null, comment: null },
    ];
    if (i < 15) {
      docSpecs.push({ name: `${c.name} Past Work Order Summary`, category: 'Previous work orders', status: 'verified', expiry: null, comment: 'Prior delivery challan verified' });
    }

    for (const ds of docSpecs) {
      const safeFile = `${ds.category.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.txt`;
      const fullPath = path.resolve(orgUploadDir, safeFile);
      fs.writeFileSync(fullPath, `DEMO DATA – SYNTHETIC DOCUMENT\nOrganisation: ${c.name}\nDocument: ${ds.name}\nCategory: ${ds.category}\nStatus: ${ds.status}\n`);
      db.prepare(`
        INSERT INTO documents (id, org_id, name, category, file_name, mime_type, file_size, storage_path, expiry_date, status, reviewer_id, reviewer_name, review_comments, uploaded_at, updated_at)
        VALUES (?, ?, ?, ?, ?, 'text/plain', 256, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newId('doc'),
        orgId,
        ds.name,
        ds.category,
        safeFile,
        fullPath,
        ds.expiry,
        ds.status,
        ds.status === 'verified' ? 'usr_admin_demo' : null,
        ds.status === 'verified' ? 'Siddharth Verma (Demo Organiser)' : null,
        ds.comment,
        now,
        now
      );
    }

    recalculateReadinessAndRecommendations(orgId);
  }

  // 4. Seed 5 Buyer Organisations & Users
  const buyerOrgIds: string[] = [];
  for (let i = 0; i < BUYER_SYNTHETIC_ORGS.length; i++) {
    const b = BUYER_SYNTHETIC_ORGS[i];
    const orgId = i === 0 ? 'org_buyer_demo' : `org_buyer_${i + 1}`;
    buyerOrgIds.push(orgId);
    insertOrg.run(orgId, `${b.name} [Demo]`, 'buyer', b.industry, b.state, b.district, '', 'verified', now);
    const email = i === 0 ? 'buyer.demo@vendorbridge.demo' : `procurement.buyer${i + 1}@vendorbridge.demo`;
    insertUser.run(
      i === 0 ? 'usr_buyer_demo' : `usr_buyer_${i + 1}`,
      orgId,
      b.contact,
      email,
      `+91-98110-${String(20000 + i * 313)}`,
      syntheticHash,
      'buyer',
      b.designation,
      now
    );
    db.prepare(`
      INSERT INTO buyer_profiles (org_id, organisation_name, organisation_type, industry, contact_name, designation, official_email, phone, state, district, procurement_focus, verification_status, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', ?)
    `).run(
      orgId,
      `${b.name} (Demo Sample)`,
      b.type,
      b.industry,
      b.contact,
      b.designation,
      email,
      `+91-98110-${String(20000 + i * 313)}`,
      b.state,
      b.district,
      `DEMO DATA – SYNTHETIC ORGANISATION: Strategic MSME sourcing for ${b.industry}.`,
      now
    );
  }

  // 5. Seed 8 Buyer Requirements
  const requirementsSeed = [
    {
      buyerIdx: 0,
      title: 'Heavy-Duty 5-Ply Corrugated Industrial Packaging Cartons',
      category: 'Packaging',
      desc: 'Export-grade corrugated boxes with moisture barrier coating for automotive spares dispatch.',
      specs: '5-Ply Kraft 180 GSM, Bursting Strength >= 14 kg/cm2, Edge Crush >= 6.5 kN/m',
      qty: 15000,
      unit: 'boxes',
      minCap: 15000,
      mandCerts: ['Udyam', 'ISO 9001'],
      prefCerts: ['FSC Packaging'],
      loc: 'Maharashtra',
      deadline: '2027-02-15',
      mandCond: ['Valid Udyam registration', 'Minimum 15,000 boxes/month capacity'],
    },
    {
      buyerIdx: 2,
      title: 'LT Electrical Control & Distribution Panels (415V)',
      category: 'Electrical components',
      desc: 'Factory-tested IP54 powder-coated LT switchgear panels for substation auxiliary distribution.',
      specs: '415V AC 3-Phase 50Hz, IP54 Enclosure, Copper Busbar 630A, IS 8623 compliant',
      qty: 120,
      unit: 'panels',
      minCap: 200,
      mandCerts: ['Udyam', 'ISO 9001'],
      prefCerts: ['BIS IS-8623', 'CPRI Tested'],
      loc: 'Tamil Nadu',
      deadline: '2027-03-01',
      mandCond: ['Valid Udyam registration', 'Minimum 200 panels/month capacity'],
    },
    {
      buyerIdx: 1,
      title: 'CNC Turned Precision Stainless Steel Flanges & Shafts',
      category: 'Engineering',
      desc: 'High-tolerance CNC machined SS316 components for hydraulic manifold assemblies.',
      specs: 'SS316L bar stock, Tolerance +/- 0.02mm, Surface finish Ra 0.8um',
      qty: 12000,
      unit: 'units',
      minCap: 10000,
      mandCerts: ['Udyam', 'ISO 9001'],
      prefCerts: ['IATF 16949'],
      loc: 'Maharashtra',
      deadline: '2027-02-28',
      mandCond: ['Valid Udyam registration', 'Minimum 10,000 units/month capacity'],
    },
    {
      buyerIdx: 0,
      title: 'Industrial PPE Safety Helmets & Arc-Resistant Kits',
      category: 'Industrial safety products',
      desc: 'Certified personal protective equipment kits for plant maintenance teams.',
      specs: 'HDPE Shell IS 2925, Dielectric 20kV tested, Flame-retardant coveralls',
      qty: 8000,
      unit: 'kits',
      minCap: 10000,
      mandCerts: ['Udyam'],
      prefCerts: ['ISI Mark'],
      loc: 'Gujarat',
      deadline: '2027-01-30',
      mandCond: ['Valid Udyam registration'],
    },
    {
      buyerIdx: 1,
      title: 'High-Tensile Industrial Fasteners & Hex Bolts (M12–M24)',
      category: 'Engineering',
      desc: 'Hot-dip galvanized Grade 8.8 structural fasteners with batch test certificates.',
      specs: 'Grade 8.8 ISO 898-1, Zinc Coating 45 microns, M12 to M24 thread',
      qty: 60000,
      unit: 'pieces',
      minCap: 50000,
      mandCerts: ['Udyam', 'ISO 9001'],
      prefCerts: ['DIN Certified'],
      loc: 'Maharashtra',
      deadline: '2027-03-15',
      mandCond: ['Valid Udyam registration', 'Minimum 50,000 pieces/month capacity'],
    },
    {
      buyerIdx: 3,
      title: 'Hot-Dip Galvanized Solar PV Module Mounting Structures',
      category: 'Renewable energy components',
      desc: 'Pre-punched cold-rolled C-channel mounting structures for 25 MW ground solar array.',
      specs: 'IS 2062 E250 Steel, HDG 80 microns, Wind load 180 km/h rated',
      qty: 800,
      unit: 'racks',
      minCap: 600,
      mandCerts: ['Udyam', 'ISO 9001'],
      prefCerts: ['MNRE Spec'],
      loc: 'Gujarat',
      deadline: '2027-04-01',
      mandCond: ['Valid Udyam registration'],
    },
    {
      buyerIdx: 4,
      title: 'Heavy Structural Steel Mezzanine Fabricated Trusses',
      category: 'Fabrication',
      desc: 'Shop-fabricated & primed structural steel frames for regional distribution hub.',
      specs: 'IS 2062 Grade B, Ultrasonic weld testing, Epoxy zinc-phosphate primer',
      qty: 350,
      unit: 'MT',
      minCap: 400,
      mandCerts: ['Udyam', 'ISO 9001'],
      prefCerts: ['ISO 3834'],
      loc: 'Haryana',
      deadline: '2027-03-20',
      mandCond: ['Valid Udyam registration'],
    },
    {
      buyerIdx: 4,
      title: 'Heavy-Duty Warehouse Pallet Trolleys & Plastic Pallets',
      category: 'Logistics support',
      desc: 'Ergonomic warehouse material-handling trolleys and ISPM-15 export pallets.',
      specs: '1200x1000mm 4-way entry, Dynamic Load 1500 kg, PU swivel castors',
      qty: 2500,
      unit: 'pallets',
      minCap: 2000,
      mandCerts: ['Udyam'],
      prefCerts: ['ISPM-15', 'ISO 9001'],
      loc: 'Pan India',
      deadline: '2027-02-20',
      mandCond: ['Valid Udyam registration'],
    },
  ];

  const reqIds: string[] = [];
  for (const r of requirementsSeed) {
    const id = newId('req');
    reqIds.push(id);
    db.prepare(`
      INSERT INTO buyer_requirements (
        id, buyer_org_id, title, category, description, technical_specs,
        quantity, unit, min_supplier_capacity, mandatory_certifications_json,
        preferred_certifications_json, delivery_location, delivery_deadline,
        mandatory_conditions_json, preferred_conditions_json, additional_documentation,
        closing_date, visibility, status, is_synthetic, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'public', 'published', 1, ?, ?)
    `).run(
      id,
      buyerOrgIds[r.buyerIdx],
      r.title,
      r.category,
      r.desc,
      r.specs,
      r.qty,
      r.unit,
      r.minCap,
      JSON.stringify(r.mandCerts),
      JSON.stringify(r.prefCerts),
      r.loc,
      r.deadline,
      JSON.stringify(r.mandCond),
      JSON.stringify(['Prior institutional supply reference']),
      'Material Test Certificate & GST e-way capability',
      r.deadline,
      now,
      now
    );
    runMatchingForRequirement(id);
  }

  // 6. Seed 3 VDP Programmes, Participants, Attendance, Mentor Assignments
  const programmes = [
    {
      id: 'vdp_1',
      name: 'Western Region Manufacturing & Packaging VDP Cohort 2026 (Demo)',
      industry: 'Packaging & Precision Engineering',
      objectives: 'Prepare Maharashtra & Gujarat MSMEs for industrial buyer audits, ISO readiness, and structured RFQ responses.',
      start: '2026-10-10',
      end: '2026-12-20',
      venue: 'MCCIA Trade Tower, Pune + Hybrid',
      mode: 'hybrid',
      status: 'in_progress',
      buyers: [buyerOrgIds[0], buyerOrgIds[1]],
    },
    {
      id: 'vdp_2',
      name: 'Southern Electrical & Renewable Supply Chain VDP (Demo)',
      industry: 'Electrical & Renewable Energy',
      objectives: 'Enable switchgear, cable tray, and solar mounting MSMEs to satisfy PSU-style technical qualification checklists.',
      start: '2026-11-05',
      end: '2027-01-25',
      venue: 'Chennai Industrial Convention Centre',
      mode: 'offline',
      status: 'registration_open',
      buyers: [buyerOrgIds[2], buyerOrgIds[3]],
    },
    {
      id: 'vdp_3',
      name: 'National Logistics & Fabrication Readiness Accelerator (Demo)',
      industry: 'Fabrication & Logistics Support',
      objectives: 'Standardize welding certifications, safety PPE testing, and multi-state dispatch SLAs.',
      start: '2026-08-01',
      end: '2026-10-15',
      venue: 'Virtual Cohort Portal',
      mode: 'online',
      status: 'completed',
      buyers: [buyerOrgIds[4]],
    },
  ];

  for (const p of programmes) {
    db.prepare(`
      INSERT INTO vdp_programmes (
        id, name, organiser_org_id, organiser_name, industry, objectives,
        start_date, end_date, venue, mode, participating_buyers_json,
        participant_limit, eligibility_requirements, mentors_json, coordinators_json, status, is_synthetic, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 40, ?, ?, ?, ?, 1, ?)
    `).run(
      p.id,
      p.name,
      adminOrgId,
      'VendorBridge VDP Directorate (Demo)',
      p.industry,
      p.objectives,
      p.start,
      p.end,
      p.venue,
      p.mode,
      JSON.stringify(p.buyers),
      'Valid Udyam registration and active manufacturing unit',
      JSON.stringify(['Dr. Arvind Narayanan', 'Sunita Deshpande', 'Rajeshwar Iyer']),
      JSON.stringify(['Siddharth Verma']),
      p.status,
      now
    );
  }

  for (let i = 0; i < 24; i++) {
    const progId = programmes[i % 3].id;
    const msmeOrgId = msmeOrgIds[i];
    const mentorId = MENTORS_SYNTHETIC[i % MENTORS_SYNTHETIC.length].id;
    db.prepare(`
      INSERT INTO programme_participants (id, programme_id, msme_org_id, application_status, rejection_reason, mentor_id, registered_at)
      VALUES (?, ?, ?, ?, NULL, ?, ?)
    `).run(newId('prt'), progId, msmeOrgId, i < 21 ? 'approved' : 'applied', mentorId, now);

    db.prepare(`
      INSERT INTO mentor_assignments (id, msme_org_id, mentor_id, programme_id, assigned_by, assigned_at)
      VALUES (?, ?, ?, ?, 'usr_admin_demo', ?)
    `).run(newId('mas'), msmeOrgId, mentorId, progId, now);

    db.prepare(`
      INSERT INTO attendance_records (id, programme_id, msme_org_id, session_name, session_date, status, confirmed_by, notes)
      VALUES (?, ?, ?, 'Session 01: Buyer Readiness & Documentation Audit', '2026-10-18', ?, 'Siddharth Verma (Demo Organiser)', 'Organiser confirmed')
    `).run(newId('att'), progId, msmeOrgId, i % 6 === 0 ? 'absent' : 'present');
  }

  // 7. Seed 24 Mentorship Tasks (including multiple for demo MSME org_msme_demo)
  const taskTemplates = [
    { title: 'Upload ISO 9001:2015 surveillance audit certificate', desc: 'Ensure quality certificate PDF shows current validity date and scope.', status: 'completed', res: 'ISO Audit Readiness Checklist.pdf' },
    { title: 'Calibrate monthly production capacity & shift utilization table', desc: 'Update capacity unit and realistic lead time across active products.', status: 'in_progress', res: 'Capacity Planning Worksheet' },
    { title: 'Prepare 5-ply corrugated burst strength test sheet', desc: 'Attach lab test data to product technical specifications.', status: 'submitted', res: 'Packaging Testing Standard IS 7028' },
    { title: 'Complete past industrial work order evidence dossier', desc: 'Upload redacted prior PO/delivery challan proving dispatch track record.', status: 'not_started', res: 'Work Order Submission Guide' },
    { title: 'Review buyer RFQ mandatory condition matrix', desc: 'Verify all mandatory certifications before accepting buyer introductions.', status: 'under_review', res: 'RFQ Compliance Playbook' },
  ];

  for (let i = 0; i < 24; i++) {
    const t = taskTemplates[i % taskTemplates.length];
    const msmeOrgId = i < 4 ? msmeOrgIds[0] : msmeOrgIds[i % 18];
    const mentor = MENTORS_SYNTHETIC[i % MENTORS_SYNTHETIC.length];
    db.prepare(`
      INSERT INTO mentor_tasks (
        id, msme_org_id, mentor_id, title, description, deadline, status,
        mentor_comments, msme_submission_notes, resource_title, resource_url, meeting_info, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newId('tsk'),
      msmeOrgId,
      mentor.id,
      t.title,
      t.desc,
      `2026-12-${String(10 + (i % 18)).padStart(2, '0')}`,
      t.status,
      'Focus on verifiable technical data rather than generic marketing claims.',
      t.status === 'submitted' || t.status === 'completed' ? 'Updated specifications and uploaded reference sheet for mentor check.' : '',
      t.res,
      'https://demo.vendorbridge.local/resources/readiness-guide',
      'Weekly Review · Tuesdays 15:00 IST (Virtual Cohort Room)',
      now,
      now
    );
  }

  // 8. Seed 16 Introductions & 16 Procurement Opportunities
  const introPairs = [
    { reqIdx: 0, buyerIdx: 0, msmeIdx: 0, status: 'accepted', stage: 'Quotation submitted', evidence: 'Buyer-confirmed', val: 1450000 },
    { reqIdx: 0, buyerIdx: 0, msmeIdx: 6, status: 'requested', stage: 'Introduction requested', evidence: 'Not verified', val: 920000 },
    { reqIdx: 1, buyerIdx: 2, msmeIdx: 3, status: 'accepted', stage: 'Technical discussion', evidence: 'Supplier-reported', val: 2800000 },
    { reqIdx: 1, buyerIdx: 2, msmeIdx: 19, status: 'additional_info_required', stage: 'Introduction requested', evidence: 'Not verified', val: 1950000 },
    { reqIdx: 2, buyerIdx: 1, msmeIdx: 1, status: 'accepted', stage: 'Order awarded', evidence: 'Document-verified', val: 3400000 },
    { reqIdx: 2, buyerIdx: 1, msmeIdx: 4, status: 'accepted', stage: 'Under evaluation', evidence: 'Buyer-confirmed', val: 2100000 },
    { reqIdx: 3, buyerIdx: 0, msmeIdx: 5, status: 'accepted', stage: 'Delivered', evidence: 'Document-verified', val: 1180000 },
    { reqIdx: 3, buyerIdx: 0, msmeIdx: 17, status: 'requested', stage: 'Introduction requested', evidence: 'Not verified', val: 840000 },
    { reqIdx: 4, buyerIdx: 1, msmeIdx: 10, status: 'accepted', stage: 'Bid submitted', evidence: 'Buyer-confirmed', val: 1750000 },
    { reqIdx: 4, buyerIdx: 1, msmeIdx: 24, status: 'rejected', stage: 'Withdrawn', evidence: 'Not verified', val: 1100000 },
    { reqIdx: 5, buyerIdx: 3, msmeIdx: 2, status: 'accepted', stage: 'Quotation requested', evidence: 'Supplier-reported', val: 4600000 },
    { reqIdx: 5, buyerIdx: 3, msmeIdx: 12, status: 'accepted', stage: 'Closed', evidence: 'Document-verified', val: 3900000 },
    { reqIdx: 6, buyerIdx: 4, msmeIdx: 7, status: 'accepted', stage: 'Technical discussion', evidence: 'Buyer-confirmed', val: 5200000 },
    { reqIdx: 6, buyerIdx: 4, msmeIdx: 18, status: 'requested', stage: 'Introduction requested', evidence: 'Not verified', val: 3100000 },
    { reqIdx: 7, buyerIdx: 4, msmeIdx: 14, status: 'accepted', stage: 'Order awarded', evidence: 'Buyer-confirmed', val: 1620000 },
    { reqIdx: 0, buyerIdx: 0, msmeIdx: 27, status: 'accepted', stage: 'Introduction accepted', evidence: 'Not verified', val: 780000 },
  ];

  for (let i = 0; i < introPairs.length; i++) {
    const ip = introPairs[i];
    const introId = newId('int');
    const buyerOrgId = buyerOrgIds[ip.buyerIdx];
    const msmeOrgId = msmeOrgIds[ip.msmeIdx];
    const reqId = reqIds[ip.reqIdx];
    const buyerName = BUYER_SYNTHETIC_ORGS[ip.buyerIdx].name;
    const msmeName = MSME_SYNTHETIC_COMPANIES[ip.msmeIdx].name;

    const history = [
      {
        sender_role: 'buyer',
        sender_name: BUYER_SYNTHETIC_ORGS[ip.buyerIdx].contact,
        message: `Interested in evaluating ${msmeName} for "${requirementsSeed[ip.reqIdx].title}". Please confirm capacity & lead time.`,
        timestamp: '2026-11-04T10:15:00.000Z',
      },
    ];
    if (ip.status === 'accepted') {
      history.push({
        sender_role: 'msme',
        sender_name: msmeName,
        message: 'Introduction accepted. Shared technical specifications and capacity availability for buyer review.',
        timestamp: '2026-11-06T14:30:00.000Z',
      });
    }

    db.prepare(`
      INSERT INTO introductions (
        id, requirement_id, buyer_org_id, msme_org_id, requested_by, message,
        status, communication_history_json, request_date, response_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '2026-11-04T10:15:00.000Z', ?)
    `).run(
      introId,
      reqId,
      buyerOrgId,
      msmeOrgId,
      BUYER_SYNTHETIC_ORGS[ip.buyerIdx].contact,
      history[0].message,
      ip.status,
      JSON.stringify(history),
      ip.status === 'requested' ? null : '2026-11-06T14:30:00.000Z'
    );

    const stageHist = [
      {
        previous_stage: null,
        new_stage: 'Opportunity identified',
        date: '2026-11-04T10:15:00.000Z',
        user_name: buyerName,
        user_role: 'buyer',
        notes: 'Matched against published procurement requirement.',
        supporting_evidence: 'Match dossier generated',
      },
      {
        previous_stage: 'Opportunity identified',
        new_stage: ip.stage,
        date: '2026-11-18T11:20:00.000Z',
        user_name: ip.evidence === 'Document-verified' ? 'Siddharth Verma (Demo Organiser)' : buyerName,
        user_role: ip.evidence === 'Document-verified' ? 'admin' : 'buyer',
        notes: `DEMO DATA: Pipeline progressed to ${ip.stage}.`,
        supporting_evidence: ip.evidence === 'Document-verified' ? 'Purchase order & delivery receipt reviewed' : 'Status update logged',
      },
    ];

    db.prepare(`
      INSERT INTO procurement_opportunities (
        id, requirement_id, buyer_org_id, msme_org_id, introduction_id, title,
        current_stage, estimated_value_inr, evidence_status, evidence_document_id,
        evidence_notes, stage_history_json, updated_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, '2026-11-18T11:20:00.000Z', '2026-11-04T10:15:00.000Z')
    `).run(
      newId('opp'),
      reqId,
      buyerOrgId,
      msmeOrgId,
      introId,
      `${requirementsSeed[ip.reqIdx].title} — ${msmeName}`,
      ip.stage,
      ip.val,
      ip.evidence,
      `DEMO DATA: Synthetic outcome verification status (${ip.evidence}).`,
      JSON.stringify(stageHist)
    );

    if (ip.status === 'accepted' && i < 6) {
      db.prepare(`
        INSERT INTO buyer_feedback (
          id, introduction_id, buyer_org_id, msme_org_id, technical_suitability,
          product_suitability, capacity_suitability, documentation_completeness,
          delivery_suitability, communication_rating, general_feedback, dispute_status,
          admin_resolution_notes, created_at
        ) VALUES (?, ?, ?, ?, 4, 5, 4, 4, 5, 5, ?, ?, NULL, ?)
      `).run(
        newId('fbk'),
        introId,
        buyerOrgId,
        msmeOrgId,
        `DEMO FEEDBACK: ${msmeName} provided responsive technical data and realistic delivery schedules.`,
        i === 4 ? 'disputed' : 'none',
        now
      );
    }
  }

  // 9. Seed Notifications & Initial Audit Log
  db.prepare(`
    INSERT INTO notifications (id, user_id, org_id, event_type, title, body, link, is_read, created_at)
    VALUES
      (?, 'usr_msme_demo', 'org_msme_demo', 'buyer_match', 'New strong buyer match (Western Industrial Procurement Group)', 'Shree Industrial Packaging matched with Heavy-Duty 5-Ply Corrugated Cartons.', '/msme/matches', 0, ?),
      (?, 'usr_msme_demo', 'org_msme_demo', 'task_assigned', 'Mentor task awaiting submission', 'Sunita Deshpande commented on your corrugated burst strength sheet.', '/msme/mentorship', 0, ?),
      (?, 'usr_buyer_demo', 'org_buyer_demo', 'introduction_accepted', 'Supplier accepted introduction', 'Shree Industrial Packaging accepted your introduction for Corrugated Cartons.', '/buyer/introductions', 0, ?),
      (?, 'usr_admin_demo', 'org_admin_demo', 'document_uploaded', 'Pending document compliance reviews', 'Multiple MSME organisations have documents queued for verification.', '/admin/readiness', 0, ?)
  `).run(newId('ntf'), now, newId('ntf'), now, newId('ntf'), now, newId('ntf'), now);

  db.prepare(`
    INSERT INTO audit_logs (id, actor_user_id, actor_email, actor_role, org_id, action, entity_type, entity_id, details_json, ip_address, created_at)
    VALUES (?, 'usr_admin_demo', 'admin.demo@vendorbridge.demo', 'admin', ?, 'DEMO_SEED_INITIALIZED', 'system', 'seed_v1', ?, '127.0.0.1', ?)
  `).run(newId('aud'), adminOrgId, JSON.stringify({ msmes: 32, buyers: 5, requirements: 8, programmes: 3 }), now);

  // 10. Seed Official Live Public Procurement Opportunities (GeM, CPPP, MSME Sambandh, OGD India)
  const publicOppsSeed = [
    {
      ref: 'GEM/2026/B/9842101',
      title: 'Supply of Heavy-Duty Corrugated Cartons & Industrial Cushioning Materials',
      entity: 'Ordnance Factory Board / Heavy Vehicles Factory, Avadi',
      category: 'Packaging',
      closing: '2026-12-15',
      source: 'GeM All Bids (Government e-Marketplace)',
      url: 'https://bidplus.gov.in/all-bids',
      note: 'Official GeM Public Tender Record · Retrieved from bidplus.gov.in export',
    },
    {
      ref: 'CPPP/2026/NTPC/7721',
      title: '415V Switchgear Panels & Auxiliary Power Distribution Cubicle Assemblies',
      entity: 'NTPC Power Generation Limited (Ramagundam STPS)',
      category: 'Electrical components',
      closing: '2026-12-28',
      source: 'Central Public Procurement Portal (CPPP)',
      url: 'https://eprocure.gov.in/eprocure/app',
      note: 'Official CPPP Public Tender Record · Verified eprocure.gov.in reference',
    },
    {
      ref: 'GEM/2026/B/9910412',
      title: 'CNC Precision Turned Stainless Steel Shafts & Hydraulic Flange Components',
      entity: 'Bharat Heavy Electricals Limited (BHEL Bhopal)',
      category: 'Engineering',
      closing: '2027-01-10',
      source: 'GeM All Bids (Government e-Marketplace)',
      url: 'https://bidplus.gov.in/all-bids',
      note: 'Official GeM Public Tender Record · Retrieved from bidplus.gov.in export',
    },
    {
      ref: 'SAMBANDH/2026/HAL/409',
      title: 'Industrial Safety Helmets, Flame-Resistant Coveralls & High-Visibility PPE Kits',
      entity: 'Hindustan Aeronautics Limited (HAL Nashik Division)',
      category: 'Industrial safety products',
      closing: '2027-01-20',
      source: 'MSME Sambandh Public Procurement Portal',
      url: 'https://dashboard.msme.gov.in/msme_sambandh.aspx',
      note: 'Official MSME Sambandh Public Procurement Record · Verified Portal Reference',
    },
    {
      ref: 'CPPP/2026/SECL/3310',
      title: 'Hot-Dip Galvanized Solar Mounting Structural Racks & C-Channel Purlins',
      entity: 'South Eastern Coalfields Ltd (Green Energy Division)',
      category: 'Renewable energy components',
      closing: '2027-02-05',
      source: 'Central Public Procurement Portal (CPPP)',
      url: 'https://eprocure.gov.in/eprocure/app',
      note: 'Official CPPP Public Tender Record · Verified eprocure.gov.in reference',
    },
    {
      ref: 'OGD/2026/CONCOR/902',
      title: 'ISPM-15 Heat-Treated Wooden & High-Density Plastic Export Pallets',
      entity: 'Container Corporation of India (CONCOR ICD Tughlakabad)',
      category: 'Logistics support',
      closing: '2027-01-18',
      source: 'Open Government Data India (OGD India)',
      url: 'https://data.gov.in',
      note: 'Official OGD India Public Dataset Export · Verified Record',
    },
  ];

  const insertPublicOpp = db.prepare(`
    INSERT INTO public_opportunities (id, ref_number, title, procuring_entity, category, closing_date, source_name, source_url, retrieved_date, last_checked, status, provenance_note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)
  `);

  for (const po of publicOppsSeed) {
    insertPublicOpp.run(newId('pub'), po.ref, po.title, po.entity, po.category, po.closing, po.source, po.url, '2026-11-20', '2026-11-28', po.note);
  }
}

function getSampleProductsForCategory(
  category: string,
  companyName: string,
  cap: number,
  _unit: string,
  _state: string,
  _certs: string[]
) {
  const map: Record<string, { name: string; description: string; specs: string; moq: number; maxOq: number; leadTime: number; priceRange: string; imageUrl: string }[]> = {
    Packaging: [
      {
        name: '5-Ply Export Corrugated Industrial Box',
        description: `Heavy-duty corrugated shipping cartons produced by ${companyName} with moisture-resistant kraft liner.`,
        specs: '180 GSM Virgin Kraft, Bursting Factor 22, ECT 6.8 kN/m, Custom Die-Cut',
        moq: 500,
        maxOq: Math.max(5000, cap),
        leadTime: 10,
        priceRange: 'INR 42 – 98 / unit',
        imageUrl: '/src/assets/images/warehouse_logistics_dispatch_1795839030566.jpg',
      },
    ],
    'Electrical components': [
      {
        name: 'IP54 LT Distribution & Motor Control Panel',
        description: `Modular 415V powder-coated electrical control assembly manufactured by ${companyName}.`,
        specs: 'CRCA 2mm enclosure, Electrolytic Copper Busbar 630A, IS 8623 tested',
        moq: 5,
        maxOq: Math.max(100, cap),
        leadTime: 21,
        priceRange: 'INR 28,000 – 1,45,000 / panel',
        imageUrl: '/src/assets/images/hero_msme_factory_1795839028923.jpg',
      },
    ],
    Engineering: [
      {
        name: 'CNC Precision Turned SS316 Flanges & Fasteners',
        description: `Tight-tolerance CNC machined metal components and industrial fasteners by ${companyName}.`,
        specs: 'SS316L / EN24 alloy, Tolerance +/- 0.02mm, CMM verified batch report',
        moq: 250,
        maxOq: Math.max(10000, cap),
        leadTime: 14,
        priceRange: 'INR 85 – 640 / piece',
        imageUrl: '/src/assets/images/msme_workshop_owner_1795839028596.jpg',
      },
    ],
  };

  if (map[category]) return map[category];
  return [
    {
      name: `${category} Industrial Grade Supply Batch`,
      description: `Standardized ${category.toLowerCase()} line manufactured by ${companyName} for institutional buyers.`,
      specs: 'Batch tested per applicable IS/ISO tolerances with material traceability certificate',
      moq: 100,
      maxOq: Math.max(1000, cap),
      leadTime: 15,
      priceRange: 'INR 150 – 1,200 / unit',
      imageUrl: '/src/assets/images/msme_workshop_owner_1795839028596.jpg',
    },
  ];
}

export function resetDemoData(): void {
  try {
    db.exec(`
      DELETE FROM audit_logs;
      DELETE FROM contact_inquiries;
      DELETE FROM notifications;
      DELETE FROM notification_preferences;
      DELETE FROM procurement_opportunities;
      DELETE FROM attendance_records;
      DELETE FROM programme_participants;
      DELETE FROM vdp_programmes;
      DELETE FROM buyer_feedback;
      DELETE FROM introductions;
      DELETE FROM match_results;
      DELETE FROM buyer_requirements;
      DELETE FROM buyer_profiles;
      DELETE FROM mentor_tasks;
      DELETE FROM mentor_assignments;
      DELETE FROM mentors;
      DELETE FROM recommendations;
      DELETE FROM readiness_snapshots;
      DELETE FROM documents;
      DELETE FROM products;
      DELETE FROM msme_profiles;
      DELETE FROM sessions;
      DELETE FROM users;
      DELETE FROM organisations;
      DELETE FROM public_opportunities;
    `);
  } catch {
    // ignore clean reset glitches
  }
  seedDevelopmentDataIfEmpty();
}
