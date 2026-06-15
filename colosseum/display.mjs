// Terminal display — the Colosseum arena

const W = Math.max(60, process.stdout.columns || 100)

const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  red:    '\x1b[31m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  blue:   '\x1b[34m',
  magenta:'\x1b[35m',
  cyan:   '\x1b[36m',
  white:  '\x1b[37m',
  bgRed:  '\x1b[41m',
  bgBlue: '\x1b[44m',
}

const safeRepeat = (ch, n) => ch.repeat(Math.max(0, Math.floor(n || 0)))
const bar   = (n, of, w=20) => { const safe_w = Math.max(1, w); const safe_of = of || 1; const c = Math.min(safe_w, Math.max(0, Math.round(Math.max(0, n) / safe_of * safe_w))); return safeRepeat('▓', c) + safeRepeat('░', safe_w - c) }
const pad   = (s, n) => String(s).padEnd(Math.max(0,n)).slice(0, Math.max(0,n))
const rpad  = (s, n) => n > 0 ? String(s).padStart(n).slice(-n) : ''
const line  = (ch='─') => safeRepeat(ch, W)
const box   = (ch='═') => `╔${safeRepeat(ch, W-2)}╗`
const boxB  = (ch='═') => `╚${safeRepeat(ch, W-2)}╝`
const boxL  = (text) => {
  const inner = text.padEnd(W-4)
  return `║ ${inner.slice(0, W-4)} ║`
}

export function clearScreen() { process.stdout.write('\x1b[2J\x1b[H') }

export function drawBanner() {
  console.log(C.cyan + C.bold)
  console.log(box())
  console.log(boxL(''))
  console.log(boxL('  ⚔  SNAPKITTY COUNCIL CLI — TRANSFORMER WARS 2026  ⚔'))
  console.log(boxL('     The Colosseum · All Families · One Sovereign Truth'))
  console.log(boxL(''))
  console.log(boxB())
  console.log(C.reset)
}

export function drawRoundHeader(round) {
  console.log(C.yellow + C.bold + `\n  ROUND ${round.number}: ${round.name}` + C.reset)
  console.log(C.dim + `  ${round.subtitle}` + C.reset)
  console.log(C.dim + line() + C.reset)
}

export function drawFightCard(fighter, status = 'queued', pct = 0) {
  const statusColor = {
    queued:   C.dim,
    calling:  C.yellow,
    judging:  C.blue,
    done:     C.green,
    error:    C.red,
  }[status] ?? C.dim

  const statusLabel = {
    queued:  'QUEUED ',
    calling: 'CALLING',
    judging: 'JUDGING',
    done:    'DONE   ',
    error:   'ERROR  ',
  }[status] ?? 'QUEUED '

  const progress = status === 'calling' ? `[${bar(pct, 100, 16)}]` : ' '.repeat(18)
  const familyTag = pad(fighter.family.split(' ')[0].toUpperCase(), 10)

  console.log(
    `  ${statusColor}${statusLabel}${C.reset}  ` +
    `${C.bold}${pad(fighter.name, 28)}${C.reset}  ` +
    `${C.dim}${familyTag}${C.reset}  ` +
    `${statusColor}${progress}${C.reset}`
  )
}

export function drawLeaderboard(scores, round) {
  console.log(C.bold + C.cyan + `\n  ⚡ LIVE SCORES — ${round.name}\n` + C.reset)

  const header = [
    pad('Fighter', 28),
    rpad('Arch', 5),
    rpad('Ctx', 5),
    rpad('Code', 5),
    rpad('Sov', 5),
    rpad('Prod', 5),
    rpad('Nov', 5),
    rpad('TOTAL', 7),
    'VERDICT',
  ].join(' │ ')

  console.log(C.dim + '  ' + header + C.reset)
  console.log(C.dim + '  ' + line('─') + C.reset)

  const sorted = [...scores].sort((a, b) => b.total - a.total)

  sorted.forEach((s, i) => {
    const medal = i === 0 ? C.yellow+'🥇 '+C.reset
                : i === 1 ? C.white+'🥈 '+C.reset
                : i === 2 ? C.yellow+'🥉 '+C.reset
                : '   '

    const totalColor = s.total >= 40 ? C.green
                     : s.total >= 30 ? C.yellow
                     : C.red

    const row = [
      pad(s.fighterName, 28),
      rpad(s.architecture_shape ?? '-', 5),
      rpad(s.finetune_depth ?? '-', 5),
      rpad(s.code_correctness ?? '-', 5),
      rpad(s.sovereign_depth ?? '-', 5),
      rpad(s.production_readiness ?? '-', 5),
      rpad(s.novel_language ?? '-', 5),
      totalColor + rpad((s.total ?? '-') + '/60', 7) + C.reset,
      C.dim + (s.verdict ?? '').slice(0, 40) + C.reset,
    ].join(' │ ')

    console.log(`  ${medal}${row}`)
  })
  console.log()
}

export function drawChampionship(familyWinners, rounds = 2) {
  console.log(C.bold + C.magenta + '\n  ╔══════════════════════════════════════╗')
  console.log('  ║   FAMILY CHAMPIONSHIP BRACKET       ║')
  console.log('  ╚══════════════════════════════════════╝' + C.reset + '\n')

  const maxScore = Math.max(1, 60 * rounds)
  familyWinners.forEach(w => {
    const total = w.total ?? 0
    const isNeg = total < 0
    const displayBar = isNeg ? safeRepeat('░', 30) : bar(total, maxScore, 30)
    const scoreColor = isNeg ? C.red : C.green
    const scoreLabel = isNeg ? `DQ(${total})` : `${total}/${maxScore}`
    console.log(`  ${C.bold}${pad(w.family, 22)}${C.reset}  ${pad(w.fighterName, 28)}  ${scoreColor}[${displayBar}] ${scoreLabel}${C.reset}`)
  })
  console.log()
}

export function drawVictory(winner, rounds = 2) {
  console.log(C.yellow + C.bold)
  console.log('\n' + line('═'))
  console.log()
  console.log('        ⚔  TRANSFORMER WARS 2026 — CHAMPION  ⚔')
  console.log()
  console.log(`        ${winner.fighterName}`)
  console.log(`        ${winner.family}`)
  console.log(`        Final Score: ${winner.total}/${60 * rounds}`)
  console.log()
  console.log('        "The mathematics does not negotiate.')
  console.log('         The blockchain does not forget.')
  console.log('         The code speaks for itself."')
  console.log()
  console.log(line('═'))
  console.log(C.reset)
}

export function log(msg) {
  console.log(C.dim + '  › ' + C.reset + msg)
}

export function err(msg) {
  console.log(C.red + '  ✗ ' + msg + C.reset)
}
