-- Ragionamento, temperatura e opzioni del servizio per le chiamate che finora
-- non ne avevano: memoria delle frasi e lettura automatica. JSON nello stesso
-- formato delle fasi; NULL = valori di partenza del lavoro. Le opzioni del
-- documento valgono solo insieme al suo servizio.
ALTER TABLE workspaces ADD COLUMN memory_extractor_options TEXT;
ALTER TABLE workspaces ADD COLUMN ocr_options TEXT;
ALTER TABLE transcription_documents ADD COLUMN ocr_options TEXT;
