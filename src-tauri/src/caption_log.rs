//! Auto-saved plain-text captions log: one file per session, appended as lines finish.
//!
//! The renderer names the file (a timestamped `captions-…​.txt`) and formats the text; this
//! module only decides where it goes and appends. The folder is the operator's remembered
//! export folder when one is set, else `Documents/LiveTranslation`, so the log is findable
//! without opening the app. Appends flush and sync, so a crash keeps every finished line.
use crate::errors::{AppError, id};
use crate::sync::lock;
use std::{
    fmt::Display,
    fs::OpenOptions,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, Manager};

static LOG_IO: Mutex<()> = Mutex::new(());

fn storage_error(detail: impl Display) -> AppError {
    AppError::with(id::CAPTION_LOG_STORAGE, detail)
}

fn file_error(path: &Path, error: impl Display) -> AppError {
    storage_error(format!("{} — {error}", path.display()))
}

/// Renderer input must never become an arbitrary path: only the timestamped names the
/// renderer itself generates (`captions-YYYYMMDD-HHMMSS.txt`, optional `-2` style suffix
/// for two sessions started in the same second).
fn valid_filename(name: &str) -> bool {
    let Some(stem) = name
        .strip_prefix("captions-")
        .and_then(|rest| rest.strip_suffix(".txt"))
    else {
        return false;
    };
    // YYYYMMDD-HHMMSS, split at its own hyphen.
    let parts: Vec<&str> = stem.split('-').collect();
    match parts.as_slice() {
        [date, time] => {
            date.len() == 8
                && time.len() == 6
                && date.bytes().all(|b| b.is_ascii_digit())
                && time.bytes().all(|b| b.is_ascii_digit())
        }
        [date, time, n] => {
            date.len() == 8
                && time.len() == 6
                && date.bytes().all(|b| b.is_ascii_digit())
                && time.bytes().all(|b| b.is_ascii_digit())
                && !n.is_empty()
                && n.len() <= 3
                && n.bytes().all(|b| b.is_ascii_digit())
        }
        _ => false,
    }
}

fn directory(app: &AppHandle) -> Result<PathBuf, AppError> {
    if let Some(dir) = crate::export::remembered_export_directory(app) {
        return Ok(dir);
    }
    app.path()
        .document_dir()
        .map(|p| p.join("LiveTranslation"))
        .map_err(|e| storage_error(format!("no documents directory: {e}")))
}

fn append_to(dir: &Path, filename: &str, contents: &str) -> Result<(), AppError> {
    if !valid_filename(filename) {
        return Err(storage_error("invalid caption log filename"));
    }
    std::fs::create_dir_all(dir).map_err(|e| file_error(dir, e))?;
    let path = dir.join(filename);
    let mut file = OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
        .map_err(|e| file_error(&path, e))?;
    file.write_all(contents.as_bytes())
        .and_then(|()| file.flush())
        .and_then(|()| file.sync_data())
        .map_err(|e| file_error(&path, e))
}

#[tauri::command]
pub async fn append_caption_log(
    app: AppHandle,
    filename: String,
    contents: String,
) -> Result<(), AppError> {
    let dir = directory(&app)?;
    tauri::async_runtime::spawn_blocking(move || {
        let _lock = lock(&LOG_IO);
        append_to(&dir, &filename, &contents)
    })
    .await
    .map_err(|e| AppError::with(id::TASK_FAILED, e))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_timestamped_caption_names_are_accepted() {
        assert!(valid_filename("captions-20261226-061822.txt"));
        assert!(valid_filename("captions-20261226-061822-2.txt"));
        assert!(!valid_filename("../captions-20261226-061822.txt"));
        assert!(!valid_filename("captions-20261226.txt"));
        assert!(!valid_filename("captions-2026122a-061822.txt"));
        assert!(!valid_filename("notes.txt"));
        assert!(!valid_filename("captions-20261226-061822.exe"));
    }

    #[test]
    fn appends_create_then_grow_the_file() {
        let dir = std::env::temp_dir().join(format!(
            "live-translation-caption-log-test-{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&dir);
        append_to(&dir, "captions-20261226-061822.txt", "one\n").unwrap();
        append_to(&dir, "captions-20261226-061822.txt", "two\n").unwrap();
        let text = std::fs::read_to_string(dir.join("captions-20261226-061822.txt")).unwrap();
        assert_eq!(text, "one\ntwo\n");
        let _ = std::fs::remove_dir_all(&dir);
    }
}
