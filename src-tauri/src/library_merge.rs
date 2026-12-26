//! Riunisce le schede lasciando copie e pagine nelle loro cartelle originali.
use crate::{db, download::inventory, storage_config, vault};
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::Deserialize;
use serde_json::{json, Map, Value};
use std::collections::BTreeMap;
use std::path::Path;

fn rows(conn: &Connection, sql: &str, id: &str) -> rusqlite::Result<Vec<Value>> {
    let mut statement = conn.prepare(sql)?;
    let names: Vec<String> = statement
        .column_names()
        .iter()
        .map(|s| s.to_string())
        .collect();
    let result = statement
        .query_map([id], |row| {
            let mut object = Map::new();
            for (i, name) in names.iter().enumerate() {
                use rusqlite::types::ValueRef;
                let value = match row.get_ref(i)? {
                    ValueRef::Null => Value::Null,
                    ValueRef::Integer(n) => json!(n),
                    ValueRef::Real(n) => json!(n),
                    ValueRef::Text(s) => json!(String::from_utf8_lossy(s)),
                    ValueRef::Blob(_) => return Err(rusqlite::Error::InvalidQuery),
                };
                object.insert(name.clone(), value);
            }
            Ok(Value::Object(object))
        })?
        .collect();
    result
}

fn read_manifest(path: &Path) -> Value {
    match std::fs::read(path) {
        Ok(bytes) => match serde_json::from_slice::<Value>(&bytes) {
            Ok(raw) => json!({"id":raw.get("id").or(raw.get("@id")), "metadata":raw["metadata"]}),
            Err(_) => json!({"failed":true}),
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Value::Null,
        Err(_) => json!({"failed":true}),
    }
}

fn snapshot(conn: &Connection, root: &Path, id: &str) -> Result<Value, String> {
    let read = |sql| rows(conn, sql, id).map_err(|e| e.to_string());
    let source = read("SELECT * FROM sources WHERE id=?1")?
        .pop()
        .ok_or("merge_changed")?;
    let mut versions =
        read("SELECT * FROM source_versions WHERE source_id=?1 ORDER BY is_primary DESC,id")?;
    for version in &mut versions {
        let vid = version["id"].as_str().ok_or("merge_changed")?;
        let local = inventory::of_version(root, vid);
        let meta = version["metadata"]
            .as_str()
            .and_then(|s| serde_json::from_str::<Value>(s).ok());
        let provider = local
            .as_ref()
            .map(|f| f.provider_key.as_str())
            .or_else(|| meta.as_ref().and_then(|v| v["providerKey"].as_str()));
        let manifest = if let Some(key) = provider {
            let path = if version["version_kind"] == "pdf" {
                vault::layout::source_manifest_path(key, vid)
            } else {
                vault::layout::manifest_path(key, vid)
            };
            path.map(|p| read_manifest(&root.join(p)))
                .unwrap_or_else(|_| json!({"failed":true}))
        } else {
            Value::Null
        };
        version["inventoryFailed"] = json!(std::fs::read_dir(root).is_err());
        version["manifest"] = manifest;
        version["inventory"] = json!(local);
    }
    Ok(json!({
        "source":source, "versions":versions,
        "corrections":read("SELECT * FROM source_field_overrides WHERE source_id=?1 ORDER BY field")?,
        "collections":read("SELECT c.name,i.* FROM source_collection_items i JOIN source_collections c ON c.id=i.collection_id WHERE source_id=?1 ORDER BY collection_id")?,
        "workspaces":read("SELECT w.name,i.* FROM workspace_items i JOIN workspaces w ON w.id=i.workspace_id WHERE item_type='source' AND item_id=?1 ORDER BY workspace_id")?,
        "documents":read("SELECT d.id,d.title,d.source_version_id,d.workspace_id,d.status FROM transcription_documents d JOIN source_versions v ON v.id=d.source_version_id WHERE v.source_id=?1 ORDER BY d.id")?,
        "excluded":read("SELECT e.* FROM excluded_pages e JOIN source_versions v ON v.id=e.version_id WHERE v.source_id=?1 ORDER BY version_id,page_index")?
    }))
}

#[tauri::command]
pub async fn library_merge_preview(
    app: tauri::AppHandle,
    ids: [String; 2],
) -> Result<[Value; 2], String> {
    if ids[0] == ids[1] {
        return Err("merge_pair".into());
    }
    let mut conn = Connection::open_with_flags(
        storage_config::db_path(&app)?,
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    )
    .map_err(|e| e.to_string())?;
    let root = vault::commands::root_of(&app)?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    Ok([
        snapshot(&tx, &root, &ids[0])?,
        snapshot(&tx, &root, &ids[1])?,
    ])
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MergeRequest {
    request_id: String,
    base_id: String,
    retired_id: String,
    expected: [Value; 2],
    overrides: BTreeMap<String, String>,
    status: String,
}

fn active_job(conn: &Connection, base: &str, retired: &str) -> rusqlite::Result<Option<String>> {
    conn.query_row("WITH versions AS (SELECT id FROM source_versions WHERE source_id IN (?1,?2)),
      docs AS (SELECT id FROM transcription_documents WHERE source_version_id IN versions),
      assets_in_use AS (SELECT id FROM assets WHERE source_version_id IN versions OR source_page_id IN
        (SELECT id FROM source_pages WHERE source_version_id IN versions)),
      refs(id) AS (SELECT ?1 UNION SELECT ?2 UNION SELECT id FROM versions UNION SELECT id FROM docs
        UNION SELECT id FROM assets_in_use UNION SELECT id FROM transcription_segments WHERE document_id IN docs)
      SELECT j.id FROM jobs j WHERE status IN ('queued','running','pausing','paused','cancelling') AND
      (owner_source_id IN (?1,?2) OR owner_transcription_document_id IN docs OR owner_asset_id IN assets_in_use
      OR EXISTS(SELECT 1 FROM json_tree(CASE WHEN json_valid(j.config) THEN j.config ELSE '{}' END) WHERE atom IN refs)
      OR EXISTS(SELECT 1 FROM json_tree(CASE WHEN json_valid(j.checkpoint) THEN j.checkpoint ELSE '{}' END) WHERE atom IN refs))
      ORDER BY j.id LIMIT 1", params![base,retired], |r|r.get(0)).optional()
}

fn merge(conn: &mut Connection, root: &Path, req: MergeRequest) -> Result<String, String> {
    let sql_err = |e: rusqlite::Error| e.to_string();
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(sql_err)?;
    let base = req.base_id.as_str();
    let retired = req.retired_id.as_str();
    if base == retired || req.request_id.is_empty() {
        return Err("merge_pair".into());
    }
    if let Some(result) = tx
        .query_row(
            "SELECT result_id FROM source_merges WHERE request_id=?1",
            [&req.request_id],
            |r| r.get::<_, String>(0),
        )
        .optional()
        .map_err(sql_err)?
    {
        return Ok(result);
    }
    if let Some(job) = active_job(&tx, base, retired).map_err(sql_err)? {
        return Err(format!("merge_job:{job}"));
    }
    let current = [snapshot(&tx, root, base)?, snapshot(&tx, root, retired)?];
    if current != req.expected {
        return Err("merge_changed".into());
    }
    let pair = params![base, retired];
    for sql in [
      "INSERT INTO workspace_items(workspace_id,item_type,item_id,is_origin,linked_at)
       SELECT workspace_id,'source',?1,is_origin,linked_at FROM workspace_items WHERE item_type='source' AND item_id=?2
       ON CONFLICT(workspace_id,item_type,item_id) DO UPDATE SET is_origin=MAX(is_origin,excluded.is_origin),linked_at=MIN(linked_at,excluded.linked_at)",
      "INSERT INTO source_collection_items(collection_id,source_id,added_at) SELECT collection_id,?1,added_at FROM source_collection_items WHERE source_id=?2
       ON CONFLICT(collection_id,source_id) DO UPDATE SET added_at=MIN(added_at,excluded.added_at)",
      "UPDATE jobs SET owner_source_id=?1 WHERE owner_source_id=?2",
      "UPDATE artifacts SET source_id=?1 WHERE source_id=?2",
      "UPDATE text_units SET source_id=?1 WHERE source_id=?2",
      "UPDATE source_merges SET result_id=?1 WHERE result_id=?2",
    ] {tx.execute(sql,pair).map_err(sql_err)?;}
    for version in current[1]["versions"].as_array().ok_or("merge_changed")? {
        let id = version["id"].as_str().ok_or("merge_changed")?;
        let label = version["label"].as_str().ok_or("merge_changed")?;
        let mut chosen = label.to_owned();
        let mut suffix = 2;
        while tx
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM source_versions WHERE source_id=?1 AND label=?2)",
                params![base, chosen],
                |r| r.get::<_, bool>(0),
            )
            .map_err(sql_err)?
        {
            chosen = format!("{label} ({suffix})");
            suffix += 1;
        }
        tx.execute(
            "UPDATE source_versions SET source_id=?1,label=?2,is_primary=0 WHERE id=?3",
            params![base, chosen, id],
        )
        .map_err(sql_err)?;
    }
    tx.execute("UPDATE source_versions SET is_primary=1 WHERE id=(
        SELECT id FROM source_versions WHERE source_id=?1 ORDER BY is_primary DESC,created_at,id LIMIT 1)
        AND NOT EXISTS(SELECT 1 FROM source_versions WHERE source_id=?1 AND is_primary=1)",[base]).map_err(sql_err)?;
    tx.execute(
        "DELETE FROM source_field_overrides WHERE source_id=?1",
        [base],
    )
    .map_err(sql_err)?;
    for (field, value) in &req.overrides {
        tx.execute(
            "INSERT INTO source_field_overrides(source_id,field,value) VALUES (?1,?2,?3)",
            params![base, field, value],
        )
        .map_err(sql_err)?;
    }
    tx.execute("UPDATE sources SET status=?2,archived_at=CASE WHEN ?2='archived' THEN COALESCE(archived_at,CURRENT_TIMESTAMP) END,updated_at=CURRENT_TIMESTAMP WHERE id=?1",params![base,req.status]).map_err(sql_err)?;
    tx.execute(
        "DELETE FROM workspace_items WHERE item_type='source' AND item_id=?1",
        [retired],
    )
    .map_err(sql_err)?;
    tx.execute(
        "DELETE FROM derived_metrics WHERE entity_type='source' AND entity_id IN (?1,?2)",
        pair,
    )
    .map_err(sql_err)?;
    let history = json!({"works":current,"selected":req.overrides,"status":req.status});
    tx.execute("INSERT INTO source_merges(retired_id,result_id,request_id,original_data) VALUES(?1,?2,?3,?4)",
        params![retired,base,req.request_id,history.to_string()]).map_err(sql_err)?;
    tx.execute("DELETE FROM sources WHERE id=?1", [retired])
        .map_err(sql_err)?;
    tx.commit().map_err(sql_err)?;
    Ok(base.to_owned())
}

#[tauri::command]
pub async fn merge_library_sources(
    app: tauri::AppHandle,
    writes: tauri::State<'_, db::DbWriteCoordinator>,
    request: MergeRequest,
) -> Result<String, String> {
    let _guard = writes.lock().await;
    let mut conn = db::open_connection(&storage_config::db_path(&app)?)?;
    merge(&mut conn, &vault::commands::root_of(&app)?, request)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicUsize, Ordering};

    /// Distingue le cartelle delle prove che girano insieme.
    static FIXTURES: AtomicUsize = AtomicUsize::new(0);

    fn fixture() -> (Connection, PathBuf) {
        let c = Connection::open_in_memory().expect("memory");
        c.execute_batch(include_str!("../migrations/0001_baseline_2_0.sql"))
            .expect("baseline");
        c.execute_batch(include_str!("../migrations/0002_transcription_notes.sql"))
            .expect("notes");
        c.execute_batch(include_str!("../migrations/0003_library_merge.sql"))
            .expect("merge migration");
        c.execute_batch("PRAGMA foreign_keys=ON;
          INSERT INTO sources(id,title,kind) VALUES ('a','Strozzi A','print'),('b','Strozzi B','print');
          INSERT INTO workspaces(id,name,created_at) VALUES('w','Studio',CURRENT_TIMESTAMP);
          INSERT INTO workspace_items(workspace_id,item_type,item_id) VALUES('w','source','a'),('w','source','b');
          INSERT INTO source_versions(id,source_id,label,version_kind,is_primary) VALUES
            ('p1','a','primary','pdf',1),('p2','b','primary','pdf',1),
            ('p1-img','a','extracted','iiif_manifest',0),('p2-img','b','extracted','iiif_manifest',0);
          INSERT INTO source_pages(id,source_version_id,position) VALUES ('g1','p1-img',6),('g2','p2-img',6);
          INSERT INTO transcription_documents(id,source_version_id,title,workspace_id) VALUES
            ('d1','p1-img','A','w'),('d2','p2-img','B','w');
          INSERT INTO transcription_segments(id,document_id,position,source_page_id) VALUES
            ('s1','d1',6,'g1'),('s2','d2',6,'g2');
          INSERT INTO transcription_revisions(id,segment_id,revision_number,text,created_by) VALUES ('r2','s2',1,'lettura','ocr');
          INSERT INTO transcription_notes(id,segment_id,type,content,origin) VALUES ('n2','s2','note','dubbio','user');
          INSERT INTO excluded_pages(version_id,page_index) VALUES ('p2-img',3);").expect("fixture");
        let directory = std::env::temp_dir().join(format!(
            "glossa_merge_{}_{}",
            std::process::id(),
            FIXTURES.fetch_add(1, Ordering::Relaxed)
        ));
        let _ = std::fs::remove_dir_all(&directory);
        std::fs::create_dir(&directory).expect("vault");
        (c, directory)
    }

    fn request(c: &Connection, root: &Path) -> MergeRequest {
        MergeRequest {
            request_id: "attempt".into(),
            base_id: "a".into(),
            retired_id: "b".into(),
            expected: [
                snapshot(c, root, "a").expect("base"),
                snapshot(c, root, "b").expect("other"),
            ],
            overrides: BTreeMap::new(),
            status: "active".into(),
        }
    }

    #[test]
    fn keeps_two_pdfs_and_original_pages_and_replays_committed_request() {
        let (mut c, v) = fixture();
        let data = v
            .as_path()
            .join(vault::layout::version_dir("local_import", "p2").expect("path"));
        std::fs::create_dir_all(&data).expect("folder");
        let file = data.join("document.pdf");
        std::fs::write(&file, b"fixture").expect("file");
        let first = request(&c, v.as_path());
        let again = request(&c, v.as_path());
        assert_eq!(merge(&mut c, v.as_path(), first).expect("merge"), "a");
        assert_eq!(merge(&mut c, v.as_path(), again).expect("retry"), "a");
        let count = |sql| {
            c.query_row(sql, [], |r| r.get::<_, usize>(0))
                .expect("count")
        };
        assert_eq!(
            count(
                "SELECT COUNT(*) FROM source_versions WHERE source_id='a' AND version_kind='pdf'"
            ),
            2
        );
        assert_eq!(
            count(
                "SELECT COUNT(*) FROM transcription_documents d
                 JOIN transcription_segments s ON s.document_id=d.id
                 JOIN source_pages p ON p.id=s.source_page_id AND p.source_version_id=d.source_version_id
                 JOIN source_versions v ON v.id=p.source_version_id
                 WHERE v.source_id='a' AND s.position=6 AND p.position=6
                 AND ((d.id='d1' AND p.id='g1' AND v.id='p1-img')
                   OR (d.id='d2' AND p.id='g2' AND v.id='p2-img'))"
            ),
            2
        );
        assert_eq!(
            count("SELECT COUNT(*) FROM excluded_pages WHERE version_id='p2-img' AND page_index=3"),
            1
        );
        assert_eq!(count("SELECT COUNT(*) FROM transcription_notes n JOIN transcription_revisions r ON r.segment_id=n.segment_id WHERE r.created_by='ocr' AND n.id='n2'"),1);
        assert_eq!(
            count("SELECT COUNT(*) FROM workspace_items WHERE item_id='a'"),
            1
        );
        assert_eq!(std::fs::read(file).expect("preserved"), b"fixture");
        std::fs::remove_dir_all(v).expect("cleanup");
    }

    #[test]
    fn rolls_back_partial_write_and_retries_after_job_or_changed_input() {
        let (mut c, v) = fixture();
        let stale = request(&c, v.as_path());
        c.execute("UPDATE sources SET title='Corrected' WHERE id='b'", [])
            .expect("edit");
        assert_eq!(
            merge(&mut c, v.as_path(), stale).expect_err("stale"),
            "merge_changed"
        );
        c.execute("INSERT INTO jobs(id,job_type,status,config) VALUES('extraction','pdf_page_extraction','paused','{\"pdfVersionId\":\"p2\"}')",[]).expect("job");
        let req = request(&c, v.as_path());
        assert_eq!(
            merge(&mut c, v.as_path(), req).expect_err("busy"),
            "merge_job:extraction"
        );
        c.execute("UPDATE jobs SET status='completed'", [])
            .expect("finish");
        c.execute_batch("CREATE TRIGGER fail_merge BEFORE DELETE ON sources BEGIN SELECT RAISE(ABORT,'injected error'); END;").expect("inject");
        let req = request(&c, v.as_path());
        assert!(merge(&mut c, v.as_path(), req).is_err());
        assert_eq!(
            c.query_row(
                "SELECT source_id FROM source_versions WHERE id='p2'",
                [],
                |r| r.get::<_, String>(0)
            )
            .expect("owner"),
            "b"
        );
        assert_eq!(
            c.query_row("SELECT COUNT(*) FROM source_merges", [], |r| r
                .get::<_, usize>(0))
                .expect("log"),
            0
        );
        c.execute_batch("DROP TRIGGER fail_merge").expect("repair");
        let req = request(&c, v.as_path());
        assert!(merge(&mut c, v.as_path(), req).is_ok());
        std::fs::remove_dir_all(v).expect("cleanup");
    }
}
