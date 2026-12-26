#![cfg_attr(all(windows, not(debug_assertions)), windows_subsystem = "windows")]

use serde_json::Value;
use std::{
    fs,
    io::{self, BufRead, BufReader, Write},
    process::{Child, ChildStdout, Command, Stdio},
    sync::{Arc, Mutex},
};
use tauri::Manager;

struct Backend {
    child: Child,
    output: BufReader<ChildStdout>,
}

impl Backend {
    fn start(app: &tauri::App) -> io::Result<Self> {
        let runtime = app
            .path()
            .resource_dir()
            .map_err(io::Error::other)?
            .join("runtime");
        let data = app.path().app_data_dir().map_err(io::Error::other)?;
        fs::create_dir_all(&data)?;
        let executable = std::env::current_exe()?
            .with_file_name(format!("intenti-node{}", std::env::consts::EXE_SUFFIX));
        let mut command = Command::new(executable);
        command.env_clear();
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x08000000;
            command.creation_flags(CREATE_NO_WINDOW);
            for key in ["SystemRoot", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA"] {
                if let Some(value) = std::env::var_os(key) {
                    command.env(key, value);
                }
            }
        }
        let mut child = command
            .current_dir(runtime)
            .args(["sidecar.cjs"])
            .arg(data)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()?;
        let output = BufReader::new(child.stdout.take().unwrap());
        Ok(Self { child, output })
    }

    fn request(&mut self, request: Value) -> io::Result<Value> {
        let input = self.child.stdin.as_mut().ok_or(io::ErrorKind::BrokenPipe)?;
        writeln!(input, "{request}")?;
        let mut line = String::new();
        loop {
            line.clear();
            if self.output.read_line(&mut line)? == 0 {
                return Err(io::ErrorKind::UnexpectedEof.into());
            }
            if let Some(json) = line.strip_prefix("LOCKEDIN ") {
                return Ok(serde_json::from_str(json)?);
            }
            eprint!("{line}");
        }
    }
}

type SharedBackend = Arc<Mutex<Backend>>;

#[tauri::command]
async fn api(request: Value, state: tauri::State<'_, SharedBackend>) -> Result<Value, String> {
    let backend = Arc::clone(&state);
    tauri::async_runtime::spawn_blocking(move || {
        let mut backend = backend.lock().map_err(|_| "Backend unavailable".to_string())?;
        backend.request(request).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

fn save_markdown(dir: &std::path::Path, stem: &str, content: &str) -> io::Result<String> {
    // A fresh profile may have a configured Downloads path but no folder yet.
    // Only create the final directory. Never recreate a missing parent volume.
    if !dir.try_exists()? {
        match fs::create_dir(dir) {
            Err(err) if err.kind() == io::ErrorKind::AlreadyExists && dir.is_dir() => {}
            result => result?,
        }
    }
    let clean: String = stem.chars()
        .filter(|c| c.is_alphanumeric() || " -_".contains(*c))
        .take(48)
        .collect();
    let base = if clean.trim().is_empty() { "Note" } else { clean.trim() };
    for i in 0..1000 {
        let suffix = if i == 0 { String::new() } else { format!(" ({i})") };
        let name = format!("intenti - {base}{suffix}.md");
        let path = dir.join(&name);
        let mut options = fs::OpenOptions::new();
        options.write(true).create_new(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            options.mode(0o600);
        }
        match options.open(&path) {
            Ok(mut file) => {
                if let Err(error) = file.write_all(content.as_bytes()).and_then(|_| file.sync_all()) {
                    drop(file);
                    let _ = fs::remove_file(&path);
                    return Err(error);
                }
                return Ok(name);
            }
            Err(error) if error.kind() == io::ErrorKind::AlreadyExists => continue,
            Err(error) => return Err(error),
        }
    }
    Err(io::ErrorKind::AlreadyExists.into())
}

#[tauri::command]
async fn export_note(app: tauri::AppHandle, stem: String, content: String) -> Result<String, String> {
    let dir = app.path().download_dir().map_err(|err| err.to_string())?;
    tauri::async_runtime::spawn_blocking(move || save_markdown(&dir, &stem, &content))
        .await.map_err(|err| err.to_string())?.map_err(|err| err.to_string())
}

#[test]
fn export_preserves_content_and_never_overwrites() {
    let root = std::env::temp_dir().join(format!("intenti-test-{}", std::process::id()));
    fs::create_dir(&root).unwrap();
    let dir = root.join("Downloads");
    let first = save_markdown(&dir, "../Notes", "Résumé ✦").unwrap();
    let second = save_markdown(&dir, "../Notes", "Another thought").unwrap();
    assert_eq!(first, "intenti - Notes.md");
    assert_ne!(first, second);
    assert_eq!(fs::read_to_string(dir.join(first)).unwrap(), "Résumé ✦");
    assert_eq!(fs::read_to_string(dir.join(second)).unwrap(), "Another thought");
    assert!(save_markdown(&root.join("missing/Downloads"), "Note", "text").is_err());
    assert!(!root.join("missing").exists());
    fs::remove_dir_all(root).unwrap();
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            app.manage(Arc::new(Mutex::new(Backend::start(app)?)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![api, export_note])
        .run(tauri::generate_context!())
        .expect("Could not start intenti");
}
