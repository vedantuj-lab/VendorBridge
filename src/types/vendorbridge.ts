export type UserRole = 'msme' | 'buyer' | 'admin';

export type UserStatus = 'active' | 'pending_verification' | 'suspended' | 'deactivated';

export type OrgVerificationStatus = 'pending' | 'verified' | 'rejected';

export type DocumentStatus =
  | 'not_uploaded'
  | 'uploaded'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'expired';

export type DocumentCategory =
  | 'Udyam certificate'
  | 'GST documentation'
  | 'Business identity'
  | 'Quality certificates'
  | 'Product certifications'
  | 'Factory documentation'
  | 'Financial documents'
  | 'Previous work orders'
  | 'Other supporting documents';

export type TaskStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'completed'
  | 'overdue';

export type MatchClassification =
  | 'Strong capability match'
  | 'Potential match – verification required'
  | 'Mandatory requirement missing'
  | 'Insufficient information';

export type IntroductionStatus =
  | 'requested'
  | 'accepted'
  | 'rejected'
  | 'additional_info_required'
  | 'closed';

export type ProcurementStage =
  | 'Opportunity identified'
  | 'Introduction requested'
  | 'Introduction accepted'
  | 'Technical discussion'
  | 'Quotation requested'
  | 'Quotation submitted'
  | 'Bid submitted'
  | 'Under evaluation'
  | 'Order awarded'
  | 'Order not awarded'
  | 'Withdrawn'
  | 'Cancelled'
  | 'Delivered'
  | 'Closed';

export type EvidenceStatus =
  | 'Supplier-reported'
  | 'Buyer-confirmed'
  | 'Document-verified'
  | 'Disputed'
  | 'Not verified';

export type ProgrammeStatus =
  | 'draft'
  | 'published'
  | 'registration_open'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface AuthUser {
  id: string;
  org_id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  designation: string;
  status: UserStatus;
  email_verified: boolean;
  is_synthetic: boolean;
  org_name: string;
  org_verification_status: OrgVerificationStatus;
}

export interface MsmeProfile {
  org_id: string;
  owner_name: string;
  business_name: string;
  legal_form: string;
  year_established: number;
  employees_count: number;
  annual_turnover: string;
  overview: string;
  industry: string;
  categories: string[];
  capabilities: string[];
  production_capacity_monthly: number;
  capacity_unit: string;
  manufacturing_locations: string[];
  delivery_locations: string[];
  certifications: string[];
  previous_experience: string;
  contact_email: string;
  contact_phone: string;
  website: string;
  udyam_number: string;
  state: string;
  district: string;
  consent_buyer_visibility: boolean;
  profile_completion_pct: number;
  verification_status: OrgVerificationStatus;
  is_synthetic: boolean;
  updated_at: string;
}

export interface ProductItem {
  id: string;
  org_id: string;
  name: string;
  category: string;
  description: string;
  technical_specs: string;
  available_capacity: number;
  capacity_unit: string;
  moq: number;
  max_oq: number;
  lead_time_days: number;
  delivery_locations: string[];
  certifications: string[];
  price_range: string;
  image_url: string;
  status: 'active' | 'inactive';
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface SupplierDocument {
  id: string;
  org_id: string;
  name: string;
  category: DocumentCategory;
  file_name: string;
  mime_type: string;
  file_size: number;
  expiry_date: string | null;
  status: DocumentStatus;
  reviewer_id: string | null;
  reviewer_name: string | null;
  review_comments: string | null;
  uploaded_at: string;
  updated_at: string;
}

export interface ReadinessSnapshot {
  org_id: string;
  overall_score: number;
  business_score: number;
  product_score: number;
  capacity_score: number;
  document_score: number;
  delivery_score: number;
  experience_score: number;
  breakdown: {
    area: string;
    score: number;
    status: 'Verified' | 'Supplier-declared' | 'Under review' | 'Missing' | 'Expired';
    detail: string;
  }[];
  completed_items: string[];
  missing_items: string[];
  calculated_at: string;
}

export interface RecommendationItem {
  id: string;
  org_id: string;
  title: string;
  description: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  related_requirement: string;
  suggested_action: string;
  requires_verification: boolean;
  status: 'open' | 'submitted' | 'completed';
  created_at: string;
  completed_at: string | null;
}

export interface MentorProfile {
  id: string;
  name: string;
  email: string;
  expertise: string;
  experience_years: number;
  bio: string;
  organisation: string;
  active: boolean;
}

export interface MentorTask {
  id: string;
  msme_org_id: string;
  msme_name?: string;
  mentor_id: string;
  mentor_name?: string;
  title: string;
  description: string;
  deadline: string;
  status: TaskStatus;
  mentor_comments: string;
  msme_submission_notes: string;
  resource_title: string;
  resource_url: string;
  meeting_info: string;
  created_at: string;
  updated_at: string;
}

export interface BuyerProfile {
  org_id: string;
  organisation_name: string;
  organisation_type: string;
  industry: string;
  contact_name: string;
  designation: string;
  official_email: string;
  phone: string;
  state: string;
  district: string;
  procurement_focus: string;
  verification_status: OrgVerificationStatus;
  is_synthetic: boolean;
  updated_at: string;
}

export interface BuyerRequirement {
  id: string;
  buyer_org_id: string;
  buyer_org_name?: string;
  title: string;
  category: string;
  description: string;
  technical_specs: string;
  quantity: number;
  unit: string;
  min_supplier_capacity: number;
  mandatory_certifications: string[];
  preferred_certifications: string[];
  delivery_location: string;
  delivery_deadline: string;
  mandatory_conditions: string[];
  preferred_conditions: string[];
  additional_documentation: string;
  closing_date: string;
  visibility: 'public' | 'vdp_only' | 'invited';
  status: 'draft' | 'published' | 'closed' | 'archived';
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
}

export interface MandatoryCheckResult {
  condition: string;
  passed: boolean;
  detail: string;
}

export interface MatchResult {
  id: string;
  requirement_id: string;
  requirement_title?: string;
  buyer_org_id?: string;
  buyer_org_name?: string;
  msme_org_id: string;
  msme_name?: string;
  msme_state?: string;
  msme_district?: string;
  overall_score: number;
  product_score: number;
  capacity_score: number;
  document_score: number;
  location_score: number;
  delivery_score: number;
  classification: MatchClassification;
  mandatory_passed: boolean;
  mandatory_checks: MandatoryCheckResult[];
  matched_capabilities: string[];
  missing_capabilities: string[];
  evidence_status: string;
  explanation: string;
  updated_at: string;
}

export interface IntroductionMessage {
  sender_role: UserRole;
  sender_name: string;
  message: string;
  timestamp: string;
}

export interface IntroductionRecord {
  id: string;
  requirement_id: string;
  requirement_title?: string;
  buyer_org_id: string;
  buyer_org_name?: string;
  msme_org_id: string;
  msme_name?: string;
  requested_by: string;
  message: string;
  status: IntroductionStatus;
  communication_history: IntroductionMessage[];
  request_date: string;
  response_date: string | null;
}

export interface BuyerFeedbackRecord {
  id: string;
  introduction_id: string;
  buyer_org_id: string;
  buyer_org_name?: string;
  msme_org_id: string;
  msme_name?: string;
  technical_suitability: number;
  product_suitability: number;
  capacity_suitability: number;
  documentation_completeness: number;
  delivery_suitability: number;
  communication_rating: number;
  general_feedback: string;
  dispute_status: 'none' | 'disputed' | 'resolved';
  admin_resolution_notes: string | null;
  created_at: string;
}

export interface VdpProgramme {
  id: string;
  name: string;
  organiser_org_id: string;
  organiser_name: string;
  industry: string;
  objectives: string;
  start_date: string;
  end_date: string;
  venue: string;
  mode: 'online' | 'offline' | 'hybrid';
  participating_buyers: string[];
  participant_limit: number;
  eligibility_requirements: string;
  mentors: string[];
  coordinators: string[];
  status: ProgrammeStatus;
  is_synthetic: boolean;
  created_at: string;
  participant_count?: number;
}

export interface ProgrammeParticipant {
  id: string;
  programme_id: string;
  programme_name?: string;
  msme_org_id: string;
  msme_name?: string;
  msme_state?: string;
  msme_industry?: string;
  application_status: 'applied' | 'approved' | 'rejected';
  rejection_reason: string | null;
  mentor_id: string | null;
  mentor_name?: string | null;
  registered_at: string;
}

export interface AttendanceRecord {
  id: string;
  programme_id: string;
  programme_name?: string;
  msme_org_id: string;
  msme_name?: string;
  session_name: string;
  session_date: string;
  status: 'present' | 'absent' | 'excused';
  confirmed_by: string;
  notes: string;
}

export interface StageHistoryEntry {
  previous_stage: ProcurementStage | null;
  new_stage: ProcurementStage;
  date: string;
  user_name: string;
  user_role: UserRole;
  notes: string;
  supporting_evidence: string;
}

export interface ProcurementOpportunity {
  id: string;
  requirement_id: string;
  requirement_title?: string;
  buyer_org_id: string;
  buyer_org_name?: string;
  msme_org_id: string;
  msme_name?: string;
  introduction_id: string | null;
  title: string;
  current_stage: ProcurementStage;
  estimated_value_inr: number;
  evidence_status: EvidenceStatus;
  evidence_document_id: string | null;
  evidence_notes: string;
  stage_history: StageHistoryEntry[];
  updated_at: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  org_id: string;
  event_type: string;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor_user_id: string | null;
  actor_email: string;
  actor_role: string;
  org_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  ip_address: string;
  created_at: string;
}

export interface SystemConfigStatus {
  mode: 'local_sqlite' | 'supabase_postgres';
  demoModeEnabled: boolean;
  adminClaimAvailable: boolean;
  adminInviteRequired: boolean;
  supabaseConfigured: boolean;
  emailProviderConfigured: boolean;
  storageProvider: 'local_private_disk' | 'supabase_storage';
}

export interface PublicOpportunity {
  id: string;
  ref_number: string;
  title: string;
  procuring_entity: string;
  category: string;
  closing_date: string;
  source_name: string;
  source_url: string;
  retrieved_date: string;
  last_checked: string;
  status: string;
  provenance_note: string;
}

