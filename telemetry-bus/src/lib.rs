use std::{
    sync::mpsc,
    time::{Duration, Instant},
    thread,
};
use soulvm::BifrostBridge;

#[derive(Debug, Clone, PartialEq)]
pub enum HealthSignal {
    ChainGrowing   { height: u64, rate_per_min: f64 },
    ChainStalled   { last_height: u64, minutes_silent: u64 },
    NewSeal        { height: u64 },
    SoulStalled    { soul_id: u64, seconds_silent: u64 },
}

pub struct TelemetryBus {
    bridge: BifrostBridge,
}

impl TelemetryBus {
    pub fn new(bridge: BifrostBridge) -> Self {
        Self { bridge }
    }

    pub fn chain_height(&self) -> u64 {
        self.bridge
            .with_bifrost(|b| b.dag.height().unwrap_or(0))
            .unwrap_or(0)
    }

    pub fn is_chain_growing(&self, window: Duration) -> bool {
        let h0 = self.chain_height();
        thread::sleep(window);
        self.chain_height() > h0
    }

    /// Spawn a watcher thread. Returns a Receiver of HealthSignals.
    /// Polls the chain every `interval`. Runs until the Receiver is dropped.
    pub fn watch(&self, interval: Duration) -> mpsc::Receiver<HealthSignal> {
        let (tx, rx) = mpsc::channel();
        let bridge = self.bridge.clone();

        thread::spawn(move || {
            let mut last_height: u64 = 0;
            let mut last_change  = Instant::now();

            loop {
                thread::sleep(interval);

                let height = bridge
                    .with_bifrost(|b| b.dag.height().unwrap_or(0))
                    .unwrap_or(0);

                if height > last_height {
                    let elapsed_mins = last_change.elapsed().as_secs_f64() / 60.0;
                    let delta = height - last_height;
                    let rate = if elapsed_mins > 0.0 {
                        delta as f64 / elapsed_mins
                    } else {
                        f64::INFINITY
                    };
                    if tx.send(HealthSignal::ChainGrowing { height, rate_per_min: rate }).is_err() {
                        break;
                    }
                    if tx.send(HealthSignal::NewSeal { height }).is_err() {
                        break;
                    }
                    last_height = height;
                    last_change = Instant::now();
                } else {
                    let silent_mins = last_change.elapsed().as_secs() / 60;
                    if tx.send(HealthSignal::ChainStalled {
                        last_height,
                        minutes_silent: silent_mins,
                    }).is_err() {
                        break;
                    }
                }
            }
        });

        rx
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;
    use bifrost::seal::Bifrost;
    use soulvm::{BifrostBridge, Instruction, SoulFunc, ValType};

    fn bridge(dir: &tempfile::TempDir) -> BifrostBridge {
        BifrostBridge::new(Bifrost::open(dir.path()).unwrap())
    }

    fn identity_func() -> SoulFunc {
        SoulFunc {
            name: "identity".into(),
            params: vec![],
            returns: vec![ValType::I64],
            locals: vec![],
            body: vec![Instruction::I64Const(1), Instruction::Return],
        }
    }

    #[test]
    fn height_query_correct() {
        let dir = tempfile::tempdir().unwrap();
        let bus = TelemetryBus::new(bridge(&dir));
        let h = bus.chain_height();
        assert!(h <= 1, "fresh chain height {h}");
    }

    #[test]
    fn chain_grows_emits_signal() {
        let dir = tempfile::tempdir().unwrap();
        let b = bridge(&dir);
        let bus = TelemetryBus::new(b.clone());
        let rx = bus.watch(Duration::from_millis(20));

        b.seal_jit_compile(&identity_func());

        let sig = rx.recv_timeout(Duration::from_millis(300)).expect("signal");
        assert!(
            matches!(sig, HealthSignal::ChainGrowing { .. } | HealthSignal::NewSeal { .. }),
            "unexpected: {sig:?}"
        );
    }

    #[test]
    fn stalled_chain_emits_stalled() {
        let dir = tempfile::tempdir().unwrap();
        let bus = TelemetryBus::new(bridge(&dir));
        let rx = bus.watch(Duration::from_millis(20));

        let sig = rx.recv_timeout(Duration::from_millis(300)).expect("signal");
        assert!(matches!(sig, HealthSignal::ChainStalled { .. }), "unexpected: {sig:?}");
    }
}
