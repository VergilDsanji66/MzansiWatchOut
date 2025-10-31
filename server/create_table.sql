-- SQL to create the blocks table in Supabase with multimedia support
-- Run this in your Supabase SQL Editor

CREATE TABLE blocks (
  id SERIAL PRIMARY KEY,
  block_index INTEGER NOT NULL UNIQUE,
  timestamp BIGINT NOT NULL,
  data JSONB NOT NULL,
  previous_hash TEXT NOT NULL,
  hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store multimedia files associated with reports
CREATE TABLE report_media (
  id SERIAL PRIMARY KEY,
  block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type VARCHAR(50) NOT NULL, -- 'image', 'video', 'audio', 'document'
  mime_type VARCHAR(100) NOT NULL,
  file_size BIGINT NOT NULL,
  file_url TEXT, -- Supabase Storage URL or base64 data
  file_data TEXT, -- For small files or base64 encoded content
  upload_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store location data for reports
CREATE TABLE report_locations (
  id SERIAL PRIMARY KEY,
  block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
  location_text TEXT NOT NULL, -- User-provided location description
  latitude DOUBLE PRECISION, -- Precise latitude
  longitude DOUBLE PRECISION, -- Precise longitude
  location_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  location_source VARCHAR(50) DEFAULT 'user_input' -- 'user_input', 'manual', 'map_picker'
);

-- Create indexes for better performance
CREATE INDEX idx_blocks_index ON blocks(block_index);
CREATE INDEX idx_blocks_hash ON blocks(hash);
CREATE INDEX idx_blocks_timestamp ON blocks(timestamp);

-- Indexes for media table
CREATE INDEX idx_report_media_block_id ON report_media(block_id);
CREATE INDEX idx_report_media_file_type ON report_media(file_type);
CREATE INDEX idx_report_media_timestamp ON report_media(upload_timestamp);

-- Indexes for location table
CREATE INDEX idx_report_locations_block_id ON report_locations(block_id);
CREATE INDEX idx_report_locations_location_text ON report_locations(location_text);
CREATE INDEX idx_report_locations_timestamp ON report_locations(location_timestamp);
CREATE INDEX idx_report_locations_lat ON report_locations(latitude);
CREATE INDEX idx_report_locations_lng ON report_locations(longitude);

-- Spatial index for geographic queries (PostGIS extension - optional)
-- If you want to enable advanced geographic queries, uncomment the following:
-- CREATE EXTENSION IF NOT EXISTS postgis;
-- ALTER TABLE report_locations ADD COLUMN geom GEOMETRY(POINT, 4326);
-- UPDATE report_locations SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
-- CREATE INDEX idx_report_locations_geom ON report_locations USING GIST(geom);

-- Optional: Create a view for easier querying with location data
CREATE VIEW blockchain_view AS
SELECT 
  b.block_index,
  b.timestamp,
  b.data,
  b.previous_hash,
  b.hash,
  b.created_at,
  rl.location_text,
  rl.location_source
FROM blocks b
LEFT JOIN report_locations rl ON b.id = rl.block_id
ORDER BY b.block_index ASC;

-- View for reports with multimedia and location data
CREATE VIEW reports_with_media_and_location AS
SELECT 
  b.block_index,
  b.timestamp,
  b.data,
  b.hash,
  rl.location_text,
  rl.location_source,
  rm.file_name,
  rm.file_type,
  rm.mime_type,
  rm.file_url
FROM blocks b
LEFT JOIN report_locations rl ON b.id = rl.block_id
LEFT JOIN report_media rm ON b.id = rm.block_id
ORDER BY b.block_index ASC;

-- View exposing computed risk_level from report type (Option B)
CREATE OR REPLACE VIEW blocks_with_risk AS
SELECT 
  b.id,
  b.block_index,
  b.timestamp,
  b.data,
  b.previous_hash,
  b.hash,
  b.created_at,
  CASE
    WHEN lower(b.data->>'reportType') IN ('assault','robbery') THEN 'high'
    WHEN lower(b.data->>'reportType') IN ('accident','vandalism') THEN 'medium'
    WHEN lower(b.data->>'reportType') IN ('noise','lost item','lost_item','lost-item') THEN 'low'
    ELSE 'low'
  END AS risk_level
FROM blocks b
ORDER BY b.block_index ASC;
