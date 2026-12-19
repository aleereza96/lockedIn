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
            .with_file_name(format!("lockedin-node{}", std::env::consts::EXE_SUFFIX));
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

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            app.manage(Arc::new(Mutex::new(Backend::start(app)?)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![api])
        .run(tauri::generate_context!())
        .expect("Could not start lockedIn");
}
