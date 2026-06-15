// Tournament orchestration — runs rounds, collects scores, tracks family champions

import { callFighter } from './caller.mjs'
import { judgeResponse } from './judge.mjs'
import { drawFightCard, drawLeaderboard, log, err } from './display.mjs'

const CONCURRENCY = 2  // max parallel model calls (lower = fewer rate-limit 429s)

export async function runRound(round, fighters, onUpdate) {
  const scores = []
  const queue = [...fighters]
  const active = new Set()

  async function runOne(fighter) {
    active.add(fighter.id)
    onUpdate(fighter.id, 'calling', 30)

    const result = await callFighter(fighter, round)

    if (!result.ok) {
      err(`${fighter.name}: ${result.error}`)
      onUpdate(fighter.id, 'error', 0)
      scores.push({ fighterId: fighter.id, fighterName: fighter.name, family: fighter.family, total: 0, verdict: result.error })
      active.delete(fighter.id)
      return
    }

    onUpdate(fighter.id, 'judging', 80)

    let score
    try {
      score = await judgeResponse(fighter, round, result.text)
    } catch (e) {
      err(`Judge failed for ${fighter.name}: ${e.message}`)
      score = { total: 0, verdict: 'Judge error' }
    }

    scores.push({
      fighterId:            fighter.id,
      fighterName:          fighter.name,
      family:               fighter.family,
      sovereign:            fighter.sovereign ?? false,
      architecture_shape:   score.architecture_shape,
      finetune_depth:       score.finetune_depth,
      code_correctness:     score.code_correctness,
      sovereign_depth:      score.sovereign_depth,
      production_readiness: score.production_readiness,
      novel_language:       score.novel_language,
      recall_penalty:       score.recall_penalty ?? 0,
      language_penalty:     score.language_penalty ?? 0,
      incomplete_penalty:   score.incomplete_penalty ?? 0,
      total:                score.total ?? 0,
      verdict:              score.verdict ?? '',
      latencyMs:            result.latencyMs,
      response:             result.text,
    })

    onUpdate(fighter.id, 'done', 100)
    active.delete(fighter.id)
  }

  // Drain queue with concurrency limit
  await new Promise(resolve => {
    function fill() {
      while (queue.length > 0 && active.size < CONCURRENCY) {
        const fighter = queue.shift()
        runOne(fighter).then(() => { fill(); if (queue.length === 0 && active.size === 0) resolve() })
      }
      if (queue.length === 0 && active.size === 0) resolve()
    }
    fill()
  })

  return scores
}

export function pickFamilyChampions(allRoundScores) {
  // Aggregate scores across rounds per fighter, pick highest per family
  const totals = {}
  for (const roundScores of allRoundScores) {
    for (const s of roundScores) {
      if (!totals[s.fighterId]) totals[s.fighterId] = { ...s, total: 0 }
      totals[s.fighterId].total += s.total
    }
  }

  const families = {}
  for (const fighter of Object.values(totals)) {
    const fam = fighter.family
    if (!families[fam] || fighter.total > families[fam].total) {
      families[fam] = fighter
    }
  }

  return Object.values(families).sort((a, b) => b.total - a.total)
}

export function pickOverallWinner(allRoundScores) {
  const totals = {}
  for (const roundScores of allRoundScores) {
    for (const s of roundScores) {
      if (!totals[s.fighterId]) totals[s.fighterId] = { ...s, total: 0 }
      totals[s.fighterId].total += s.total
    }
  }
  return Object.values(totals).sort((a, b) => b.total - a.total)[0]
}
