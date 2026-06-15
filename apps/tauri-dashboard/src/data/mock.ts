import type { BifrostEvent, KernelStats } from '../types/events'

export const MOCK_EVENTS: BifrostEvent[] = [
  {
    id: 1243,
    timestamp: '2025-05-19T14:32:11.532Z',
    type: 'module/response',
    module: 'perception/vision',
    status: 'ok',
    sealed: true,
    hash: 'a1f3...9c7e',
    lisopp: `(event
  :id 1243
  :timestamp "2025-05-19T14:32:11.532Z"
  :type :module/response
  :module :perception/vision
  :status :ok
  :data
  (result
    :objects
    ((object
      :id "obj-77a3"
      :label "cat"
      :confidence 0.98
      :box (12 34 256 256))
    (object
      :id "obj-77a4"
      :label "bottle"
      :confidence 0.87
      :box (300 120 80 200))))
  :source "perception/vision@v1.2.0"
  :ttl 3600)`,
    json: `{
  "id": 1243,
  "timestamp": "2025-05-19T14:32:11.532Z",
  "type": "module/response",
  "module": "perception/vision",
  "status": "ok",
  "data": {
    "objects": [
      { "id": "obj-77a3", "label": "cat", "confidence": 0.98 },
      { "id": "obj-77a4", "label": "bottle", "confidence": 0.87 }
    ]
  }
}`,
  },
  {
    id: 1242,
    timestamp: '2025-05-19T14:32:09.210Z',
    type: 'cap_transfer',
    module: 'kernel/caps',
    status: 'ok',
    sealed: true,
    hash: 'b2e8...4d1a',
    lisopp: `(event cap_transfer
  :from   #<pubkey "ed25519:aabb">
  :to     #<pubkey "ed25519:ccdd">
  :cap    #<cid "bafk0001...">
  :policy #<cid "bafk0002...">)`,
    json: `{ "type": "cap_transfer", "from": "ed25519:aabb", "to": "ed25519:ccdd" }`,
  },
  {
    id: 1241,
    timestamp: '2025-05-19T14:32:07.100Z',
    type: 'jit_compile',
    module: 'soulvm/jit',
    status: 'ok',
    sealed: true,
    hash: 'c3f9...2b5c',
    lisopp: `(event jit_compile
  :soulir  #<cid "bafk0001...">
  :wasm    #<cid "bafk0002...">
  :version 1
  :gas     340)`,
    json: `{ "type": "jit_compile", "version": 1, "gas": 340 }`,
  },
  {
    id: 1240,
    timestamp: '2025-05-19T14:32:04.800Z',
    type: 'module/request',
    module: 'agent/flux',
    status: 'ok',
    sealed: true,
    hash: 'd4a0...7e8f',
    lisopp: `(event
  :id 1240
  :type :module/request
  :module :agent/flux
  :status :ok)`,
    json: `{ "id": 1240, "type": "module/request", "module": "agent/flux" }`,
  },
  {
    id: 1244,
    timestamp: '2025-05-19T14:32:14.000Z',
    type: 'module/response',
    module: 'perception/audio',
    status: 'pending',
    sealed: false,
    hash: '',
    lisopp: '',
  },
]

export const MOCK_KERNEL: KernelStats = {
  cpu: 23,
  ram: 41,
  bus: 128,
  uptime: '02:17:43',
  modules: 18,
  totalModules: 18,
  memory: '3.2 GB / 8 GB',
  events: 1248,
}

function spark(seed: number, n: number, lo = 0, hi = 1): number[] {
  return Array.from({ length: n }, (_, i) => {
    const v = (Math.sin(seed + i * 1.618) * 0.5 + 0.5)
    return lo + v * (hi - lo)
  })
}

export const CPU_SPARK = spark(1, 24, 0.08, 0.35)
export const RAM_SPARK = spark(3, 24, 0.28, 0.52)
export const BUS_SPARK = spark(7, 24, 0.40, 1.0)
export const THROUGHPUT_BARS = spark(11, 18, 0.35, 1.0)
