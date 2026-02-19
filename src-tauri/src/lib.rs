use serde::{Deserialize, Serialize};
use std::fs;
use std::time::UNIX_EPOCH;

#[derive(Serialize, Deserialize)]
pub struct FileInfo {
    name: String,
    size: u64,
    modified: u64,
    path: String,
}

#[tauri::command]
fn get_old_files(path: String, before_timestamp: u64) -> Result<Vec<FileInfo>, String> {
    let entries = fs::read_dir(path).map_err(|e| e.to_string())?;
    let mut files = Vec::new();

    for entry in entries {
        if let Ok(entry) = entry {
            let metadata = entry.metadata().map_err(|e| e.to_string())?;
            if metadata.is_file() {
                let modified = metadata.modified().map_err(|e| e.to_string())?
                    .duration_since(UNIX_EPOCH).map_err(|e| e.to_string())?
                    .as_secs();

                if modified < before_timestamp {
                    files.push(FileInfo {
                        name: entry.file_name().to_string_lossy().to_string(),
                        size: metadata.len(),
                        modified,
                        path: entry.path().to_string_lossy().to_string(),
                    });
                }
            }
        }
    }
    Ok(files)
}

#[tauri::command]
fn delete_files(paths: Vec<String>) -> Result<(), String> {
    for path in paths {
        fs::remove_file(path).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![get_old_files, delete_files])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
