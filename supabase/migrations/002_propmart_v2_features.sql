-- PropMart v2 Production Features Migration
-- 1. Telangana Cost Sheet, Commute Hubs & 360 Panorama on properties
ALTER TABLE properties ADD COLUMN IF NOT EXISTS jurisdiction text NOT NULL DEFAULT 'ghmc';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS has_oc boolean NOT NULL DEFAULT true;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS govt_guideline_value bigint NOT NULL DEFAULT 0;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS car_parking_fee integer NOT NULL DEFAULT 400000;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS clubhouse_fee integer NOT NULL DEFAULT 250000;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS corpus_fund_per_sqft integer NOT NULL DEFAULT 75;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS legal_charges integer NOT NULL DEFAULT 35000;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS commute_hubs jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS panorama_url text;

-- 2. Sun-Path & Vastu Compliance on units
ALTER TABLE units ADD COLUMN IF NOT EXISTS compass_bearing integer NOT NULL DEFAULT 90;
ALTER TABLE units ADD COLUMN IF NOT EXISTS vastu_score integer NOT NULL DEFAULT 92;
ALTER TABLE units ADD COLUMN IF NOT EXISTS vastu_notes text NOT NULL DEFAULT '92% Vastu Compliant: East Entry, South-East Kitchen';

-- 3. Behavioral Buyer Intent Score on leads
ALTER TABLE leads ADD COLUMN IF NOT EXISTS intent_score integer NOT NULL DEFAULT 0;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS is_hot_lead boolean NOT NULL DEFAULT false;

-- 4. Buyer Events (Intent Scoring)
CREATE TABLE IF NOT EXISTS buyer_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES leads(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  property_id uuid REFERENCES properties(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('property_view', 'emi_calc', 'whatsapp_cart', 'cost_sheet_open')),
  points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. 14-Day Price Lock & 30-Day Price-Drop Protection
CREATE TABLE IF NOT EXISTS price_locks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  certificate_code text NOT NULL UNIQUE,
  locked_price bigint NOT NULL,
  expires_at timestamptz NOT NULL,
  price_drop_eligible boolean NOT NULL DEFAULT false,
  credited_amount bigint NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'claimed', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Branded Quotes & Cost Sheet PDFs
CREATE TABLE IF NOT EXISTS quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  unit_id uuid REFERENCES units(id) ON DELETE SET NULL,
  agent_id uuid REFERENCES users(id) ON DELETE SET NULL,
  base_price bigint NOT NULL,
  discount_amount bigint NOT NULL DEFAULT 0,
  all_inclusive_total bigint NOT NULL,
  milestones jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Commission & Payout Split Engine
CREATE TABLE IF NOT EXISTS commission_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  property_id uuid REFERENCES properties(id) ON DELETE SET NULL,
  deal_value bigint NOT NULL,
  gross_brokerage_pct numeric(5,2) NOT NULL DEFAULT 2.00,
  gross_brokerage_amount bigint NOT NULL,
  closing_agent_id uuid REFERENCES users(id) ON DELETE SET NULL,
  closing_agent_pct numeric(5,2) NOT NULL DEFAULT 50.00,
  presales_caller_name text NOT NULL DEFAULT 'Pre-Sales Desk',
  presales_pct numeric(5,2) NOT NULL DEFAULT 25.00,
  channel_partner_name text NOT NULL DEFAULT 'Direct / None',
  channel_partner_pct numeric(5,2) NOT NULL DEFAULT 25.00,
  milestone_1_status text NOT NULL DEFAULT 'pending' CHECK (milestone_1_status IN ('pending', 'released')),
  milestone_2_status text NOT NULL DEFAULT 'pending' CHECK (milestone_2_status IN ('pending', 'released')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Digital KYC, E-Stamp & Token Escrow Vault
CREATE TABLE IF NOT EXISTS kyc_deal_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL UNIQUE REFERENCES leads(id) ON DELETE CASCADE,
  property_id uuid REFERENCES properties(id) ON DELETE SET NULL,
  unit_id uuid REFERENCES units(id) ON DELETE SET NULL,
  token_amount bigint NOT NULL DEFAULT 100000,
  token_payment_ref text,
  token_paid_at timestamptz,
  pan_number text,
  aadhaar_last4 text,
  co_applicant_name text,
  co_applicant_pan text,
  id_proof_url text,
  pan_doc_url text,
  kyc_status text NOT NULL DEFAULT 'locked' CHECK (kyc_status IN ('locked', 'unlocked', 'submitted', 'verified')),
  created_at timestamptz NOT NULL DEFAULT now()
);
