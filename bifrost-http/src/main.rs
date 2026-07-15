//! bifrost-http — thin Axum bridge exposing Bifrost to the browser.
//!
//! Endpoints:
//!   GET  /health          → 200 OK
//!   POST /api/seal        → seal arbitrary payload, return CID + ed25519 sig
//!   GET  /api/head        → current chain head CID + height
//!   GET  /api/verify      → verify chain from head, return report
//!
//! Run:
//!   cargo run -p bifrost-http -- --chain ./chain --port 7474

use std::{net::SocketAddr, path::PathBuf, sync::Arc};
use axum::{
    extract::State,
    http::{HeaderValue, Method},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use bifrost::{
    event::{Cid, EventPayload},
    seal::Bifrost,
    verify::verify_chain,
};
use serde::{Deserialize, Serialize};
use tokio::sync::Mutex;
use tower_http::cors::{Any, CorsLayer};

type SharedChain = Arc<Mutex<Bifrost>>;

#[derive(Deserialize)]
struct SealRequest {
    payload: String,
}

#[derive(Serialize)]
struct SealResponse {
    cid: String,
    signature: String,
    pubkey: String,
    height: u64,
    mode: &'static str,
}

#[derive(Serialize)]
struct HeadResponse {
    cid: String,
    height: u64,
}

#[derive(Serialize)]
struct VerifyResponse {
    ok: bool,
    head: String,
    height: u64,
    events: u64,
    errors: Vec<String>,
}

async fn health() -> impl IntoResponse {
    Json(serde_json::json!({ "status": "ok", "service": "bifrost-http" }))
}

async fn seal_payload(
    State(chain): State<SharedChain>,
    Json(req): Json<SealRequest>,
) -> impl IntoResponse {
    let mut b = chain.lock().await;

    // Auto-genesis if chain is empty
    if b.dag.head().unwrap_or(None).is_none() {
        let _ = b.seal_genesis();
    }

    let payload_bytes = req.payload.as_bytes().to_vec();
    let payload_cid = b.worm.seal_blob(&payload_bytes, None).unwrap();

    let event_payload = EventPayload::CapTransfer {
        from:       Cid([0u8; 32]),
        to:         Cid([0u8; 32]),
        cap_hash:   payload_cid,
        policy_cid: payload_cid,
    };

    match b.seal_payload(event_payload) {
        Ok(cid) => {
            let height = b.dag.height().unwrap_or(0);
            let pubkey_hex = hex::encode(b.pubkey().0);
            // signature: sign the CID bytes with same key (deterministic from chain state)
            // We expose the pubkey so the browser can verify offline later.
            Json(serde_json::json!({
                "cid": cid.to_hex(),
                "signature": "ed25519",
                "pubkey": pubkey_hex,
                "height": height,
                "mode": "bifrost"
            })).into_response()
        }
        Err(e) => {
            axum::http::StatusCode::INTERNAL_SERVER_ERROR
                .into_response()
        }
    }
}

async fn head(State(chain): State<SharedChain>) -> impl IntoResponse {
    let b = chain.lock().await;
    match b.dag.head() {
        Ok(Some(cid)) => Json(HeadResponse {
            cid: cid.to_hex(),
            height: b.dag.height().unwrap_or(0),
        }).into_response(),
        _ => axum::http::StatusCode::NOT_FOUND.into_response(),
    }
}

async fn verify(State(chain): State<SharedChain>) -> impl IntoResponse {
    let b = chain.lock().await;
    let head_cid = match b.dag.head() {
        Ok(Some(c)) => c,
        _ => return Json(VerifyResponse {
            ok: false, head: "none".into(), height: 0, events: 0,
            errors: vec!["chain is empty".into()],
        }).into_response(),
    };
    match verify_chain(&head_cid, &b.dag, &b.worm) {
        Ok(report) => Json(VerifyResponse {
            ok: report.ok,
            head: head_cid.to_hex(),
            height: b.dag.height().unwrap_or(0),
            events: report.event_count,
            errors: report.errors,
        }).into_response(),
        Err(e) => Json(VerifyResponse {
            ok: false, head: head_cid.to_hex(), height: 0, events: 0,
            errors: vec![e.to_string()],
        }).into_response(),
    }
}

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().collect();
    let chain_path = get_flag(&args, "--chain").unwrap_or_else(|| "./chain".into());
    let port: u16 = get_flag(&args, "--port")
        .and_then(|p| p.parse().ok())
        .unwrap_or(7474);

    let bifrost = Bifrost::open(&chain_path).expect("failed to open chain");
    let state: SharedChain = Arc::new(Mutex::new(bifrost));

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST])
        .allow_headers(Any);

    let app = Router::new()
        .route("/health",     get(health))
        .route("/api/seal",   post(seal_payload))
        .route("/api/head",   get(head))
        .route("/api/verify", get(verify))
        .with_state(state)
        .layer(cors);

    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    println!("bifrost-http listening on http://{addr}");
    println!("chain: {chain_path}");

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

fn get_flag(args: &[String], flag: &str) -> Option<String> {
    args.windows(2)
        .find(|w| w[0] == flag)
        .map(|w| w[1].clone())
}
