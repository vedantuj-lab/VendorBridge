import type { Express, Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, hashPassword, verifyPassword, hashToken, newId, UPLOAD_DIR } from './db.ts';
import { resetDemoData } from './seed.ts';
import {
  createNotificationForOrg,
  DEFAULT_MATCH_WEIGHTS,
  recalculateReadinessAndRecommendations,
  runMatchingForRequirement,
  writeAuditLog,
} from './domain.ts';
import type { AuthUser, UserRole } from '../src/types/vendorbridge.ts';

interface AuthedRequest extends Request {
  user?: AuthUser;
}

// Simple in-memory sliding-window rate limiter for auth & contact routes
const rateBucket = new Map<string, number[]>();
function rateLimit(maxHits: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const hits = (rateBucket.get(key) ?? []).filter((t) => now - t < windowMs);
    if (hits.length >= maxHits) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    hits.push(now);
    rateBucket.set(key, hits);
    next();
  };
}

function getAuthUserFromRequest(req: Request): AuthUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const tHash = hashToken(token);
  const now = new Date().toISOString();
  const row = db
    .prepare(`
      SELECT u.*, o.name AS org_name, o.verification_status AS org_verification_status, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      JOIN organisations o ON o.id = u.org_id
      WHERE s.token_hash = ? AND s.expires_at > ?
    `)
    .get(tHash, now) as Record<string, unknown> | undefined;

  if (!row || row.status !== 'active') return null;

  return {
    id: String(row.id),
    org_id: String(row.org_id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone),
    role: String(row.role) as UserRole,
    designation: String(row.designation),
    status: String(row.status) as AuthUser['status'],
    email_verified: Boolean(row.email_verified),
    is_synthetic: Boolean(row.is_synthetic),
    org_name: String(row.org_name),
    org_verification_status: String(row.org_verification_status) as AuthUser['org_verification_status'],
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = getAuthUserFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.user = user;
  next();
}

function requireRole(role: UserRole) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const user = getAuthUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (user.role !== role) {
      res.status(403).json({ error: `Access denied. ${role.toUpperCase()} role required.` });
      return;
    }
    req.user = user;
    next();
  };
}

function createSessionForUser(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tHash = hashToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7);
  db.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`).run(
    tHash,
    userId,
    expires.toISOString(),
    now.toISOString()
  );
  return rawToken;
}

function formatUserRow(row: Record<string, unknown>): AuthUser {
  return {
    id: String(row.id),
    org_id: String(row.org_id),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone),
    role: String(row.role) as UserRole,
    designation: String(row.designation),
    status: String(row.status) as AuthUser['status'],
    email_verified: Boolean(row.email_verified),
    is_synthetic: Boolean(row.is_synthetic),
    org_name: String(row.org_name ?? ''),
    org_verification_status: String(row.org_verification_status ?? 'pending') as AuthUser['org_verification_status'],
  };
}

export function registerApiRoutes(app: Express): void {
  // ---------------- SYSTEM & PUBLIC ----------------
  app.get('/api/system/config-status', (_req, res) => {
    const supabaseConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);
    const nonSyntheticAdminCount = (
      db.prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_synthetic = 0`).get() as { cnt: number }
    ).cnt;
    const demoModeEnabled = process.env.NODE_ENV !== 'production' && process.env.ENABLE_DEMO_SEED !== 'false';
    const inviteConfigured = Boolean(process.env.ADMIN_INVITE_CODE && process.env.ADMIN_INVITE_CODE.trim().length > 0);
    res.json({
      mode: supabaseConfigured ? 'supabase_postgres' : 'local_sqlite',
      demoModeEnabled,
      adminClaimAvailable: !inviteConfigured && nonSyntheticAdminCount === 0,
      adminInviteRequired: inviteConfigured,
      supabaseConfigured,
      emailProviderConfigured: Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY),
      storageProvider: supabaseConfigured ? 'supabase_storage' : 'local_private_disk',
    });
  });

  app.post('/api/public/contact', rateLimit(10, 60_000), (req, res) => {
    const { name, email, organisation, roleInterest, message } = req.body ?? {};
    if (!name || !email || !message) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }
    const id = newId('cnt');
    db.prepare(`
      INSERT INTO contact_inquiries (id, name, email, organisation, role_interest, message, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, String(name).trim(), String(email).trim(), String(organisation ?? '').trim(), String(roleInterest ?? 'General').trim(), String(message).trim(), new Date().toISOString());
    res.status(201).json({ ok: true, id, message: 'Inquiry recorded in VendorBridge database.' });
  });

  app.get('/api/public-opportunities', (_req, res) => {
    try {
      const rows = db.prepare(`SELECT * FROM public_opportunities ORDER BY closing_date ASC`).all();
      res.json({ publicOpportunities: rows });
    } catch {
      res.json({ publicOpportunities: [] });
    }
  });

  // ---------------- AUTHENTICATION ----------------
  app.post('/api/auth/login', rateLimit(20, 60_000), (req, res) => {
    const { email, password, selectedRole } = req.body ?? {};
    if (!email || !password || !selectedRole) {
      res.status(400).json({ error: 'Email, password, and role selection are required.' });
      return;
    }
    const row = db
      .prepare(`
        SELECT u.*, o.name AS org_name, o.verification_status AS org_verification_status
        FROM users u
        JOIN organisations o ON o.id = u.org_id
        WHERE LOWER(u.email) = LOWER(?)
      `)
      .get(String(email).trim()) as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(String(password), String(row.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (row.status !== 'active') {
      res.status(403).json({ error: `Account is currently ${String(row.status).replace('_', ' ')}. Contact your administrator.` });
      return;
    }
    if (String(row.role) !== String(selectedRole)) {
      res.status(403).json({
        error: `Role verification failed: this account is registered under ${String(row.role).toUpperCase()}, not ${String(selectedRole).toUpperCase()}.`,
      });
      return;
    }

    const token = createSessionForUser(String(row.id));
    writeAuditLog({
      actorUserId: String(row.id),
      actorEmail: String(row.email),
      actorRole: String(row.role),
      orgId: String(row.org_id),
      action: 'LOGIN',
      entityType: 'user',
      entityId: String(row.id),
      details: { selectedRole },
      ipAddress: req.ip || '',
    });

    res.json({ token, user: formatUserRow(row) });
  });

  app.post('/api/auth/demo-session', rateLimit(30, 60_000), (req, res) => {
    if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DEMO_SEED === 'false') {
      res.status(403).json({ error: 'Demo sessions are disabled in production mode.' });
      return;
    }
    const { role } = req.body ?? {};
    if (!['msme', 'buyer', 'admin'].includes(String(role))) {
      res.status(400).json({ error: 'Valid role (msme, buyer, admin) is required.' });
      return;
    }
    const demoEmailMap: Record<string, string> = {
      msme: 'msme.demo@vendorbridge.demo',
      buyer: 'buyer.demo@vendorbridge.demo',
      admin: 'admin.demo@vendorbridge.demo',
    };
    const row = db
      .prepare(`
        SELECT u.*, o.name AS org_name, o.verification_status AS org_verification_status
        FROM users u
        JOIN organisations o ON o.id = u.org_id
        WHERE u.email = ? AND u.is_synthetic = 1
      `)
      .get(demoEmailMap[String(role)]) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Demo account not found in database.' });
      return;
    }
    const token = createSessionForUser(String(row.id));
    writeAuditLog({
      actorUserId: String(row.id),
      actorEmail: String(row.email),
      actorRole: String(row.role),
      orgId: String(row.org_id),
      action: 'DEMO_SESSION_LOGIN',
      entityType: 'user',
      entityId: String(row.id),
      details: { synthetic: true },
      ipAddress: req.ip || '',
    });
    res.json({ token, user: formatUserRow(row) });
  });

  app.post('/api/demo/reset', rateLimit(5, 60_000), (_req, res) => {
    resetDemoData();
    res.json({ ok: true, message: 'Demo environment reset to initial seed state.' });
  });

  app.post('/api/auth/register', rateLimit(15, 60_000), (req, res) => {
    const body = req.body ?? {};
    const role = String(body.role ?? '');
    if (role === 'admin') {
      res.status(403).json({ error: 'Public admin registration is disabled. Admin accounts require invitation or controlled bootstrap.' });
      return;
    }
    if (role !== 'msme' && role !== 'buyer') {
      res.status(400).json({ error: 'Registration role must be msme or buyer.' });
      return;
    }

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    const orgName = String(body.organisationName ?? '').trim();
    const state = String(body.state ?? '').trim();
    const district = String(body.district ?? '').trim();

    if (!name || !email || !phone || password.length < 8 || !orgName) {
      res.status(400).json({ error: 'Name, valid email, phone, organisation name, and password (8+ chars) are required.' });
      return;
    }
    const existing = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const now = new Date().toISOString();
    const orgId = newId('org');
    const userId = newId('usr');
    const pwHash = hashPassword(password);

    if (role === 'msme') {
      const category = String(body.businessCategory ?? 'Engineering').trim();
      const udyam = String(body.udyamNumber ?? '').trim();
      db.prepare(`
        INSERT INTO organisations (id, name, type, industry, state, district, udyam_number, verification_status, is_synthetic, created_at)
        VALUES (?, ?, 'msme', ?, ?, ?, ?, 'pending', 0, ?)
      `).run(orgId, orgName, category, state, district, udyam, now);

      db.prepare(`
        INSERT INTO users (id, org_id, name, email, phone, password_hash, role, designation, status, email_verified, is_synthetic, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'msme', 'Owner / Authorised Signatory', 'active', 0, 0, ?)
      `).run(userId, orgId, name, email, phone, pwHash, now);

      db.prepare(`
        INSERT INTO msme_profiles (
          org_id, owner_name, business_name, legal_form, year_established, employees_count,
          annual_turnover, overview, industry, categories_json, capabilities_json,
          production_capacity_monthly, capacity_unit, manufacturing_locations_json,
          delivery_locations_json, certifications_json, previous_experience,
          contact_email, contact_phone, website, consent_buyer_visibility,
          profile_completion_pct, updated_at
        ) VALUES (?, ?, ?, 'Proprietorship', 2020, 10, '', '', ?, ?, '[]', 0, 'units/month', ?, '[]', '[]', '', ?, ?, '', 1, 0, ?)
      `).run(
        orgId,
        name,
        orgName,
        category,
        JSON.stringify([category]),
        JSON.stringify(district && state ? [`${district}, ${state}`] : []),
        email,
        phone,
        now
      );

      recalculateReadinessAndRecommendations(orgId);
    } else {
      const industry = String(body.industry ?? 'Manufacturing').trim();
      const orgType = String(body.organisationType ?? 'Corporate Buyer').trim();
      const designation = String(body.designation ?? 'Procurement Officer').trim();
      db.prepare(`
        INSERT INTO organisations (id, name, type, industry, state, district, udyam_number, verification_status, is_synthetic, created_at)
        VALUES (?, ?, 'buyer', ?, ?, ?, '', 'pending', 0, ?)
      `).run(orgId, orgName, industry, state, district, now);

      db.prepare(`
        INSERT INTO users (id, org_id, name, email, phone, password_hash, role, designation, status, email_verified, is_synthetic, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'buyer', ?, 'active', 0, 0, ?)
      `).run(userId, orgId, name, email, phone, pwHash, designation, now);

      db.prepare(`
        INSERT INTO buyer_profiles (org_id, organisation_name, organisation_type, industry, contact_name, designation, official_email, phone, state, district, procurement_focus, verification_status, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'pending', ?)
      `).run(orgId, orgName, orgType, industry, name, designation, email, phone, state, district, now);
    }

    const token = createSessionForUser(userId);
    const userRow = db
      .prepare(`SELECT u.*, o.name AS org_name, o.verification_status AS org_verification_status FROM users u JOIN organisations o ON o.id = u.org_id WHERE u.id = ?`)
      .get(userId) as Record<string, unknown>;

    writeAuditLog({
      actorUserId: userId,
      actorEmail: email,
      actorRole: role,
      orgId,
      action: 'USER_REGISTERED',
      entityType: 'user',
      entityId: userId,
      details: { orgName },
      ipAddress: req.ip || '',
    });

    res.status(201).json({ token, user: formatUserRow(userRow) });
  });

  app.post('/api/auth/claim-admin', rateLimit(10, 60_000), (req, res) => {
    const { name, email, password, inviteCode, organisationName } = req.body ?? {};
    const configuredCode = process.env.ADMIN_INVITE_CODE?.trim();
    const nonSyntheticAdminCount = (
      db.prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin' AND is_synthetic = 0`).get() as { cnt: number }
    ).cnt;

    if (configuredCode) {
      if (!inviteCode || String(inviteCode) !== configuredCode) {
        res.status(403).json({ error: 'Invalid admin invitation code.' });
        return;
      }
    } else if (nonSyntheticAdminCount > 0) {
      res.status(403).json({ error: 'First-run admin account has already been claimed. Request an invitation from an existing administrator.' });
      return;
    }

    if (!name || !email || !password || String(password).length < 8) {
      res.status(400).json({ error: 'Name, email, and password (8+ chars) are required.' });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(cleanEmail)) {
      res.status(409).json({ error: 'Email already registered.' });
      return;
    }

    const now = new Date().toISOString();
    const orgId = newId('org');
    const userId = newId('usr');
    db.prepare(`
      INSERT INTO organisations (id, name, type, industry, state, district, udyam_number, verification_status, is_synthetic, created_at)
      VALUES (?, ?, 'vdp_admin', 'Vendor Development & Procurement', 'India', 'HQ', '', 'verified', 0, ?)
    `).run(orgId, String(organisationName || 'VendorBridge Programme Directorate').trim(), now);
    db.prepare(`
      INSERT INTO users (id, org_id, name, email, phone, password_hash, role, designation, status, email_verified, is_synthetic, created_at)
      VALUES (?, ?, ?, ?, '', ?, 'admin', 'Programme Administrator', 'active', 1, 0, ?)
    `).run(userId, orgId, String(name).trim(), cleanEmail, hashPassword(String(password)), now);

    const token = createSessionForUser(userId);
    const userRow = db
      .prepare(`SELECT u.*, o.name AS org_name, o.verification_status AS org_verification_status FROM users u JOIN organisations o ON o.id = u.org_id WHERE u.id = ?`)
      .get(userId) as Record<string, unknown>;

    writeAuditLog({
      actorUserId: userId,
      actorEmail: cleanEmail,
      actorRole: 'admin',
      orgId,
      action: 'ADMIN_BOOTSTRAP_CLAIMED',
      entityType: 'user',
      entityId: userId,
      details: { viaInviteCode: Boolean(configuredCode) },
      ipAddress: req.ip || '',
    });

    res.status(201).json({ token, user: formatUserRow(userRow) });
  });

  app.post('/api/auth/forgot-password', rateLimit(10, 60_000), (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ error: 'Email address is required.' });
      return;
    }
    const emailProviderConfigured = Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
    writeAuditLog({
      actorUserId: null,
      actorEmail: email,
      actorRole: 'public',
      orgId: null,
      action: 'PASSWORD_RESET_REQUESTED',
      entityType: 'user',
      entityId: email,
      details: { emailProviderConfigured },
      ipAddress: req.ip || '',
    });
    res.json({
      ok: true,
      emailDelivered: emailProviderConfigured,
      message: emailProviderConfigured
        ? 'Password reset instructions have been queued via the configured email provider.'
        : 'Password reset request logged. No outbound email provider (SMTP_HOST / RESEND_API_KEY) is configured in this environment, so contact your organisation administrator to complete access recovery.',
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    const token = req.headers.authorization?.slice(7).trim() ?? '';
    if (token) {
      db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(hashToken(token));
    }
    res.json({ ok: true });
  });

  // ---------------- SHARED AUTHENTICATED: DOCUMENTS DOWNLOAD, NOTIFICATIONS, SEARCH ----------------
  app.get('/api/documents/:id/download', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const doc = db.prepare(`SELECT * FROM documents WHERE id = ?`).get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    let authorized = false;
    if (user.role === 'admin') authorized = true;
    else if (String(doc.org_id) === user.org_id) authorized = true;
    else if (user.role === 'buyer') {
      const acceptedIntro = db
        .prepare(`
          SELECT i.id FROM introductions i
          JOIN msme_profiles mp ON mp.org_id = i.msme_org_id
          WHERE i.buyer_org_id = ? AND i.msme_org_id = ? AND i.status = 'accepted' AND mp.consent_buyer_visibility = 1
        `)
        .get(user.org_id, String(doc.org_id));
      if (acceptedIntro) authorized = true;
    }

    if (!authorized) {
      res.status(403).json({ error: 'Access denied to private supplier document.' });
      return;
    }

    const resolvedPath = path.resolve(String(doc.storage_path));
    if (!resolvedPath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Document file missing from private storage.' });
      return;
    }

    res.setHeader('Content-Type', String(doc.mime_type || 'application/octet-stream'));
    res.setHeader('Content-Disposition', `inline; filename="${String(doc.file_name).replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
    fs.createReadStream(resolvedPath).pipe(res);
  });

  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const items = db
      .prepare(`SELECT * FROM notifications WHERE user_id = ? OR org_id = ? ORDER BY created_at DESC LIMIT 50`)
      .all(user.id, user.org_id) as Record<string, unknown>[];
    const prefs = db.prepare(`SELECT * FROM notification_preferences WHERE user_id = ?`).get(user.id);
    res.json({
      notifications: items.map((n) => ({ ...n, is_read: Boolean(n.is_read) })),
      unreadCount: items.filter((n) => !n.is_read).length,
      preferences: prefs ?? {
        user_id: user.id,
        in_app_enabled: 1,
        email_digest_enabled: 0,
        match_alerts: 1,
        introduction_alerts: 1,
        document_alerts: 1,
        mentorship_alerts: 1,
      },
    });
  });

  app.post('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR org_id = ?)`).run(
      String(req.params.id),
      user.id,
      user.org_id
    );
    res.json({ ok: true });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ? OR org_id = ?`).run(user.id, user.org_id);
    res.json({ ok: true });
  });

  app.put('/api/notifications/preferences', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const p = req.body ?? {};
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO notification_preferences (user_id, in_app_enabled, email_digest_enabled, match_alerts, introduction_alerts, document_alerts, mentorship_alerts, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        in_app_enabled = excluded.in_app_enabled,
        email_digest_enabled = excluded.email_digest_enabled,
        match_alerts = excluded.match_alerts,
        introduction_alerts = excluded.introduction_alerts,
        document_alerts = excluded.document_alerts,
        mentorship_alerts = excluded.mentorship_alerts,
        updated_at = excluded.updated_at
    `).run(
      user.id,
      p.in_app_enabled ? 1 : 0,
      p.email_digest_enabled ? 1 : 0,
      p.match_alerts ? 1 : 0,
      p.introduction_alerts ? 1 : 0,
      p.document_alerts ? 1 : 0,
      p.mentorship_alerts ? 1 : 0,
      now
    );
    res.json({ ok: true });
  });

  app.get('/api/search', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const q = `%${String(req.query.q ?? '').trim().toLowerCase()}%`;
    if (q === '%%') {
      res.json({ suppliers: [], requirements: [], programmes: [], products: [], opportunities: [] });
      return;
    }

    const suppliers =
      user.role === 'buyer' || user.role === 'admin'
        ? db
            .prepare(`
              SELECT o.id, o.name, o.industry, o.state, o.district
              FROM organisations o
              JOIN msme_profiles mp ON mp.org_id = o.id
              WHERE o.type = 'msme' AND (mp.consent_buyer_visibility = 1 OR ? = 'admin')
                AND (LOWER(o.name) LIKE ? OR LOWER(o.industry) LIKE ? OR LOWER(o.state) LIKE ?)
              LIMIT 10
            `)
            .all(user.role, q, q, q)
        : [];

    const requirements = db
      .prepare(`
        SELECT id, title, category, delivery_location, status
        FROM buyer_requirements
        WHERE (status = 'published' OR buyer_org_id = ? OR ? = 'admin')
          AND (LOWER(title) LIKE ? OR LOWER(category) LIKE ?)
        LIMIT 10
      `)
      .all(user.org_id, user.role, q, q);

    const products = db
      .prepare(`
        SELECT id, org_id, name, category
        FROM products
        WHERE (org_id = ? OR ? IN ('buyer','admin')) AND status = 'active'
          AND (LOWER(name) LIKE ? OR LOWER(category) LIKE ?)
        LIMIT 10
      `)
      .all(user.org_id, user.role, q, q);

    const programmes = db
      .prepare(`
        SELECT id, name, industry, status
        FROM vdp_programmes
        WHERE LOWER(name) LIKE ? OR LOWER(industry) LIKE ?
        LIMIT 10
      `)
      .all(q, q);

    const opportunities = db
      .prepare(`
        SELECT id, title, current_stage, evidence_status
        FROM procurement_opportunities
        WHERE (buyer_org_id = ? OR msme_org_id = ? OR ? = 'admin')
          AND LOWER(title) LIKE ?
        LIMIT 10
      `)
      .all(user.org_id, user.org_id, user.role, q);

    res.json({ suppliers, requirements, products, programmes, opportunities });
  });

  // ---------------- MSME ROUTES ----------------
  app.get('/api/msme/dashboard', requireRole('msme'), (req: AuthedRequest, res) => {
    const orgId = req.user!.org_id;
    const profile = db.prepare(`SELECT * FROM msme_profiles WHERE org_id = ?`).get(orgId) as Record<string, unknown> | undefined;
    const readiness = recalculateReadinessAndRecommendations(orgId);
    const activeTasks = db.prepare(`SELECT * FROM mentor_tasks WHERE msme_org_id = ?`).all(orgId) as Record<string, unknown>[];
    const matches = db
      .prepare(`
        SELECT mr.*, br.title AS requirement_title, o.name AS buyer_org_name
        FROM match_results mr
        JOIN buyer_requirements br ON br.id = mr.requirement_id
        JOIN organisations o ON o.id = br.buyer_org_id
        WHERE mr.msme_org_id = ? AND br.status = 'published'
        ORDER BY mr.overall_score DESC
      `)
      .all(orgId) as Record<string, unknown>[];
    const intros = db
      .prepare(`
        SELECT i.*, br.title AS requirement_title, o.name AS buyer_org_name
        FROM introductions i
        JOIN buyer_requirements br ON br.id = i.requirement_id
        JOIN organisations o ON o.id = i.buyer_org_id
        WHERE i.msme_org_id = ?
        ORDER BY i.request_date DESC
      `)
      .all(orgId) as Record<string, unknown>[];
    const opportunities = db
      .prepare(`
        SELECT po.*, o.name AS buyer_org_name
        FROM procurement_opportunities po
        JOIN organisations o ON o.id = po.buyer_org_id
        WHERE po.msme_org_id = ?
        ORDER BY po.updated_at DESC
      `)
      .all(orgId) as Record<string, unknown>[];
    const docs = db.prepare(`SELECT id, name, status, updated_at FROM documents WHERE org_id = ? ORDER BY updated_at DESC`).all(orgId) as Record<string, unknown>[];

    const stageCounts = new Map<string, number>();
    for (const o of opportunities) {
      const st = String(o.current_stage);
      stageCounts.set(st, (stageCounts.get(st) ?? 0) + 1);
    }

    const recentActivity = [
      ...docs.slice(0, 3).map((d) => ({ title: `Document: ${String(d.name)}`, status: String(d.status), date: String(d.updated_at), type: 'document' })),
      ...intros.slice(0, 3).map((i) => ({ title: `Introduction from ${String(i.buyer_org_name)}`, status: String(i.status), date: String(i.request_date), type: 'introduction' })),
      ...opportunities.slice(0, 3).map((op) => ({ title: String(op.title), status: String(op.current_stage), date: String(op.updated_at), type: 'opportunity' })),
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

    res.json({
      metrics: {
        profileCompletion: Number(profile?.profile_completion_pct ?? 0),
        readinessScore: readiness.overall_score,
        activeMentorTasks: activeTasks.filter((t) => t.status !== 'completed').length,
        buyerMatches: matches.length,
        pendingIntroductions: intros.filter((i) => i.status === 'requested' || i.status === 'additional_info_required').length,
        activeOpportunities: opportunities.filter((o) => !['Closed', 'Cancelled', 'Order not awarded', 'Withdrawn'].includes(String(o.current_stage))).length,
      },
      readiness,
      pipelineChart: Array.from(stageCounts.entries()).map(([stage, count]) => ({ stage, count })),
      mentorshipChart: [
        { status: 'Not Started', count: activeTasks.filter((t) => t.status === 'not_started').length },
        { status: 'In Progress', count: activeTasks.filter((t) => t.status === 'in_progress').length },
        { status: 'Submitted', count: activeTasks.filter((t) => t.status === 'submitted' || t.status === 'under_review').length },
        { status: 'Completed', count: activeTasks.filter((t) => t.status === 'completed').length },
      ],
      recentActivity,
    });
  });

  app.get('/api/msme/profile', requireRole('msme'), (req: AuthedRequest, res) => {
    const orgId = req.user!.org_id;
    const org = db.prepare(`SELECT * FROM organisations WHERE id = ?`).get(orgId) as Record<string, unknown>;
    const profile = db.prepare(`SELECT * FROM msme_profiles WHERE org_id = ?`).get(orgId) as Record<string, unknown>;
    res.json({
      profile: {
        ...profile,
        udyam_number: org.udyam_number,
        state: org.state,
        district: org.district,
        verification_status: org.verification_status,
        is_synthetic: Boolean(org.is_synthetic),
        categories: JSON.parse(String(profile.categories_json ?? '[]')),
        capabilities: JSON.parse(String(profile.capabilities_json ?? '[]')),
        manufacturing_locations: JSON.parse(String(profile.manufacturing_locations_json ?? '[]')),
        delivery_locations: JSON.parse(String(profile.delivery_locations_json ?? '[]')),
        certifications: JSON.parse(String(profile.certifications_json ?? '[]')),
        consent_buyer_visibility: Boolean(profile.consent_buyer_visibility),
      },
    });
  });

  app.put('/api/msme/profile', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const b = req.body ?? {};
    if (!b.business_name || !b.owner_name || !b.industry) {
      res.status(400).json({ error: 'Business name, owner name, and primary industry are required.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE organisations
      SET name = ?, industry = ?, state = ?, district = ?, udyam_number = ?
      WHERE id = ?
    `).run(
      String(b.business_name).trim(),
      String(b.industry).trim(),
      String(b.state ?? '').trim(),
      String(b.district ?? '').trim(),
      String(b.udyam_number ?? '').trim(),
      user.org_id
    );

    db.prepare(`
      UPDATE msme_profiles SET
        owner_name = ?, business_name = ?, legal_form = ?, year_established = ?, employees_count = ?,
        annual_turnover = ?, overview = ?, industry = ?, categories_json = ?, capabilities_json = ?,
        production_capacity_monthly = ?, capacity_unit = ?, manufacturing_locations_json = ?,
        delivery_locations_json = ?, certifications_json = ?, previous_experience = ?,
        contact_email = ?, contact_phone = ?, website = ?, consent_buyer_visibility = ?, updated_at = ?
      WHERE org_id = ?
    `).run(
      String(b.owner_name).trim(),
      String(b.business_name).trim(),
      String(b.legal_form ?? 'Proprietorship'),
      Number(b.year_established ?? 2020),
      Number(b.employees_count ?? 10),
      String(b.annual_turnover ?? ''),
      String(b.overview ?? ''),
      String(b.industry).trim(),
      JSON.stringify(Array.isArray(b.categories) ? b.categories : []),
      JSON.stringify(Array.isArray(b.capabilities) ? b.capabilities : []),
      Number(b.production_capacity_monthly ?? 0),
      String(b.capacity_unit ?? 'units/month'),
      JSON.stringify(Array.isArray(b.manufacturing_locations) ? b.manufacturing_locations : []),
      JSON.stringify(Array.isArray(b.delivery_locations) ? b.delivery_locations : []),
      JSON.stringify(Array.isArray(b.certifications) ? b.certifications : []),
      String(b.previous_experience ?? ''),
      String(b.contact_email ?? ''),
      String(b.contact_phone ?? ''),
      String(b.website ?? ''),
      b.consent_buyer_visibility === false ? 0 : 1,
      now,
      user.org_id
    );

    const readiness = recalculateReadinessAndRecommendations(user.org_id);
    // Re-evaluate published requirements against updated supplier profile
    const publishedReqs = db.prepare(`SELECT id FROM buyer_requirements WHERE status = 'published'`).all() as { id: string }[];
    for (const r of publishedReqs) runMatchingForRequirement(r.id);

    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'MSME_PROFILE_UPDATED',
      entityType: 'msme_profile',
      entityId: user.org_id,
      details: { readinessScore: readiness.overall_score },
      ipAddress: req.ip || '',
    });

    res.json({ ok: true, readiness });
  });

  app.get('/api/msme/products', requireRole('msme'), (req: AuthedRequest, res) => {
    const rows = db.prepare(`SELECT * FROM products WHERE org_id = ? ORDER BY created_at DESC`).all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      products: rows.map((p) => ({
        ...p,
        delivery_locations: JSON.parse(String(p.delivery_locations_json ?? '[]')),
        certifications: JSON.parse(String(p.certifications_json ?? '[]')),
        is_synthetic: Boolean(p.is_synthetic),
      })),
    });
  });

  app.post('/api/msme/products', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const b = req.body ?? {};
    if (!b.name || !b.category || !b.technical_specs) {
      res.status(400).json({ error: 'Product name, category, and technical specifications are required.' });
      return;
    }
    const id = newId('prd');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO products (
        id, org_id, name, category, description, technical_specs, available_capacity,
        capacity_unit, moq, max_oq, lead_time_days, delivery_locations_json, certifications_json,
        price_range, image_url, status, is_synthetic, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `).run(
      id,
      user.org_id,
      String(b.name).trim(),
      String(b.category).trim(),
      String(b.description ?? '').trim(),
      String(b.technical_specs).trim(),
      Number(b.available_capacity ?? 0),
      String(b.capacity_unit ?? 'units/month'),
      Number(b.moq ?? 1),
      Number(b.max_oq ?? 10000),
      Number(b.lead_time_days ?? 14),
      JSON.stringify(Array.isArray(b.delivery_locations) ? b.delivery_locations : []),
      JSON.stringify(Array.isArray(b.certifications) ? b.certifications : []),
      String(b.price_range ?? ''),
      String(b.image_url ?? '/src/assets/images/msme_workshop_owner_1795839028596.jpg'),
      b.status === 'inactive' ? 'inactive' : 'active',
      now,
      now
    );

    recalculateReadinessAndRecommendations(user.org_id);
    const publishedReqs = db.prepare(`SELECT id FROM buyer_requirements WHERE status = 'published'`).all() as { id: string }[];
    for (const r of publishedReqs) runMatchingForRequirement(r.id);

    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'PRODUCT_CREATED',
      entityType: 'product',
      entityId: id,
      details: { name: b.name },
      ipAddress: req.ip || '',
    });

    res.status(201).json({ ok: true, id });
  });

  app.put('/api/msme/products/:id', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const existing = db.prepare(`SELECT id FROM products WHERE id = ? AND org_id = ?`).get(String(req.params.id), user.org_id);
    if (!existing) {
      res.status(404).json({ error: 'Product not found in your organisation.' });
      return;
    }
    const b = req.body ?? {};
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE products SET
        name = ?, category = ?, description = ?, technical_specs = ?, available_capacity = ?,
        capacity_unit = ?, moq = ?, max_oq = ?, lead_time_days = ?, delivery_locations_json = ?,
        certifications_json = ?, price_range = ?, image_url = ?, status = ?, updated_at = ?
      WHERE id = ? AND org_id = ?
    `).run(
      String(b.name).trim(),
      String(b.category).trim(),
      String(b.description ?? '').trim(),
      String(b.technical_specs ?? '').trim(),
      Number(b.available_capacity ?? 0),
      String(b.capacity_unit ?? 'units/month'),
      Number(b.moq ?? 1),
      Number(b.max_oq ?? 10000),
      Number(b.lead_time_days ?? 14),
      JSON.stringify(Array.isArray(b.delivery_locations) ? b.delivery_locations : []),
      JSON.stringify(Array.isArray(b.certifications) ? b.certifications : []),
      String(b.price_range ?? ''),
      String(b.image_url ?? ''),
      b.status === 'inactive' ? 'inactive' : 'active',
      now,
      String(req.params.id),
      user.org_id
    );

    recalculateReadinessAndRecommendations(user.org_id);
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'PRODUCT_UPDATED',
      entityType: 'product',
      entityId: String(req.params.id),
      details: { name: b.name },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.delete('/api/msme/products/:id', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const info = db.prepare(`DELETE FROM products WHERE id = ? AND org_id = ?`).run(String(req.params.id), user.org_id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    recalculateReadinessAndRecommendations(user.org_id);
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'PRODUCT_DELETED',
      entityType: 'product',
      entityId: String(req.params.id),
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/msme/documents', requireRole('msme'), (req: AuthedRequest, res) => {
    const docs = db.prepare(`SELECT * FROM documents WHERE org_id = ? ORDER BY updated_at DESC`).all(req.user!.org_id);
    res.json({ documents: docs });
  });

  app.post('/api/msme/documents', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { name, category, fileName, mimeType, contentBase64, expiryDate } = req.body ?? {};
    const allowedMimes = ['application/pdf', 'image/png', 'image/jpeg', 'text/plain'];
    if (!name || !category || !fileName || !contentBase64) {
      res.status(400).json({ error: 'Document name, category, file name, and file content are required.' });
      return;
    }
    const cleanMime = String(mimeType || 'application/octet-stream');
    if (!allowedMimes.includes(cleanMime)) {
      res.status(400).json({ error: 'Unsupported file type. Allowed: PDF, PNG, JPEG, TXT.' });
      return;
    }
    const base64Body = String(contentBase64).includes(',') ? String(contentBase64).split(',')[1] : String(contentBase64);
    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'File size must be between 1 byte and 5 MB.' });
      return;
    }

    const orgDir = path.resolve(UPLOAD_DIR, user.org_id);
    if (!orgDir.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid organisation storage path.' });
      return;
    }
    fs.mkdirSync(orgDir, { recursive: true });
    const safeFileName = path.basename(String(fileName)).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = path.resolve(orgDir, `${Date.now()}_${safeFileName}`);
    if (!storagePath.startsWith(orgDir + path.sep)) {
      res.status(400).json({ error: 'Invalid storage filename.' });
      return;
    }
    fs.writeFileSync(storagePath, buffer);

    const id = newId('doc');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO documents (id, org_id, name, category, file_name, mime_type, file_size, storage_path, expiry_date, status, uploaded_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'uploaded', ?, ?)
    `).run(id, user.org_id, String(name).trim(), String(category).trim(), safeFileName, cleanMime, buffer.length, storagePath, expiryDate ? String(expiryDate) : null, now, now);

    recalculateReadinessAndRecommendations(user.org_id);
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'DOCUMENT_UPLOADED',
      entityType: 'document',
      entityId: id,
      details: { category, fileName: safeFileName, size: buffer.length },
      ipAddress: req.ip || '',
    });

    res.status(201).json({ ok: true, id });
  });

  app.post('/api/msme/documents/:id/submit', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const doc = db.prepare(`SELECT * FROM documents WHERE id = ? AND org_id = ?`).get(String(req.params.id), user.org_id) as Record<string, unknown> | undefined;
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    db.prepare(`UPDATE documents SET status = 'under_review', updated_at = ? WHERE id = ?`).run(new Date().toISOString(), String(req.params.id));
    recalculateReadinessAndRecommendations(user.org_id);
    createNotificationForOrg({
      orgId: 'org_admin_demo',
      eventType: 'document_uploaded',
      title: `Document submitted for review (${user.org_name})`,
      body: `${String(doc.name)} (${String(doc.category)}) submitted by ${user.org_name}.`,
      link: '/admin/readiness',
    });
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'DOCUMENT_SUBMITTED_FOR_REVIEW',
      entityType: 'document',
      entityId: String(req.params.id),
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.delete('/api/msme/documents/:id', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const doc = db.prepare(`SELECT * FROM documents WHERE id = ? AND org_id = ?`).get(String(req.params.id), user.org_id) as Record<string, unknown> | undefined;
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    if (doc.status === 'verified') {
      res.status(403).json({ error: 'Verified compliance documents cannot be deleted due to retention rules. Replace with a newer version instead.' });
      return;
    }
    db.prepare(`DELETE FROM documents WHERE id = ? AND org_id = ?`).run(String(req.params.id), user.org_id);
    const resolved = path.resolve(String(doc.storage_path));
    if (resolved.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    recalculateReadinessAndRecommendations(user.org_id);
    res.json({ ok: true });
  });

  app.get('/api/msme/readiness', requireRole('msme'), (req: AuthedRequest, res) => {
    const readiness = recalculateReadinessAndRecommendations(req.user!.org_id);
    res.json({ readiness });
  });

  app.get('/api/msme/recommendations', requireRole('msme'), (req: AuthedRequest, res) => {
    recalculateReadinessAndRecommendations(req.user!.org_id);
    const rows = db.prepare(`SELECT * FROM recommendations WHERE org_id = ? ORDER BY created_at DESC`).all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      recommendations: rows.map((r) => ({ ...r, requires_verification: Boolean(r.requires_verification) })),
    });
  });

  app.post('/api/msme/recommendations/:id/complete', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const rec = db.prepare(`SELECT * FROM recommendations WHERE id = ? AND org_id = ?`).get(String(req.params.id), user.org_id) as Record<string, unknown> | undefined;
    if (!rec) {
      res.status(404).json({ error: 'Recommendation not found.' });
      return;
    }
    if (rec.requires_verification) {
      const verifiedDocs = (db.prepare(`SELECT COUNT(*) AS cnt FROM documents WHERE org_id = ? AND status = 'verified'`).get(user.org_id) as { cnt: number }).cnt;
      if (verifiedDocs < 2) {
        db.prepare(`UPDATE recommendations SET status = 'submitted' WHERE id = ?`).run(String(rec.id));
        res.status(400).json({
          error: 'This recommendation requires organiser verification of uploaded Udyam and GST documents before it can be closed.',
        });
        return;
      }
    }
    const now = new Date().toISOString();
    db.prepare(`UPDATE recommendations SET status = 'completed', completed_at = ? WHERE id = ?`).run(now, String(rec.id));
    res.json({ ok: true });
  });

  app.get('/api/msme/mentorship', requireRole('msme'), (req: AuthedRequest, res) => {
    const orgId = req.user!.org_id;
    const assignment = db
      .prepare(`
        SELECT m.*, ma.assigned_at, vp.name AS programme_name
        FROM mentor_assignments ma
        JOIN mentors m ON m.id = ma.mentor_id
        LEFT JOIN vdp_programmes vp ON vp.id = ma.programme_id
        WHERE ma.msme_org_id = ?
        ORDER BY ma.assigned_at DESC LIMIT 1
      `)
      .get(orgId);
    const tasks = db
      .prepare(`
        SELECT mt.*, m.name AS mentor_name
        FROM mentor_tasks mt
        JOIN mentors m ON m.id = mt.mentor_id
        WHERE mt.msme_org_id = ?
        ORDER BY mt.deadline ASC
      `)
      .all(orgId);
    res.json({ mentor: assignment ?? null, tasks });
  });

  app.post('/api/msme/mentorship/tasks/:id/update', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { status, submissionNotes } = req.body ?? {};
    if (!['in_progress', 'submitted'].includes(String(status))) {
      res.status(400).json({ error: 'MSMEs can move tasks to in_progress or submitted.' });
      return;
    }
    const existing = db.prepare(`SELECT * FROM mentor_tasks WHERE id = ? AND msme_org_id = ?`).get(String(req.params.id), user.org_id);
    if (!existing) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    db.prepare(`UPDATE mentor_tasks SET status = ?, msme_submission_notes = ?, updated_at = ? WHERE id = ?`).run(
      String(status),
      String(submissionNotes ?? ''),
      new Date().toISOString(),
      String(req.params.id)
    );
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'MENTOR_TASK_UPDATED_BY_MSME',
      entityType: 'mentor_task',
      entityId: String(req.params.id),
      details: { status },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/msme/matches', requireRole('msme'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT mr.*, br.title AS requirement_title, br.category, br.delivery_location, br.buyer_org_id, o.name AS buyer_org_name
        FROM match_results mr
        JOIN buyer_requirements br ON br.id = mr.requirement_id
        JOIN organisations o ON o.id = br.buyer_org_id
        WHERE mr.msme_org_id = ? AND br.status = 'published'
        ORDER BY mr.overall_score DESC
      `)
      .all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      matches: rows.map((r) => ({
        ...r,
        mandatory_passed: Boolean(r.mandatory_passed),
        mandatory_checks: JSON.parse(String(r.mandatory_checks_json ?? '[]')),
        matched_capabilities: JSON.parse(String(r.matched_capabilities_json ?? '[]')),
        missing_capabilities: JSON.parse(String(r.missing_capabilities_json ?? '[]')),
      })),
    });
  });

  app.get('/api/msme/introductions', requireRole('msme'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT i.*, br.title AS requirement_title, o.name AS buyer_org_name
        FROM introductions i
        JOIN buyer_requirements br ON br.id = i.requirement_id
        JOIN organisations o ON o.id = i.buyer_org_id
        WHERE i.msme_org_id = ?
        ORDER BY i.request_date DESC
      `)
      .all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      introductions: rows.map((r) => ({
        ...r,
        communication_history: JSON.parse(String(r.communication_history_json ?? '[]')),
      })),
    });
  });

  app.post('/api/msme/introductions/:id/respond', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { status, replyMessage } = req.body ?? {};
    if (!['accepted', 'rejected', 'additional_info_required'].includes(String(status))) {
      res.status(400).json({ error: 'Invalid response status.' });
      return;
    }
    const intro = db.prepare(`SELECT * FROM introductions WHERE id = ? AND msme_org_id = ?`).get(String(req.params.id), user.org_id) as Record<string, unknown> | undefined;
    if (!intro) {
      res.status(404).json({ error: 'Introduction request not found.' });
      return;
    }
    const now = new Date().toISOString();
    const history = JSON.parse(String(intro.communication_history_json ?? '[]')) as unknown[];
    history.push({
      sender_role: 'msme',
      sender_name: user.org_name,
      message: String(replyMessage || `Status updated to ${String(status).replace(/_/g, ' ')}.`),
      timestamp: now,
    });
    db.prepare(`UPDATE introductions SET status = ?, communication_history_json = ?, response_date = ? WHERE id = ?`).run(
      String(status),
      JSON.stringify(history),
      now,
      String(intro.id)
    );

    if (status === 'accepted') {
      const opp = db.prepare(`SELECT * FROM procurement_opportunities WHERE introduction_id = ?`).get(String(intro.id)) as Record<string, unknown> | undefined;
      if (opp) {
        const stHist = JSON.parse(String(opp.stage_history_json ?? '[]')) as unknown[];
        stHist.push({
          previous_stage: opp.current_stage,
          new_stage: 'Introduction accepted',
          date: now,
          user_name: user.org_name,
          user_role: 'msme',
          notes: String(replyMessage || 'Supplier accepted buyer introduction.'),
          supporting_evidence: 'In-platform acceptance',
        });
        db.prepare(`UPDATE procurement_opportunities SET current_stage = 'Introduction accepted', stage_history_json = ?, updated_at = ? WHERE id = ?`).run(
          JSON.stringify(stHist),
          now,
          String(opp.id)
        );
      }
      createNotificationForOrg({
        orgId: String(intro.buyer_org_id),
        eventType: 'introduction_accepted',
        title: `Introduction accepted by ${user.org_name}`,
        body: 'The supplier has accepted your introduction and enabled authorized dossier review.',
        link: '/buyer/introductions',
      });
    }

    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'INTRODUCTION_RESPONDED',
      entityType: 'introduction',
      entityId: String(intro.id),
      details: { status },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/msme/opportunities', requireRole('msme'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT po.*, o.name AS buyer_org_name, br.title AS requirement_title
        FROM procurement_opportunities po
        JOIN organisations o ON o.id = po.buyer_org_id
        JOIN buyer_requirements br ON br.id = po.requirement_id
        WHERE po.msme_org_id = ?
        ORDER BY po.updated_at DESC
      `)
      .all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      opportunities: rows.map((r) => ({ ...r, stage_history: JSON.parse(String(r.stage_history_json ?? '[]')) })),
    });
  });

  app.post('/api/msme/opportunities/:id/stage', requireRole('msme'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { newStage, notes, supportingEvidence } = req.body ?? {};
    const opp = db.prepare(`SELECT * FROM procurement_opportunities WHERE id = ? AND msme_org_id = ?`).get(String(req.params.id), user.org_id) as Record<string, unknown> | undefined;
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const now = new Date().toISOString();
    const hist = JSON.parse(String(opp.stage_history_json ?? '[]')) as unknown[];
    hist.push({
      previous_stage: opp.current_stage,
      new_stage: String(newStage),
      date: now,
      user_name: user.org_name,
      user_role: 'msme',
      notes: String(notes ?? ''),
      supporting_evidence: String(supportingEvidence ?? ''),
    });
    // MSME reporting an awarded/delivered order can only set Supplier-reported (never verified!)
    const nextEvidence = ['Order awarded', 'Delivered', 'Closed'].includes(String(newStage)) && opp.evidence_status === 'Not verified'
      ? 'Supplier-reported'
      : String(opp.evidence_status);
    db.prepare(`UPDATE procurement_opportunities SET current_stage = ?, evidence_status = ?, stage_history_json = ?, updated_at = ? WHERE id = ?`).run(
      String(newStage),
      nextEvidence,
      JSON.stringify(hist),
      now,
      String(opp.id)
    );
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'PROCUREMENT_STAGE_UPDATED',
      entityType: 'opportunity',
      entityId: String(opp.id),
      details: { previous: opp.current_stage, next: newStage },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  // ---------------- BUYER ROUTES ----------------
  app.get('/api/buyer/dashboard', requireRole('buyer'), (req: AuthedRequest, res) => {
    const orgId = req.user!.org_id;
    const reqs = db.prepare(`SELECT * FROM buyer_requirements WHERE buyer_org_id = ?`).all(orgId) as Record<string, unknown>[];
    const suppliersCount = (db.prepare(`SELECT COUNT(*) AS cnt FROM msme_profiles WHERE consent_buyer_visibility = 1`).get() as { cnt: number }).cnt;
    const matches = db
      .prepare(`
        SELECT mr.* FROM match_results mr
        JOIN buyer_requirements br ON br.id = mr.requirement_id
        WHERE br.buyer_org_id = ? AND mr.overall_score >= 55
      `)
      .all(orgId) as Record<string, unknown>[];
    const intros = db
      .prepare(`
        SELECT i.*, o.name AS msme_name, br.title AS requirement_title
        FROM introductions i
        JOIN organisations o ON o.id = i.msme_org_id
        JOIN buyer_requirements br ON br.id = i.requirement_id
        WHERE i.buyer_org_id = ?
        ORDER BY i.request_date DESC
      `)
      .all(orgId) as Record<string, unknown>[];
    const opps = db
      .prepare(`
        SELECT po.*, o.name AS msme_name
        FROM procurement_opportunities po
        JOIN organisations o ON o.id = po.msme_org_id
        WHERE po.buyer_org_id = ?
        ORDER BY po.updated_at DESC
      `)
      .all(orgId) as Record<string, unknown>[];

    const stageMap = new Map<string, number>();
    for (const o of opps) stageMap.set(String(o.current_stage), (stageMap.get(String(o.current_stage)) ?? 0) + 1);

    res.json({
      metrics: {
        activeRequirements: reqs.filter((r) => r.status === 'published').length,
        suppliersDiscovered: suppliersCount,
        potentialMatches: matches.length,
        introductionRequests: intros.length,
        pendingResponses: intros.filter((i) => i.status === 'requested' || i.status === 'additional_info_required').length,
        activeOpportunities: opps.filter((o) => !['Closed', 'Cancelled', 'Order not awarded'].includes(String(o.current_stage))).length,
      },
      requirementStatusChart: [
        { status: 'Published', count: reqs.filter((r) => r.status === 'published').length },
        { status: 'Draft', count: reqs.filter((r) => r.status === 'draft').length },
        { status: 'Closed', count: reqs.filter((r) => r.status === 'closed').length },
        { status: 'Archived', count: reqs.filter((r) => r.status === 'archived').length },
      ],
      matchQualityChart: [
        { label: 'Strong Match', count: matches.filter((m) => m.classification === 'Strong capability match').length },
        { label: 'Potential', count: matches.filter((m) => m.classification === 'Potential match – verification required').length },
        { label: 'Missing Mandatory', count: matches.filter((m) => m.classification === 'Mandatory requirement missing').length },
      ],
      pipelineChart: Array.from(stageMap.entries()).map(([stage, count]) => ({ stage, count })),
      recentActivity: [
        ...intros.slice(0, 4).map((i) => ({ title: `Intro to ${String(i.msme_name)}`, status: String(i.status), date: String(i.request_date) })),
        ...opps.slice(0, 4).map((o) => ({ title: String(o.title), status: String(o.current_stage), date: String(o.updated_at) })),
      ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8),
    });
  });

  app.get('/api/buyer/profile', requireRole('buyer'), (req: AuthedRequest, res) => {
    const profile = db.prepare(`SELECT * FROM buyer_profiles WHERE org_id = ?`).get(req.user!.org_id);
    res.json({ profile });
  });

  app.put('/api/buyer/profile', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const b = req.body ?? {};
    const now = new Date().toISOString();
    db.prepare(`UPDATE organisations SET name = ?, industry = ?, state = ?, district = ? WHERE id = ?`).run(
      String(b.organisation_name).trim(),
      String(b.industry).trim(),
      String(b.state ?? '').trim(),
      String(b.district ?? '').trim(),
      user.org_id
    );
    db.prepare(`
      UPDATE buyer_profiles SET
        organisation_name = ?, organisation_type = ?, industry = ?, contact_name = ?, designation = ?,
        official_email = ?, phone = ?, state = ?, district = ?, procurement_focus = ?, updated_at = ?
      WHERE org_id = ?
    `).run(
      String(b.organisation_name).trim(),
      String(b.organisation_type ?? ''),
      String(b.industry ?? ''),
      String(b.contact_name ?? ''),
      String(b.designation ?? ''),
      String(b.official_email ?? ''),
      String(b.phone ?? ''),
      String(b.state ?? ''),
      String(b.district ?? ''),
      String(b.procurement_focus ?? ''),
      now,
      user.org_id
    );
    res.json({ ok: true });
  });

  app.get('/api/buyer/requirements', requireRole('buyer'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT * FROM buyer_requirements WHERE buyer_org_id = ? ORDER BY created_at DESC`)
      .all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      requirements: rows.map((r) => ({
        ...r,
        mandatory_certifications: JSON.parse(String(r.mandatory_certifications_json ?? '[]')),
        preferred_certifications: JSON.parse(String(r.preferred_certifications_json ?? '[]')),
        mandatory_conditions: JSON.parse(String(r.mandatory_conditions_json ?? '[]')),
        preferred_conditions: JSON.parse(String(r.preferred_conditions_json ?? '[]')),
        is_synthetic: Boolean(r.is_synthetic),
      })),
    });
  });

  app.post('/api/buyer/requirements', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const b = req.body ?? {};
    if (!b.title || !b.category || !b.description || !b.delivery_location) {
      res.status(400).json({ error: 'Title, category, description, and delivery location are required.' });
      return;
    }
    const id = newId('req');
    const now = new Date().toISOString();
    const status = ['draft', 'published'].includes(String(b.status)) ? String(b.status) : 'draft';
    db.prepare(`
      INSERT INTO buyer_requirements (
        id, buyer_org_id, title, category, description, technical_specs, quantity, unit,
        min_supplier_capacity, mandatory_certifications_json, preferred_certifications_json,
        delivery_location, delivery_deadline, mandatory_conditions_json, preferred_conditions_json,
        additional_documentation, closing_date, visibility, status, is_synthetic, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `).run(
      id,
      user.org_id,
      String(b.title).trim(),
      String(b.category).trim(),
      String(b.description).trim(),
      String(b.technical_specs ?? '').trim(),
      Number(b.quantity ?? 0),
      String(b.unit ?? 'units'),
      Number(b.min_supplier_capacity ?? 0),
      JSON.stringify(Array.isArray(b.mandatory_certifications) ? b.mandatory_certifications : []),
      JSON.stringify(Array.isArray(b.preferred_certifications) ? b.preferred_certifications : []),
      String(b.delivery_location).trim(),
      String(b.delivery_deadline ?? '2027-03-31'),
      JSON.stringify(Array.isArray(b.mandatory_conditions) ? b.mandatory_conditions : []),
      JSON.stringify(Array.isArray(b.preferred_conditions) ? b.preferred_conditions : []),
      String(b.additional_documentation ?? ''),
      String(b.closing_date ?? '2027-03-15'),
      ['public', 'vdp_only', 'invited'].includes(String(b.visibility)) ? String(b.visibility) : 'public',
      status,
      now,
      now
    );

    let matched = 0;
    if (status === 'published') {
      matched = runMatchingForRequirement(id);
    }

    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'REQUIREMENT_CREATED',
      entityType: 'requirement',
      entityId: id,
      details: { status, matched },
      ipAddress: req.ip || '',
    });

    res.status(201).json({ ok: true, id, matched });
  });

  app.post('/api/buyer/requirements/:id/status', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { status } = req.body ?? {};
    if (!['draft', 'published', 'closed', 'archived'].includes(String(status))) {
      res.status(400).json({ error: 'Invalid requirement status.' });
      return;
    }
    const existing = db.prepare(`SELECT id FROM buyer_requirements WHERE id = ? AND buyer_org_id = ?`).get(String(req.params.id), user.org_id);
    if (!existing) {
      res.status(404).json({ error: 'Requirement not found.' });
      return;
    }
    db.prepare(`UPDATE buyer_requirements SET status = ?, updated_at = ? WHERE id = ?`).run(String(status), new Date().toISOString(), String(req.params.id));
    if (status === 'published') {
      runMatchingForRequirement(String(req.params.id));
    }
    res.json({ ok: true });
  });

  app.get('/api/buyer/suppliers', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const rows = db
      .prepare(`
        SELECT o.id AS org_id, o.name, o.industry, o.state, o.district, o.verification_status, o.is_synthetic,
               mp.overview, mp.categories_json, mp.production_capacity_monthly, mp.capacity_unit,
               mp.delivery_locations_json, mp.certifications_json, mp.profile_completion_pct,
               rs.overall_score AS readiness_score
        FROM organisations o
        JOIN msme_profiles mp ON mp.org_id = o.id
        LEFT JOIN readiness_snapshots rs ON rs.org_id = o.id
        WHERE o.type = 'msme' AND mp.consent_buyer_visibility = 1
        ORDER BY rs.overall_score DESC
      `)
      .all() as Record<string, unknown>[];

    const productsAll = db.prepare(`SELECT id, org_id, name, category, available_capacity, capacity_unit, lead_time_days FROM products WHERE status = 'active'`).all() as Record<string, unknown>[];
    const programmesAll = db.prepare(`SELECT msme_org_id, programme_id FROM programme_participants WHERE application_status = 'approved'`).all() as Record<string, unknown>[];
    const acceptedIntros = db
      .prepare(`SELECT msme_org_id FROM introductions WHERE buyer_org_id = ? AND status = 'accepted'`)
      .all(user.org_id) as { msme_org_id: string }[];
    const acceptedSet = new Set(acceptedIntros.map((x) => x.msme_org_id));

    res.json({
      suppliers: rows.map((s) => {
        const oid = String(s.org_id);
        const docs = acceptedSet.has(oid)
          ? db.prepare(`SELECT id, name, category, status, expiry_date FROM documents WHERE org_id = ?`).all(oid)
          : [];
        return {
          ...s,
          is_synthetic: Boolean(s.is_synthetic),
          categories: JSON.parse(String(s.categories_json ?? '[]')),
          delivery_locations: JSON.parse(String(s.delivery_locations_json ?? '[]')),
          certifications: JSON.parse(String(s.certifications_json ?? '[]')),
          products: productsAll.filter((p) => String(p.org_id) === oid),
          vdp_participating: programmesAll.some((pp) => String(pp.msme_org_id) === oid),
          introduction_accepted: acceptedSet.has(oid),
          shared_documents: docs,
        };
      }),
    });
  });

  app.get('/api/buyer/matches', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const reqIdFilter = req.query.requirementId ? String(req.query.requirementId) : null;
    const rows = db
      .prepare(`
        SELECT mr.*, br.title AS requirement_title, o.name AS msme_name, o.state AS msme_state, o.district AS msme_district
        FROM match_results mr
        JOIN buyer_requirements br ON br.id = mr.requirement_id
        JOIN organisations o ON o.id = mr.msme_org_id
        WHERE br.buyer_org_id = ? ${reqIdFilter ? 'AND mr.requirement_id = ?' : ''}
        ORDER BY mr.mandatory_passed DESC, mr.overall_score DESC
      `)
      .all(...(reqIdFilter ? [user.org_id, reqIdFilter] : [user.org_id])) as Record<string, unknown>[];

    res.json({
      matches: rows.map((r) => ({
        ...r,
        mandatory_passed: Boolean(r.mandatory_passed),
        mandatory_checks: JSON.parse(String(r.mandatory_checks_json ?? '[]')),
        matched_capabilities: JSON.parse(String(r.matched_capabilities_json ?? '[]')),
        missing_capabilities: JSON.parse(String(r.missing_capabilities_json ?? '[]')),
      })),
    });
  });

  app.post('/api/buyer/matches/run', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { requirementId } = req.body ?? {};
    const reqRow = db.prepare(`SELECT id FROM buyer_requirements WHERE id = ? AND buyer_org_id = ?`).get(String(requirementId), user.org_id);
    if (!reqRow) {
      res.status(404).json({ error: 'Requirement not found in your organisation.' });
      return;
    }
    const count = runMatchingForRequirement(String(requirementId));
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'MATCHING_ENGINE_RUN',
      entityType: 'requirement',
      entityId: String(requirementId),
      details: { evaluatedSuppliers: count },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true, evaluatedSuppliers: count });
  });

  app.get('/api/buyer/introductions', requireRole('buyer'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT i.*, br.title AS requirement_title, o.name AS msme_name
        FROM introductions i
        JOIN buyer_requirements br ON br.id = i.requirement_id
        JOIN organisations o ON o.id = i.msme_org_id
        WHERE i.buyer_org_id = ?
        ORDER BY i.request_date DESC
      `)
      .all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      introductions: rows.map((r) => ({ ...r, communication_history: JSON.parse(String(r.communication_history_json ?? '[]')) })),
    });
  });

  app.post('/api/buyer/introductions', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { requirementId, msmeOrgId, message } = req.body ?? {};
    if (!requirementId || !msmeOrgId || !message) {
      res.status(400).json({ error: 'Requirement, supplier, and introduction message are required.' });
      return;
    }
    const reqRow = db.prepare(`SELECT * FROM buyer_requirements WHERE id = ? AND buyer_org_id = ?`).get(String(requirementId), user.org_id) as Record<string, unknown> | undefined;
    const msmeRow = db.prepare(`SELECT o.id, o.name FROM organisations o JOIN msme_profiles mp ON mp.org_id = o.id WHERE o.id = ? AND o.type = 'msme' AND mp.consent_buyer_visibility = 1`).get(String(msmeOrgId)) as Record<string, unknown> | undefined;
    if (!reqRow || !msmeRow) {
      res.status(404).json({ error: 'Valid requirement and consenting MSME supplier are required.' });
      return;
    }

    const introId = newId('int');
    const oppId = newId('opp');
    const now = new Date().toISOString();
    const history = [
      { sender_role: 'buyer', sender_name: user.name, message: String(message).trim(), timestamp: now },
    ];
    db.prepare(`
      INSERT INTO introductions (id, requirement_id, buyer_org_id, msme_org_id, requested_by, message, status, communication_history_json, request_date, response_date)
      VALUES (?, ?, ?, ?, ?, ?, 'requested', ?, ?, NULL)
    `).run(introId, String(requirementId), user.org_id, String(msmeOrgId), user.name, String(message).trim(), JSON.stringify(history), now);

    const stageHist = [
      {
        previous_stage: null,
        new_stage: 'Introduction requested',
        date: now,
        user_name: user.org_name,
        user_role: 'buyer',
        notes: 'Buyer requested formal supplier introduction.',
        supporting_evidence: 'Introduction dossier initiated',
      },
    ];
    db.prepare(`
      INSERT INTO procurement_opportunities (id, requirement_id, buyer_org_id, msme_org_id, introduction_id, title, current_stage, estimated_value_inr, evidence_status, evidence_notes, stage_history_json, updated_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'Introduction requested', 0, 'Not verified', 'Pending supplier response', ?, ?, ?)
    `).run(oppId, String(requirementId), user.org_id, String(msmeOrgId), introId, `${String(reqRow.title)} — ${String(msmeRow.name)}`, JSON.stringify(stageHist), now, now);

    createNotificationForOrg({
      orgId: String(msmeOrgId),
      eventType: 'new_introduction',
      title: `New introduction request from ${user.org_name}`,
      body: `Requirement: ${String(reqRow.title)}`,
      link: '/msme/introductions',
    });

    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'INTRODUCTION_REQUESTED',
      entityType: 'introduction',
      entityId: introId,
      details: { msmeOrgId, requirementId },
      ipAddress: req.ip || '',
    });

    res.status(201).json({ ok: true, id: introId, opportunityId: oppId });
  });

  app.get('/api/buyer/feedback', requireRole('buyer'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT bf.*, o.name AS msme_name
        FROM buyer_feedback bf
        JOIN organisations o ON o.id = bf.msme_org_id
        WHERE bf.buyer_org_id = ?
        ORDER BY bf.created_at DESC
      `)
      .all(req.user!.org_id);
    res.json({ feedback: rows });
  });

  app.post('/api/buyer/feedback', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const b = req.body ?? {};
    const intro = db.prepare(`SELECT * FROM introductions WHERE id = ? AND buyer_org_id = ?`).get(String(b.introduction_id), user.org_id) as Record<string, unknown> | undefined;
    if (!intro) {
      res.status(404).json({ error: 'Introduction record not found in your organisation.' });
      return;
    }
    const id = newId('fbk');
    db.prepare(`
      INSERT INTO buyer_feedback (
        id, introduction_id, buyer_org_id, msme_org_id, technical_suitability, product_suitability,
        capacity_suitability, documentation_completeness, delivery_suitability, communication_rating,
        general_feedback, dispute_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'none', ?)
    `).run(
      id,
      String(intro.id),
      user.org_id,
      String(intro.msme_org_id),
      Number(b.technical_suitability ?? 4),
      Number(b.product_suitability ?? 4),
      Number(b.capacity_suitability ?? 4),
      Number(b.documentation_completeness ?? 4),
      Number(b.delivery_suitability ?? 4),
      Number(b.communication_rating ?? 4),
      String(b.general_feedback ?? ''),
      new Date().toISOString()
    );
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'BUYER_FEEDBACK_SUBMITTED',
      entityType: 'buyer_feedback',
      entityId: id,
      ipAddress: req.ip || '',
    });
    res.status(201).json({ ok: true, id });
  });

  app.get('/api/buyer/opportunities', requireRole('buyer'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT po.*, o.name AS msme_name, br.title AS requirement_title
        FROM procurement_opportunities po
        JOIN organisations o ON o.id = po.msme_org_id
        JOIN buyer_requirements br ON br.id = po.requirement_id
        WHERE po.buyer_org_id = ?
        ORDER BY po.updated_at DESC
      `)
      .all(req.user!.org_id) as Record<string, unknown>[];
    res.json({
      opportunities: rows.map((r) => ({ ...r, stage_history: JSON.parse(String(r.stage_history_json ?? '[]')) })),
    });
  });

  app.post('/api/buyer/opportunities/:id/stage', requireRole('buyer'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const { newStage, notes, estimatedValueInr, confirmOutcome } = req.body ?? {};
    const opp = db.prepare(`SELECT * FROM procurement_opportunities WHERE id = ? AND buyer_org_id = ?`).get(String(req.params.id), user.org_id) as Record<string, unknown> | undefined;
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const now = new Date().toISOString();
    const hist = JSON.parse(String(opp.stage_history_json ?? '[]')) as unknown[];
    hist.push({
      previous_stage: opp.current_stage,
      new_stage: String(newStage),
      date: now,
      user_name: user.org_name,
      user_role: 'buyer',
      notes: String(notes ?? ''),
      supporting_evidence: confirmOutcome ? 'Buyer-confirmed milestone' : 'Stage progression logged',
    });
    const nextEvidence = confirmOutcome ? 'Buyer-confirmed' : String(opp.evidence_status);
    db.prepare(`
      UPDATE procurement_opportunities
      SET current_stage = ?, estimated_value_inr = ?, evidence_status = ?, stage_history_json = ?, updated_at = ?
      WHERE id = ?
    `).run(
      String(newStage),
      estimatedValueInr !== undefined ? Number(estimatedValueInr) : Number(opp.estimated_value_inr),
      nextEvidence,
      JSON.stringify(hist),
      now,
      String(opp.id)
    );
    createNotificationForOrg({
      orgId: String(opp.msme_org_id),
      eventType: 'procurement_stage_changed',
      title: `Procurement stage updated to "${String(newStage)}"`,
      body: String(opp.title),
      link: '/msme/opportunities',
    });
    writeAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      orgId: user.org_id,
      action: 'BUYER_UPDATED_PROCUREMENT_STAGE',
      entityType: 'opportunity',
      entityId: String(opp.id),
      details: { newStage, confirmOutcome: Boolean(confirmOutcome) },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  // ---------------- ADMIN ROUTES ----------------
  app.get('/api/admin/dashboard', requireRole('admin'), (_req, res) => {
    const totalMsmes = (db.prepare(`SELECT COUNT(*) AS cnt FROM organisations WHERE type = 'msme'`).get() as { cnt: number }).cnt;
    const totalBuyers = (db.prepare(`SELECT COUNT(*) AS cnt FROM organisations WHERE type = 'buyer'`).get() as { cnt: number }).cnt;
    const totalProgrammes = (db.prepare(`SELECT COUNT(*) AS cnt FROM vdp_programmes`).get() as { cnt: number }).cnt;
    const totalParticipants = (db.prepare(`SELECT COUNT(*) AS cnt FROM programme_participants`).get() as { cnt: number }).cnt;
    const completedProfiles = (db.prepare(`SELECT COUNT(*) AS cnt FROM msme_profiles WHERE profile_completion_pct >= 80`).get() as { cnt: number }).cnt;
    const pendingDocuments = (db.prepare(`SELECT COUNT(*) AS cnt FROM documents WHERE status IN ('uploaded','under_review')`).get() as { cnt: number }).cnt;
    const activeMentors = (db.prepare(`SELECT COUNT(*) AS cnt FROM mentors WHERE active = 1`).get() as { cnt: number }).cnt;
    const activeRequirements = (db.prepare(`SELECT COUNT(*) AS cnt FROM buyer_requirements WHERE status = 'published'`).get() as { cnt: number }).cnt;
    const buyerIntroductions = (db.prepare(`SELECT COUNT(*) AS cnt FROM introductions`).get() as { cnt: number }).cnt;
    const activeOpportunities = (db.prepare(`SELECT COUNT(*) AS cnt FROM procurement_opportunities WHERE current_stage NOT IN ('Closed','Cancelled','Order not awarded','Withdrawn')`).get() as { cnt: number }).cnt;
    const ordersRecorded = (db.prepare(`SELECT COUNT(*) AS cnt FROM procurement_opportunities WHERE current_stage IN ('Order awarded','Delivered','Closed')`).get() as { cnt: number }).cnt;
    const verifiedOutcomes = (db.prepare(`SELECT COUNT(*) AS cnt FROM procurement_opportunities WHERE evidence_status IN ('Buyer-confirmed','Document-verified')`).get() as { cnt: number }).cnt;

    const readinessBuckets = db.prepare(`
      SELECT
        SUM(CASE WHEN overall_score >= 80 THEN 1 ELSE 0 END) AS high,
        SUM(CASE WHEN overall_score >= 50 AND overall_score < 80 THEN 1 ELSE 0 END) AS mid,
        SUM(CASE WHEN overall_score < 50 THEN 1 ELSE 0 END) AS low
      FROM readiness_snapshots
    `).get() as Record<string, number>;

    const industryDist = db.prepare(`SELECT industry, COUNT(*) AS count FROM organisations WHERE type = 'msme' GROUP BY industry ORDER BY count DESC`).all();
    const pipelineDist = db.prepare(`SELECT current_stage AS stage, COUNT(*) AS count FROM procurement_opportunities GROUP BY current_stage`).all();
    const outcomeDist = db.prepare(`SELECT evidence_status AS status, COUNT(*) AS count FROM procurement_opportunities GROUP BY evidence_status`).all();
    const mentorDist = db.prepare(`SELECT status, COUNT(*) AS count FROM mentor_tasks GROUP BY status`).all();
    const matchDist = db.prepare(`SELECT classification, COUNT(*) AS count FROM match_results GROUP BY classification`).all();
    const progDist = db.prepare(`
      SELECT vp.name, COUNT(pp.id) AS participants
      FROM vdp_programmes vp
      LEFT JOIN programme_participants pp ON pp.programme_id = vp.id
      GROUP BY vp.id
    `).all();

    res.json({
      metrics: {
        totalMsmes,
        totalBuyers,
        totalProgrammes,
        totalParticipants,
        completedProfiles,
        pendingDocuments,
        activeMentors,
        activeRequirements,
        buyerIntroductions,
        activeOpportunities,
        ordersRecorded,
        verifiedOutcomes,
      },
      charts: {
        readiness: [
          { band: '80-100% Ready', count: readinessBuckets.high ?? 0 },
          { band: '50-79% Developing', count: readinessBuckets.mid ?? 0 },
          { band: '<50% Early', count: readinessBuckets.low ?? 0 },
        ],
        industryDistribution: industryDist,
        pipeline: pipelineDist,
        outcomeVerification: outcomeDist,
        mentoringCompletion: mentorDist,
        matchingActivity: matchDist,
        programmeParticipation: progDist,
      },
    });
  });

  app.get('/api/admin/users', requireRole('admin'), (_req, res) => {
    const users = db
      .prepare(`SELECT u.id, u.org_id, u.name, u.email, u.phone, u.role, u.designation, u.status, u.email_verified, u.is_synthetic, u.created_at, o.name AS org_name FROM users u JOIN organisations o ON o.id = u.org_id ORDER BY u.created_at DESC`)
      .all();
    const organisations = db.prepare(`SELECT * FROM organisations ORDER BY created_at DESC`).all();
    res.json({ users, organisations });
  });

  app.post('/api/admin/users/invite', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { name, email, role, orgId, designation } = req.body ?? {};
    if (!name || !email || !['msme', 'buyer', 'admin'].includes(String(role)) || !orgId) {
      res.status(400).json({ error: 'Name, email, valid role, and organisation are required.' });
      return;
    }
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(cleanEmail)) {
      res.status(409).json({ error: 'User with this email already exists.' });
      return;
    }
    const userId = newId('usr');
    const tempPw = crypto.randomBytes(12).toString('hex');
    db.prepare(`
      INSERT INTO users (id, org_id, name, email, phone, password_hash, role, designation, status, email_verified, is_synthetic, created_at)
      VALUES (?, ?, ?, ?, '', ?, ?, ?, 'active', 0, 0, ?)
    `).run(userId, String(orgId), String(name).trim(), cleanEmail, hashPassword(tempPw), String(role), String(designation ?? 'Member'), new Date().toISOString());

    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'USER_INVITED',
      entityType: 'user',
      entityId: userId,
      details: { invitedEmail: cleanEmail, role, targetOrgId: orgId },
      ipAddress: req.ip || '',
    });
    res.status(201).json({ ok: true, id: userId });
  });

  app.post('/api/admin/users/:id/status', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { status } = req.body ?? {};
    if (!['active', 'suspended', 'deactivated'].includes(String(status))) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    if (String(req.params.id) === admin.id) {
      res.status(400).json({ error: 'Cannot suspend or deactivate your own active admin session.' });
      return;
    }
    db.prepare(`UPDATE users SET status = ? WHERE id = ?`).run(String(status), String(req.params.id));
    if (status !== 'active') {
      db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(String(req.params.id));
    }
    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'USER_STATUS_CHANGED',
      entityType: 'user',
      entityId: String(req.params.id),
      details: { status },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.post('/api/admin/organisations/:id/verify', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { verificationStatus } = req.body ?? {};
    if (!['verified', 'pending', 'rejected'].includes(String(verificationStatus))) {
      res.status(400).json({ error: 'Invalid verification status.' });
      return;
    }
    db.prepare(`UPDATE organisations SET verification_status = ? WHERE id = ?`).run(String(verificationStatus), String(req.params.id));
    db.prepare(`UPDATE buyer_profiles SET verification_status = ? WHERE org_id = ?`).run(String(verificationStatus), String(req.params.id));
    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'ORGANISATION_VERIFICATION_UPDATED',
      entityType: 'organisation',
      entityId: String(req.params.id),
      details: { verificationStatus },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/programmes', requireRole('admin'), (_req, res) => {
    const rows = db
      .prepare(`
        SELECT vp.*, COUNT(pp.id) AS participant_count
        FROM vdp_programmes vp
        LEFT JOIN programme_participants pp ON pp.programme_id = vp.id
        GROUP BY vp.id
        ORDER BY vp.created_at DESC
      `)
      .all() as Record<string, unknown>[];
    res.json({
      programmes: rows.map((p) => ({
        ...p,
        participating_buyers: JSON.parse(String(p.participating_buyers_json ?? '[]')),
        mentors: JSON.parse(String(p.mentors_json ?? '[]')),
        coordinators: JSON.parse(String(p.coordinators_json ?? '[]')),
        is_synthetic: Boolean(p.is_synthetic),
      })),
    });
  });

  app.post('/api/admin/programmes', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const b = req.body ?? {};
    if (!b.name || !b.industry || !b.start_date || !b.end_date) {
      res.status(400).json({ error: 'Programme name, industry, start date, and end date are required.' });
      return;
    }
    const id = newId('vdp');
    db.prepare(`
      INSERT INTO vdp_programmes (
        id, name, organiser_org_id, organiser_name, industry, objectives, start_date, end_date,
        venue, mode, participating_buyers_json, participant_limit, eligibility_requirements,
        mentors_json, coordinators_json, status, is_synthetic, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    `).run(
      id,
      String(b.name).trim(),
      admin.org_id,
      admin.org_name,
      String(b.industry).trim(),
      String(b.objectives ?? ''),
      String(b.start_date),
      String(b.end_date),
      String(b.venue ?? 'Online'),
      ['online', 'offline', 'hybrid'].includes(String(b.mode)) ? String(b.mode) : 'hybrid',
      JSON.stringify(Array.isArray(b.participating_buyers) ? b.participating_buyers : []),
      Number(b.participant_limit ?? 40),
      String(b.eligibility_requirements ?? ''),
      JSON.stringify(Array.isArray(b.mentors) ? b.mentors : []),
      JSON.stringify([admin.name]),
      ['draft', 'published', 'registration_open', 'in_progress'].includes(String(b.status)) ? String(b.status) : 'published',
      new Date().toISOString()
    );
    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'VDP_PROGRAMME_CREATED',
      entityType: 'programme',
      entityId: id,
      details: { name: b.name },
      ipAddress: req.ip || '',
    });
    res.status(201).json({ ok: true, id });
  });

  app.post('/api/admin/programmes/:id/status', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { status } = req.body ?? {};
    if (!['draft', 'published', 'registration_open', 'in_progress', 'completed', 'cancelled'].includes(String(status))) {
      res.status(400).json({ error: 'Invalid programme status.' });
      return;
    }
    db.prepare(`UPDATE vdp_programmes SET status = ? WHERE id = ?`).run(String(status), String(req.params.id));
    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'VDP_PROGRAMME_STATUS_CHANGED',
      entityType: 'programme',
      entityId: String(req.params.id),
      details: { status },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/participants', requireRole('admin'), (_req, res) => {
    const participants = db
      .prepare(`
        SELECT pp.*, vp.name AS programme_name, o.name AS msme_name, o.state AS msme_state, o.industry AS msme_industry, m.name AS mentor_name
        FROM programme_participants pp
        JOIN vdp_programmes vp ON vp.id = pp.programme_id
        JOIN organisations o ON o.id = pp.msme_org_id
        LEFT JOIN mentors m ON m.id = pp.mentor_id
        ORDER BY pp.registered_at DESC
      `)
      .all();
    const attendance = db
      .prepare(`
        SELECT ar.*, vp.name AS programme_name, o.name AS msme_name
        FROM attendance_records ar
        JOIN vdp_programmes vp ON vp.id = ar.programme_id
        JOIN organisations o ON o.id = ar.msme_org_id
        ORDER BY ar.session_date DESC
      `)
      .all();
    res.json({ participants, attendance });
  });

  app.post('/api/admin/participants', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { programmeId, msmeOrgId, mentorId } = req.body ?? {};
    if (!programmeId || !msmeOrgId) {
      res.status(400).json({ error: 'Programme and MSME organisation are required.' });
      return;
    }
    const id = newId('prt');
    db.prepare(`
      INSERT INTO programme_participants (id, programme_id, msme_org_id, application_status, mentor_id, registered_at)
      VALUES (?, ?, ?, 'approved', ?, ?)
      ON CONFLICT(programme_id, msme_org_id) DO UPDATE SET application_status = 'approved', mentor_id = excluded.mentor_id
    `).run(id, String(programmeId), String(msmeOrgId), mentorId ? String(mentorId) : null, new Date().toISOString());
    if (mentorId) {
      db.prepare(`INSERT INTO mentor_assignments (id, msme_org_id, mentor_id, programme_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?, ?, ?)`).run(
        newId('mas'),
        String(msmeOrgId),
        String(mentorId),
        String(programmeId),
        admin.id,
        new Date().toISOString()
      );
    }
    res.status(201).json({ ok: true });
  });

  app.post('/api/admin/participants/:id/decision', requireRole('admin'), (req: AuthedRequest, res) => {
    const { decision, rejectionReason } = req.body ?? {};
    if (!['approved', 'rejected'].includes(String(decision))) {
      res.status(400).json({ error: 'Decision must be approved or rejected.' });
      return;
    }
    db.prepare(`UPDATE programme_participants SET application_status = ?, rejection_reason = ? WHERE id = ?`).run(
      String(decision),
      decision === 'rejected' ? String(rejectionReason ?? 'Eligibility criteria not met') : null,
      String(req.params.id)
    );
    res.json({ ok: true });
  });

  app.post('/api/admin/attendance', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { programmeId, msmeOrgId, sessionName, sessionDate, status, notes } = req.body ?? {};
    if (!programmeId || !msmeOrgId || !sessionName || !['present', 'absent', 'excused'].includes(String(status))) {
      res.status(400).json({ error: 'Programme, MSME, session name, and attendance status are required.' });
      return;
    }
    const id = newId('att');
    db.prepare(`
      INSERT INTO attendance_records (id, programme_id, msme_org_id, session_name, session_date, status, confirmed_by, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, String(programmeId), String(msmeOrgId), String(sessionName).trim(), String(sessionDate || new Date().toISOString().slice(0, 10)), String(status), admin.name, String(notes ?? ''));
    res.status(201).json({ ok: true, id });
  });

  app.get('/api/admin/mentors', requireRole('admin'), (_req, res) => {
    const mentors = db.prepare(`SELECT * FROM mentors`).all();
    const assignments = db
      .prepare(`
        SELECT ma.*, m.name AS mentor_name, o.name AS msme_name
        FROM mentor_assignments ma
        JOIN mentors m ON m.id = ma.mentor_id
        JOIN organisations o ON o.id = ma.msme_org_id
        ORDER BY ma.assigned_at DESC
      `)
      .all();
    const tasks = db
      .prepare(`
        SELECT mt.*, m.name AS mentor_name, o.name AS msme_name
        FROM mentor_tasks mt
        JOIN mentors m ON m.id = mt.mentor_id
        JOIN organisations o ON o.id = mt.msme_org_id
        ORDER BY mt.updated_at DESC
      `)
      .all();
    res.json({ mentors, assignments, tasks });
  });

  app.post('/api/admin/mentors/assign', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { msmeOrgId, mentorId, programmeId } = req.body ?? {};
    if (!msmeOrgId || !mentorId) {
      res.status(400).json({ error: 'MSME and Mentor are required.' });
      return;
    }
    const id = newId('mas');
    db.prepare(`INSERT INTO mentor_assignments (id, msme_org_id, mentor_id, programme_id, assigned_by, assigned_at) VALUES (?, ?, ?, ?, ?, ?)`).run(
      id,
      String(msmeOrgId),
      String(mentorId),
      programmeId ? String(programmeId) : null,
      admin.id,
      new Date().toISOString()
    );
    const mentor = db.prepare(`SELECT name FROM mentors WHERE id = ?`).get(String(mentorId)) as { name: string } | undefined;
    createNotificationForOrg({
      orgId: String(msmeOrgId),
      eventType: 'mentor_assigned',
      title: `Mentor assigned: ${mentor?.name ?? 'VDP Advisor'}`,
      body: 'Open your Mentorship Workspace to view scheduled sessions and tasks.',
      link: '/msme/mentorship',
    });
    res.status(201).json({ ok: true, id });
  });

  app.post('/api/admin/mentors/tasks', requireRole('admin'), (req: AuthedRequest, res) => {
    const { msmeOrgId, mentorId, title, description, deadline, resourceTitle, meetingInfo } = req.body ?? {};
    if (!msmeOrgId || !mentorId || !title || !deadline) {
      res.status(400).json({ error: 'MSME, Mentor, task title, and deadline are required.' });
      return;
    }
    const id = newId('tsk');
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO mentor_tasks (id, msme_org_id, mentor_id, title, description, deadline, status, mentor_comments, msme_submission_notes, resource_title, resource_url, meeting_info, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'not_started', 'Assigned via VendorBridge Mentorship Desk', '', ?, '', ?, ?, ?)
    `).run(id, String(msmeOrgId), String(mentorId), String(title).trim(), String(description ?? ''), String(deadline), String(resourceTitle ?? ''), String(meetingInfo ?? ''), now, now);
    createNotificationForOrg({
      orgId: String(msmeOrgId),
      eventType: 'task_assigned',
      title: `New mentorship task: ${String(title).trim()}`,
      body: `Due by ${String(deadline)}.`,
      link: '/msme/mentorship',
    });
    res.status(201).json({ ok: true, id });
  });

  app.post('/api/admin/mentors/tasks/:id/review', requireRole('admin'), (req: AuthedRequest, res) => {
    const { status, mentorComments } = req.body ?? {};
    if (!['under_review', 'completed', 'in_progress', 'overdue'].includes(String(status))) {
      res.status(400).json({ error: 'Invalid review status.' });
      return;
    }
    db.prepare(`UPDATE mentor_tasks SET status = ?, mentor_comments = ?, updated_at = ? WHERE id = ?`).run(
      String(status),
      String(mentorComments ?? ''),
      new Date().toISOString(),
      String(req.params.id)
    );
    res.json({ ok: true });
  });

  app.get('/api/admin/readiness', requireRole('admin'), (_req, res) => {
    const suppliers = db
      .prepare(`
        SELECT o.id AS org_id, o.name, o.state, o.industry, o.verification_status, mp.profile_completion_pct, rs.overall_score, rs.document_score
        FROM organisations o
        JOIN msme_profiles mp ON mp.org_id = o.id
        LEFT JOIN readiness_snapshots rs ON rs.org_id = o.id
        WHERE o.type = 'msme'
        ORDER BY rs.overall_score DESC
      `)
      .all();
    const documents = db
      .prepare(`
        SELECT d.*, o.name AS msme_name
        FROM documents d
        JOIN organisations o ON o.id = d.org_id
        ORDER BY CASE WHEN d.status IN ('under_review','uploaded') THEN 0 ELSE 1 END, d.updated_at DESC
      `)
      .all();
    res.json({ suppliers, documents });
  });

  app.post('/api/admin/documents/:id/review', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { status, reviewComments } = req.body ?? {};
    if (!['verified', 'rejected', 'under_review'].includes(String(status))) {
      res.status(400).json({ error: 'Document review status must be verified, rejected, or under_review.' });
      return;
    }
    const doc = db.prepare(`SELECT * FROM documents WHERE id = ?`).get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    db.prepare(`
      UPDATE documents SET status = ?, reviewer_id = ?, reviewer_name = ?, review_comments = ?, updated_at = ?
      WHERE id = ?
    `).run(String(status), admin.id, admin.name, String(reviewComments ?? ''), new Date().toISOString(), String(doc.id));

    recalculateReadinessAndRecommendations(String(doc.org_id));
    const publishedReqs = db.prepare(`SELECT id FROM buyer_requirements WHERE status = 'published'`).all() as { id: string }[];
    for (const r of publishedReqs) runMatchingForRequirement(r.id);

    createNotificationForOrg({
      orgId: String(doc.org_id),
      eventType: status === 'verified' ? 'document_verified' : 'document_rejected',
      title: `Document ${String(status)}: ${String(doc.name)}`,
      body: String(reviewComments || 'Reviewed by programme administrator.'),
      link: '/msme/documents',
    });

    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'DOCUMENT_REVIEWED',
      entityType: 'document',
      entityId: String(doc.id),
      details: { status, msmeOrgId: doc.org_id },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/matching', requireRole('admin'), (_req, res) => {
    const requirements = db
      .prepare(`SELECT br.*, o.name AS buyer_org_name FROM buyer_requirements br JOIN organisations o ON o.id = br.buyer_org_id ORDER BY br.created_at DESC`)
      .all();
    const matches = db
      .prepare(`
        SELECT mr.*, br.title AS requirement_title, bo.name AS buyer_org_name, mo.name AS msme_name
        FROM match_results mr
        JOIN buyer_requirements br ON br.id = mr.requirement_id
        JOIN organisations bo ON bo.id = br.buyer_org_id
        JOIN organisations mo ON mo.id = mr.msme_org_id
        ORDER BY mr.overall_score DESC LIMIT 80
      `)
      .all() as Record<string, unknown>[];
    res.json({
      requirements,
      weights: DEFAULT_MATCH_WEIGHTS,
      matches: matches.map((m) => ({
        ...m,
        mandatory_passed: Boolean(m.mandatory_passed),
        mandatory_checks: JSON.parse(String(m.mandatory_checks_json ?? '[]')),
      })),
    });
  });

  app.post('/api/admin/matching/recalculate', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const w = req.body?.weights ?? DEFAULT_MATCH_WEIGHTS;
    const sum = Number(w.product) + Number(w.capacity) + Number(w.document) + Number(w.location) + Number(w.delivery);
    if (Math.abs(sum - 1) > 0.02) {
      res.status(400).json({ error: 'Matching weights must sum to 1.0 (100%).' });
      return;
    }
    const reqs = db.prepare(`SELECT id FROM buyer_requirements WHERE status = 'published'`).all() as { id: string }[];
    let total = 0;
    for (const r of reqs) {
      total += runMatchingForRequirement(r.id, {
        product: Number(w.product),
        capacity: Number(w.capacity),
        document: Number(w.document),
        location: Number(w.location),
        delivery: Number(w.delivery),
      });
    }
    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'MATCHING_RECALCULATED_ADMIN',
      entityType: 'matching',
      entityId: 'all_published',
      details: { weights: w, totalEvaluations: total },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true, totalEvaluations: total });
  });

  app.get('/api/admin/pipeline', requireRole('admin'), (_req, res) => {
    const introductions = db
      .prepare(`
        SELECT i.*, br.title AS requirement_title, bo.name AS buyer_org_name, mo.name AS msme_name
        FROM introductions i
        JOIN buyer_requirements br ON br.id = i.requirement_id
        JOIN organisations bo ON bo.id = i.buyer_org_id
        JOIN organisations mo ON mo.id = i.msme_org_id
        ORDER BY i.request_date DESC
      `)
      .all();
    const opportunities = db
      .prepare(`
        SELECT po.*, bo.name AS buyer_org_name, mo.name AS msme_name, br.title AS requirement_title
        FROM procurement_opportunities po
        JOIN organisations bo ON bo.id = po.buyer_org_id
        JOIN organisations mo ON mo.id = po.msme_org_id
        JOIN buyer_requirements br ON br.id = po.requirement_id
        ORDER BY po.updated_at DESC
      `)
      .all() as Record<string, unknown>[];
    const feedback = db
      .prepare(`
        SELECT bf.*, bo.name AS buyer_org_name, mo.name AS msme_name
        FROM buyer_feedback bf
        JOIN organisations bo ON bo.id = bf.buyer_org_id
        JOIN organisations mo ON mo.id = bf.msme_org_id
        ORDER BY bf.created_at DESC
      `)
      .all();
    res.json({
      introductions,
      opportunities: opportunities.map((o) => ({ ...o, stage_history: JSON.parse(String(o.stage_history_json ?? '[]')) })),
      feedback,
    });
  });

  app.post('/api/admin/opportunities/:id/verify-outcome', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { evidenceStatus, evidenceNotes, currentStage } = req.body ?? {};
    if (!['Supplier-reported', 'Buyer-confirmed', 'Document-verified', 'Disputed', 'Not verified'].includes(String(evidenceStatus))) {
      res.status(400).json({ error: 'Invalid evidence status.' });
      return;
    }
    const opp = db.prepare(`SELECT * FROM procurement_opportunities WHERE id = ?`).get(String(req.params.id)) as Record<string, unknown> | undefined;
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const now = new Date().toISOString();
    const hist = JSON.parse(String(opp.stage_history_json ?? '[]')) as unknown[];
    const nextStage = currentStage ? String(currentStage) : String(opp.current_stage);
    hist.push({
      previous_stage: opp.current_stage,
      new_stage: nextStage,
      date: now,
      user_name: admin.name,
      user_role: 'admin',
      notes: String(evidenceNotes || `Outcome evidence verified as ${String(evidenceStatus)}.`),
      supporting_evidence: String(evidenceStatus),
    });

    db.prepare(`
      UPDATE procurement_opportunities
      SET current_stage = ?, evidence_status = ?, evidence_notes = ?, stage_history_json = ?, updated_at = ?
      WHERE id = ?
    `).run(nextStage, String(evidenceStatus), String(evidenceNotes ?? ''), JSON.stringify(hist), now, String(opp.id));

    createNotificationForOrg({
      orgId: String(opp.msme_org_id),
      eventType: 'outcome_updated',
      title: `Outcome verification updated: ${String(evidenceStatus)}`,
      body: String(opp.title),
      link: '/msme/opportunities',
    });

    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'OUTCOME_VERIFIED_BY_ADMIN',
      entityType: 'opportunity',
      entityId: String(opp.id),
      details: { evidenceStatus, nextStage },
      ipAddress: req.ip || '',
    });

    res.json({ ok: true });
  });

  app.post('/api/admin/feedback/:id/resolve', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const { disputeStatus, adminResolutionNotes } = req.body ?? {};
    if (!['none', 'disputed', 'resolved'].includes(String(disputeStatus))) {
      res.status(400).json({ error: 'Invalid dispute status.' });
      return;
    }
    db.prepare(`UPDATE buyer_feedback SET dispute_status = ?, admin_resolution_notes = ? WHERE id = ?`).run(
      String(disputeStatus),
      String(adminResolutionNotes ?? ''),
      String(req.params.id)
    );
    writeAuditLog({
      actorUserId: admin.id,
      actorEmail: admin.email,
      actorRole: admin.role,
      orgId: admin.org_id,
      action: 'FEEDBACK_DISPUTE_UPDATED',
      entityType: 'buyer_feedback',
      entityId: String(req.params.id),
      details: { disputeStatus },
      ipAddress: req.ip || '',
    });
    res.json({ ok: true });
  });

  app.get('/api/admin/reports', requireRole('admin'), (req: AuthedRequest, res) => {
    const admin = req.user!;
    const type = String(req.query.type ?? 'msme_readiness');
    const format = String(req.query.format ?? 'json');

    let columns: string[] = [];
    let rows: Record<string, unknown>[] = [];
    let title = 'VendorBridge Report';

    if (type === 'msme_readiness') {
      title = 'MSME Readiness Report';
      columns = ['Organisation', 'Industry', 'State', 'Profile %', 'Overall Readiness %', 'Document Score %'];
      rows = db.prepare(`
        SELECT o.name AS Organisation, o.industry AS Industry, o.state AS State,
               mp.profile_completion_pct AS "Profile %", rs.overall_score AS "Overall Readiness %", rs.document_score AS "Document Score %"
        FROM organisations o JOIN msme_profiles mp ON mp.org_id = o.id LEFT JOIN readiness_snapshots rs ON rs.org_id = o.id
        WHERE o.type = 'msme' ORDER BY rs.overall_score DESC
      `).all() as Record<string, unknown>[];
    } else if (type === 'programme_performance') {
      title = 'VDP Programme Performance Report';
      columns = ['Programme', 'Industry', 'Mode', 'Status', 'Participants', 'Limit'];
      rows = db.prepare(`
        SELECT vp.name AS Programme, vp.industry AS Industry, vp.mode AS Mode, vp.status AS Status,
               COUNT(pp.id) AS Participants, vp.participant_limit AS Limit
        FROM vdp_programmes vp LEFT JOIN programme_participants pp ON pp.programme_id = vp.id
        GROUP BY vp.id
      `).all() as Record<string, unknown>[];
    } else if (type === 'participants') {
      title = 'VDP Participant Roster Report';
      columns = ['MSME', 'Programme', 'Application Status', 'State', 'Registered At'];
      rows = db.prepare(`
        SELECT o.name AS MSME, vp.name AS Programme, pp.application_status AS "Application Status", o.state AS State, pp.registered_at AS "Registered At"
        FROM programme_participants pp JOIN organisations o ON o.id = pp.msme_org_id JOIN vdp_programmes vp ON vp.id = pp.programme_id
      `).all() as Record<string, unknown>[];
    } else if (type === 'mentorship') {
      title = 'Mentorship Progress Report';
      columns = ['MSME', 'Mentor', 'Task', 'Deadline', 'Status'];
      rows = db.prepare(`
        SELECT o.name AS MSME, m.name AS Mentor, mt.title AS Task, mt.deadline AS Deadline, mt.status AS Status
        FROM mentor_tasks mt JOIN organisations o ON o.id = mt.msme_org_id JOIN mentors m ON m.id = mt.mentor_id
      `).all() as Record<string, unknown>[];
    } else if (type === 'buyer_introductions') {
      title = 'Buyer Introductions Report';
      columns = ['Buyer', 'Supplier', 'Requirement', 'Status', 'Requested Date'];
      rows = db.prepare(`
        SELECT bo.name AS Buyer, mo.name AS Supplier, br.title AS Requirement, i.status AS Status, i.request_date AS "Requested Date"
        FROM introductions i JOIN organisations bo ON bo.id = i.buyer_org_id JOIN organisations mo ON mo.id = i.msme_org_id JOIN buyer_requirements br ON br.id = i.requirement_id
      `).all() as Record<string, unknown>[];
    } else {
      title = type === 'outcome_verification' ? 'Outcome Verification Report' : 'Procurement Pipeline & Outcomes Report';
      columns = ['Opportunity', 'Buyer', 'Supplier', 'Stage', 'Value INR', 'Evidence Status'];
      rows = db.prepare(`
        SELECT po.title AS Opportunity, bo.name AS Buyer, mo.name AS Supplier, po.current_stage AS Stage,
               po.estimated_value_inr AS "Value INR", po.evidence_status AS "Evidence Status"
        FROM procurement_opportunities po JOIN organisations bo ON bo.id = po.buyer_org_id JOIN organisations mo ON mo.id = po.msme_org_id
      `).all() as Record<string, unknown>[];
    }

    if (format === 'csv') {
      writeAuditLog({
        actorUserId: admin.id,
        actorEmail: admin.email,
        actorRole: admin.role,
        orgId: admin.org_id,
        action: 'REPORT_CSV_EXPORTED',
        entityType: 'report',
        entityId: type,
        details: { rowCount: rows.length },
        ipAddress: req.ip || '',
      });
      const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const csvLines = [columns.map(escape).join(','), ...rows.map((r) => columns.map((c) => escape(r[c])).join(','))];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="vendorbridge_${type}.csv"`);
      res.send(csvLines.join('\n'));
      return;
    }

    res.json({
      title,
      generatedAt: new Date().toISOString(),
      organisation: admin.org_name,
      columns,
      rows,
    });
  });

  app.get('/api/admin/audit-logs', requireRole('admin'), (_req, res) => {
    const logs = db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200`).all() as Record<string, unknown>[];
    res.json({
      logs: logs.map((l) => ({ ...l, details: JSON.parse(String(l.details_json ?? '{}')) })),
    });
  });
}
