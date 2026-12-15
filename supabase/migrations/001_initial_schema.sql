-- PropMart: Amazon-Style Real Estate Storefront + CRM & Admin Portal
-- Supabase-Compatible PostgreSQL Schema, Two-Way Inventory Trigger & Row-Level Security (RLS)

-- Helper functions for RBAC inside PostgreSQL / Supabase RLS
CREATE OR REPLACE FUNCTION app_current_user_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_current_user_role() RETURNS text AS $$
  SELECT COALESCE(NULLIF(current_setting('app.current_user_role', true), ''), 'buyer');
$$ LANGUAGE sql STABLE;

-- 1. Users (Public Buyers, Sales Agents, Super Admins)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  name text NOT NULL,
  phone text,
  role text NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer', 'sales_agent', 'super_admin')),
  password_hash text NOT NULL,
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Properties
CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  developer_name text NOT NULL,
  property_type text NOT NULL CHECK (property_type IN ('apartment', 'villa', 'plot', 'commercial')),
  locality text NOT NULL,
  city text NOT NULL DEFAULT 'Hyderabad',
  address text NOT NULL,
  possession_status text NOT NULL CHECK (possession_status IN ('ready_to_move', 'under_construction', 'new_launch')),
  possession_date text NOT NULL,
  rera_id text NOT NULL,
  rera_verified boolean NOT NULL DEFAULT true,
  base_price bigint NOT NULL,
  price_per_sqft integer NOT NULL,
  carpet_area_sqft integer NOT NULL,
  super_builtup_sqft integer NOT NULL,
  loading_pct numeric(5,2) NOT NULL DEFAULT 22.0,
  facing text NOT NULL CHECK (facing IN ('East', 'West', 'North', 'South', 'North-East')),
  bhk_config text NOT NULL,
  bedrooms integer NOT NULL DEFAULT 3,
  bathrooms integer NOT NULL DEFAULT 3,
  parking_slots integer NOT NULL DEFAULT 2,
  monthly_maintenance integer NOT NULL DEFAULT 4500,
  rating numeric(2,1) NOT NULL DEFAULT 4.8,
  review_count integer NOT NULL DEFAULT 124,
  amenities jsonb NOT NULL DEFAULT '[]'::jsonb,
  highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  description text NOT NULL,
  flash_deal_title text,
  flash_deal_expires_at timestamptz,
  price_drop_amount bigint NOT NULL DEFAULT 0,
  is_top_seller boolean NOT NULL DEFAULT false,
  views_today integer NOT NULL DEFAULT 12,
  available_units_count integer NOT NULL DEFAULT 0,
  total_units_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Property Media (Images, Videos, Floor Plans, Brochures)
CREATE TABLE IF NOT EXISTS property_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video', 'floor_plan', 'brochure_pdf')),
  url text NOT NULL,
  storage_key text,
  title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Leads (CRM Pipeline)
CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  property_id uuid REFERENCES properties(id) ON DELETE SET NULL,
  assigned_agent_id uuid REFERENCES users(id) ON DELETE SET NULL,
  stage text NOT NULL DEFAULT 'new_lead' CHECK (
    stage IN (
      'new_lead',
      'contacted',
      'site_visit_scheduled',
      'site_visit_done',
      'negotiation',
      'closed_won',
      'closed_lost'
    )
  ),
  lead_source text NOT NULL DEFAULT 'manual' CHECK (
    lead_source IN ('site_visit', 'brochure_otp', 'callback', 'whatsapp_cart', 'manual')
  ),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  deal_value bigint NOT NULL DEFAULT 0,
  next_followup_at timestamptz,
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Units (Live Unit Matrix)
CREATE TABLE IF NOT EXISTS units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  tower_or_phase text NOT NULL,
  floor_or_row integer NOT NULL,
  unit_number text NOT NULL,
  unit_type text NOT NULL,
  carpet_area_sqft integer NOT NULL,
  super_builtup_sqft integer NOT NULL,
  facing text NOT NULL,
  price bigint NOT NULL,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'blocked', 'sold')),
  blocked_by_lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Site Visits
CREATE TABLE IF NOT EXISTS site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  visit_date text NOT NULL,
  time_slot text NOT NULL,
  visit_mode text NOT NULL CHECK (visit_mode IN ('in_person', 'cab_pickup', 'video_tour')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Lead Activities (Unified Chronological Timeline)
CREATE TABLE IF NOT EXISTS lead_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  activity_type text NOT NULL CHECK (
    activity_type IN (
      'stage_change',
      'note',
      'slot_booked',
      'brochure_unlocked',
      'whatsapp_sent',
      'unit_blocked',
      'cart_shared',
      'callback_requested'
    )
  ),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Comparison Carts (Shareable WhatsApp Shortlists)
CREATE TABLE IF NOT EXISTS comparison_carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  share_code text NOT NULL UNIQUE,
  property_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  views_count integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. OTP Verifications (Gated Brochure Download)
CREATE TABLE IF NOT EXISTS otp_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_properties_type ON properties(property_type);
CREATE INDEX IF NOT EXISTS idx_properties_locality ON properties(locality);
CREATE INDEX IF NOT EXISTS idx_units_property_id ON units(property_id);
CREATE INDEX IF NOT EXISTS idx_leads_stage ON leads(stage);
CREATE INDEX IF NOT EXISTS idx_leads_agent ON leads(assigned_agent_id);
CREATE INDEX IF NOT EXISTS idx_lead_activities_lead ON lead_activities(lead_id);

-- Two-Way Inventory Sync Trigger: keeps properties.available_units_count & total_units_count accurate
CREATE OR REPLACE FUNCTION sync_property_unit_counts() RETURNS TRIGGER AS $$
DECLARE
  target_property_id uuid;
BEGIN
  target_property_id := COALESCE(NEW.property_id, OLD.property_id);
  UPDATE properties
  SET
    available_units_count = (
      SELECT COUNT(*) FROM units WHERE property_id = target_property_id AND status = 'available'
    ),
    total_units_count = (
      SELECT COUNT(*) FROM units WHERE property_id = target_property_id
    ),
    updated_at = now()
  WHERE id = target_property_id;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_property_unit_counts ON units;
CREATE TRIGGER trg_sync_property_unit_counts
AFTER INSERT OR UPDATE OR DELETE ON units
FOR EACH ROW EXECUTE FUNCTION sync_property_unit_counts();

-- Row-Level Security (RLS) Policies
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_activities ENABLE ROW LEVEL SECURITY;

-- Public read for storefront catalog
DROP POLICY IF EXISTS properties_public_read ON properties;
CREATE POLICY properties_public_read ON properties FOR SELECT USING (true);

DROP POLICY IF EXISTS properties_admin_write ON properties;
CREATE POLICY properties_admin_write ON properties FOR ALL
  USING (app_current_user_role() = 'super_admin')
  WITH CHECK (app_current_user_role() = 'super_admin');

DROP POLICY IF EXISTS media_public_read ON property_media;
CREATE POLICY media_public_read ON property_media FOR SELECT USING (true);

DROP POLICY IF EXISTS media_admin_write ON property_media;
CREATE POLICY media_admin_write ON property_media FOR ALL
  USING (app_current_user_role() = 'super_admin')
  WITH CHECK (app_current_user_role() = 'super_admin');

DROP POLICY IF EXISTS units_public_read ON units;
CREATE POLICY units_public_read ON units FOR SELECT USING (true);

DROP POLICY IF EXISTS units_staff_write ON units;
CREATE POLICY units_staff_write ON units FOR ALL
  USING (app_current_user_role() IN ('sales_agent', 'super_admin'))
  WITH CHECK (app_current_user_role() IN ('sales_agent', 'super_admin'));

-- CRM Leads: Super Admins see all; Sales Agents see assigned leads; Public can insert via lead capture
DROP POLICY IF EXISTS leads_rbac_select ON leads;
CREATE POLICY leads_rbac_select ON leads FOR SELECT
  USING (
    app_current_user_role() = 'super_admin'
    OR (app_current_user_role() = 'sales_agent' AND assigned_agent_id = app_current_user_id())
  );

DROP POLICY IF EXISTS leads_rbac_update ON leads;
CREATE POLICY leads_rbac_update ON leads FOR UPDATE
  USING (
    app_current_user_role() = 'super_admin'
    OR (app_current_user_role() = 'sales_agent' AND assigned_agent_id = app_current_user_id())
  );

DROP POLICY IF EXISTS leads_public_insert ON leads;
CREATE POLICY leads_public_insert ON leads FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS site_visits_rbac ON site_visits;
CREATE POLICY site_visits_rbac ON site_visits FOR ALL
  USING (
    app_current_user_role() = 'super_admin'
    OR EXISTS (
      SELECT 1 FROM leads l WHERE l.id = site_visits.lead_id AND l.assigned_agent_id = app_current_user_id()
    )
  )
  WITH CHECK (true);

DROP POLICY IF EXISTS activities_rbac ON lead_activities;
CREATE POLICY activities_rbac ON lead_activities FOR ALL
  USING (
    app_current_user_role() = 'super_admin'
    OR EXISTS (
      SELECT 1 FROM leads l WHERE l.id = lead_activities.lead_id AND l.assigned_agent_id = app_current_user_id()
    )
  )
  WITH CHECK (true);
