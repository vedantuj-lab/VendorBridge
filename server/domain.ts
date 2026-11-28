import { db, newId } from './db.ts';
import type {
  MandatoryCheckResult,
  MatchClassification,
  ReadinessSnapshot,
} from '../src/types/vendorbridge.ts';

export function writeAuditLog(params: {
  actorUserId: string | null;
  actorEmail: string;
  actorRole: string;
  orgId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): void {
  db.prepare(`
    INSERT INTO audit_logs (id, actor_user_id, actor_email, actor_role, org_id, action, entity_type, entity_id, details_json, ip_address, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    newId('aud'),
    params.actorUserId,
    params.actorEmail,
    params.actorRole,
    params.orgId,
    params.action,
    params.entityType,
    params.entityId,
    JSON.stringify(params.details ?? {}),
    params.ipAddress ?? '',
    new Date().toISOString()
  );
}

export function createNotificationForOrg(params: {
  orgId: string;
  eventType: string;
  title: string;
  body: string;
  link?: string;
}): void {
  const users = db.prepare(`SELECT id FROM users WHERE org_id = ? AND status = 'active'`).all(params.orgId) as { id: string }[];
  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO notifications (id, user_id, org_id, event_type, title, body, link, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
  `);
  for (const u of users) {
    insert.run(newId('ntf'), u.id, params.orgId, params.eventType, params.title, params.body, params.link ?? '', now);
  }
}

export function computeProfileCompletion(profileRow: Record<string, unknown>, orgRow: Record<string, unknown>): number {
  const checks = [
    Boolean(String(profileRow.owner_name ?? '').trim()),
    Boolean(String(profileRow.business_name ?? '').trim()),
    Boolean(String(profileRow.overview ?? '').trim().length >= 25),
    Boolean(String(profileRow.industry ?? '').trim()),
    JSON.parse(String(profileRow.categories_json ?? '[]')).length > 0,
    JSON.parse(String(profileRow.capabilities_json ?? '[]')).length > 0,
    Number(profileRow.production_capacity_monthly ?? 0) > 0,
    JSON.parse(String(profileRow.manufacturing_locations_json ?? '[]')).length > 0,
    JSON.parse(String(profileRow.delivery_locations_json ?? '[]')).length > 0,
    Boolean(String(profileRow.previous_experience ?? '').trim()),
    Boolean(String(profileRow.contact_email ?? '').trim() && String(profileRow.contact_phone ?? '').trim()),
    Boolean(String(orgRow.state ?? '').trim() && String(orgRow.district ?? '').trim()),
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

export function recalculateReadinessAndRecommendations(orgId: string): ReadinessSnapshot {
  const org = db.prepare(`SELECT * FROM organisations WHERE id = ?`).get(orgId) as Record<string, unknown> | undefined;
  const profile = db.prepare(`SELECT * FROM msme_profiles WHERE org_id = ?`).get(orgId) as Record<string, unknown> | undefined;

  if (!org || !profile) {
    return {
      org_id: orgId,
      overall_score: 0,
      business_score: 0,
      product_score: 0,
      capacity_score: 0,
      document_score: 0,
      delivery_score: 0,
      experience_score: 0,
      breakdown: [],
      completed_items: [],
      missing_items: ['MSME profile not created yet'],
      calculated_at: new Date().toISOString(),
    };
  }

  const completionPct = computeProfileCompletion(profile, org);
  db.prepare(`UPDATE msme_profiles SET profile_completion_pct = ? WHERE org_id = ?`).run(completionPct, orgId);

  const products = db.prepare(`SELECT * FROM products WHERE org_id = ? AND status = 'active'`).all(orgId) as Record<string, unknown>[];
  const docs = db.prepare(`SELECT * FROM documents WHERE org_id = ?`).all(orgId) as Record<string, unknown>[];

  // Check expiry dates on docs
  const today = new Date().toISOString().slice(0, 10);
  for (const d of docs) {
    if (d.expiry_date && String(d.expiry_date) < today && d.status !== 'expired') {
      db.prepare(`UPDATE documents SET status = 'expired' WHERE id = ?`).run(String(d.id));
      d.status = 'expired';
    }
  }

  const categories = JSON.parse(String(profile.categories_json ?? '[]')) as string[];
  const capabilities = JSON.parse(String(profile.capabilities_json ?? '[]')) as string[];
  const mfgLocs = JSON.parse(String(profile.manufacturing_locations_json ?? '[]')) as string[];
  const delivLocs = JSON.parse(String(profile.delivery_locations_json ?? '[]')) as string[];
  const certs = JSON.parse(String(profile.certifications_json ?? '[]')) as string[];

  // 1. Business information score
  let businessScore = 0;
  if (String(profile.business_name ?? '').trim()) businessScore += 25;
  if (String(profile.overview ?? '').trim().length >= 25) businessScore += 25;
  if (String(profile.industry ?? '').trim() && categories.length > 0) businessScore += 25;
  if (String(org.udyam_number ?? '').trim()) businessScore += 25;

  // 2. Product & Technical Specs score
  let productScore = 0;
  if (products.length > 0) {
    const withSpecs = products.filter((p) => String(p.technical_specs ?? '').trim().length >= 10 && String(p.description ?? '').trim().length >= 15);
    productScore = Math.min(100, Math.round(45 + (withSpecs.length / products.length) * 55));
  }

  // 3. Capacity score
  let capacityScore = 0;
  if (Number(profile.production_capacity_monthly ?? 0) > 0) capacityScore += 50;
  if (products.some((p) => Number(p.available_capacity ?? 0) > 0 && Number(p.moq ?? 0) > 0)) capacityScore += 50;

  // 4. Documentation & Certifications score (core 4 categories)
  const coreDocCats = ['Udyam certificate', 'GST documentation', 'Quality certificates', 'Business identity'];
  let docPoints = 0;
  let verifiedCount = 0;
  let underReviewCount = 0;
  let expiredCount = 0;
  for (const cat of coreDocCats) {
    const found = docs.find((d) => d.category === cat && d.status !== 'not_uploaded');
    if (found) {
      if (found.status === 'verified') {
        docPoints += 25;
        verifiedCount++;
      } else if (found.status === 'under_review' || found.status === 'uploaded') {
        docPoints += 16;
        if (found.status === 'under_review') underReviewCount++;
      } else if (found.status === 'expired') {
        docPoints += 4;
        expiredCount++;
      }
    }
  }
  const documentScore = Math.min(100, docPoints);

  // 5. Delivery score
  let deliveryScore = 0;
  if (delivLocs.length > 0) deliveryScore += 50;
  if (mfgLocs.length > 0) deliveryScore += 25;
  if (products.some((p) => Number(p.lead_time_days ?? 0) > 0)) deliveryScore += 25;

  // 6. Experience score
  let experienceScore = 0;
  if (String(profile.previous_experience ?? '').trim().length >= 20) experienceScore += 60;
  if (docs.some((d) => d.category === 'Previous work orders' && (d.status === 'verified' || d.status === 'uploaded' || d.status === 'under_review'))) {
    experienceScore += 40;
  } else if (capabilities.length >= 2) {
    experienceScore += 25;
  }

  const overallScore = Math.round(
    businessScore * 0.2 +
      productScore * 0.2 +
      capacityScore * 0.15 +
      documentScore * 0.25 +
      deliveryScore * 0.1 +
      experienceScore * 0.1
  );

  const completedItems: string[] = [];
  const missingItems: string[] = [];

  if (businessScore >= 75) completedItems.push('Business overview & industry classification');
  else missingItems.push('Complete business overview and Udyam registration details');

  if (products.length > 0) completedItems.push(`${products.length} active product listing(s) with specifications`);
  else missingItems.push('Add at least one active product with technical specifications');

  if (capacityScore >= 80) completedItems.push('Monthly production capacity & MOQ parameters declared');
  else missingItems.push('Specify monthly production capacity and product MOQ limits');

  for (const cat of coreDocCats) {
    const found = docs.find((d) => d.category === cat);
    if (!found || found.status === 'not_uploaded') {
      missingItems.push(`Upload ${cat}`);
    } else if (found.status === 'expired') {
      missingItems.push(`Renew expired ${cat}`);
    } else if (found.status === 'rejected') {
      missingItems.push(`Re-upload rejected ${cat}`);
    } else if (found.status === 'verified') {
      completedItems.push(`${cat} (Verified)`);
    } else {
      completedItems.push(`${cat} (${found.status === 'under_review' ? 'Under review' : 'Supplier-declared'})`);
    }
  }

  if (delivLocs.length > 0) completedItems.push(`Delivery coverage across ${delivLocs.length} region(s)`);
  else missingItems.push('Add serviceable delivery locations');

  if (experienceScore >= 60) completedItems.push('Previous work experience documented');
  else missingItems.push('Document previous industrial supply experience or work orders');

  const breakdown: ReadinessSnapshot['breakdown'] = [
    {
      area: 'Business Profile',
      score: businessScore,
      status: org.verification_status === 'verified' && businessScore >= 75 ? 'Verified' : businessScore > 0 ? 'Supplier-declared' : 'Missing',
      detail: businessScore >= 75 ? 'Core enterprise identity recorded' : 'Missing overview or Udyam number',
    },
    {
      area: 'Product & Technical Specs',
      score: productScore,
      status: products.length === 0 ? 'Missing' : 'Supplier-declared',
      detail: `${products.length} active product(s) catalogued`,
    },
    {
      area: 'Production Capacity',
      score: capacityScore,
      status: capacityScore === 0 ? 'Missing' : 'Supplier-declared',
      detail: `${Number(profile.production_capacity_monthly ?? 0)} ${String(profile.capacity_unit ?? 'units/month')}`,
    },
    {
      area: 'Compliance Documents',
      score: documentScore,
      status:
        expiredCount > 0
          ? 'Expired'
          : verifiedCount === coreDocCats.length
          ? 'Verified'
          : underReviewCount > 0
          ? 'Under review'
          : docs.length > 0
          ? 'Supplier-declared'
          : 'Missing',
      detail: `${verifiedCount}/${coreDocCats.length} core documents verified (${certs.length} certification tags)`,
    },
    {
      area: 'Delivery & Logistics',
      score: deliveryScore,
      status: delivLocs.length === 0 ? 'Missing' : 'Supplier-declared',
      detail: delivLocs.length ? delivLocs.join(', ') : 'No delivery zones configured',
    },
    {
      area: 'Track Record & Experience',
      score: experienceScore,
      status: experienceScore === 0 ? 'Missing' : docs.some((d) => d.category === 'Previous work orders' && d.status === 'verified') ? 'Verified' : 'Supplier-declared',
      detail: experienceScore >= 60 ? 'Prior supply engagements listed' : 'Add past client work orders',
    },
  ];

  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO readiness_snapshots (
      org_id, overall_score, business_score, product_score, capacity_score,
      document_score, delivery_score, experience_score, breakdown_json,
      completed_items_json, missing_items_json, calculated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(org_id) DO UPDATE SET
      overall_score = excluded.overall_score,
      business_score = excluded.business_score,
      product_score = excluded.product_score,
      capacity_score = excluded.capacity_score,
      document_score = excluded.document_score,
      delivery_score = excluded.delivery_score,
      experience_score = excluded.experience_score,
      breakdown_json = excluded.breakdown_json,
      completed_items_json = excluded.completed_items_json,
      missing_items_json = excluded.missing_items_json,
      calculated_at = excluded.calculated_at
  `).run(
    orgId,
    overallScore,
    businessScore,
    productScore,
    capacityScore,
    documentScore,
    deliveryScore,
    experienceScore,
    JSON.stringify(breakdown),
    JSON.stringify(completedItems),
    JSON.stringify(missingItems),
    now
  );

  // Sync automated recommendations with real missing gaps
  syncRecommendationsFromGaps(orgId, {
    profile,
    org,
    products,
    docs,
    delivLocs,
  });

  return {
    org_id: orgId,
    overall_score: overallScore,
    business_score: businessScore,
    product_score: productScore,
    capacity_score: capacityScore,
    document_score: documentScore,
    delivery_score: deliveryScore,
    experience_score: experienceScore,
    breakdown,
    completed_items: completedItems,
    missing_items: missingItems,
    calculated_at: now,
  };
}

function syncRecommendationsFromGaps(
  orgId: string,
  ctx: {
    profile: Record<string, unknown>;
    org: Record<string, unknown>;
    products: Record<string, unknown>[];
    docs: Record<string, unknown>[];
    delivLocs: string[];
  }
): void {
  const candidates: {
    key: string;
    title: string;
    description: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
    related: string;
    action: string;
    requiresVerification: boolean;
    satisfied: boolean;
  }[] = [
    {
      key: 'Complete business profile',
      title: 'Complete business profile & Udyam details',
      description: 'Add a detailed business overview (25+ chars), Udyam registration number, and industry categories.',
      reason: 'Buyers screen enterprise identity before shortlisting.',
      priority: 'high',
      related: 'Supplier Profile Compliance',
      action: '/msme/profile',
      requiresVerification: false,
      satisfied: String(ctx.profile.overview ?? '').trim().length >= 25 && Boolean(String(ctx.org.udyam_number ?? '').trim()),
    },
    {
      key: 'Complete missing product specifications',
      title: 'Add technical specifications to product catalogue',
      description: 'Ensure at least one active product includes dimensions, tolerances, material grades, and pricing range.',
      reason: 'Product compatibility accounts for 30% of buyer matching scores.',
      priority: 'high',
      related: 'Buyer Matching Weight (30%)',
      action: '/msme/products',
      requiresVerification: false,
      satisfied: ctx.products.some((p) => String(p.technical_specs ?? '').trim().length >= 10),
    },
    {
      key: 'Upload required certification',
      title: 'Upload & verify core compliance documents (Udyam, GST, ISO/Quality)',
      description: 'Upload valid PDF or image copies of Udyam, GST, and Quality certificates for organiser verification.',
      reason: 'Missing mandatory certificates automatically block qualification for buyer tenders.',
      priority: 'high',
      related: 'Mandatory Certification Gate',
      action: '/msme/documents',
      requiresVerification: true,
      satisfied:
        ctx.docs.some((d) => d.category === 'Udyam certificate' && d.status === 'verified') &&
        ctx.docs.some((d) => d.category === 'GST documentation' && d.status === 'verified'),
    },
    {
      key: 'Update production capacity',
      title: 'Declare monthly production capacity & MOQ bounds',
      description: 'Specify accurate monthly output capacity and min/max order quantities.',
      reason: 'Production capacity contributes 25% of buyer matching score.',
      priority: 'medium',
      related: 'Capacity Matching Weight (25%)',
      action: '/msme/profile',
      requiresVerification: false,
      satisfied: Number(ctx.profile.production_capacity_monthly ?? 0) > 0,
    },
    {
      key: 'Add delivery information',
      title: 'Define serviceable delivery states & lead times',
      description: 'List all serviceable states/regions and typical dispatch lead times on products.',
      reason: 'Delivery capability & location account for 25% combined matching score.',
      priority: 'medium',
      related: 'Delivery & Location Weights (25%)',
      action: '/msme/profile',
      requiresVerification: false,
      satisfied: ctx.delivLocs.length > 0,
    },
    {
      key: 'Provide previous experience',
      title: 'Document past industrial supply experience & work orders',
      description: 'Add past supply contracts or upload supporting previous work order documents.',
      reason: 'Demonstrated fulfilment history improves buyer confidence during technical evaluation.',
      priority: 'low',
      related: 'Track Record Verification',
      action: '/msme/documents',
      requiresVerification: false,
      satisfied: String(ctx.profile.previous_experience ?? '').trim().length >= 20,
    },
  ];

  const now = new Date().toISOString();
  const existing = db.prepare(`SELECT * FROM recommendations WHERE org_id = ?`).all(orgId) as Record<string, unknown>[];

  for (const c of candidates) {
    const row = existing.find((r) => String(r.title) === c.title);
    if (!row) {
      db.prepare(`
        INSERT INTO recommendations (id, org_id, title, description, reason, priority, related_requirement, suggested_action, requires_verification, status, created_at, completed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newId('rec'),
        orgId,
        c.title,
        c.description,
        c.reason,
        c.priority,
        c.related,
        c.action,
        c.requiresVerification ? 1 : 0,
        c.satisfied ? 'completed' : 'open',
        now,
        c.satisfied ? now : null
      );
    } else if (c.satisfied && row.status !== 'completed') {
      db.prepare(`UPDATE recommendations SET status = 'completed', completed_at = ? WHERE id = ?`).run(now, String(row.id));
    } else if (!c.satisfied && row.status === 'completed') {
      db.prepare(`UPDATE recommendations SET status = 'open', completed_at = NULL WHERE id = ?`).run(String(row.id));
    }
  }
}

export interface MatchingWeights {
  product: number;
  capacity: number;
  document: number;
  location: number;
  delivery: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchingWeights = {
  product: 0.3,
  capacity: 0.25,
  document: 0.2,
  location: 0.1,
  delivery: 0.15,
};

export function runMatchingForRequirement(
  requirementId: string,
  weights: MatchingWeights = DEFAULT_MATCH_WEIGHTS
): number {
  const reqRow = db.prepare(`SELECT * FROM buyer_requirements WHERE id = ?`).get(requirementId) as Record<string, unknown> | undefined;
  if (!reqRow) return 0;

  const mandatoryCerts = JSON.parse(String(reqRow.mandatory_certifications_json ?? '[]')) as string[];
  const preferredCerts = JSON.parse(String(reqRow.preferred_certifications_json ?? '[]')) as string[];
  const mandatoryConditions = JSON.parse(String(reqRow.mandatory_conditions_json ?? '[]')) as string[];

  const suppliers = db.prepare(`
    SELECT o.*, mp.*
    FROM organisations o
    JOIN msme_profiles mp ON mp.org_id = o.id
    WHERE o.type = 'msme' AND mp.consent_buyer_visibility = 1
  `).all() as Record<string, unknown>[];

  const now = new Date().toISOString();
  let count = 0;

  for (const sup of suppliers) {
    const msmeOrgId = String(sup.org_id);
    const products = db.prepare(`SELECT * FROM products WHERE org_id = ? AND status = 'active'`).all(msmeOrgId) as Record<string, unknown>[];
    const docs = db.prepare(`SELECT * FROM documents WHERE org_id = ?`).all(msmeOrgId) as Record<string, unknown>[];
    const readiness = db.prepare(`SELECT * FROM readiness_snapshots WHERE org_id = ?`).get(msmeOrgId) as Record<string, unknown> | undefined;

    const supCategories = JSON.parse(String(sup.categories_json ?? '[]')) as string[];
    const supCerts = JSON.parse(String(sup.certifications_json ?? '[]')) as string[];
    const supDelivLocs = JSON.parse(String(sup.delivery_locations_json ?? '[]')) as string[];

    const reqCat = String(reqRow.category ?? '').toLowerCase();
    const reqTokens = `${String(reqRow.title ?? '')} ${String(reqRow.description ?? '')} ${String(reqRow.technical_specs ?? '')}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4);

    // 1. Product compatibility (P: 0..100)
    let productScore = 0;
    const matchedCapabilities: string[] = [];
    const missingCapabilities: string[] = [];

    const matchingProducts = products.filter((p) => {
      const pCat = String(p.category ?? '').toLowerCase();
      const pText = `${String(p.name ?? '')} ${String(p.description ?? '')} ${String(p.technical_specs ?? '')}`.toLowerCase();
      return pCat === reqCat || pCat.includes(reqCat) || reqCat.includes(pCat) || reqTokens.some((tok) => pText.includes(tok));
    });

    if (matchingProducts.length > 0) {
      const best = matchingProducts[0];
      const pText = `${String(best.name ?? '')} ${String(best.description ?? '')} ${String(best.technical_specs ?? '')}`.toLowerCase();
      const tokenHits = reqTokens.filter((t) => pText.includes(t)).length;
      const specBonus = Math.min(30, Math.round((tokenHits / Math.max(1, Math.min(6, reqTokens.length))) * 30));
      productScore = Math.min(100, 70 + specBonus);
      matchedCapabilities.push(`Product match: ${String(best.name)} (${String(best.category)})`);
    } else if (
      String(sup.industry ?? '').toLowerCase().includes(reqCat) ||
      supCategories.some((c) => c.toLowerCase().includes(reqCat) || reqCat.includes(c.toLowerCase()))
    ) {
      productScore = 45;
      matchedCapabilities.push(`Industry alignment: ${String(sup.industry)}`);
      missingCapabilities.push(`No dedicated active product listing for "${String(reqRow.category)}"`);
    } else {
      productScore = 10;
      missingCapabilities.push(`Product category mismatch (requires ${String(reqRow.category)})`);
    }

    // 2. Production capacity (C: 0..100)
    const minCap = Number(reqRow.min_supplier_capacity ?? 0);
    const supCap = Math.max(
      Number(sup.production_capacity_monthly ?? 0),
      ...matchingProducts.map((p) => Number(p.available_capacity ?? 0)),
      0
    );
    let capacityScore = 0;
    if (minCap <= 0) {
      capacityScore = supCap > 0 ? 85 : 30;
    } else if (supCap >= minCap) {
      capacityScore = 100;
      matchedCapabilities.push(`Capacity ${supCap.toLocaleString()} meets minimum ${minCap.toLocaleString()}`);
    } else if (supCap >= minCap * 0.65) {
      capacityScore = Math.round((supCap / minCap) * 90);
      missingCapabilities.push(`Capacity (${supCap.toLocaleString()}) below requested ${minCap.toLocaleString()}`);
    } else {
      capacityScore = supCap > 0 ? Math.max(15, Math.round((supCap / minCap) * 60)) : 0;
      missingCapabilities.push(`Insufficient capacity (${supCap.toLocaleString()} vs ${minCap.toLocaleString()} required)`);
    }

    // 3. Documentation readiness (D: 0..100)
    const verifiedDocs = docs.filter((d) => d.status === 'verified');
    const submittedDocs = docs.filter((d) => d.status === 'uploaded' || d.status === 'under_review');
    let documentScore = readiness ? Number(readiness.document_score ?? 0) : 0;
    if (documentScore === 0 && (verifiedDocs.length > 0 || submittedDocs.length > 0)) {
      documentScore = Math.min(100, verifiedDocs.length * 25 + submittedDocs.length * 15);
    }

    // 4. Geographic suitability (L: 0..100)
    const reqLoc = String(reqRow.delivery_location ?? '').toLowerCase();
    const supState = String(sup.state ?? '').toLowerCase();
    const supDistrict = String(sup.district ?? '').toLowerCase();
    let locationScore = 45;
    if (reqLoc.includes('pan india') || reqLoc.includes('all india')) {
      locationScore = 95;
      matchedCapabilities.push('Pan-India delivery requirement compatible');
    } else if (
      (supState && reqLoc.includes(supState)) ||
      (supDistrict && reqLoc.includes(supDistrict)) ||
      supDelivLocs.some((loc) => loc.toLowerCase().includes('pan india') || reqLoc.includes(loc.toLowerCase()) || loc.toLowerCase().includes(reqLoc))
    ) {
      locationScore = 100;
      matchedCapabilities.push(`Serviceable location (${String(sup.state)})`);
    } else if (supDelivLocs.length === 0) {
      locationScore = 20;
      missingCapabilities.push('Delivery regions not declared');
    } else {
      missingCapabilities.push(`Location distance (${String(sup.state)} vs ${String(reqRow.delivery_location)})`);
    }

    // 5. Delivery capability (T: 0..100)
    let deliveryScore = 0;
    if (supDelivLocs.length > 0) deliveryScore += 55;
    if (matchingProducts.some((p) => Number(p.lead_time_days ?? 0) > 0 && Number(p.lead_time_days ?? 0) <= 30)) {
      deliveryScore += 45;
    } else if (products.some((p) => Number(p.lead_time_days ?? 0) > 0)) {
      deliveryScore += 30;
    }

    // Weighted Score M = 0.30P + 0.25C + 0.20D + 0.10L + 0.15T
    const overallScore = Number(
      (
        weights.product * productScore +
        weights.capacity * capacityScore +
        weights.document * documentScore +
        weights.location * locationScore +
        weights.delivery * deliveryScore
      ).toFixed(1)
    );

    // Mandatory checks — high score NEVER overrides failed mandatory condition!
    const mandatoryChecks: MandatoryCheckResult[] = [];

    for (const cert of mandatoryCerts) {
      const certLower = cert.toLowerCase();
      const hasCertTag = supCerts.some((c) => c.toLowerCase().includes(certLower) || certLower.includes(c.toLowerCase()));
      const verifiedCertDoc = docs.find(
        (d) =>
          (String(d.name).toLowerCase().includes(certLower) ||
            String(d.category).toLowerCase().includes(certLower) ||
            (certLower.includes('udyam') && d.category === 'Udyam certificate') ||
            (certLower.includes('gst') && d.category === 'GST documentation') ||
            (certLower.includes('iso') && d.category === 'Quality certificates')) &&
          d.status === 'verified'
      );
      const uploadedCertDoc = docs.find(
        (d) =>
          (String(d.name).toLowerCase().includes(certLower) ||
            (certLower.includes('udyam') && d.category === 'Udyam certificate') ||
            (certLower.includes('gst') && d.category === 'GST documentation') ||
            (certLower.includes('iso') && d.category === 'Quality certificates')) &&
          (d.status === 'uploaded' || d.status === 'under_review')
      );

      if (verifiedCertDoc) {
        mandatoryChecks.push({ condition: `Mandatory certificate: ${cert}`, passed: true, detail: 'Verified document on file' });
        matchedCapabilities.push(`Verified ${cert}`);
      } else if (uploadedCertDoc || hasCertTag) {
        mandatoryChecks.push({
          condition: `Mandatory certificate: ${cert}`,
          passed: false,
          detail: uploadedCertDoc ? 'Document uploaded — pending verification' : 'Supplier-declared only — verified certificate required',
        });
        missingCapabilities.push(`Mandatory requirement missing – verified ${cert} not available`);
      } else {
        mandatoryChecks.push({
          condition: `Mandatory certificate: ${cert}`,
          passed: false,
          detail: 'Mandatory requirement missing – required certificate not available',
        });
        missingCapabilities.push(`Mandatory requirement missing – required certificate (${cert}) not available`);
      }
    }

    for (const cond of mandatoryConditions) {
      const lower = cond.toLowerCase();
      if (lower.includes('udyam')) {
        const hasUdyam = Boolean(String(sup.udyam_number ?? '').trim()) && docs.some((d) => d.category === 'Udyam certificate' && d.status === 'verified');
        mandatoryChecks.push({
          condition: cond,
          passed: hasUdyam,
          detail: hasUdyam ? `Udyam ${String(sup.udyam_number)} verified` : 'Verified Udyam certificate required',
        });
        if (!hasUdyam) missingCapabilities.push(`Mandatory check failed: ${cond}`);
      } else if (lower.includes('capacity')) {
        const capOk = supCap >= minCap;
        mandatoryChecks.push({
          condition: cond,
          passed: capOk,
          detail: capOk ? `Capacity ${supCap} meets minimum ${minCap}` : `Capacity ${supCap} below minimum ${minCap}`,
        });
        if (!capOk) missingCapabilities.push(`Mandatory check failed: ${cond}`);
      } else {
        const ok = products.length > 0 && documentScore >= 50;
        mandatoryChecks.push({
          condition: cond,
          passed: ok,
          detail: ok ? 'Supplier meets baseline capability threshold' : 'Insufficient verified capability records',
        });
        if (!ok) missingCapabilities.push(`Mandatory check requires verification: ${cond}`);
      }
    }

    for (const pref of preferredCerts) {
      if (supCerts.some((c) => c.toLowerCase().includes(pref.toLowerCase()))) {
        matchedCapabilities.push(`Preferred certification: ${pref}`);
      }
    }

    const mandatoryPassed = mandatoryChecks.every((c) => c.passed);
    let classification: MatchClassification;
    let explanation: string;

    if (!mandatoryPassed) {
      classification = 'Mandatory requirement missing';
      const failedList = mandatoryChecks.filter((c) => !c.passed).map((c) => c.condition).join('; ');
      explanation = `Mandatory requirement missing – ${failedList}. Weighted capability score (${overallScore}%) does not override mandatory requirements.`;
    } else if (products.length === 0 || Number(sup.profile_completion_pct ?? 0) < 40) {
      classification = 'Insufficient information';
      explanation = 'Supplier profile or active product technical specifications are incomplete for full evaluation.';
    } else if (overallScore >= 75 && verifiedDocs.length >= 2) {
      classification = 'Strong capability match';
      explanation = `Strong alignment across product specs (${productScore}%), capacity (${capacityScore}%), and verified documentation (${documentScore}%).`;
    } else {
      classification = 'Potential match – verification required';
      explanation = `Promising capability score (${overallScore}%) with all mandatory gates met; remaining documentation or technical details need buyer review.`;
    }

    const evidenceStatus =
      verifiedDocs.length >= 3
        ? 'Document-verified'
        : verifiedDocs.length >= 1
        ? 'Partially verified'
        : 'Supplier-declared only';

    db.prepare(`
      INSERT INTO match_results (
        id, requirement_id, msme_org_id, overall_score, product_score, capacity_score,
        document_score, location_score, delivery_score, classification, mandatory_passed,
        mandatory_checks_json, matched_capabilities_json, missing_capabilities_json,
        evidence_status, explanation, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(requirement_id, msme_org_id) DO UPDATE SET
        overall_score = excluded.overall_score,
        product_score = excluded.product_score,
        capacity_score = excluded.capacity_score,
        document_score = excluded.document_score,
        location_score = excluded.location_score,
        delivery_score = excluded.delivery_score,
        classification = excluded.classification,
        mandatory_passed = excluded.mandatory_passed,
        mandatory_checks_json = excluded.mandatory_checks_json,
        matched_capabilities_json = excluded.matched_capabilities_json,
        missing_capabilities_json = excluded.missing_capabilities_json,
        evidence_status = excluded.evidence_status,
        explanation = excluded.explanation,
        updated_at = excluded.updated_at
    `).run(
      newId('mat'),
      requirementId,
      msmeOrgId,
      overallScore,
      productScore,
      capacityScore,
      documentScore,
      locationScore,
      deliveryScore,
      classification,
      mandatoryPassed ? 1 : 0,
      JSON.stringify(mandatoryChecks),
      JSON.stringify(matchedCapabilities),
      JSON.stringify(missingCapabilities),
      evidenceStatus,
      explanation,
      now
    );
    count++;
  }

  return count;
}
