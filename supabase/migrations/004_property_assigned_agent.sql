-- PropMart v4: Assign Sales Executive per Property
ALTER TABLE properties ADD COLUMN IF NOT EXISTS assigned_agent_id uuid REFERENCES users(id) ON DELETE SET NULL;
