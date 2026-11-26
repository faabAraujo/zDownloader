use std::path::{Path, PathBuf};
use tokio::io::AsyncWriteExt;
use tokio::process::Command;
use futures_util::StreamExt;
use sha2::{Digest, Sha256};

use crate::models::{AppEvent, EngineStatus};
use tokio::sync::broadcast;

#[cfg(windows)]
pub const CREATE_NO_WINDOW: u32 = 0x08000000;

pub fn configure_command(cmd: &mut Command) {
    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
}

pub fn app_data_dir() -> PathBuf {
    let base = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
    let dir = base.join("zDownloader");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

pub fn local_bin_dir() -> PathBuf {
    let dir = app_data_dir().join("bin");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

fn bundled_bin_dir() -> Option<PathBuf> {
    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            let candidate = parent.join("binaries");
            if candidate.exists() {
                return Some(candidate);
            }
        }
    }
    // Dev-only fallback: CWD-relative binaries directories are disabled in release builds
    #[cfg(debug_assertions)]
    {
        let dev_candidate = PathBuf::from("src-tauri").join("binaries");
        if dev_candidate.exists() {
            return Some(dev_candidate);
        }
        let dev_candidate2 = PathBuf::from("binaries");
        if dev_candidate2.exists() {
            return Some(dev_candidate2);
        }
    }
    None
}

pub fn find_binary(name: &str) -> Option<PathBuf> {
    let exe_name = if cfg!(windows) && !name.ends_with(".exe") {
        format!("{}.exe", name)
    } else {
        name.to_string()
    };

    // 1. Local auto-updated bin dir (takes priority so updates override bundled)
    let local_path = local_bin_dir().join(&exe_name);
    if local_path.is_file() {
        return Some(local_path);
    }

    // 2. Bundled binaries next to executable (for standalone .exe)
    if let Some(bundled) = bundled_bin_dir() {
        let bundled_path = bundled.join(&exe_name);
        if bundled_path.is_file() {
            return Some(bundled_path);
        }
    }

    // 3. System PATH
    if let Ok(path_var) = std::env::var("PATH") {
        for dir in std::env::split_paths(&path_var) {
            let candidate = dir.join(&exe_name);
            if candidate.is_file() {
                return Some(candidate);
            }
        }
    }

    None
}

pub async fn get_engine_status() -> EngineStatus {
    let yt_dlp = find_binary("yt-dlp");
    let ffmpeg = find_binary("ffmpeg");
    let deno = find_binary("deno");

    let yt_dlp_version = if let Some(ref path) = yt_dlp {
        let mut cmd = Command::new(path);
        cmd.arg("--version");
        configure_command(&mut cmd);
        match cmd.output().await {
            Ok(out) if out.status.success() => {
                Some(String::from_utf8_lossy(&out.stdout).trim().to_string())
            }
            _ => None,
        }
    } else {
        None
    };

    EngineStatus {
        ready: yt_dlp.is_some(),
        yt_dlp_path: yt_dlp.map(|p| p.to_string_lossy().to_string()),
        yt_dlp_version,
        ffmpeg_path: ffmpeg.map(|p| p.to_string_lossy().to_string()),
        deno_path: deno.map(|p| p.to_string_lossy().to_string()),
        bin_dir: local_bin_dir().to_string_lossy().to_string(),
    }
}

pub async fn download_yt_dlp(
    events: Option<&broadcast::Sender<AppEvent>>,
) -> Result<PathBuf, String> {
    let url = if cfg!(windows) {
        "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
    } else if cfg!(target_os = "macos") {
        "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos"
    } else {
        "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp"
    };

    let dest_name = if cfg!(windows) { "yt-dlp.exe" } else { "yt-dlp" };
    let dest = local_bin_dir().join(dest_name);
    let tmp = local_bin_dir().join(format!("{}.part", dest_name));

    if let Some(tx) = events {
        let _ = tx.send(AppEvent::EngineBootstrap {
            step: "Baixando motor yt-dlp oficial...".to_string(),
            progress: 5.0,
        });
    }

    let client = reqwest::Client::builder()
        .user_agent("zDownloader/1.0")
        .build()
        .map_err(|e| format!("Erro HTTP: {}", e))?;

    let resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("Falha ao baixar yt-dlp: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("GitHub retornou status {}", resp.status()));
    }

    let total = resp.content_length().unwrap_or(18_000_000);
    let mut downloaded: u64 = 0;
    let mut file = tokio::fs::File::create(&tmp)
        .await
        .map_err(|e| format!("Erro ao criar arquivo temporário: {}", e))?;

    let mut stream = resp.bytes_stream();
    let mut hasher = Sha256::new();
    let mut last_pct = 0u32;

    while let Some(chunk) = stream.next().await {
        let bytes = chunk.map_err(|e| format!("Erro no stream: {}", e))?;
        hasher.update(&bytes);
        file.write_all(&bytes)
            .await
            .map_err(|e| format!("Erro ao gravar yt-dlp: {}", e))?;
        downloaded += bytes.len() as u64;
        let pct = ((downloaded as f64 / total as f64) * 100.0).min(99.0) as u32;
        if pct >= last_pct + 5 {
            last_pct = pct;
            if let Some(tx) = events {
                let _ = tx.send(AppEvent::EngineBootstrap {
                    step: format!("Baixando yt-dlp ({}%)", pct),
                    progress: pct as f32,
                });
            }
        }
    }

    file.flush()
        .await
        .map_err(|e| format!("Erro ao finalizar arquivo: {}", e))?;
    drop(file);

    // Verify SHA-256 against official GitHub Releases SHA2-256SUMS before activating binary
    let actual_hash = format!("{:x}", hasher.finalize());
    let sums_url = "https://github.com/yt-dlp/yt-dlp/releases/latest/download/SHA2-256SUMS";
    let expected_name = url.rsplit('/').next().unwrap_or(dest_name);
    let sums_resp = client
        .get(sums_url)
        .send()
        .await
        .map_err(|e| format!("Falha ao baixar SHA2-256SUMS: {}", e))?;
    if !sums_resp.status().is_success() {
        let _ = tokio::fs::remove_file(&tmp).await;
        return Err(format!("Falha ao obter checksums oficiais ({})", sums_resp.status()));
    }
    let sums_text = sums_resp
        .text()
        .await
        .map_err(|e| format!("Erro ao ler SHA2-256SUMS: {}", e))?;
    let expected_hash = sums_text
        .lines()
        .find_map(|line| {
            let mut parts = line.split_whitespace();
            let hash = parts.next()?;
            let name = parts.next()?;
            if name == expected_name {
                Some(hash.to_lowercase())
            } else {
                None
            }
        })
        .ok_or_else(|| {
            format!("Checksum oficial não encontrado para {}", expected_name)
        })?;

    if actual_hash != expected_hash {
        let _ = tokio::fs::remove_file(&tmp).await;
        return Err("Verificação SHA-256 do yt-dlp falhou! Download descartado por segurança.".to_string());
    }

    if dest.exists() {
        let _ = tokio::fs::remove_file(&dest).await;
    }
    tokio::fs::rename(&tmp, &dest)
        .await
        .map_err(|e| format!("Erro ao mover yt-dlp: {}", e))?;

    if let Some(tx) = events {
        let _ = tx.send(AppEvent::EngineBootstrap {
            step: "Motor yt-dlp pronto!".to_string(),
            progress: 100.0,
        });
    }

    Ok(dest)
}

pub async fn ensure_yt_dlp(
    events: Option<&broadcast::Sender<AppEvent>>,
) -> Result<PathBuf, String> {
    if let Some(path) = find_binary("yt-dlp") {
        return Ok(path);
    }
    download_yt_dlp(events).await
}

pub fn open_path_in_explorer(path: &str, allowed_root: &str) -> Result<(), String> {
    let trimmed = path.trim();
    if trimmed.is_empty()
        || trimmed.starts_with("\\\\")
        || trimmed.starts_with("//")
        || trimmed.contains('"')
        || trimmed.chars().any(|c| c.is_control())
    {
        return Err("Caminho inválido ou não permitido.".to_string());
    }

    let normalized = trimmed.replace('/', "\\");
    let target = Path::new(&normalized);

    let root_path = Path::new(allowed_root);
    let _ = std::fs::create_dir_all(root_path);
    let canonical_root = std::fs::canonicalize(root_path)
        .map_err(|e| format!("Pasta de downloads inválida: {}", e))?;

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;

        let resolved = if target.exists() {
            std::fs::canonicalize(target)
                .map_err(|e| format!("Não foi possível resolver caminho: {}", e))?
        } else if let Some(parent) = target.parent().filter(|p| p.exists()) {
            std::fs::canonicalize(parent)
                .map_err(|e| format!("Não foi possível resolver pasta: {}", e))?
        } else {
            canonical_root.clone()
        };

        if !resolved.starts_with(&canonical_root) {
            return Err("Acesso restrito à pasta de downloads configurada.".to_string());
        }

        // Strip Windows verbatim prefix \\?\ for explorer.exe compatibility
        let clean_str = resolved
            .to_string_lossy()
            .trim_start_matches("\\\\?\\")
            .to_string();

        if resolved.is_file() {
            std::process::Command::new("explorer.exe")
                .raw_arg(format!("/select,\"{}\"", clean_str))
                .spawn()
                .map_err(|e| format!("Erro ao abrir Explorer: {}", e))?;
        } else {
            std::process::Command::new("explorer.exe")
                .arg(&clean_str)
                .spawn()
                .map_err(|e| format!("Erro ao abrir pasta: {}", e))?;
        }
        return Ok(());
    }
    #[cfg(not(windows))]
    {
        let _ = (target, canonical_root);
        Ok(())
    }
}
