use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::{broadcast, oneshot, RwLock, Semaphore};

use crate::binaries::app_data_dir;
use crate::models::{AppEvent, AppSettings, DownloadTask};

#[derive(serde::Serialize, serde::Deserialize, Default)]
struct PersistedData {
    settings: AppSettings,
    history: Vec<DownloadTask>,
}

pub struct AppState {
    pub tasks: RwLock<Vec<DownloadTask>>,
    pub settings: RwLock<AppSettings>,
    pub cancel_tokens: RwLock<HashMap<String, oneshot::Sender<()>>>,
    pub events: broadcast::Sender<AppEvent>,
    pub semaphore: Arc<Semaphore>,
}

impl AppState {
    pub fn new() -> Arc<Self> {
        let (tx, _) = broadcast::channel(256);
        let persisted = Self::load_persisted();
        let max_conc = persisted.settings.max_concurrent.clamp(1, 6);

        // Ensure output directory exists
        let _ = std::fs::create_dir_all(&persisted.settings.output_dir);

        // Normalize any stale in-progress tasks from previous run
        let tasks = persisted
            .history
            .into_iter()
            .map(|mut t| {
                if t.status == "downloading"
                    || t.status == "preparing"
                    || t.status == "queued"
                    || t.status == "merging"
                {
                    t.status = "cancelled".to_string();
                    t.stage_detail = String::new();
                    t.speed = String::new();
                    t.eta = String::new();
                }
                t
            })
            .collect();

        Arc::new(Self {
            tasks: RwLock::new(tasks),
            settings: RwLock::new(persisted.settings),
            cancel_tokens: RwLock::new(HashMap::new()),
            events: tx,
            semaphore: Arc::new(Semaphore::new(max_conc)),
        })
    }

    fn state_file() -> PathBuf {
        app_data_dir().join("state.json")
    }

    fn load_persisted() -> PersistedData {
        let path = Self::state_file();
        if let Ok(raw) = std::fs::read_to_string(&path) {
            if let Ok(data) = serde_json::from_str::<PersistedData>(&raw) {
                return data;
            }
        }
        PersistedData::default()
    }

    pub async fn persist(&self) {
        let settings = self.settings.read().await.clone();
        let tasks = self.tasks.read().await.clone();
        // Keep last 100 tasks
        let trimmed: Vec<DownloadTask> = tasks.into_iter().take(100).collect();
        let data = PersistedData {
            settings,
            history: trimmed,
        };
        if let Ok(json) = serde_json::to_string_pretty(&data) {
            let _ = tokio::fs::write(Self::state_file(), json).await;
        }
    }

    pub async fn upsert_task(&self, task: DownloadTask) {
        {
            let mut list = self.tasks.write().await;
            if let Some(existing) = list.iter_mut().find(|t| t.id == task.id) {
                *existing = task.clone();
            } else {
                list.insert(0, task.clone());
            }
        }
        let _ = self.events.send(AppEvent::TaskUpdated(task));
    }

    pub async fn update_task<F>(&self, id: &str, f: F)
    where
        F: FnOnce(&mut DownloadTask),
    {
        let updated = {
            let mut list = self.tasks.write().await;
            if let Some(task) = list.iter_mut().find(|t| t.id == id) {
                f(task);
                Some(task.clone())
            } else {
                None
            }
        };
        if let Some(task) = updated {
            let _ = self.events.send(AppEvent::TaskUpdated(task));
        }
    }

    pub async fn remove_task(&self, id: &str) {
        self.cancel_task(id).await;
        {
            let mut list = self.tasks.write().await;
            list.retain(|t| t.id != id);
        }
        let _ = self.events.send(AppEvent::TaskRemoved { id: id.to_string() });
        self.persist().await;
    }

    pub async fn cancel_task(&self, id: &str) {
        let sender = {
            let mut map = self.cancel_tokens.write().await;
            map.remove(id)
        };
        if let Some(tx) = sender {
            let _ = tx.send(());
        }
        self.update_task(id, |t| {
            if t.status == "queued" || t.status == "downloading" || t.status == "merging" {
                t.status = "cancelled".to_string();
                t.speed = String::new();
                t.eta = String::new();
            }
        })
        .await;
    }

    pub async fn clear_completed(&self) {
        {
            let mut list = self.tasks.write().await;
            list.retain(|t| {
                t.status == "queued" || t.status == "downloading" || t.status == "merging"
            });
        }
        self.persist().await;
    }
}
