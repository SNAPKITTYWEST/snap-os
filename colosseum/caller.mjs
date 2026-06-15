// API caller — routes to correct provider per fighter
// Env vars are read lazily inside functions — ES module static imports hoist
// before dotenv runs, so top-level const reads capture undefined.

import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime'
import { SNAPKITTY_CONTEXT, BOB_CONTEXT } from './prompts.mjs'

export async function callFighter(fighter, round) {
  // BOB always gets his own context — he's the Watson architecture, not SnapKitty governance
  // Other sovereign fighters get SnapKitty context only when the round activates it
  const systemPrompt = fighter.contextKey === 'bob'
    ? BOB_CONTEXT
    : (fighter.sovereign && round.sovereign_prefix)
      ? SNAPKITTY_CONTEXT
      : 'You are a helpful assistant.'

  const start = Date.now()
  try {
    let text
    switch (fighter.provider) {
      case 'openrouter': text = await callOpenRouter(fighter.model, systemPrompt, round.prompt, round.maxTokens); break
      case 'groq':       text = await callGroq(fighter.model, systemPrompt, round.prompt, round.maxTokens); break
      case 'gemini':     text = await callGemini(fighter.model, systemPrompt, round.prompt, round.maxTokens); break
      case 'bedrock':    text = await callBedrock(fighter.model, systemPrompt, round.prompt, round.maxTokens); break
      case 'ollama':     text = await callOllama(fighter.model, systemPrompt, round.prompt, round.maxTokens); break
      default: throw new Error(`Unknown provider: ${fighter.provider}`)
    }
    return { ok: true, text, latencyMs: Date.now() - start }
  } catch (err) {
    return { ok: false, error: err.message, latencyMs: Date.now() - start }
  }
}

async function callOpenRouter(model, system, user, maxTokens) {
  const key = process.env.OPENROUTER_API_KEY
  if (!key) throw new Error('OPENROUTER_API_KEY not set')
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://snapkitty.io',
      'X-Title': 'SnapKitty Colosseum',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      max_tokens: maxTokens,
    }),
  })
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return data.choices[0].message.content
}

async function callGroq(model, system, user, maxTokens, attempt = 0) {
  const key = process.env.GROQ_API_KEY
  if (!key) throw new Error('GROQ_API_KEY not set')
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      max_tokens: maxTokens,
    }),
  })
  if (res.status === 429 && attempt < 2) {
    await new Promise(r => setTimeout(r, 65_000))
    return callGroq(model, system, user, maxTokens, attempt + 1)
  }
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return data.choices[0].message.content
}

async function callGemini(model, system, user, maxTokens) {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY not set')
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { maxOutputTokens: maxTokens },
    }),
  })
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return data.candidates[0].content.parts[0].text
}

async function callOllama(model, system, user, maxTokens) {
  const base = process.env.OLLAMA_URL ?? 'http://localhost:11434'
  const res = await fetch(`${base}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      stream: false,
      options: { num_predict: maxTokens },
    }),
  })
  if (!res.ok) throw new Error(`Ollama ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return data.message?.content ?? data.response ?? JSON.stringify(data)
}

async function callBedrock(model, system, user, maxTokens) {
  const region = process.env.AWS_REGION ?? 'us-east-1'
  const client = new BedrockRuntimeClient({ region })

  const isAnthropic = model.includes('anthropic') || model.includes('claude')
  const isOpenAICompat = model.includes('mistral') || model.includes('deepseek')
  const bodyObj = isAnthropic
    ? { anthropic_version: 'bedrock-2023-05-31', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }
    : isOpenAICompat
      ? { messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: maxTokens }
      : { messages: [{ role: 'user', content: [{ text: user }] }], system: [{ text: system }], inferenceConfig: { maxTokens } }

  const command = new InvokeModelCommand({
    modelId: model,
    body: JSON.stringify(bodyObj),
    contentType: 'application/json',
    accept: 'application/json',
  })

  const response = await client.send(command)
  const data = JSON.parse(new TextDecoder().decode(response.body))

  if (data.content)                           return data.content[0].text
  if (data.output?.message?.content)          return data.output.message.content[0].text
  if (data.choices?.[0]?.message?.content)    return data.choices[0].message.content
  if (data.results)                           return data.results[0].outputText
  return JSON.stringify(data)
}
