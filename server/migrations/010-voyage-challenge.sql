ALTER TABLE voyages ADD COLUMN challenge_id text
  CHECK (challenge_id IN ('ironbound', 'warm-hands', 'last-current'));
