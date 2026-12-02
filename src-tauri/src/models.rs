use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FormatOption {
    pub format_id: String,
    pub label: String,
    pub height: Option<u32>,
    pub ext: String,
    pub vcodec: Option<String>,
    pub acodec: Option<String>,
    pub fps: Option<f32>,
    pub filesize: Option<u64>,
    pub kind: String, // "video" | "audio"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SubtitleOption {
    pub lang: String,
    pub label: String,
    pub is_auto: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaylistEntry {
    pub id: String,
    pub index: usize,
    pub title: String,
    pub url: String,
    pub duration: Option<f64>,
    pub thumbnail: Option<String>,
    pub uploader: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaInfo {
    pub id: String,
    pub url: String,
    pub title: String,
    pub uploader: String,
    pub duration: Option<f64>,
    pub thumbnail: Option<String>,
    pub platform: String,
    pub is_playlist: bool,
    pub playlist_count: Option<usize>,
    pub formats: Vec<FormatOption>,
    pub subtitles: Vec<SubtitleOption>,
    pub playlist_entries: Vec<PlaylistEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadRequest {
    pub url: String,
    pub title: String,
    pub thumbnail: Option<String>,
    pub platform: String,
    pub mode: String, // "video" | "audio"
    pub max_height: Option<u32>,
    pub container: String, // "mp4" | "mkv" | "webm"
    pub audio_format: String, // "mp3" | "m4a" | "flac" | "opus"
    pub subtitle_langs: Vec<String>,
    pub embed_subtitles: bool,
    pub playlist_items: Option<String>,
    #[serde(default)]
    pub playlist_total: Option<usize>,
    #[serde(default)]
    pub skip_thumbnail: bool,
    pub output_dir: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadTask {
    pub id: String,
    pub url: String,
    pub title: String,
    pub thumbnail: Option<String>,
    pub platform: String,
    pub format_label: String,
    pub status: String, // "queued" | "preparing" | "downloading" | "merging" | "completed" | "error" | "cancelled"
    #[serde(default)]
    pub stage_detail: String,
    pub progress: f32,
    pub speed: String,
    pub eta: String,
    pub total_size: String,
    pub output_path: Option<String>,
    pub error: Option<String>,
    pub created_at: String,
    #[serde(default)]
    pub playlist_index: Option<usize>,
    #[serde(default)]
    pub playlist_total: Option<usize>,
    #[serde(default)]
    pub current_item_title: Option<String>,
    #[serde(default)]
    pub item_progress: Option<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub output_dir: String,
    pub cookie_mode: String, // "none" | "browser" | "file"
    pub cookie_browser: String, // "chrome" | "edge" | "firefox" | "brave"
    pub cookie_file_path: String,
    pub max_concurrent: usize,
    pub embed_thumbnail: bool,
    pub embed_metadata: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        let default_dir = dirs::download_dir()
            .unwrap_or_else(|| std::path::PathBuf::from("."))
            .join("zDownloader")
            .to_string_lossy()
            .to_string();
        Self {
            output_dir: default_dir,
            cookie_mode: "none".to_string(),
            cookie_browser: "chrome".to_string(),
            cookie_file_path: String::new(),
            max_concurrent: 3,
            embed_thumbnail: false,
            embed_metadata: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStatus {
    pub yt_dlp_path: Option<String>,
    pub yt_dlp_version: Option<String>,
    pub ffmpeg_path: Option<String>,
    pub deno_path: Option<String>,
    pub ready: bool,
    pub bin_dir: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "payload", rename_all = "camelCase")]
pub enum AppEvent {
    TaskUpdated(DownloadTask),
    TaskRemoved { id: String },
    EngineBootstrap { step: String, progress: f32 },
}
