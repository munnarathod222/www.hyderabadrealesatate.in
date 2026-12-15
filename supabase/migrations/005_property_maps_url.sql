-- PropMart v5: Google Maps / Directions URL per Property
ALTER TABLE properties ADD COLUMN IF NOT EXISTS maps_url text;
