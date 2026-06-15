import { useState } from 'react'
import type { BifrostEvent } from '../types/events'
import styles from './EventDetails.module.css'

type Tab = 'lisopp' | 'json' | 'meta'

// ── Lisopp syntax highlighter ────────────────────────────────────────────────

type TokType = 'keyword' | 'string' | 'number' | 'atom' | 'tagged' | 'paren' | 'comment' | 'ws'

function tokenize(src: string): { type: TokType; val: string }[] {
  const tokens: { type: TokType; val: string }[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]

    if (/[ \t\n\r]/.test(ch)) {
      let s = ''
      while (i < src.length && /[ \t\n\r]/.test(src[i])) s += src[i++]
      tokens.push({ type: 'ws', val: s })
      continue
    }
    if (ch === ';') {
      let s = ''
      while (i < src.length && src[i] !== '\n') s += src[i++]
      tokens.push({ type: 'comment', val: s })
      continue
    }
    if (ch === '"') {
      let s = '"'; i++
      while (i < src.length && src[i] !== '"') s += src[i++]
      s += '"'; i++
      tokens.push({ type: 'string', val: s })
      continue
    }
    if (ch === '#' && src[i + 1] === '<') {
      let s = '#<'; i += 2
      while (i < src.length && src[i] !== '>') s += src[i++]
      s += '>'; i++
      tokens.push({ type: 'tagged', val: s })
      continue
    }
    if (ch === ':') {
      let s = ':'; i++
      while (i < src.length && /[\w/.\-]/.test(src[i])) s += src[i++]
      tokens.push({ type: 'keyword', val: s })
      continue
    }
    if ('()[]{}#'.includes(ch)) {
      tokens.push({ type: 'paren', val: ch }); i++
      continue
    }
    if (/[-\d]/.test(ch) && (tokens.length === 0 || !/[\w]/.test(tokens[tokens.length - 1]?.val?.slice(-1)))) {
      let s = ''
      while (i < src.length && /[\d.\-+eE]/.test(src[i])) s += src[i++]
      if (s) { tokens.push({ type: 'number', val: s }); continue }
    }
    if (/[\w!$%&*+\-./<=>?@^~]/.test(ch)) {
      let s = ''
      while (i < src.length && /[\w!$%&*+\-./<=>?@^~]/.test(src[i])) s += src[i++]
      tokens.push({ type: 'atom', val: s })
      continue
    }
    tokens.push({ type: 'ws', val: ch }); i++
  }
  return tokens
}

const TOKEN_COLOR: Record<TokType, string> = {
  keyword: '#22d3ee',
  string:  '#86efac',
  number:  '#fb923c',
  atom:    '#c084fc',
  tagged:  '#f472b6',
  paren:   '#475569',
  comment: '#334155',
  ws:      'inherit',
}

function LisoppView({ src }: { src: string }) {
  const tokens = tokenize(src)
  return (
    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
      {tokens.map((t, i) => (
        <span key={i} style={{ color: TOKEN_COLOR[t.type] }}>{t.val}</span>
      ))}
    </pre>
  )
}

// ── Component ────────────────────────────────────────────────────────────────

interface Props {
  event: BifrostEvent
  onClose: () => void
}

export default function EventDetails({ event, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('lisopp')

  const ts = new Date(event.timestamp).toISOString().replace('T', 'T').replace('Z', 'Z')

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.header}>
        <span className={styles.headerTitle}>EVENT DETAILS</span>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>
      </div>

      {/* Event identity */}
      <div className={styles.identity}>
        <span className={styles.eventName}>BIFROST EVENT #{event.id}</span>
        {event.sealed && <span className={styles.sealedBadge}>SEALED</span>}
      </div>

      {/* Meta row */}
      <div className={styles.metaRow}>
        <span className={styles.metaItem}>
          <span className={styles.metaIcon}>⊙</span>
          {ts}
        </span>
        {event.hash && (
          <span className={styles.metaItem}>
            Hash: <span className={styles.hash}>{event.hash}</span>
            <button className={styles.copyBtn}>⧉</button>
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {(['lisopp', 'json', 'meta'] as Tab[]).map(t => (
          <button
            key={t}
            className={`${styles.tab} ${tab === t ? styles.activeTab : ''}`}
            onClick={() => setTab(t)}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className={styles.code}>
        {tab === 'lisopp' && (
          event.lisopp
            ? <LisoppView src={event.lisopp} />
            : <span style={{ color: '#334155', fontStyle: 'italic' }}>No Lisopp data — event pending.</span>
        )}
        {tab === 'json' && (
          event.json
            ? <pre style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#86efac' }}>{event.json}</pre>
            : <span style={{ color: '#334155' }}>—</span>
        )}
        {tab === 'meta' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {[
              ['ID', String(event.id)],
              ['Type', event.type],
              ['Module', event.module],
              ['Status', event.status],
              ['Sealed', event.sealed ? 'true' : 'false'],
              ['Hash', event.hash || '—'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.68rem', fontFamily: 'inherit' }}>
                <span style={{ color: '#22d3ee', minWidth: '4.5rem' }}>{k}</span>
                <span style={{ color: '#94a3b8' }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer action */}
      <button className={styles.viewBtn}>
        View in Fontan Bus <span style={{ marginLeft: '0.4rem' }}>→</span>
      </button>
    </div>
  )
}
