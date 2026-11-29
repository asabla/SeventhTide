ALTER TABLE voyages
  ADD COLUMN roster text[] NOT NULL DEFAULT ARRAY['mara', 'ivo', 'nell'];
