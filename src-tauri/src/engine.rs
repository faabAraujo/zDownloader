use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::process::Stdio;
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio::sync::oneshot;

use crate::binaries::{app_data_dir, configure_command, ensure_yt_dlp, find_binary};
use crate::errors::translate_error;
use crate::models::{
    AppSettings, DownloadRequest, DownloadTask, FormatOption, MediaInfo, PlaylistEntry,
    SubtitleOption,
};
use crate::state::AppState;

pub const MAX_PLAYLIST_SELECTION: usize = 50;

fn detect_platform(url: &str, extractor: Option<&str>) -> String {
    let lower = url.to_lowercase();
    if lower.contains("youtube.com") || lower.contains("youtu.be") {
        return "YouTube".to_string();
    }
    if lower.contains("tiktok.com") {
        return "TikTok".to_string();
    }
    if lower.contains("instagram.com") {
        return "Instagram".to_string();
    }
    if lower.contains("facebook.com") || lower.contains("fb.watch") {
        return "Facebook".to_string();
    }
    if lower.contains("twitter.com") || lower.contains("x.com") {
        return "X / Twitter".to_string();
    }
    if lower.contains("twitch.tv") {
        return "Twitch".to_string();
    }
    if lower.contains("reddit.com") || lower.contains("redd.it") {
        return "Reddit".to_string();
    }
    if lower.contains("vimeo.com") {
        return "Vimeo".to_string();
    }
    if lower.contains("soundcloud.com") {
        return "SoundCloud".to_string();
    }
    if lower.contains("pinterest.") || lower.contains("pin.it") {
        return "Pinterest".to_string();
    }
    extractor
        .map(|s| {
            let mut c = s.chars();
            match c.next() {
                None => "Web".to_string(),
                Some(f) => f.to_uppercase().collect::<String>() + c.as_str(),
            }
        })
        .unwrap_or_else(|| "Web".to_string())
}

fn is_valid_http_url(url: &str) -> bool {
    let trimmed = url.trim();
    !trimmed.is_empty()
        && (trimmed.starts_with("http://") || trimmed.starts_with("https://"))
        && !trimmed.chars().any(|c| c.is_control())
}

fn sanitize_container(c: &str) -> &'static str {
    match c {
        "mkv" => "mkv",
        "webm" => "webm",
        _ => "mp4",
    }
}

fn sanitize_audio_format(f: &str) -> &'static str {
    match f {
        "m4a" => "m4a",
        "flac" => "flac",
        "opus" => "opus",
        _ => "mp3",
    }
}

fn sanitize_cookie_browser(b: &str) -> Option<&'static str> {
    match b {
        "chrome" => Some("chrome"),
        "edge" => Some("edge"),
        "firefox" => Some("firefox"),
        "brave" => Some("brave"),
        _ => None,
    }
}

fn sanitize_subtitle_langs(langs: &[String]) -> Vec<String> {
    langs
        .iter()
        .map(|s| s.trim())
        .filter(|s| {
            !s.is_empty()
                && s.len() <= 15
                && !s.starts_with('-')
                && s.chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
        })
        .map(|s| s.to_string())
        .collect()
}

fn parse_and_compact_playlist_items(items: &str) -> Result<(String, usize), String> {
    let trimmed = items.trim();
    if trimmed.is_empty() || trimmed.starts_with('-') {
        return Err("Selecione ao menos 1 item da playlist para baixar.".to_string());
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_digit() || c == ',' || c == '-' || c == ' ')
    {
        return Err("Seleção de itens da playlist inválida.".to_string());
    }

    let mut indices = BTreeSet::new();
    for part in trimmed.split(',') {
        let token = part.trim();
        if token.is_empty() {
            continue;
        }
        if let Some((start_s, end_s)) = token.split_once('-') {
            let start = start_s
                .trim()
                .parse::<usize>()
                .map_err(|_| "Intervalo de playlist inválido.".to_string())?;
            let end = end_s
                .trim()
                .parse::<usize>()
                .map_err(|_| "Intervalo de playlist inválido.".to_string())?;
            if start == 0 || end < start {
                return Err("Intervalo de playlist inválido.".to_string());
            }
            if end - start + 1 > MAX_PLAYLIST_SELECTION {
                return Err(format!(
                    "Limite máximo de {} itens por download de playlist. Selecione até {} faixas por vez.",
                    MAX_PLAYLIST_SELECTION, MAX_PLAYLIST_SELECTION
                ));
            }
            for idx in start..=end {
                indices.insert(idx);
                if indices.len() > MAX_PLAYLIST_SELECTION {
                    return Err(format!(
                        "Limite máximo de {} itens por download de playlist. Selecione até {} faixas por vez.",
                        MAX_PLAYLIST_SELECTION, MAX_PLAYLIST_SELECTION
                    ));
                }
            }
        } else {
            let idx = token
                .parse::<usize>()
                .map_err(|_| "Índice de playlist inválido.".to_string())?;
            if idx == 0 {
                return Err("Índice de playlist inválido.".to_string());
            }
            indices.insert(idx);
            if indices.len() > MAX_PLAYLIST_SELECTION {
                return Err(format!(
                    "Limite máximo de {} itens por download de playlist. Selecione até {} faixas por vez.",
                    MAX_PLAYLIST_SELECTION, MAX_PLAYLIST_SELECTION
                ));
            }
        }
    }

    if indices.is_empty() {
        return Err("Selecione ao menos 1 item da playlist para baixar.".to_string());
    }

    // Compact consecutive indices into ranges (e.g. 1-20,25,30-35)
    let mut ranges: Vec<String> = Vec::new();
    let mut iter = indices.iter().copied();
    if let Some(first) = iter.next() {
        let mut range_start = first;
        let mut range_end = first;
        for n in iter {
            if n == range_end + 1 {
                range_end = n;
            } else {
                if range_start == range_end {
                    ranges.push(range_start.to_string());
                } else {
                    ranges.push(format!("{}-{}", range_start, range_end));
                }
                range_start = n;
                range_end = n;
            }
        }
        if range_start == range_end {
            ranges.push(range_start.to_string());
        } else {
            ranges.push(format!("{}-{}", range_start, range_end));
        }
    }

    Ok((ranges.join(","), indices.len()))
}

fn compute_playlist_progress(
    current_idx: usize,
    total_items: usize,
    item_pct: f32,
    is_merging: bool,
) -> f32 {
    if total_items <= 1 {
        return if is_merging {
            99.0
        } else {
            item_pct.clamp(0.0, 100.0)
        };
    }
    let idx = current_idx.clamp(1, total_items);
    let item_fraction = if is_merging {
        0.96
    } else {
        (item_pct.clamp(0.0, 100.0) / 100.0) * 0.92
    };
    (((idx - 1) as f32 + item_fraction) / (total_items as f32) * 100.0).clamp(0.0, 99.5)
}

fn parse_downloading_item_line(line: &str) -> Option<(usize, usize)> {
    let marker = "Downloading item ";
    let start = line.find(marker)? + marker.len();
    let rest = &line[start..];
    let (idx_s, total_s) = rest.split_once(" of ")?;
    let idx = idx_s.trim().parse::<usize>().ok()?;
    let total = total_s
        .trim()
        .split_whitespace()
        .next()?
        .parse::<usize>()
        .ok()?;
    if idx > 0 && total > 0 {
        Some((idx, total))
    } else {
        None
    }
}

fn apply_common_args(cmd: &mut Command, settings: &AppSettings, allow_cookies: bool) {
    // TLS certificate verification stays enabled (never pass --no-check-certificates)
    cmd.arg("--no-warnings");

    if let Some(ffmpeg) = find_binary("ffmpeg") {
        if let Some(parent) = ffmpeg.parent() {
            cmd.args(["--ffmpeg-location", &parent.to_string_lossy()]);
        }
    }

    if let Some(deno) = find_binary("deno") {
        cmd.args(["--js-runtimes", &format!("deno:{}", deno.to_string_lossy())]);
    } else if let Some(node) = find_binary("node") {
        cmd.args(["--js-runtimes", &format!("node:{}", node.to_string_lossy())]);
    }

    if !allow_cookies {
        return;
    }

    match settings.cookie_mode.as_str() {
        "browser" => {
            if let Some(browser) = sanitize_cookie_browser(&settings.cookie_browser) {
                cmd.args(["--cookies-from-browser", browser]);
            }
        }
        "file" => {
            // Confine --cookies strictly to app-managed cookies.txt
            let managed_cookies = app_data_dir().join("cookies.txt");
            if managed_cookies.is_file() {
                cmd.args(["--cookies", &managed_cookies.to_string_lossy()]);
            }
        }
        _ => {}
    }
}

fn is_browser_cookie_lock_error(stderr: &str) -> bool {
    let lower = stderr.to_lowercase();
    lower.contains("could not copy")
        || lower.contains("cookie database")
        || lower.contains("failed to decrypt")
        || lower.contains("dpapi")
}

fn looks_like_playlist(url: &str) -> bool {
    let lower = url.to_lowercase();
    (lower.contains("list=") && (lower.contains("/playlist") || !lower.contains("watch?v=")))
        || lower.contains("/playlist?")
        || lower.contains("/sets/")
}

fn friendly_lang_label(code: &str) -> String {
    match code {
        "pt" | "pt-BR" => "Português (BR)".to_string(),
        "pt-PT" => "Português (PT)".to_string(),
        "en" | "en-US" | "en-GB" | "en-orig" => "English".to_string(),
        "es" | "es-419" | "es-ES" => "Español".to_string(),
        "fr" => "Français".to_string(),
        "de" => "Deutsch".to_string(),
        "it" => "Italiano".to_string(),
        "ja" => "日本語".to_string(),
        "ko" => "한국어".to_string(),
        "zh-Hans" | "zh-CN" => "中文 (Simplificado)".to_string(),
        other => other.to_uppercase(),
    }
}

fn default_playlist_formats() -> Vec<FormatOption> {
    vec![
        (2160, "2160p · 4K"),
        (1440, "1440p · 2K"),
        (1080, "1080p · Full HD"),
        (720, "720p · HD"),
        (480, "480p · SD"),
    ]
    .into_iter()
    .map(|(h, label)| FormatOption {
        format_id: format!("best-{}", h),
        label: label.to_string(),
        height: Some(h),
        ext: "mp4".to_string(),
        vcodec: Some("auto".to_string()),
        acodec: Some("auto".to_string()),
        fps: None,
        filesize: None,
        kind: "video".to_string(),
    })
    .collect()
}

fn needs_cookies_first(url: &str, settings: &AppSettings) -> bool {
    if settings.cookie_mode == "none" {
        return false;
    }
    if settings.cookie_mode == "file" {
        return true;
    }
    // On Windows, browser cookie DBs (Chrome/Edge/Brave) are often locked while open.
    // For YouTube/TikTok public links, skip browser cookies on attempt 0 to save 2-3s of lock failure!
    let lower = url.to_lowercase();
    let is_meta = lower.contains("instagram.com") || lower.contains("facebook.com") || lower.contains("fb.watch");
    is_meta || settings.cookie_browser == "firefox"
}

pub async fn inspect_url(url: &str, state: &AppState) -> Result<MediaInfo, String> {
    let trimmed = url.trim();
    if !is_valid_http_url(trimmed) {
        return Err("Cole uma URL válida começando com http:// ou https://".to_string());
    }

    let yt_dlp = ensure_yt_dlp(Some(&state.events)).await?;
    let settings = state.settings.read().await.clone();
    let is_pl_hint = looks_like_playlist(trimmed);
    let use_cookies_initial = needs_cookies_first(trimmed, &settings);

    let build_inspect_cmd = |with_cookies: bool| {
        let mut cmd = Command::new(&yt_dlp);
        configure_command(&mut cmd);
        apply_common_args(&mut cmd, &settings, with_cookies);
        cmd.args([
            "--skip-download",
            "--no-check-formats",
            "--extractor-args",
            "youtube:skip=translated_subs",
        ]);
        if is_pl_hint {
            cmd.args(["--dump-single-json", "--flat-playlist", "--yes-playlist", "--", trimmed]);
        } else {
            cmd.args(["--dump-single-json", "--no-playlist", "--", trimmed]);
        }
        cmd
    };

    let mut output = build_inspect_cmd(use_cookies_initial)
        .output()
        .await
        .map_err(|e| format!("Falha ao executar yt-dlp: {}", e))?;

    if !output.status.success() && settings.cookie_mode == "browser" {
        let stderr = String::from_utf8_lossy(&output.stderr);
        if use_cookies_initial && is_browser_cookie_lock_error(&stderr) {
            if let Ok(retry_out) = build_inspect_cmd(false).output().await {
                output = retry_out;
            }
        } else if !use_cookies_initial
            && (stderr.contains("Sign in") || stderr.contains("login") || stderr.contains("age"))
        {
            if let Ok(retry_out) = build_inspect_cmd(true).output().await {
                output = retry_out;
            }
        }
    }

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let clean = stderr
            .lines()
            .filter(|l| l.contains("ERROR:"))
            .collect::<Vec<_>>()
            .join(" ");
        let msg = if clean.is_empty() {
            stderr.trim().to_string()
        } else {
            clean
        };
        return Err(translate_error(&msg));
    }

    let json: serde_json::Value = serde_json::from_slice(&output.stdout)
        .map_err(|e| format!("Erro ao ler JSON do yt-dlp: {}", e))?;

    let extractor = json.get("extractor_key").and_then(|v| v.as_str());
    let platform = detect_platform(trimmed, extractor);
    let item_type = json.get("_type").and_then(|v| v.as_str()).unwrap_or("video");
    let is_playlist = item_type == "playlist" || json.get("entries").and_then(|e| e.as_array()).map(|a| a.len() > 1).unwrap_or(false);

    let id = json
        .get("id")
        .and_then(|v| v.as_str())
        .unwrap_or("media")
        .to_string();
    let title = json
        .get("title")
        .and_then(|v| v.as_str())
        .unwrap_or("Sem título")
        .to_string();
    let uploader = json
        .get("uploader")
        .or_else(|| json.get("channel"))
        .or_else(|| json.get("creator"))
        .and_then(|v| v.as_str())
        .unwrap_or(&platform)
        .to_string();
    let duration = json.get("duration").and_then(|v| v.as_f64());

    let mut thumbnail = json
        .get("thumbnail")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string());

    let mut playlist_entries = Vec::new();
    if is_playlist {
        if let Some(entries) = json.get("entries").and_then(|v| v.as_array()) {
            for (idx, entry) in entries.iter().enumerate() {
                let e_id = entry
                    .get("id")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let e_title = entry
                    .get("title")
                    .and_then(|v| v.as_str())
                    .unwrap_or("Vídeo sem título")
                    .to_string();
                let e_url = entry
                    .get("url")
                    .or_else(|| entry.get("webpage_url"))
                    .and_then(|v| v.as_str())
                    .map(|s| {
                        if s.starts_with("http") {
                            s.to_string()
                        } else if platform == "YouTube" && !e_id.is_empty() {
                            format!("https://www.youtube.com/watch?v={}", e_id)
                        } else {
                            trimmed.to_string()
                        }
                    })
                    .unwrap_or_else(|| trimmed.to_string());
                let e_thumb = entry
                    .get("thumbnails")
                    .and_then(|t| t.as_array())
                    .and_then(|arr| arr.last())
                    .and_then(|t| t.get("url"))
                    .and_then(|u| u.as_str())
                    .or_else(|| entry.get("thumbnail").and_then(|u| u.as_str()))
                    .map(|s| s.to_string());
                if thumbnail.is_none() {
                    thumbnail = e_thumb.clone();
                }
                playlist_entries.push(PlaylistEntry {
                    id: e_id,
                    index: idx + 1,
                    title: e_title,
                    url: e_url,
                    duration: entry.get("duration").and_then(|v| v.as_f64()),
                    thumbnail: e_thumb,
                    uploader: entry
                        .get("uploader")
                        .or_else(|| entry.get("channel"))
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                });
            }
        }
    }

    // Parse video formats deduplicated by height
    let mut formats = Vec::new();
    if is_playlist {
        formats = default_playlist_formats();
    } else if let Some(raw_formats) = json.get("formats").and_then(|v| v.as_array()) {
        let mut by_height: BTreeMap<u32, FormatOption> = BTreeMap::new();
        for f in raw_formats {
            let vcodec = f.get("vcodec").and_then(|v| v.as_str()).unwrap_or("none");
            let acodec = f.get("acodec").and_then(|v| v.as_str()).unwrap_or("none");
            let height = f.get("height").and_then(|v| v.as_u64()).map(|h| h as u32);
            let ext = f.get("ext").and_then(|v| v.as_str()).unwrap_or("mp4").to_string();
            let fps = f.get("fps").and_then(|v| v.as_f64()).map(|v| v as f32);
            let filesize = f
                .get("filesize")
                .or_else(|| f.get("filesize_approx"))
                .and_then(|v| v.as_u64());
            let format_id = f
                .get("format_id")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();

            if vcodec != "none" {
                if let Some(h) = height {
                    if h < 144 {
                        continue;
                    }
                    let tier = match h {
                        2000..=5000 => format!("{}p · 4K", h),
                        1300..=1999 => format!("{}p · 2K", h),
                        1000..=1299 => format!("{}p · Full HD", h),
                        700..=999 => format!("{}p · HD", h),
                        _ => format!("{}p", h),
                    };
                    let replace = match by_height.get(&h) {
                        None => true,
                        Some(existing) => {
                            let new_mp4 = ext == "mp4";
                            let old_mp4 = existing.ext == "mp4";
                            (new_mp4 && !old_mp4)
                                || (filesize.unwrap_or(0) > existing.filesize.unwrap_or(0))
                        }
                    };
                    if replace {
                        by_height.insert(
                            h,
                            FormatOption {
                                format_id,
                                label: tier,
                                height: Some(h),
                                ext,
                                vcodec: Some(vcodec.to_string()),
                                acodec: if acodec == "none" {
                                    None
                                } else {
                                    Some(acodec.to_string())
                                },
                                fps,
                                filesize,
                                kind: "video".to_string(),
                            },
                        );
                    }
                }
            }
        }
        formats = by_height.into_values().rev().collect();
        if formats.is_empty() {
            formats.push(FormatOption {
                format_id: "best".to_string(),
                label: "Melhor qualidade disponível".to_string(),
                height: None,
                ext: "mp4".to_string(),
                vcodec: None,
                acodec: None,
                fps: None,
                filesize: None,
                kind: "video".to_string(),
            });
        }
    }

    // Parse subtitles (manual + preferred auto captions)
    let mut subs_map: HashMap<String, SubtitleOption> = HashMap::new();
    if let Some(subs) = json.get("subtitles").and_then(|v| v.as_object()) {
        for (lang, _) in subs {
            if lang == "live_chat" {
                continue;
            }
            subs_map.insert(
                lang.clone(),
                SubtitleOption {
                    lang: lang.clone(),
                    label: friendly_lang_label(lang),
                    is_auto: false,
                },
            );
        }
    }
    let priority_auto = ["pt", "pt-BR", "en", "es", "fr", "de", "it", "ja"];
    if let Some(auto_subs) = json.get("automatic_captions").and_then(|v| v.as_object()) {
        for lang in priority_auto {
            if auto_subs.contains_key(lang) && !subs_map.contains_key(lang) {
                subs_map.insert(
                    lang.to_string(),
                    SubtitleOption {
                        lang: lang.to_string(),
                        label: format!("{} (Auto)", friendly_lang_label(lang)),
                        is_auto: true,
                    },
                );
            }
        }
    }
    let mut subtitles: Vec<SubtitleOption> = subs_map.into_values().collect();
    subtitles.sort_by(|a, b| {
        let rank = |s: &SubtitleOption| {
            if s.lang.starts_with("pt") {
                0
            } else if s.lang.starts_with("en") {
                1
            } else if s.lang.starts_with("es") {
                2
            } else if !s.is_auto {
                3
            } else {
                4
            }
        };
        rank(a).cmp(&rank(b)).then(a.lang.cmp(&b.lang))
    });
    subtitles.truncate(16);

    Ok(MediaInfo {
        id,
        url: trimmed.to_string(),
        title,
        uploader,
        duration,
        thumbnail,
        platform,
        is_playlist,
        playlist_count: if is_playlist {
            Some(playlist_entries.len())
        } else {
            None
        },
        formats,
        subtitles,
        playlist_entries,
    })
}

pub async fn enqueue_download(
    req: DownloadRequest,
    state: Arc<AppState>,
) -> Result<DownloadTask, String> {
    if !is_valid_http_url(&req.url) {
        return Err("URL inválida: apenas links http:// ou https:// são permitidos.".to_string());
    }

    let validated_playlist = match req.playlist_items.as_deref() {
        Some(raw) if !raw.trim().is_empty() => Some(parse_and_compact_playlist_items(raw)?),
        _ => None,
    };
    let playlist_total = validated_playlist
        .as_ref()
        .map(|(_, count)| *count)
        .or(req.playlist_total.filter(|&n| n > 1));

    let safe_container = sanitize_container(&req.container);
    let safe_audio = sanitize_audio_format(&req.audio_format);
    let id = uuid::Uuid::new_v4().to_string();
    let format_label = if req.mode == "audio" {
        format!("{} · Áudio", safe_audio.to_uppercase())
    } else if let Some(h) = req.max_height {
        format!("{}p · {}", h, safe_container.to_uppercase())
    } else {
        format!("Melhor · {}", safe_container.to_uppercase())
    };

    let task = DownloadTask {
        id: id.clone(),
        url: req.url.clone(),
        title: req.title.clone(),
        thumbnail: req.thumbnail.clone(),
        platform: req.platform.clone(),
        format_label,
        status: "queued".to_string(),
        stage_detail: if let Some(total) = playlist_total.filter(|&n| n > 1) {
            format!("Aguardando na fila ({} faixas)...", total)
        } else {
            "Aguardando na fila...".to_string()
        },
        progress: 0.0,
        speed: String::new(),
        eta: String::new(),
        total_size: String::new(),
        output_path: None,
        error: None,
        created_at: chrono::Local::now().format("%d/%m %H:%M").to_string(),
        playlist_index: playlist_total.filter(|&n| n > 1).map(|_| 1),
        playlist_total: playlist_total.filter(|&n| n > 1),
        current_item_title: None,
        item_progress: None,
    };

    state.upsert_task(task.clone()).await;

    let (cancel_tx, cancel_rx) = oneshot::channel();
    {
        let mut map = state.cancel_tokens.write().await;
        map.insert(id.clone(), cancel_tx);
    }

    let state_clone = state.clone();
    tokio::spawn(async move {
        execute_download_task(id, req, state_clone, cancel_rx).await;
    });

    Ok(task)
}

async fn execute_download_task(
    task_id: String,
    req: DownloadRequest,
    state: Arc<AppState>,
    mut cancel_rx: oneshot::Receiver<()>,
) {
    let permit = tokio::select! {
        p = state.semaphore.clone().acquire_owned() => match p {
            Ok(p) => p,
            Err(_) => return,
        },
        _ = &mut cancel_rx => {
            return;
        }
    };

    let yt_dlp = match ensure_yt_dlp(Some(&state.events)).await {
        Ok(p) => p,
        Err(e) => {
            state
                .update_task(&task_id, |t| {
                    t.status = "error".to_string();
                    t.error = Some(e);
                })
                .await;
            state.persist().await;
            drop(permit);
            return;
        }
    };

    let settings = state.settings.read().await.clone();
    let out_dir = req
        .output_dir
        .clone()
        .map(|s| s.trim().to_string())
        .filter(|s| {
            !s.is_empty()
                && !s.starts_with("\\\\")
                && !s.starts_with("//")
                && !s.chars().any(|c| c.is_control())
        })
        .unwrap_or_else(|| settings.output_dir.clone());
    let _ = std::fs::create_dir_all(&out_dir);

    let safe_container = sanitize_container(&req.container);
    let safe_audio = sanitize_audio_format(&req.audio_format);
    let safe_subs = sanitize_subtitle_langs(&req.subtitle_langs);
    let safe_playlist = req
        .playlist_items
        .as_deref()
        .filter(|s| !s.trim().is_empty())
        .and_then(|s| parse_and_compact_playlist_items(s).ok());
    let is_playlist_task = safe_playlist.is_some();
    let initial_playlist_total = safe_playlist
        .as_ref()
        .map(|(_, count)| *count)
        .or(req.playlist_total)
        .unwrap_or(1);
    let safe_url = req.url.trim().to_string();

    let output_template = std::path::Path::new(&out_dir)
        .join("%(title).110B [%(id)s].%(ext)s")
        .to_string_lossy()
        .to_string();

    let mut allow_cookies = needs_cookies_first(&safe_url, &settings);
    let mut was_cancelled = false;
    let mut final_ok = false;
    let mut final_err = String::new();
    let mut final_note = String::new();

    for attempt in 0..2 {
        let mut cmd = Command::new(&yt_dlp);
        configure_command(&mut cmd);
        apply_common_args(&mut cmd, &settings, allow_cookies);

        cmd.args([
            "--newline",
            "--progress",
            "--no-simulate",
            "--concurrent-fragments",
            "4",
            "--progress-template",
            "download:ZDL_PROG|%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s|%(progress._total_bytes_estimate_str)s",
            "--print",
            "after_move:ZDL_FILE|%(filepath)s",
            "-o",
            &output_template,
        ]);

        if req.mode == "audio" {
            cmd.args([
                "-x",
                "--audio-format",
                safe_audio,
                "--audio-quality",
                "0",
            ]);
        } else {
            let format_selector = match (req.max_height, safe_container) {
                (Some(h), "mp4") => format!(
                    "bestvideo[height<={}][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<={}]+bestaudio[ext=m4a]/bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                    h, h, h, h
                ),
                (None, "mp4") => {
                    "bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio[ext=m4a]/bestvideo+bestaudio/best"
                        .to_string()
                }
                (Some(h), _) => format!(
                    "bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                    h, h
                ),
                (None, _) => "bestvideo+bestaudio/best".to_string(),
            };
            cmd.args(["-f", &format_selector, "--merge-output-format", safe_container]);
        }

        if !safe_subs.is_empty() {
            let langs = safe_subs.join(",");
            cmd.args([
                "--write-subs",
                "--write-auto-subs",
                "--sub-langs",
                &langs,
                "--convert-subs",
                "srt",
            ]);
            if req.embed_subtitles && req.mode == "video" && (safe_container == "mp4" || safe_container == "mkv") {
                cmd.arg("--embed-subs");
            }
        }

        if settings.embed_metadata {
            cmd.arg("--add-metadata");
        }
        // Never download/embed thumbnails on playlists or when disabled/skipped
        if !is_playlist_task
            && !req.skip_thumbnail
            && settings.embed_thumbnail
            && (safe_container == "mp4" || safe_container == "mkv" || safe_audio == "mp3" || safe_audio == "m4a")
        {
            cmd.args(["--embed-thumbnail", "--convert-thumbnails", "jpg"]);
        }

        if let Some((ref items, _)) = safe_playlist {
            cmd.args([
                "--yes-playlist",
                "--ignore-errors",
                "--playlist-items",
                items,
                "--print",
                "before_dl:ZDL_ITEM|%(playlist_autonumber)s|%(n_entries)s|%(title)s",
            ]);
        } else {
            cmd.arg("--no-playlist");
        }

        // End-of-options separator prevents yt-dlp flag injection via URL
        cmd.args(["--", &safe_url]);
        cmd.stdout(Stdio::piped());
        cmd.stderr(Stdio::piped());

        state
            .update_task(&task_id, |t| {
                t.status = "preparing".to_string();
                t.stage_detail = if is_playlist_task && initial_playlist_total > 1 {
                    format!("Conectando à playlist ({} faixas selecionadas)...", initial_playlist_total)
                } else {
                    "Conectando e preparando streams...".to_string()
                };
                t.error = None;
            })
            .await;

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(e) => {
                final_err = translate_error(&format!("Erro ao iniciar download: {}", e));
                break;
            }
        };

        let stdout = child.stdout.take();
        let stderr = child.stderr.take();

        let state_out = state.clone();
        let tid_out = task_id.clone();
        let target_ext = if req.mode == "audio" {
            req.audio_format.to_uppercase()
        } else {
            req.container.to_uppercase()
        };
        let out_handle = tokio::spawn(async move {
            let mut pl_index: usize = 1;
            let mut pl_total: usize = initial_playlist_total;
            let mut pl_title: Option<String> = None;
            let mut completed_files: usize = 0;

            if let Some(out) = stdout {
                let mut reader = BufReader::new(out).lines();
                while let Ok(Some(line)) = reader.next_line().await {
                    if let Some(rest) = line.strip_prefix("ZDL_ITEM|") {
                        let parts: Vec<&str> = rest.splitn(3, '|').collect();
                        if parts.len() >= 3 {
                            if let Ok(idx) = parts[0].trim().parse::<usize>() {
                                if idx > 0 {
                                    pl_index = idx;
                                }
                            }
                            if let Ok(tot) = parts[1].trim().parse::<usize>() {
                                if tot > 0 && pl_total <= 1 {
                                    pl_total = tot;
                                }
                            }
                            let title = parts[2].trim();
                            if !title.is_empty() && title != "NA" {
                                pl_title = Some(title.to_string());
                            }
                            let idx_now = pl_index;
                            let tot_now = pl_total.max(idx_now);
                            let title_now = pl_title.clone();
                            let overall = compute_playlist_progress(idx_now, tot_now, 0.0, false);
                            state_out
                                .update_task(&tid_out, |t| {
                                    t.status = "downloading".to_string();
                                    if tot_now > 1 {
                                        t.playlist_index = Some(idx_now);
                                        t.playlist_total = Some(tot_now);
                                        t.progress = t.progress.max(overall);
                                    }
                                    t.current_item_title = title_now.clone();
                                    t.item_progress = Some(0.0);
                                    t.stage_detail = match &title_now {
                                        Some(name) if tot_now > 1 => {
                                            format!("Faixa {} de {} · Preparando: {}", idx_now, tot_now, name)
                                        }
                                        Some(name) => format!("Preparando: {}", name),
                                        None if tot_now > 1 => {
                                            format!("Faixa {} de {} · Preparando...", idx_now, tot_now)
                                        }
                                        None => "Preparando mídia...".to_string(),
                                    };
                                })
                                .await;
                        }
                    } else if let Some((idx, tot)) = parse_downloading_item_line(&line) {
                        pl_index = idx;
                        if tot > 0 {
                            pl_total = tot;
                        }
                        let overall = compute_playlist_progress(pl_index, pl_total, 0.0, false);
                        let title_now = pl_title.clone();
                        state_out
                            .update_task(&tid_out, |t| {
                                t.status = "downloading".to_string();
                                t.playlist_index = Some(pl_index);
                                t.playlist_total = Some(pl_total);
                                t.progress = t.progress.max(overall);
                                t.item_progress = Some(0.0);
                                if title_now.is_none() {
                                    t.stage_detail = format!("Faixa {} de {} · Iniciando download...", pl_index, pl_total);
                                }
                            })
                            .await;
                    } else if let Some(rest) = line.strip_prefix("ZDL_PROG|") {
                        let parts: Vec<&str> = rest.split('|').collect();
                        if parts.len() >= 4 {
                            let pct_raw = parts[0].trim().trim_end_matches('%');
                            let pct = pct_raw.parse::<f32>().unwrap_or(0.0).clamp(0.0, 100.0);
                            let speed = parts[1].trim().replace("NA", "");
                            let eta = parts[2].trim().replace("NA", "");
                            let total = parts[3].trim().replace("NA", "");
                            let idx_now = pl_index;
                            let tot_now = pl_total;
                            let title_now = pl_title.clone();
                            let overall = compute_playlist_progress(idx_now, tot_now, pct, false);
                            state_out
                                .update_task(&tid_out, |t| {
                                    t.status = "downloading".to_string();
                                    if tot_now > 1 {
                                        t.playlist_index = Some(idx_now);
                                        t.playlist_total = Some(tot_now);
                                        t.progress = t.progress.max(overall);
                                        t.item_progress = Some(pct);
                                        t.stage_detail = match &title_now {
                                            Some(name) => format!(
                                                "Faixa {} de {} · {} ({:.0}%)",
                                                idx_now, tot_now, name, pct
                                            ),
                                            None => format!(
                                                "Faixa {} de {} · Baixando ({:.0}%)...",
                                                idx_now, tot_now, pct
                                            ),
                                        };
                                    } else {
                                        t.stage_detail = "Baixando mídia...".to_string();
                                        t.progress = pct;
                                        t.item_progress = None;
                                    }
                                    t.speed = speed;
                                    t.eta = eta;
                                    if !total.is_empty() && total != "~" {
                                        t.total_size = total;
                                    }
                                })
                                .await;
                        }
                    } else if let Some(filepath) = line.strip_prefix("ZDL_FILE|") {
                        let fp = filepath.trim().to_string();
                        completed_files += 1;
                        let done_count = completed_files;
                        let tot_now = pl_total;
                        state_out
                            .update_task(&tid_out, |t| {
                                t.output_path = Some(fp);
                                if tot_now > 1 {
                                    let done_pct =
                                        ((done_count as f32 / tot_now as f32) * 100.0).min(99.5);
                                    t.progress = t.progress.max(done_pct);
                                    t.item_progress = Some(100.0);
                                }
                            })
                            .await;
                    } else if line.contains("[Merger]") || line.contains("[VideoRemuxer]") {
                        let ext = target_ext.clone();
                        let idx_now = pl_index;
                        let tot_now = pl_total;
                        let title_now = pl_title.clone();
                        let overall = compute_playlist_progress(idx_now, tot_now, 100.0, true);
                        state_out
                            .update_task(&tid_out, |t| {
                                t.status = "merging".to_string();
                                if tot_now > 1 {
                                    t.progress = t.progress.max(overall);
                                    t.item_progress = Some(100.0);
                                    t.stage_detail = match &title_now {
                                        Some(name) => format!(
                                            "Faixa {} de {} · Mesclando {} (FFmpeg): {}",
                                            idx_now, tot_now, ext, name
                                        ),
                                        None => format!(
                                            "Faixa {} de {} · Mesclando {} (FFmpeg)...",
                                            idx_now, tot_now, ext
                                        ),
                                    };
                                } else {
                                    t.stage_detail = format!("Mesclando vídeo e áudio para {} (FFmpeg)...", ext);
                                    t.progress = 99.0;
                                }
                                t.speed = String::new();
                                t.eta = String::new();
                            })
                            .await;
                    } else if line.contains("[ExtractAudio]") {
                        let ext = target_ext.clone();
                        let idx_now = pl_index;
                        let tot_now = pl_total;
                        let title_now = pl_title.clone();
                        let overall = compute_playlist_progress(idx_now, tot_now, 100.0, true);
                        state_out
                            .update_task(&tid_out, |t| {
                                t.status = "merging".to_string();
                                if tot_now > 1 {
                                    t.progress = t.progress.max(overall);
                                    t.item_progress = Some(100.0);
                                    t.stage_detail = match &title_now {
                                        Some(name) => format!(
                                            "Faixa {} de {} · Convertendo para {} (FFmpeg): {}",
                                            idx_now, tot_now, ext, name
                                        ),
                                        None => format!(
                                            "Faixa {} de {} · Convertendo para {} (FFmpeg)...",
                                            idx_now, tot_now, ext
                                        ),
                                    };
                                } else {
                                    t.stage_detail = format!("Convertendo áudio para {} (FFmpeg)...", ext);
                                    t.progress = 99.0;
                                }
                                t.speed = String::new();
                                t.eta = String::new();
                            })
                            .await;
                    } else if line.contains("[EmbedSubtitle]") {
                        state_out
                            .update_task(&tid_out, |t| {
                                t.status = "merging".to_string();
                                t.stage_detail = "Embutindo legendas no arquivo...".to_string();
                                if pl_total <= 1 {
                                    t.progress = 99.0;
                                }
                                t.speed = String::new();
                                t.eta = String::new();
                            })
                            .await;
                    } else if line.contains("[EmbedThumbnail]") || line.contains("[ThumbnailsConvertor]") {
                        state_out
                            .update_task(&tid_out, |t| {
                                t.status = "merging".to_string();
                                t.stage_detail = "Embutindo capa no arquivo...".to_string();
                                if pl_total <= 1 {
                                    t.progress = 99.0;
                                }
                                t.speed = String::new();
                                t.eta = String::new();
                            })
                            .await;
                    } else if line.contains("[Metadata]") {
                        state_out
                            .update_task(&tid_out, |t| {
                                t.status = "merging".to_string();
                                t.stage_detail = if pl_total > 1 {
                                    format!("Faixa {} de {} · Gravando metadados...", pl_index, pl_total)
                                } else {
                                    "Gravando metadados...".to_string()
                                };
                                if pl_total <= 1 {
                                    t.progress = 99.0;
                                }
                                t.speed = String::new();
                                t.eta = String::new();
                            })
                            .await;
                    }
                }
            }
            completed_files
        });

        let err_handle = tokio::spawn(async move {
            let mut last_err = String::new();
            let mut error_count: usize = 0;
            let mut no_space = false;
            if let Some(err) = stderr {
                let mut reader = BufReader::new(err).lines();
                while let Ok(Some(line)) = reader.next_line().await {
                    let lower = line.to_lowercase();
                    if lower.contains("no space left")
                        || lower.contains("espaço insuficiente")
                        || lower.contains("not enough space")
                    {
                        no_space = true;
                    }
                    if line.contains("ERROR:") {
                        error_count += 1;
                        last_err = line.trim().to_string();
                    }
                }
            }
            (last_err, error_count, no_space)
        });

        let status = tokio::select! {
            res = child.wait() => res,
            _ = &mut cancel_rx => {
                was_cancelled = true;
                let _ = child.kill().await;
                let _ = child.wait().await;
                Err(std::io::Error::new(std::io::ErrorKind::Interrupted, "cancelled"))
            }
        };

        let completed_files = out_handle.await.unwrap_or(0);
        let (last_err, error_count, no_space) = err_handle.await.unwrap_or_default();

        if was_cancelled {
            break;
        }
        if let Ok(s) = status {
            if s.success() {
                final_ok = true;
                if is_playlist_task && error_count > 0 {
                    final_note = format!(
                        "{} baixada(s) · {} indisponível(is) ignorada(s)",
                        completed_files, error_count
                    );
                }
                break;
            }
        }

        // Em playlists com --ignore-errors, se ao menos 1 faixa foi baixada, conclui com aviso
        if is_playlist_task && completed_files > 0 && !no_space {
            final_ok = true;
            final_note = format!(
                "{} baixada(s) · {} indisponível(is) ignorada(s)",
                completed_files,
                error_count.max(1)
            );
            break;
        }

        // If browser cookies failed due to Windows Chrome/Edge SQLite lock, retry automatically without cookies
        if attempt == 0
            && allow_cookies
            && settings.cookie_mode == "browser"
            && is_browser_cookie_lock_error(&last_err)
        {
            allow_cookies = false;
            continue;
        }

        final_err = if no_space {
            "Espaço insuficiente no disco durante a mesclagem do FFmpeg (vídeos 4K precisam do dobro do tamanho livre temporariamente)."
                .to_string()
        } else {
            translate_error(&last_err)
        };
        break;
    }

    {
        let mut map = state.cancel_tokens.write().await;
        map.remove(&task_id);
    }

    if !was_cancelled {
        if final_ok {
            state
                .update_task(&task_id, |t| {
                    t.status = "completed".to_string();
                    t.stage_detail = final_note.clone();
                    t.progress = 100.0;
                    t.item_progress = None;
                    t.speed = String::new();
                    t.eta = String::new();
                    if t.output_path.is_none() {
                        t.output_path = Some(out_dir.clone());
                    }
                })
                .await;
        } else {
            state
                .update_task(&task_id, |t| {
                    t.status = "error".to_string();
                    t.stage_detail = String::new();
                    t.item_progress = None;
                    t.speed = String::new();
                    t.eta = String::new();
                    t.error = Some(final_err);
                })
                .await;
        }
    }

    state.persist().await;
    drop(permit);
}

#[cfg(test)]
mod tests {
    use super::{
        compute_playlist_progress, parse_and_compact_playlist_items, parse_downloading_item_line,
        MAX_PLAYLIST_SELECTION,
    };

    #[test]
    fn compacts_and_limits_playlist_items() {
        let (compacted, count) = parse_and_compact_playlist_items("1,2,3,5,6,10").unwrap();
        assert_eq!(compacted, "1-3,5-6,10");
        assert_eq!(count, 6);

        let all_50 = (1..=MAX_PLAYLIST_SELECTION)
            .map(|n| n.to_string())
            .collect::<Vec<_>>()
            .join(",");
        let (c50, n50) = parse_and_compact_playlist_items(&all_50).unwrap();
        assert_eq!(c50, format!("1-{}", MAX_PLAYLIST_SELECTION));
        assert_eq!(n50, MAX_PLAYLIST_SELECTION);

        let over_limit = format!("1-{}", MAX_PLAYLIST_SELECTION + 1);
        let err = parse_and_compact_playlist_items(&over_limit).unwrap_err();
        assert!(err.contains("Limite máximo"));
    }

    #[test]
    fn computes_monotonic_playlist_progress() {
        let p1 = compute_playlist_progress(1, 10, 50.0, false);
        let p2 = compute_playlist_progress(1, 10, 100.0, true);
        let p3 = compute_playlist_progress(5, 10, 50.0, false);
        assert!(p1 > 4.0 && p1 < 5.0);
        assert!(p2 > 9.0 && p2 < 10.0);
        assert!(p3 > 44.0 && p3 < 45.0);
    }

    #[test]
    fn parses_yt_dlp_item_progress_line() {
        assert_eq!(
            parse_downloading_item_line("[download] Downloading item 3 of 15"),
            Some((3, 15))
        );
        assert_eq!(parse_downloading_item_line("[download] 42.1% of 10MiB"), None);
    }
}
