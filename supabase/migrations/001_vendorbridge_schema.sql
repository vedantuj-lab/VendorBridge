-- VendorBridge PostgreSQL / Supabase Schema & Row Level Security (RLS)
-- Compatible with PostgreSQL 15+ and Supabase Auth (auth.uid())

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.organisations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('msme', 'buyer', 'vdp_admin')),
  industry TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  udyam_number TEXT DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('msme', 'buyer', 'admin')),
  designation TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_verification', 'suspended', 'deactivated')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.msme_profiles (
  org_id UUID PRIMARY KEY REFERENCES public.organisations(id) ON DELETE CASCADE,
  owner_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  legal_form TEXT NOT NULL DEFAULT 'Proprietorship',
  year_established INT,
  employees_count INT DEFAULT 0,
  annual_turnover TEXT DEFAULT '',
  overview TEXT DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  production_capacity_monthly NUMERIC NOT NULL DEFAULT 0,
  capacity_unit TEXT NOT NULL DEFAULT 'units/month',
  manufacturing_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  delivery_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  previous_experience TEXT DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT NOT NULL DEFAULT '',
  website TEXT DEFAULT '',
  consent_buyer_visibility BOOLEAN NOT NULL DEFAULT TRUE,
  profile_completion_pct INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  technical_specs TEXT NOT NULL DEFAULT '',
  available_capacity NUMERIC NOT NULL DEFAULT 0,
  capacity_unit TEXT NOT NULL DEFAULT 'units/month',
  moq INT NOT NULL DEFAULT 1,
  max_oq INT NOT NULL DEFAULT 10000,
  lead_time_days INT NOT NULL DEFAULT 14,
  delivery_locations JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  price_range TEXT NOT NULL DEFAULT '',
  image_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  storage_path TEXT NOT NULL,
  expiry_date DATE,
  status TEXT NOT NULL DEFAULT 'uploaded' CHECK (status IN ('not_uploaded', 'uploaded', 'under_review', 'verified', 'rejected', 'expired')),
  reviewer_id UUID REFERENCES public.users(id),
  reviewer_name TEXT,
  review_comments TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.buyer_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  technical_specs TEXT NOT NULL DEFAULT '',
  quantity NUMERIC NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'units',
  min_supplier_capacity NUMERIC NOT NULL DEFAULT 0,
  mandatory_certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  delivery_location TEXT NOT NULL,
  delivery_deadline DATE,
  mandatory_conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
  additional_documentation TEXT DEFAULT '',
  closing_date DATE,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'vdp_only', 'invited')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed', 'archived')),
  is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.introductions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id UUID NOT NULL REFERENCES public.buyer_requirements(id) ON DELETE CASCADE,
  buyer_org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  msme_org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  requested_by UUID REFERENCES public.users(id),
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'accepted', 'rejected', 'additional_info_required', 'closed')),
  communication_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  request_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  response_date TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.procurement_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requirement_id UUID NOT NULL REFERENCES public.buyer_requirements(id) ON DELETE CASCADE,
  buyer_org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  msme_org_id UUID NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  introduction_id UUID REFERENCES public.introductions(id),
  title TEXT NOT NULL,
  current_stage TEXT NOT NULL DEFAULT 'Opportunity identified',
  estimated_value_inr NUMERIC NOT NULL DEFAULT 0,
  evidence_status TEXT NOT NULL DEFAULT 'Not verified',
  evidence_document_id UUID REFERENCES public.documents(id),
  evidence_notes TEXT DEFAULT '',
  stage_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.users(id),
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  org_id UUID REFERENCES public.organisations(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security on all core tables
ALTER TABLE public.organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.msme_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.introductions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.procurement_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION public.current_user_org_id()
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT org_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- Organisation isolation policies
CREATE POLICY "org_isolation_msme_profiles" ON public.msme_profiles
  FOR ALL USING (
    org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
    OR (public.current_user_role() = 'buyer' AND consent_buyer_visibility = TRUE)
  )
  WITH CHECK (org_id = public.current_user_org_id() OR public.current_user_role() = 'admin');

CREATE POLICY "org_isolation_products" ON public.products
  FOR ALL USING (
    org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
    OR (public.current_user_role() = 'buyer' AND status = 'active')
  )
  WITH CHECK (org_id = public.current_user_org_id() OR public.current_user_role() = 'admin');

CREATE POLICY "private_documents_access" ON public.documents
  FOR ALL USING (
    org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
    OR (
      public.current_user_role() = 'buyer'
      AND EXISTS (
        SELECT 1 FROM public.introductions i
        WHERE i.msme_org_id = documents.org_id
          AND i.buyer_org_id = public.current_user_org_id()
          AND i.status = 'accepted'
      )
    )
  )
  WITH CHECK (org_id = public.current_user_org_id() OR public.current_user_role() = 'admin');

CREATE POLICY "buyer_requirements_policy" ON public.buyer_requirements
  FOR ALL USING (
    buyer_org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
    OR status = 'published'
  )
  WITH CHECK (buyer_org_id = public.current_user_org_id() OR public.current_user_role() = 'admin');

CREATE POLICY "introductions_party_access" ON public.introductions
  FOR ALL USING (
    buyer_org_id = public.current_user_org_id()
    OR msme_org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
  )
  WITH CHECK (
    buyer_org_id = public.current_user_org_id()
    OR msme_org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
  );

CREATE POLICY "opportunities_party_access" ON public.procurement_opportunities
  FOR ALL USING (
    buyer_org_id = public.current_user_org_id()
    OR msme_org_id = public.current_user_org_id()
    OR public.current_user_role() = 'admin'
  );

CREATE POLICY "audit_logs_admin_only" ON public.audit_logs
  FOR SELECT USING (public.current_user_role() = 'admin');
