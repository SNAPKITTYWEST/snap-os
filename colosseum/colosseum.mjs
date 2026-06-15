#!/usr/bin/env node
// SnapKitty Council CLI — Transformer Wars 2026
// Usage:
//   node colosseum.mjs                    # full tournament (all 4 rounds)
//   node colosseum.mjs --round 1          # single round
//   node colosseum.mjs --families claude,qwen,meta  # filter families
//   node colosseum.mjs --sovereign-only   # sovereign fighters only
//   node colosseum.mjs --quick            # round 1 + 2 only, 8 fighters max

import { config } from 'dotenv'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dir = dirname(fileURLToPath(import.meta.url))
const ROOT  = resolve(__dir, '../..')

// Load all env files — later files don't overwrite earlier ones (override: false)
// Local override: drop a .env.local next to colosseum.mjs to use fresh keys
config({ path: resolve(__dir, '.env.local'),                                       override: false })
config({ path: resolve(ROOT, 'DEVFLOW-FINANCE/scripts/.env'),                     override: false })
config({ path: resolve(ROOT, 'DEVFLOW-FINANCE/collectivekitty/.env.local'),       override: false })
config({ path: resolve(ROOT, 'DEVFLOW-FINANCE/.env'),                             override: false })
config({ path: resolve(ROOT, 'civicmind/.env.local'),                             override: false })

import { ALL_FIGHTERS, SOVEREIGN_FIGHTERS, FIGHTERS, AGENTS_FIGHTERS, FAMILIES } from './fighters.mjs'
import { ROUNDS } from './prompts.mjs'
import { runRound, pickFamilyChampions, pickOverallWinner } from './arena.mjs'
import {
  clearScreen, drawBanner, drawRoundHeader, drawFightCard,
  drawLeaderboard, drawChampionship, drawVictory, log, err,
} from './display.mjs'

// ── CLI args ──────────────────────────────────────────────────────────────────

const args = process.argv.slice(2)
const flag = (f) => args.includes(f)
const opt  = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i+1] : null }

const roundFilter     = opt('--round') ? [parseInt(opt('--round'))] : null
const familyFilter    = opt('--families') ? opt('--families').split(',').map(s => s.trim().toLowerCase()) : null
const sovereignOnly   = flag('--sovereign-only')
const quick           = flag('--quick')
const agentsMode      = flag('--agents')  // BOB vs SnapKitty agents vs raw counterparts

// ── Fighter selection ─────────────────────────────────────────────────────────

function selectFighters() {
  // --agents: BOB + SnapKitty sovereign fighters vs raw counterparts (head-to-head pairs)
  if (agentsMode) return AGENTS_FIGHTERS

  let pool = sovereignOnly ? SOVEREIGN_FIGHTERS : ALL_FIGHTERS

  if (familyFilter) {
    pool = pool.filter(f => familyFilter.some(fam => f.family.toLowerCase().includes(fam)))
  }

  if (quick) {
    // One per family, max 8
    const seen = new Set()
    pool = pool.filter(f => { if (seen.has(f.family)) return false; seen.add(f.family); return true }).slice(0, 8)
  }

  return pool
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  clearScreen()
  drawBanner()

  const fighters = selectFighters()
  const rounds   = roundFilter
    ? ROUNDS.filter(r => roundFilter.includes(r.number))
    : quick ? ROUNDS.slice(0, 2) : ROUNDS

  log(`${fighters.length} fighters entering the Colosseum`)
  log(`${rounds.length} rounds scheduled`)
  log(`Judge: Claude Haiku 4.5 (AWS Bedrock)\n`)

  // State tracking for live display
  const fighterStatus = {}
  fighters.forEach(f => { fighterStatus[f.id] = { status: 'queued', pct: 0 } })

  function onUpdate(id, status, pct) {
    fighterStatus[id] = { status, pct }
    redrawQueue(fighters, fighterStatus)
  }

  function redrawQueue(fighters, state) {
    // Move cursor up to rewrite the fighter queue section
    const lines = fighters.length + 2
    process.stdout.write(`\x1b[${lines}A`)
    console.log()
    fighters.forEach(f => {
      const { status, pct } = state[f.id] ?? { status: 'queued', pct: 0 }
      drawFightCard(f, status, pct)
    })
    console.log()
  }

  const allRoundScores = []

  for (const round of rounds) {
    drawRoundHeader(round)

    // Draw initial queued state
    console.log()
    fighters.forEach(f => drawFightCard(f, 'queued', 0))
    console.log()

    const scores = await runRound(round, fighters, onUpdate)
    allRoundScores.push(scores)

    drawLeaderboard(scores, round)

    // After round 1-3, show family standings
    if (rounds.indexOf(round) < rounds.length - 1 && allRoundScores.length > 1) {
      const champions = pickFamilyChampions(allRoundScores)
      drawChampionship(champions, allRoundScores.length)
    }
  }

  // Final championship
  console.log('\n')
  let familyChampions = [], winner = null
  try {
    familyChampions = pickFamilyChampions(allRoundScores)
    drawChampionship(familyChampions, rounds.length)

    winner = pickOverallWinner(allRoundScores)
    if (winner) drawVictory(winner, rounds.length)
  } catch (e) {
    err(`Championship display error: ${e.message}`)
  }

  // Save results
  const { writeFileSync } = await import('node:fs')
  const resultPath = resolve(__dir, `results-${Date.now()}.json`)
  writeFileSync(resultPath, JSON.stringify({ rounds: allRoundScores, familyChampions, winner }, null, 2))
  log(`Full results saved to ${resultPath}`)
}

main().catch(e => { err(e.message); process.exit(1) })
