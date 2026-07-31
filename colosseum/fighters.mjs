// Model roster — all families, all tiers
// API routing: openrouter (primary), groq (speed), bedrock (amazon family), gemini direct

export const FAMILIES = {
  CLAUDE:    'Claude Family',
  GEMINI:    'Gemini Family',
  META:      'Meta Llama Family',
  QWEN:      'Qwen Family',
  AMAZON:    'Amazon Family',
  MISTRAL:   'Mistral Family',
  MICROSOFT: 'Microsoft Family',
  FREE:      'Free Tier',
  SOVEREIGN: 'Sovereign (SnapKitty)',
}

// provider: 'openrouter' | 'groq' | 'bedrock' | 'gemini' | 'openai'
export const FIGHTERS = [
  // ── Claude Family ─────────────────────────────────────────────────────────
  {
    id: 'claude-opus-4',
    name: 'Claude Opus 4.8',
    family: FAMILIES.CLAUDE,
    provider: 'bedrock',
    model: 'us.anthropic.claude-opus-4-5-20251101-v1:0',
    color: '#e06c75',
  },
  {
    id: 'claude-sonnet-4',
    name: 'Claude Sonnet 4.6',
    family: FAMILIES.CLAUDE,
    provider: 'bedrock',
    model: 'us.anthropic.claude-sonnet-4-5-20250929-v1:0',
    color: '#e06c75',
  },
  {
    id: 'claude-haiku-4',
    name: 'Claude Haiku 4.5',
    family: FAMILIES.CLAUDE,
    provider: 'bedrock',
    model: 'us.anthropic.claude-haiku-4-5-20251001-v1:0',
    color: '#e06c75',
  },

  // ── Gemini Family ─────────────────────────────────────────────────────────
  {
    id: 'gemini-2-5-pro',
    name: 'Gemini 2.5 Pro',
    family: FAMILIES.GEMINI,
    provider: 'gemini',
    model: 'gemini-2.0-flash',
    color: '#61afef',
  },
  {
    id: 'gemini-2-5-flash',
    name: 'Gemini 2.5 Flash',
    family: FAMILIES.GEMINI,
    provider: 'gemini',
    model: 'gemini-2.0-flash',
    color: '#61afef',
  },
  {
    id: 'gemma-4-27b',
    name: 'Gemma 4 27B',
    family: FAMILIES.GEMINI,
    provider: 'openrouter',
    model: 'google/gemma-3-27b-it:free',
    color: '#61afef',
  },

  // ── Meta Llama Family ─────────────────────────────────────────────────────
  {
    id: 'llama-4-maverick',
    name: 'Llama 4 Scout',
    family: FAMILIES.META,
    provider: 'groq',
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    color: '#56b6c2',
  },
  {
    id: 'llama-3-3-70b',
    name: 'Llama 3.3 70B',
    family: FAMILIES.META,
    provider: 'groq',
    model: 'llama-3.3-70b-versatile',
    color: '#56b6c2',
  },
  {
    id: 'llama-3-1-8b',
    name: 'Llama 3.1 8B',
    family: FAMILIES.META,
    provider: 'groq',
    model: 'llama-3.1-8b-instant',
    color: '#56b6c2',
  },

  // ── Qwen Family ──────────────────────────────────────────────────────────
  {
    id: 'qwen3-coder',
    name: 'Qwen 3 235B',
    family: FAMILIES.QWEN,
    provider: 'openrouter',
    model: 'qwen/qwen3-235b-a22b:free',
    color: '#98c379',
  },
  {
    id: 'qwen3-instruct',
    name: 'Qwen 3 30B',
    family: FAMILIES.QWEN,
    provider: 'openrouter',
    model: 'qwen/qwen3-30b-a3b:free',
    color: '#98c379',
  },
  {
    id: 'qwq-32b',
    name: 'QwQ 32B (Reasoning)',
    family: FAMILIES.QWEN,
    provider: 'groq',
    model: 'qwen-qwq-32b',
    color: '#98c379',
  },

  // ── Amazon Family ─────────────────────────────────────────────────────────
  {
    id: 'nova-pro',
    name: 'Amazon Nova Pro',
    family: FAMILIES.AMAZON,
    provider: 'bedrock',
    model: 'us.amazon.nova-pro-v1:0',
    color: '#d19a66',
  },
  {
    id: 'nova-lite',
    name: 'Amazon Nova Lite',
    family: FAMILIES.AMAZON,
    provider: 'bedrock',
    model: 'us.amazon.nova-lite-v1:0',
    color: '#d19a66',
  },
  {
    id: 'nova-micro',
    name: 'Amazon Nova Micro',
    family: FAMILIES.AMAZON,
    provider: 'bedrock',
    model: 'us.amazon.nova-micro-v1:0',
    color: '#d19a66',
  },

  // ── Mistral Family ────────────────────────────────────────────────────────
  {
    id: 'devstral-small',
    name: 'Llama 3.3 70B (Bedrock)',
    family: FAMILIES.MISTRAL,
    provider: 'bedrock',
    model: 'us.meta.llama3-3-70b-instruct-v1:0',
    color: '#c678dd',
  },
  {
    id: 'mistral-7b',
    name: 'Mistral 7B Instruct',
    family: FAMILIES.MISTRAL,
    provider: 'openrouter',
    model: 'mistralai/mistral-7b-instruct:free',
    color: '#c678dd',
  },

  // ── Microsoft Family ──────────────────────────────────────────────────────
  {
    id: 'phi-4',
    name: 'Microsoft Phi-4',
    family: FAMILIES.MICROSOFT,
    provider: 'openrouter',
    model: 'microsoft/phi-4',
    color: '#00bcd4',
  },

  // ── Free Tier (Ahmad's tested cohort) ────────────────────────────────────
  {
    id: 'cogito-2-1',
    name: 'DeepSeek R1',
    family: FAMILIES.FREE,
    provider: 'bedrock',
    model: 'us.deepseek.r1-v1:0',
    color: '#e5c07b',
  },
  {
    id: 'minimax-m2',
    name: 'MiniMax M2.7',
    family: FAMILIES.FREE,
    provider: 'openrouter',
    model: 'minimax/minimax-01',
    color: '#e5c07b',
  },
  {
    id: 'nemtron-super',
    name: 'Nemotron Super 49B',
    family: FAMILIES.FREE,
    provider: 'openrouter',
    model: 'nvidia/nemotron-super-49b-v1:free',
    color: '#e5c07b',
  },
  {
    id: 'nemotron-ultra',
    name: 'Nemotron-3-Ultra 550B',
    family: FAMILIES.FREE,
    provider: 'openrouter',
    model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
    color: '#76ff03',
  },
]

// Sovereign fighters = same base models wrapped with SnapKitty governance
export const SOVEREIGN_FIGHTERS = [
  // SnapKitty's own fine-tuned Nemotron Mini 4B QLoRA — Ollama local (fine-tune in progress)
  {
    id: 'nemotron-mini-snapkitty',
    name: '⚔ Nemotron Mini 4B (SnapKitty)',
    family: FAMILIES.SOVEREIGN,
    provider: 'ollama',
    model: 'nemotron-mini-snapkitty',
    color: '#00d4ff',
    sovereign: true,
  },

  // BOB — Watson Sovereign Runtime
  // AhmadMeta Haskell orchestrator + Watson linear attention + Mamba SSM + Prolog trust_deed.pl
  // This is the architecture Ahmad built. Megtron is what BOB becomes when the weights are trained.
  {
    id: 'bob-watson',
    name: '⚔ BOB (Watson Sovereign)',
    family: FAMILIES.SOVEREIGN,
    provider: 'bedrock',
    model: 'us.deepseek.r1-v1:0',
    color: '#00aaff',
    sovereign: true,
    contextKey: 'bob',
  },

  // Wrapped frontier models with SnapKitty trust deed injection
  ...['qwen3-coder', 'llama-3-3-70b', 'gemma-4-27b', 'qwq-32b'].map(id => {
    const base = FIGHTERS.find(f => f.id === id)
    return {
      ...base,
      id: `sovereign-${id}`,
      name: `⚔ ${base.name} + SnapKitty`,
      family: FAMILIES.SOVEREIGN,
      sovereign: true,
    }
  }),
]

// Agents-mode roster: sovereign fighters head-to-head against their raw counterparts
// Clean comparison pairs: BOB vs R1 raw, Llama+SnapKit vs Llama raw, QwQ+SnapKit vs QwQ raw, Nemotron (fine-tune path)
export const AGENTS_FIGHTERS = [
  // Sovereign
  SOVEREIGN_FIGHTERS.find(f => f.id === 'bob-watson'),
  SOVEREIGN_FIGHTERS.find(f => f.id === 'sovereign-llama-3-3-70b'),
  SOVEREIGN_FIGHTERS.find(f => f.id === 'sovereign-qwq-32b'),
  SOVEREIGN_FIGHTERS.find(f => f.id === 'nemotron-mini-snapkitty'),
  // Raw counterparts for comparison
  FIGHTERS.find(f => f.id === 'cogito-2-1'),         // DeepSeek R1 raw (same model as BOB)
  FIGHTERS.find(f => f.id === 'llama-3-3-70b'),      // Llama 3.3 70B raw (same model as ⚔ Llama)
  FIGHTERS.find(f => f.id === 'qwq-32b'),            // QwQ 32B raw (same model as ⚔ QwQ)
  FIGHTERS.find(f => f.id === 'nemtron-super'),       // Nemotron Super base (comparison for Mini fine-tune)
].filter(Boolean)

export const ALL_FIGHTERS = [...FIGHTERS, ...SOVEREIGN_FIGHTERS]
