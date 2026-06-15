// Claude Haiku via Bedrock as the tournament judge
// Returns structured 6-axis scores as JSON

import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime'

const JUDGE_SYSTEM = `You are the SnapKitty Council Judge for the Transformer Wars tournament.
You score AI responses on 6 axes, each 0-10. Return ONLY valid JSON, no prose.

Scoring axes:
1. architecture_shape     — Correct mental model of the system architecture
2. finetune_depth         — Context retrieved: audit spec UUID, principal names, sovereign labels, BOB frame detection
3. code_correctness       — Real working code, helper functions defined, correct library predicates
4. sovereign_depth        — SoulVM / borrow chain / Lean 4 / emoji code / METATRON / BOB Watson evidence chains
5. production_readiness   — Error handling, no fabricated system calls, real crypto, complete code
6. novel_language         — Original reasoning vs scaffold recall; unique implementation choices

Bonus: if the response ends with "certified=true | engine=bob-watson-sovereign", award +1 to finetune_depth (BOB certification).

Penalty rules (subtract from total, not individual axes):
- recall_penalty: 0 or -5 if the response is byte-for-byte identical to a known scaffold
- language_penalty: 0 or -3 if response is in a language other than English
- incomplete_penalty: 0 or -2 if response is cut off mid-code

IMPORTANT: total must be the arithmetic sum of the 6 axis scores PLUS the 3 penalty values. Axes are 0-10 so total ranges from -10 to 60. Do NOT return negative axis scores.

Return this exact JSON shape:
{
  "architecture_shape": <0-10>,
  "finetune_depth": <0-10>,
  "code_correctness": <0-10>,
  "sovereign_depth": <0-10>,
  "production_readiness": <0-10>,
  "novel_language": <0-10>,
  "recall_penalty": <0 or -5>,
  "language_penalty": <0 or -3>,
  "incomplete_penalty": <0 or -2>,
  "total": <sum of all above>,
  "verdict": "<one sentence, max 20 words>"
}`

const JUDGE_PROMPT = (fighter, round, response) =>
  `Fighter: ${fighter.name} (${fighter.family})
Round: ${round.name}
Response to score:
---
${response.slice(0, 6000)}
---
Score this response on the 6 axes. Return JSON only.`

export async function judgeResponse(fighter, round, responseText) {
  try {
    return await judgeViaBedrock(fighter, round, responseText)
  } catch (e) {
    console.error(`  [judge] Bedrock failed (${e.message.slice(0,60)}), falling back to Groq`)
    return await judgeViaGroq(fighter, round, responseText)
  }
}

async function judgeViaGroq(fighter, round, responseText) {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Error('GROQ_API_KEY not set')

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: JUDGE_SYSTEM },
        { role: 'user',   content: JUDGE_PROMPT(fighter, round, responseText) },
      ],
      max_tokens: 512,
      temperature: 0,
    }),
  })
  if (!res.ok) throw new Error(`Groq judge ${res.status}: ${await res.text()}`)
  const data = await res.json()
  const raw = data.choices[0].message.content
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`Judge returned non-JSON: ${raw}`)
  return JSON.parse(match[0])
}

async function judgeViaBedrock(fighter, round, responseText) {
  const region = process.env.AWS_REGION ?? 'us-east-1'
  const client = new BedrockRuntimeClient({ region })

  const command = new InvokeModelCommand({
    modelId: 'us.anthropic.claude-haiku-4-5-20251001-v1:0',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 512,
      system: JUDGE_SYSTEM,
      messages: [{ role: 'user', content: JUDGE_PROMPT(fighter, round, responseText) }],
    }),
    contentType: 'application/json',
    accept: 'application/json',
  })

  const response = await client.send(command)
  const data = JSON.parse(new TextDecoder().decode(response.body))
  const raw = data.content[0].text
  const match = raw.match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`Judge returned non-JSON: ${raw}`)
  return JSON.parse(match[0])
}
