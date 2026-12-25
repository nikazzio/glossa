DROP INDEX idx_source_versions_single_pdf;
-- A declaration belongs to one image sequence, even after its work changes.
ALTER TABLE source_versions ADD COLUMN declaration_origin TEXT;
UPDATE source_versions SET declaration_origin = (
  SELECT i.id FROM source_versions i WHERE i.source_id = source_versions.source_id
  AND i.version_kind = 'iiif_manifest' AND i.source_url NOT LIKE 'glossa-import:%'
  ORDER BY i.is_primary DESC, i.id LIMIT 1
) WHERE version_kind = 'pdf' AND source_url NOT LIKE 'glossa-import:%';
CREATE UNIQUE INDEX idx_pdf_declaration_origin ON source_versions(declaration_origin)
  WHERE declaration_origin IS NOT NULL;
CREATE TABLE source_merges (
  retired_id TEXT PRIMARY KEY,
  result_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL UNIQUE,
  original_data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
