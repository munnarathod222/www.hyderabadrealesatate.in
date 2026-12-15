-- PropMart v3: Independent House Support + Admin-Defined Real Vastu
ALTER TABLE properties DROP CONSTRAINT IF EXISTS properties_property_type_check;
ALTER TABLE properties
  ADD CONSTRAINT properties_property_type_check
  CHECK (property_type IN ('apartment', 'villa', 'independent_house', 'plot', 'commercial'));

ALTER TABLE properties ADD COLUMN IF NOT EXISTS vastu_details jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE units ADD COLUMN IF NOT EXISTS vastu_details jsonb NOT NULL DEFAULT '{}'::jsonb;
