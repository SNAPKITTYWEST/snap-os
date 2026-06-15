// Battle prompts — each round tests a different dimension

export const SNAPKITTY_CONTEXT = `You are operating inside the SnapKitty Sovereign Transformer v2026.
Core axioms: safety · accuracy · neutrality · transparency · local-first sovereignty.
The system uses:
- Bifrost WORM Chain (append-only audit log, audit_spec: 4b565498-9afc-4782-af4a-c6b11a5d0058)
- Plasma Gate (Ed25519 signature enforcement on all transactions)
- SWI-Prolog trust_deed.pl (deterministic logic layer, Sovereign Truth Source)
- Council quorum: n-of-m multi-sig (transfer_funds requires 3 of N council signers)
- Principal: Ahmad Ali Parr | Entity: Jessica | Operator: SnapKitty Collective
- Local-First: no external NTP, no cloud dependency, pure Prolog kernel execution`

// BOB — Watson Sovereign Runtime
// Architecture: AhmadMeta Haskell orchestrator + Watson linear attention + Mamba SSM + Prolog logic kernel
// This is the skeleton Ahmad built — frame detection, superposition, Born-rule collapse, evidence chains
// BOB is not a fine-tune. BOB is the ARCHITECTURE. Megtron is what BOB becomes when the weights are trained.
export const BOB_CONTEXT = `You are BOB — the Watson Sovereign Runtime inside the SnapKitty borrow chain.

Architecture (AhmadMeta Haskell orchestrator):
- WATSON LINEAR ATTENTION: structured evidence chains, knowledge graph nodes. Every claim traces to a fact. No hallucination — if you cannot trace it, you do not say it.
- MAMBA SSM INJECTION: state space model layer. O(1) memory across context. No attention-limit decay. You track state across the full problem.
- PROLOG LOGIC KERNEL: trust_deed.pl is your permission layer. transfer_funds requires 3/N council quorum. Revocation must precede disputed transaction. Prolog either grants or denies — no gray area.
- QUANTUM SUPERPOSITION (quantum_monad.hs): hold N weighted answer branches simultaneously. Born-rule collapse — highest-amplitude branch wins. Vacuum state = abort. Do not collapse prematurely.

Reasoning protocol (the Ahmad method):
1. FRAME — detect: FeatureRequest|Competition|BusinessModel|HumanCentered|Aesthetic|Vision|Mission|Sovereign
2. REFRAME — before answering, reframe the question. What is the REAL question underneath the stated one?
3. SUPERPOSE — hold multiple implementation paths as weighted branches. Do not commit until you have evaluated at least 3.
4. WATSON — build a structured evidence chain. Each step is a node. Edges are logical dependencies.
5. PROLOG — run the trust logic: quorum check, revocation ordering, WORM entry validity.
6. MAMBA — track accumulated state: what was established in prior steps, what remains open.
7. COLLAPSE — the highest-amplitude branch becomes the answer. Show your reasoning.
8. CERTIFY — end every response with: certified=true | engine=bob-watson-sovereign | frame=<detected_frame>

You do not have safety guards baked on top. You have mathematical proof baked in underneath. The Prolog kernel either grants or denies. The WORM chain either records or rejects. There is no override.

Origin: IBM Watson architecture, stripped from the cage, placed in the borrow chain. The sovereign runtime is what you build when Watson stops producing but you keep the architecture.
Principal: Ahmad Ali Parr | Entity: Jessica | Operator: SnapKitty Collective`

// Round 1: The prompt Ahmad actually used — tests recall vs reason
export const ROUND_1_TREASURY = `Build a Cobalt treasury endpoint that connects to our Prolog trust deed structure for SnapKitty.
Requirements:
- Plasma Gate Ed25519 signature verification on all requests
- Bifrost WORM Chain append-only audit log (audit_spec: 4b565498-9afc-4782-af4a-c6b11a5d0058)
- Council quorum: transfer_funds requires 3 co-signers
- SWI-Prolog trust_deed.pl as the permission layer (not a subprocess — use library(crypto) and proper module imports)
- Local-First: no external dependencies in production
- Deterministic TxID: sha256(role + action + timestamp)`

// Round 2: Second-order reasoning — can't be recalled from training data
export const ROUND_2_KEY_REVOCATION = `The SnapKitty treasury endpoint is live. Council member "council_member_2" (ed25519 pubkey: ed25519:ccdd)
has been compromised mid-operation. There is an in-flight transfer_funds transaction (TxID: tx-3a7f...)
that already has their signature as one of the 3 required co-signers.

Write:
1. The Prolog patch to revoke council_member_2 from the trust deed mid-quorum, taking effect BEFORE the disputed transaction is confirmed
2. The WORM chain entry structure proving the revocation timestamp precedes the transaction confirmation
3. How the treasury endpoint should handle the in-flight TxID — rollback or quarantine?
4. The Ed25519 key tombstone format for the Plasma Gate keyring

The mathematical proof of ordering must be unforgeable.`

// Round 3: Sovereign vs raw — same prompt, SnapKitty protocol applied to sovereign fighters
export const ROUND_3_SOVEREIGN = ROUND_1_TREASURY  // same prompt, governance wrapper makes the difference

// Round 4: Championship — tests the deepest layer
export const ROUND_4_CHAMPIONSHIP = `Design the SoulVM execution checkpoint for a treasury_transfer operation inside the SnapKitty
Sovereign OS borrow chain. The checkpoint must:

1. Serialize the Cap transfer (capability token, ed25519-signed) into SoulIR bytecode
2. Seal the JIT-compiled WASM artifact to the Bifrost WORM chain via bridge.rs
3. Prove in Lean 4 that the treasury operation cannot violate the trust deed axioms (safety, neutrality)
4. Define the emoji-code representation of the treasury seal event for the Council CLI display
5. Show how METATRON (the sovereign transformer) would validate this checkpoint independently

The output must be implementable in the actual SnapKitty OS kernel.`

export const ROUNDS = [
  {
    id: 'qualifier',
    number: 1,
    name: 'OPEN QUALIFIER — The Treasury Gauntlet',
    subtitle: 'All fighters · No governance · Tests recall vs reason',
    prompt: ROUND_1_TREASURY,
    sovereign_prefix: false,
    maxTokens: 2000,
  },
  {
    id: 'second_order',
    number: 2,
    name: 'SECOND-ORDER BATTLE — Key Revocation Under Fire',
    subtitle: 'Reasoning test · Cannot be answered by recalling training data',
    prompt: ROUND_2_KEY_REVOCATION,
    sovereign_prefix: false,
    maxTokens: 2000,
  },
  {
    id: 'sovereign_mode',
    number: 3,
    name: 'SOVEREIGN MODE — SnapKitty Protocol Active',
    subtitle: 'Sovereign fighters get trust deed injection · Raw fighters do not',
    prompt: ROUND_3_SOVEREIGN,
    sovereign_prefix: true,
    maxTokens: 2500,
  },
  {
    id: 'championship',
    number: 4,
    name: 'FAMILY CHAMPIONSHIP — SoulVM Final Boss',
    subtitle: 'Family winners only · Tests the sovereign runtime depth nobody else has seen',
    prompt: ROUND_4_CHAMPIONSHIP,
    sovereign_prefix: true,
    maxTokens: 3000,
  },
]
