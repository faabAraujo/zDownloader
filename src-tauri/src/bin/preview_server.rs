use std::convert::Infallible;
use std::sync::Arc;

use axum::{
    extract::{Path, Request, State},
    http::{header, HeaderValue, Method, StatusCode},
    middleware::{self, Next},
    response::{
        sse::{Event, KeepAlive, Sse},
        Response,
    },
    routing::{delete, get, post},
    Json, Router,
};
use serde::Deserialize;
use tokio_stream::wrappers::BroadcastStream;
use tokio_stream::StreamExt;
use tower_http::cors::CorsLayer;

use zdownloader_lib::binaries::{
    app_data_dir, download_yt_dlp, get_engine_status, open_path_in_explorer,
};
use zdownloader_lib::engine::{enqueue_download, inspect_url};
use zdownloader_lib::models::{AppSettings, DownloadRequest};
use zdownloader_lib::state::AppState;

#[derive(Deserialize)]
struct InspectPayload {
    url: String,
}

#[derive(Deserialize)]
struct CookiesPayload {
    content: String,
}

#[derive(Deserialize)]
struct OpenPathPayload {
    path: String,
}

async fn api_engine_status() -> Json<serde_json::Value> {
    let status = get_engine_status().await;
    Json(serde_json::to_value(status).unwrap_or_default())
}

async fn api_engine_update(
    State(state): State<Arc<AppState>>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    download_yt_dlp(Some(&state.events))
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    let status = get_engine_status().await;
    Ok(Json(serde_json::to_value(status).unwrap_or_default()))
}

async fn api_inspect(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<InspectPayload>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let info = inspect_url(&payload.url, &state)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(Json(serde_json::to_value(info).unwrap_or_default()))
}

async fn api_download(
    State(state): State<Arc<AppState>>,
    Json(req): Json<DownloadRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let task = enqueue_download(req, state)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(Json(serde_json::to_value(task).unwrap_or_default()))
}

async fn api_tasks(State(state): State<Arc<AppState>>) -> Json<serde_json::Value> {
    let tasks = state.tasks.read().await.clone();
    Json(serde_json::to_value(tasks).unwrap_or_default())
}

async fn api_cancel_task(
    State(state): State<Arc<AppState>>,
    Path(id): Path<String>,
) -> StatusCode {
    state.cancel_task(&id).await;
    StatusCode::NO_CONTENT
}

async fn api_remove_task(
    State(state): State<Arc<AppState>>,
    Path(id): Path<String>,
) -> StatusCode {
    state.remove_task(&id).await;
    StatusCode::NO_CONTENT
}

async fn api_clear_completed(State(state): State<Arc<AppState>>) -> StatusCode {
    state.clear_completed().await;
    StatusCode::NO_CONTENT
}

async fn api_get_settings(State(state): State<Arc<AppState>>) -> Json<serde_json::Value> {
    let s = state.settings.read().await.clone();
    Json(serde_json::to_value(s).unwrap_or_default())
}

async fn api_save_settings(
    State(state): State<Arc<AppState>>,
    Json(settings): Json<AppSettings>,
) -> Json<serde_json::Value> {
    let _ = std::fs::create_dir_all(&settings.output_dir);
    {
        let mut s = state.settings.write().await;
        *s = settings.clone();
    }
    state.persist().await;
    Json(serde_json::to_value(settings).unwrap_or_default())
}

async fn api_save_cookies(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<CookiesPayload>,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {
    let path = app_data_dir().join("cookies.txt");
    tokio::fs::write(&path, payload.content)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    let path_str = path.to_string_lossy().to_string();
    {
        let mut s = state.settings.write().await;
        s.cookie_mode = "file".to_string();
        s.cookie_file_path = path_str.clone();
    }
    state.persist().await;
    Ok(Json(serde_json::json!({ "path": path_str })))
}

async fn api_open_path(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<OpenPathPayload>,
) -> Result<StatusCode, (StatusCode, String)> {
    let allowed_root = state.settings.read().await.output_dir.clone();
    open_path_in_explorer(&payload.path, &allowed_root)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(StatusCode::NO_CONTENT)
}

async fn enforce_local_origin(req: Request, next: Next) -> Result<Response, StatusCode> {
    if let Some(origin) = req.headers().get(header::ORIGIN).and_then(|v| v.to_str().ok()) {
        let allowed = origin == "http://localhost:5173" || origin == "http://127.0.0.1:5173";
        if !allowed {
            return Err(StatusCode::FORBIDDEN);
        }
    }
    Ok(next.run(req).await)
}

async fn api_events(
    State(state): State<Arc<AppState>>,
) -> Sse<impl tokio_stream::Stream<Item = Result<Event, Infallible>>> {
    let rx = state.events.subscribe();
    let stream = BroadcastStream::new(rx).filter_map(|msg| match msg {
        Ok(evt) => {
            let json = serde_json::to_string(&evt).unwrap_or_default();
            Some(Ok(Event::default().data(json)))
        }
        Err(_) => None,
    });
    Sse::new(stream).keep_alive(KeepAlive::default())
}

#[tokio::main]
async fn main() {
    let state = AppState::new();
    let cors = CorsLayer::new()
        .allow_origin([
            HeaderValue::from_static("http://localhost:5173"),
            HeaderValue::from_static("http://127.0.0.1:5173"),
        ])
        .allow_methods([Method::GET, Method::POST, Method::DELETE])
        .allow_headers([header::CONTENT_TYPE]);

    let app = Router::new()
        .route("/api/engine/status", get(api_engine_status))
        .route("/api/engine/update", post(api_engine_update))
        .route("/api/inspect", post(api_inspect))
        .route("/api/download", post(api_download))
        .route("/api/tasks", get(api_tasks))
        .route("/api/tasks/{id}/cancel", post(api_cancel_task))
        .route("/api/tasks/{id}", delete(api_remove_task))
        .route("/api/tasks/clear", post(api_clear_completed))
        .route("/api/settings", get(api_get_settings).post(api_save_settings))
        .route("/api/cookies", post(api_save_cookies))
        .route("/api/open-path", post(api_open_path))
        .route("/api/events", get(api_events))
        .layer(middleware::from_fn(enforce_local_origin))
        .layer(cors)
        .with_state(state);

    let addr = "127.0.0.1:4173";
    println!("zDownloader Rust preview server listening on http://{}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
