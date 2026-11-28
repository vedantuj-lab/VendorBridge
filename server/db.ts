import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOAD_DIR = path.resolve(DATA_DIR, 'private_uploads');
const DB_PATH = path.resolve(DATA_DIR, 'vendorbridge.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organisations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('msme','buyer','vdp_admin')),
      industry TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      district TEXT NOT NULL DEFAULT '',
      udyam_number TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK(verification_status IN ('pending','verified','rejected')),
      is_synthetic INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('msme','buyer','admin')),
      designation TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','pending_verification','suspended','deactivated')),
      email_verified INTEGER NOT NULL DEFAULT 0,
      is_synthetic INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS public_opportunities (
      id TEXT PRIMARY KEY,
      ref_number TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      procuring_entity TEXT NOT NULL,
      category TEXT NOT NULL,
      closing_date TEXT NOT NULL,
      source_name TEXT NOT NULL,
      source_url TEXT NOT NULL,
      retrieved_date TEXT NOT NULL,
      last_checked TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      provenance_note TEXT NOT NULL DEFAULT 'Official Public Portal Export'
    );

    CREATE TABLE IF NOT EXISTS msme_profiles (
      org_id TEXT PRIMARY KEY REFERENCES organisations(id) ON DELETE CASCADE,
      owner_name TEXT NOT NULL,
      business_name TEXT NOT NULL,
      legal_form TEXT NOT NULL DEFAULT 'Proprietorship',
      year_established INTEGER NOT NULL DEFAULT 2018,
      employees_count INTEGER NOT NULL DEFAULT 15,
      annual_turnover TEXT NOT NULL DEFAULT '',
      overview TEXT NOT NULL DEFAULT '',
      industry TEXT NOT NULL DEFAULT '',
      categories_json TEXT NOT NULL DEFAULT '[]',
      capabilities_json TEXT NOT NULL DEFAULT '[]',
      production_capacity_monthly INTEGER NOT NULL DEFAULT 0,
      capacity_unit TEXT NOT NULL DEFAULT 'units/month',
      manufacturing_locations_json TEXT NOT NULL DEFAULT '[]',
      delivery_locations_json TEXT NOT NULL DEFAULT '[]',
      certifications_json TEXT NOT NULL DEFAULT '[]',
      previous_experience TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      contact_phone TEXT NOT NULL DEFAULT '',
      website TEXT NOT NULL DEFAULT '',
      consent_buyer_visibility INTEGER NOT NULL DEFAULT 1,
      profile_completion_pct INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      technical_specs TEXT NOT NULL DEFAULT '',
      available_capacity INTEGER NOT NULL DEFAULT 0,
      capacity_unit TEXT NOT NULL DEFAULT 'units/month',
      moq INTEGER NOT NULL DEFAULT 1,
      max_oq INTEGER NOT NULL DEFAULT 10000,
      lead_time_days INTEGER NOT NULL DEFAULT 14,
      delivery_locations_json TEXT NOT NULL DEFAULT '[]',
      certifications_json TEXT NOT NULL DEFAULT '[]',
      price_range TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
      is_synthetic INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      storage_path TEXT NOT NULL,
      expiry_date TEXT,
      status TEXT NOT NULL DEFAULT 'uploaded' CHECK(status IN ('not_uploaded','uploaded','under_review','verified','rejected','expired')),
      reviewer_id TEXT,
      reviewer_name TEXT,
      review_comments TEXT,
      uploaded_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS readiness_snapshots (
      org_id TEXT PRIMARY KEY REFERENCES organisations(id) ON DELETE CASCADE,
      overall_score INTEGER NOT NULL DEFAULT 0,
      business_score INTEGER NOT NULL DEFAULT 0,
      product_score INTEGER NOT NULL DEFAULT 0,
      capacity_score INTEGER NOT NULL DEFAULT 0,
      document_score INTEGER NOT NULL DEFAULT 0,
      delivery_score INTEGER NOT NULL DEFAULT 0,
      experience_score INTEGER NOT NULL DEFAULT 0,
      breakdown_json TEXT NOT NULL DEFAULT '[]',
      completed_items_json TEXT NOT NULL DEFAULT '[]',
      missing_items_json TEXT NOT NULL DEFAULT '[]',
      calculated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      reason TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('high','medium','low')),
      related_requirement TEXT NOT NULL DEFAULT 'General Procurement Readiness',
      suggested_action TEXT NOT NULL,
      requires_verification INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','submitted','completed')),
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS mentors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      expertise TEXT NOT NULL,
      experience_years INTEGER NOT NULL,
      bio TEXT NOT NULL,
      organisation TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS mentor_assignments (
      id TEXT PRIMARY KEY,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      mentor_id TEXT NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
      programme_id TEXT,
      assigned_by TEXT NOT NULL,
      assigned_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mentor_tasks (
      id TEXT PRIMARY KEY,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      mentor_id TEXT NOT NULL REFERENCES mentors(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      deadline TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','in_progress','submitted','under_review','completed','overdue')),
      mentor_comments TEXT NOT NULL DEFAULT '',
      msme_submission_notes TEXT NOT NULL DEFAULT '',
      resource_title TEXT NOT NULL DEFAULT '',
      resource_url TEXT NOT NULL DEFAULT '',
      meeting_info TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS buyer_profiles (
      org_id TEXT PRIMARY KEY REFERENCES organisations(id) ON DELETE CASCADE,
      organisation_name TEXT NOT NULL,
      organisation_type TEXT NOT NULL,
      industry TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      designation TEXT NOT NULL,
      official_email TEXT NOT NULL,
      phone TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      procurement_focus TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'pending',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS buyer_requirements (
      id TEXT PRIMARY KEY,
      buyer_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      technical_specs TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'units',
      min_supplier_capacity INTEGER NOT NULL DEFAULT 0,
      mandatory_certifications_json TEXT NOT NULL DEFAULT '[]',
      preferred_certifications_json TEXT NOT NULL DEFAULT '[]',
      delivery_location TEXT NOT NULL,
      delivery_deadline TEXT NOT NULL,
      mandatory_conditions_json TEXT NOT NULL DEFAULT '[]',
      preferred_conditions_json TEXT NOT NULL DEFAULT '[]',
      additional_documentation TEXT NOT NULL DEFAULT '',
      closing_date TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'public' CHECK(visibility IN ('public','vdp_only','invited')),
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','closed','archived')),
      is_synthetic INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS match_results (
      id TEXT PRIMARY KEY,
      requirement_id TEXT NOT NULL REFERENCES buyer_requirements(id) ON DELETE CASCADE,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      overall_score REAL NOT NULL,
      product_score REAL NOT NULL,
      capacity_score REAL NOT NULL,
      document_score REAL NOT NULL,
      location_score REAL NOT NULL,
      delivery_score REAL NOT NULL,
      classification TEXT NOT NULL,
      mandatory_passed INTEGER NOT NULL,
      mandatory_checks_json TEXT NOT NULL DEFAULT '[]',
      matched_capabilities_json TEXT NOT NULL DEFAULT '[]',
      missing_capabilities_json TEXT NOT NULL DEFAULT '[]',
      evidence_status TEXT NOT NULL,
      explanation TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(requirement_id, msme_org_id)
    );

    CREATE TABLE IF NOT EXISTS introductions (
      id TEXT PRIMARY KEY,
      requirement_id TEXT NOT NULL REFERENCES buyer_requirements(id) ON DELETE CASCADE,
      buyer_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      requested_by TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','accepted','rejected','additional_info_required','closed')),
      communication_history_json TEXT NOT NULL DEFAULT '[]',
      request_date TEXT NOT NULL,
      response_date TEXT
    );

    CREATE TABLE IF NOT EXISTS buyer_feedback (
      id TEXT PRIMARY KEY,
      introduction_id TEXT NOT NULL REFERENCES introductions(id) ON DELETE CASCADE,
      buyer_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      technical_suitability INTEGER NOT NULL,
      product_suitability INTEGER NOT NULL,
      capacity_suitability INTEGER NOT NULL,
      documentation_completeness INTEGER NOT NULL,
      delivery_suitability INTEGER NOT NULL,
      communication_rating INTEGER NOT NULL,
      general_feedback TEXT NOT NULL,
      dispute_status TEXT NOT NULL DEFAULT 'none' CHECK(dispute_status IN ('none','disputed','resolved')),
      admin_resolution_notes TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vdp_programmes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      organiser_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      organiser_name TEXT NOT NULL,
      industry TEXT NOT NULL,
      objectives TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      venue TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('online','offline','hybrid')),
      participating_buyers_json TEXT NOT NULL DEFAULT '[]',
      participant_limit INTEGER NOT NULL DEFAULT 50,
      eligibility_requirements TEXT NOT NULL DEFAULT '',
      mentors_json TEXT NOT NULL DEFAULT '[]',
      coordinators_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','registration_open','in_progress','completed','cancelled')),
      is_synthetic INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS programme_participants (
      id TEXT PRIMARY KEY,
      programme_id TEXT NOT NULL REFERENCES vdp_programmes(id) ON DELETE CASCADE,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      application_status TEXT NOT NULL DEFAULT 'applied' CHECK(application_status IN ('applied','approved','rejected')),
      rejection_reason TEXT,
      mentor_id TEXT,
      registered_at TEXT NOT NULL,
      UNIQUE(programme_id, msme_org_id)
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id TEXT PRIMARY KEY,
      programme_id TEXT NOT NULL REFERENCES vdp_programmes(id) ON DELETE CASCADE,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      session_name TEXT NOT NULL,
      session_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present','absent','excused')),
      confirmed_by TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS procurement_opportunities (
      id TEXT PRIMARY KEY,
      requirement_id TEXT NOT NULL REFERENCES buyer_requirements(id) ON DELETE CASCADE,
      buyer_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      msme_org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      introduction_id TEXT REFERENCES introductions(id),
      title TEXT NOT NULL,
      current_stage TEXT NOT NULL DEFAULT 'Opportunity identified',
      estimated_value_inr INTEGER NOT NULL DEFAULT 0,
      evidence_status TEXT NOT NULL DEFAULT 'Not verified' CHECK(evidence_status IN ('Supplier-reported','Buyer-confirmed','Document-verified','Disputed','Not verified')),
      evidence_document_id TEXT,
      evidence_notes TEXT NOT NULL DEFAULT '',
      stage_history_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      org_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      in_app_enabled INTEGER NOT NULL DEFAULT 1,
      email_digest_enabled INTEGER NOT NULL DEFAULT 0,
      match_alerts INTEGER NOT NULL DEFAULT 1,
      introduction_alerts INTEGER NOT NULL DEFAULT 1,
      document_alerts INTEGER NOT NULL DEFAULT 1,
      mentorship_alerts INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      org_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      organisation TEXT NOT NULL,
      role_interest TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function newId(prefix = ''): string {
  return prefix ? `${prefix}_${crypto.randomUUID()}` : crypto.randomUUID();
}
