pub mod bridge;
pub mod bytecode;
pub mod gc;
pub mod jit;
pub mod runtime;

pub use bridge::BifrostBridge;
pub use bytecode::{Instruction, SoulFunc, ValType};
pub use gc::{GcPtr, ImmixHeap};
pub use jit::JitEngine;
pub use runtime::SoulRuntime;
