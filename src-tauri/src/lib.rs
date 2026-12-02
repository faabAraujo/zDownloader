pub mod binaries;
pub mod commands;
pub mod engine;
pub mod errors;
pub mod models;
pub mod state;

use tauri::{Emitter, Manager};

pub fn run() {
    let app_state = state::AppState::new();
    let events_rx = app_state.events.subscribe();

    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(app_state)
        .setup(move |app| {
            let handle = app.handle().clone();
            let mut rx = events_rx;
            tauri::async_runtime::spawn(async move {
                while let Ok(evt) = rx.recv().await {
                    let _ = handle.emit("zdownloader-event", &evt);
                }
            });
            let _ = app.get_webview_window("main");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::cmd_engine_status,
            commands::cmd_install_or_update_engine,
            commands::cmd_inspect_url,
            commands::cmd_start_download,
            commands::cmd_get_tasks,
            commands::cmd_cancel_task,
            commands::cmd_remove_task,
            commands::cmd_clear_completed,
            commands::cmd_get_settings,
            commands::cmd_save_settings,
            commands::cmd_save_cookies_text,
            commands::cmd_open_path,
        ])
        .run(tauri::generate_context!())
        .expect("error while running zDownloader application");
}
