export interface BifrostEvent {
  id: number
  timestamp: string
  type: string
  module: string
  status: 'ok' | 'error' | 'pending'
  sealed: boolean
  hash: string
  lisopp: string
  json?: string
}

export interface KernelStats {
  cpu: number
  ram: number
  bus: number
  uptime: string
  modules: number
  totalModules: number
  memory: string
  events: number
}

export type NavPage =
  | 'cockpit'
  | 'bifrost'
  | 'fontan'
  | 'modules'
  | 'memory'
  | 'diagnostics'
  | 'settings'
