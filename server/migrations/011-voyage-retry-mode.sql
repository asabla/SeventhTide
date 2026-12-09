ALTER TABLE voyages
  ADD COLUMN departure_mode text
  CHECK (departure_mode IN ('retry', 'fresh'));
