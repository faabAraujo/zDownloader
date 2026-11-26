use std::sync::Arc;
use tauri::State;

use crate::binaries::{
    app_data_dir, download_yt_dlp, get_engine_status, open_path_in_explorer,
};
use crate::engine::{enqueue_download, inspect_url};
use crate::models::{AppSettings, DownloadRequest, DownloadTask, EngineStatus, MediaInfo};
use crate::state::AppState;

#[tauri::command]
pub async fn cmd_engine_status() -> Result<EngineStatus, String> {
    Ok(get_engine_status().await)
}

#[tauri::command]
pub async fn cmd_install_or_update_engine(
    state: State<'_, Arc<AppState>>,
) -> Result<EngineStatus, String> {
    download_yt_dlp(Some(&state.events)).await?;
    Ok(get_engine_status().await)
}

#[tauri::command]
pub async fn cmd_inspect_url(
    url: String,
    state: State<'_, Arc<AppState>>,
) -> Result<MediaInfo, String> {
    inspect_url(&url, &state).await
}

#[tauri::command]
pub async fn cmd_start_download(
    request: DownloadRequest,
    state: State<'_, Arc<AppState>>,
) -> Result<DownloadTask, String> {
    enqueue_download(request, state.inner().clone()).await
}

#[tauri::command]
pub async fn cmd_get_tasks(
    state: State<'_, Arc<AppState>>,
) -> Result<Vec<DownloadTask>, String> {
    Ok(state.tasks.read().await.clone())
}

#[tauri::command]
pub async fn cmd_cancel_task(
    id: String,
    state: State<'_, Arc<AppState>>,
) -> Result<(), String> {
    state.cancel_task(&id).await;
    Ok(())
}

#[tauri::command]
pub async fn cmd_remove_task(
    id: String,
    state: State<'_, Arc<AppState>>,
) -> Result<(), String> {
    state.remove_task(&id).await;
    Ok(())
}

#[tauri::command]
pub async fn cmd_clear_completed(state: State<'_, Arc<AppState>>) -> Result<(), String> {
    state.clear_completed().await;
    Ok(())
}

#[tauri::command]
pub async fn cmd_get_settings(state: State<'_, Arc<AppState>>) -> Result<AppSettings, String> {
    Ok(state.settings.read().await.clone())
}

#[tauri::command]
pub async fn cmd_save_settings(
    settings: AppSettings,
    state: State<'_, Arc<AppState>>,
) -> Result<AppSettings, String> {
    let _ = std::fs::create_dir_all(&settings.output_dir);
    {
        let mut s = state.settings.write().await;
        *s = settings.clone();
    }
    state.persist().await;
    Ok(settings)
}

#[tauri::command]
pub async fn cmd_save_cookies_text(
    content: String,
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    let path = app_data_dir().join("cookies.txt");
    tokio::fs::write(&path, content)
        .await
        .map_err(|e| format!("Erro ao salvar cookies.txt: {}", e))?;
    let path_str = path.to_string_lossy().to_string();
    {
        let mut s = state.settings.write().await;
        s.cookie_mode = "file".to_string();
        s.cookie_file_path = path_str.clone();
    }
    state.persist().await;
    Ok(path_str)
}

#[tauri::command]
pub async fn cmd_open_path(
    path: String,
    state: State<'_, Arc<AppState>>,
) -> Result<(), String> {
    let allowed_root = state.settings.read().await.output_dir.clone();
    open_path_in_explorer(&path, &allowed_root)
}
