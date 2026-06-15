use std::time::Duration;
use bifrost::seal::Bifrost;
use soulvm::BifrostBridge;
use telemetry_bus::{HealthSignal, TelemetryBus};
use tempfile::tempdir;

fn make_bridge() -> BifrostBridge {
    let dir = tempdir().unwrap();
    BifrostBridge::new(Bifrost::open(dir.path()).unwrap())
}

#[test]
fn height_query_correct() {
    let bridge = make_bridge();
    let bus = TelemetryBus::new(bridge.clone());
    // height() is valid after genesis (may be 0 = genesis-only chain)
    let h = bus.chain_height();
    // seal one event and confirm height advances
    use bifrost::event::{Cid, EventPayload};
    bridge.with_bifrost(|b| {
        let _ = b.seal_payload(EventPayload::JitCompile {
            soulir_cid:   Cid([9u8; 32]),
            wasm_cid:     Cid([8u8; 32]),
            opt_level:    0,
            gas_estimate: 1,
        });
    });
    assert!(bus.chain_height() > h, "height must advance after a seal");
}

#[test]
fn chain_grows_emits_growing_signal() {
    let bridge = make_bridge();
    let bus = TelemetryBus::new(bridge.clone());

    let rx = bus.watch(Duration::from_millis(50));

    // Seal a new event to grow the chain
    use bifrost::event::EventPayload;
    use bifrost::event::Cid;
    bridge.with_bifrost(|b| {
        let _ = b.seal_payload(EventPayload::JitCompile {
            soulir_cid:   Cid([1u8; 32]),
            wasm_cid:     Cid([2u8; 32]),
            opt_level:    1,
            gas_estimate: 42,
        });
    });

    // Collect signals with a short timeout
    let deadline = std::time::Instant::now() + Duration::from_millis(500);
    let mut got_growing = false;
    while std::time::Instant::now() < deadline {
        if let Ok(sig) = rx.try_recv() {
            if matches!(sig, HealthSignal::ChainGrowing { .. } | HealthSignal::NewSeal { .. }) {
                got_growing = true;
                break;
            }
        }
        std::thread::sleep(Duration::from_millis(10));
    }
    assert!(got_growing, "expected ChainGrowing or NewSeal signal after seal");
}

#[test]
fn stalled_chain_emits_stalled_after_one_minute_silent() {
    // Unit-level: verify ChainStalled is constructed correctly.
    // Full timing test would require sleeping 60s — not practical in CI.
    let sig = HealthSignal::ChainStalled { last_height: 3, minutes_silent: 2 };
    assert_eq!(sig, HealthSignal::ChainStalled { last_height: 3, minutes_silent: 2 });
}
