# snap-os build recipes
# Install just: cargo install just

set shell := ["bash", "-c"]

SOULIR := "soulir/schema.json"
GENERATED := "generated"

# Default: show available recipes
default:
    @just --list

# Run all kernel tests (capability + memory)
test-kernel:
    cargo test -p silverback --lib

# Run soulvm tests (stub — will grow)
test-soulvm:
    cargo test -p soulvm --lib

# Run bifrost tests (stub — will grow)
test-bifrost:
    cargo test -p bifrost --lib

# Run bifrost-attest tests
test-attest:
    cargo test -p bifrost-attest --lib

# Run fontan-lisopp tests
test-lisopp:
    cargo test -p fontan-lisopp --lib

# Run bifrost-policy tests
test-policy:
    cargo test -p bifrost-policy --lib

# Run soulvm integration tests (chain_live)
test-chain-live:
    cargo test -p soulvm

# Prove the pre-QEMU Genesis path:
# Silverback root cap -> SoulVM genesis execution -> Bifrost verified chain.
test-genesis:
    cargo test -p soulvm genesis -- --nocapture

# Run all workspace tests
test: test-kernel test-soulvm test-bifrost test-attest test-lisopp test-policy test-chain-live test-genesis
    @echo "All tests passed."

# Validate soulir/schema.json is well-formed JSON
validate-schema:
    @python3 -c "import json, sys; json.load(open('{{SOULIR}}')); print('soulir/schema.json: OK')" \
    || node -e "JSON.parse(require('fs').readFileSync('{{SOULIR}}')); console.log('soulir/schema.json: OK')"

# Run council-forge against a SoulIR document (pass DOC=path/to/doc.json)
# Default runs against the schema itself (produces stubs from schema structure)
forge DOC=SOULIR:
    @mkdir -p {{GENERATED}}
    cargo run -p council-forge -- {{DOC}} --out-dir {{GENERATED}}
    @echo "Generated stubs → {{GENERATED}}/"

# Prove Lean theorems (requires lean4 + lake)
prove-lean:
    @if command -v lake &>/dev/null; then \
        cd bifrost-policy && lake build; \
    else \
        echo "lean4/lake not found — skipping proof check (install lean4 + lake to enable)"; \
    fi

# Seal an epoch root attestation (EPOCH and HEAD_CID must be set)
# Example: just bifrost-attest-seal EPOCH=1 HEAD_CID=<hex>
bifrost-attest-seal EPOCH="0" HEAD_CID="0000000000000000000000000000000000000000000000000000000000000000" OUT="attestations/attestation_$(EPOCH).json":
    @mkdir -p attestations
    cargo run -p bifrost-attest -- seal --epoch {{EPOCH}} --head-cid {{HEAD_CID}} --out {{OUT}}

# Verify an epoch attestation
# Example: just bifrost-attest-verify EPOCH=1 ROOT_KEY=<hex>
bifrost-attest-verify EPOCH="0" ROOT_KEY="" ATTESTATION="attestations/attestation_$(EPOCH).json":
    cargo run -p bifrost-attest -- verify --attestation {{ATTESTATION}} --root-key {{ROOT_KEY}}

# Bootstrap the fontan-lisopp crate (already scaffolded; run tests)
fontan-bootstrap:
    cargo test -p fontan-lisopp

# Build kernel in release (kernel profile: no_std, no unwind, opt-z)
build-kernel:
    cargo build -p silverback --profile kernel

# Build all workspace members (std dev profile)
build:
    cargo build --workspace

# Run under QEMU.
# Today this blocks on the pre-QEMU Genesis gate so the command cannot claim a
# bootable system unless Silverback + SoulVM + Bifrost already agree.
qemu: test-genesis
    @echo "qemu target: pre-QEMU Genesis gate passed; bootloader/kernel image wiring is next"

# Clean all build artifacts
clean:
    cargo clean
    rm -rf {{GENERATED}}

# Full CI pass: validate schema, build, test, forge, lean proofs
ci: validate-schema build test prove-lean
    just forge soulir/schema.json
    @echo "CI passed."
