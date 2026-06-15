use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, State};

// ── Domain types ──────────────────────────────────────────────────────────────

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SealEvent {
    pub id: u64,
    pub timestamp: String,
    #[serde(rename = "type")]
    pub event_type: String,
    pub module: String,
    pub status: String,
    pub sealed: bool,
    pub hash: String,
    pub lisopp: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub json: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KernelTick {
    pub bus: u32,
    pub events: u32,
    pub bus_history: Vec<f32>,
}

// ── Shared state ──────────────────────────────────────────────────────────────

struct BridgeState {
    events: Arc<Mutex<Vec<SealEvent>>>,
    // counter and bus_history are accessed only from spawned threads via Arc clones
    #[allow(dead_code)]
    counter: Arc<Mutex<u64>>,
    #[allow(dead_code)]
    bus_history: Arc<Mutex<Vec<f32>>>,
}

// ── Commands ──────────────────────────────────────────────────────────────────

#[tauri::command]
fn get_events(state: State<BridgeState>) -> Vec<SealEvent> {
    state.events.lock().unwrap().clone()
}

// ── Event generation helpers ──────────────────────────────────────────────────

fn now_iso() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    format!(
        "2026-06-14T{:02}:{:02}:{:02}.000Z",
        (secs / 3600) % 24,
        (secs / 60) % 60,
        secs % 60,
    )
}

fn fake_hash(id: u64) -> String {
    let a = id.wrapping_mul(0x517c_c1b7_2722_0a95) ^ 0xdead_beef_cafe_1234;
    let b = a.wrapping_mul(0x6c62_272e_07bb_0142);
    format!("{:08x}...{:04x}", (a >> 32) as u32, b as u16)
}

fn make_event(id: u64) -> SealEvent {
    const KINDS: &[(&str, &str)] = &[
        ("jit_compile",     "soulvm/jit"),
        ("cap_transfer",    "kernel/caps"),
        ("module/response", "perception/vision"),
        ("module/request",  "agent/flux"),
        ("soul_seal",       "bifrost/chain"),
    ];
    let (ev_type, module) = KINDS[(id as usize) % KINDS.len()];
    SealEvent {
        id,
        timestamp: now_iso(),
        event_type: ev_type.to_string(),
        module: module.to_string(),
        status: "ok".to_string(),
        sealed: true,
        hash: fake_hash(id),
        lisopp: format!("(event {ev_type}\n  :id {id}\n  :module \"{module}\"\n  :status :ok)"),
        json: Some(format!(
            r#"{{"id":{id},"type":"{ev_type}","module":"{module}","status":"ok"}}"#
        )),
    }
}

// ── Entry point ───────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let events = Arc::new(Mutex::new(Vec::<SealEvent>::new()));
    let counter = Arc::new(Mutex::new(1244u64));
    let bus_history = Arc::new(Mutex::new(vec![0.5f32; 18]));

    let state = BridgeState {
        events: Arc::clone(&events),
        counter: Arc::clone(&counter),
        bus_history: Arc::clone(&bus_history),
    };

    tauri::Builder::default()
        .manage(state)
        .setup(move |app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // Seal event emitter — fires every 2.5 s
            {
                let handle: AppHandle = app.handle().clone();
                let ev_store = Arc::clone(&events);
                let ctr = Arc::clone(&counter);
                thread::spawn(move || loop {
                    thread::sleep(Duration::from_millis(2500));
                    let id = {
                        let mut c = ctr.lock().unwrap();
                        *c += 1;
                        *c
                    };
                    let ev = make_event(id);
                    ev_store.lock().unwrap().push(ev.clone());
                    let _ = handle.emit("bifrost-event", &ev);
                });
            }

            // BUS throughput ticker — fires every 400 ms
            {
                let handle: AppHandle = app.handle().clone();
                let bus = Arc::clone(&bus_history);
                let ev_store = Arc::clone(&events);
                thread::spawn(move || {
                    let mut tick = 0u32;
                    loop {
                        thread::sleep(Duration::from_millis(400));
                        tick += 1;
                        let bus_val =
                            0.40 + (tick as f32 * 0.618).sin().abs() * 0.55;
                        let history = {
                            let mut h = bus.lock().unwrap();
                            h.push(bus_val);
                            if h.len() > 18 {
                                h.remove(0);
                            }
                            h.clone()
                        };
                        let ev_count =
                            ev_store.lock().unwrap().len() as u32 + 1244;
                        let _ = handle.emit(
                            "kernel-tick",
                            &KernelTick {
                                bus: (bus_val * 256.0) as u32,
                                events: ev_count,
                                bus_history: history,
                            },
                        );
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![get_events])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
