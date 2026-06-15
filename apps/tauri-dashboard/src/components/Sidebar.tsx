import type { KernelStats, NavPage } from '../types/events'
import styles from './Sidebar.module.css'

const NAV_ITEMS: { page: NavPage; label: string; sub: string; icon: string }[] = [
  { page: 'cockpit',     label: 'Cockpit',     sub: 'Overview',       icon: '⬡' },
  { page: 'bifrost',     label: 'Bifrost',     sub: 'Event Chain',    icon: '⛓' },
  { page: 'fontan',      label: 'Fontan Bus',  sub: 'Lisopp Stream',  icon: '⇄' },
  { page: 'modules',     label: 'Modules',     sub: 'Kernel Modules', icon: '⬢' },
  { page: 'memory',      label: 'Memory',      sub: 'Vector Store',   icon: '▣' },
  { page: 'diagnostics', label: 'Diagnostics', sub: 'System Health',  icon: '◈' },
  { page: 'settings',    label: 'Settings',    sub: 'Preferences',    icon: '⚙' },
]

interface Props {
  page: NavPage
  onNavigate: (p: NavPage) => void
  kernel: KernelStats
}

export default function Sidebar({ page, onNavigate, kernel }: Props) {
  return (
    <aside className={styles.sidebar}>
      {/* Logo */}
      <div className={styles.logo}>
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <polygon
            points="14,2 24,8 24,20 14,26 4,20 4,8"
            stroke="#00d4ff"
            strokeWidth="1.5"
            fill="rgba(0,212,255,0.1)"
          />
          <polygon
            points="14,7 20,11 20,17 14,21 8,17 8,11"
            stroke="#00d4ff"
            strokeWidth="1"
            fill="rgba(0,212,255,0.05)"
          />
          <circle cx="14" cy="14" r="2" fill="#00d4ff" />
        </svg>
        <span className={styles.logoText}>SNAP-OS</span>
      </div>

      {/* Nav */}
      <nav className={styles.nav}>
        {NAV_ITEMS.map(item => (
          <button
            key={item.page}
            className={`${styles.navItem} ${page === item.page ? styles.active : ''}`}
            onClick={() => onNavigate(item.page)}
          >
            <span className={styles.navIcon}>{item.icon}</span>
            <span className={styles.navLabels}>
              <span className={styles.navLabel}>{item.label}</span>
              <span className={styles.navSub}>{item.sub}</span>
            </span>
          </button>
        ))}
      </nav>

      {/* System status */}
      <div className={styles.status}>
        <div className={styles.statusTitle}>SYSTEM STATUS</div>
        <div className={styles.statusRow}>
          <span>Kernel</span>
          <span className={styles.online}>Online</span>
        </div>
        <div className={styles.statusRow}>
          <span>Uptime</span>
          <span>{kernel.uptime}</span>
        </div>
        <div className={styles.statusRow}>
          <span>Events</span>
          <span>{kernel.events.toLocaleString()}</span>
        </div>
        <div className={styles.statusRow}>
          <span>Modules</span>
          <span>{kernel.modules}/{kernel.totalModules}</span>
        </div>
        <div className={styles.statusRow}>
          <span>Memory</span>
          <span className={styles.statusSmall}>{kernel.memory}</span>
        </div>
      </div>

      <div className={styles.version}>SNAP-OS v0.1.0</div>
    </aside>
  )
}
