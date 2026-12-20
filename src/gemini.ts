import type { Feedback, Level, Topic, Turn } from './types'

const BASE = 'https://generativelanguage.googleapis.com/v1beta'

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message)
  }
}

const RETRYABLE = new Set([500, 502, 503, 504])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const levelText: Record<Level, string> = {
  beginner:
    'a beginner (CEFR A2). Use short, simple sentences and very common words. Speak slowly and clearly.',
  intermediate:
    'an intermediate learner (CEFR B1). Use natural everyday English with common idioms, but avoid rare words.',
  advanced:
    'an advanced learner (CEFR B2–C1). Speak naturally like a native speaker, including casual expressions.',
}

function friendlyError(status: number, message: string): string {
  if (status === 429)
    return '無料枠の利用上限に達しました。少し時間をおくか、明日もう一度お試しください。（料金は発生していません）'
  if (status === 400 && /api key/i.test(message))
    return 'APIキーが正しくないようです。設定画面でキーを確認してください。'
  if (status === 403) return 'APIキーにこの操作の権限がありません。設定画面でキーを確認してください。'
  if (status === 404) return 'モデルが見つかりません。設定画面でモデルを選び直してください。'
  if (status === 503)
    return 'Gemini が混み合っていて応答できませんでした。自動で再試行と別モデルへの切り替えも試しましたが、つながりませんでした。少し時間をおいてもう一度お試しください。'
  if (status >= 500)
    return 'Gemini 側でエラーが起きました。自動で再試行と別モデルへの切り替えも試しましたが、うまくいきませんでした。少し時間をおいてもう一度お試しください。'
  return 'エラーが発生しました。'
}

function detailLine(status: number, message: string, model?: string): string {
  const parts = [`${status}`, model, message.slice(0, 160)].filter(Boolean)
  return `詳細: ${parts.join(' / ')}`
}

/** Calls the API, retrying temporary server errors (overload etc.) with backoff. */
async function request(
  apiKey: string,
  path: string,
  init?: RequestInit,
  model?: string,
  retry = true,
): Promise<any> {
  const delays = retry ? [1500, 3500] : []
  for (let attempt = 0; ; attempt++) {
    let res: Response
    try {
      res = await fetch(`${BASE}/${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      })
    } catch {
      throw new GeminiError('通信できませんでした。インターネット接続を確認してください。')
    }
    const data = await res.json().catch(() => ({}))
    if (res.ok) return data
    const message: string = data?.error?.message ?? ''
    if (RETRYABLE.has(res.status) && attempt < delays.length) {
      await sleep(delays[attempt])
      continue
    }
    throw new GeminiError(`${friendlyError(res.status, message)}\n${detailLine(res.status, message, model)}`, res.status)
  }
}

export interface ModelInfo {
  id: string
  displayName: string
}

/** Models usable for chat, with a reasonable default picked first. */
export async function listModels(apiKey: string): Promise<ModelInfo[]> {
  const data = await request(apiKey, 'models?pageSize=1000')
  const models: ModelInfo[] = (data.models ?? [])
    .filter(
      (m: any) =>
        m.supportedGenerationMethods?.includes('generateContent') &&
        /gemini/.test(m.name) &&
        !/(tts|image|audio|live|embedding|vision|robotics|computer-use|native)/.test(m.name),
    )
    .map((m: any) => ({ id: m.name.replace(/^models\//, ''), displayName: m.displayName ?? m.name }))
  return models.sort((a, b) => rank(b.id) - rank(a.id))
}

/** Prefer stable "flash" models (fast, generous free tier), newest version first. */
function rank(id: string): number {
  let score = 0
  if (/flash/.test(id)) score += 1000
  if (/lite/.test(id)) score -= 300
  if (/(preview|exp)/.test(id)) score -= 500
  if (/latest/.test(id)) score -= 50
  const v = id.match(/gemini-(\d+(?:\.\d+)?)/)
  if (v) score += parseFloat(v[1]) * 10
  return score
}

let modelCache: ModelInfo[] | null = null

/** Up to two other usable models, best first, to try when the chosen one is overloaded. */
async function fallbackModels(apiKey: string, current: string): Promise<string[]> {
  try {
    modelCache ??= await listModels(apiKey)
  } catch {
    return []
  }
  return modelCache
    .map((m) => m.id)
    .filter((id) => id !== current && /flash/.test(id) && !/(preview|exp)/.test(id))
    .slice(0, 2)
}

interface GenerateOptions {
  apiKey: string
  model: string
  system: string
  contents: { role: 'user' | 'model'; text: string }[]
  schema?: object
  temperature?: number
}

async function generate(o: GenerateOptions): Promise<string> {
  // Gemini wants alternating roles starting with "user": merge neighbours with the same role.
  const merged: { role: 'user' | 'model'; text: string }[] = []
  for (const c of o.contents) {
    const last = merged[merged.length - 1]
    if (last && last.role === c.role) last.text += '\n' + c.text
    else merged.push({ ...c })
  }
  if (merged[0]?.role !== 'user') merged.unshift({ role: 'user', text: '(Start.)' })

  const generationConfig: any = { temperature: o.temperature ?? 0.9 }
  if (o.schema) {
    generationConfig.responseMimeType = 'application/json'
    generationConfig.responseSchema = o.schema
  }
  const call = (model: string, retry = true) => {
    const config = { ...generationConfig }
    // 2.5 Flash thinks by default, which only adds latency for short chat replies.
    if (!o.schema && /2\.5-flash/.test(model)) config.thinkingConfig = { thinkingBudget: 0 }
    return request(
      o.apiKey,
      `models/${model}:generateContent`,
      {
        method: 'POST',
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: o.system }] },
          contents: merged.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
          generationConfig: config,
        }),
      },
      model,
      retry,
    )
  }

  let data: any
  try {
    data = await call(o.model)
  } catch (e) {
    // Still failing after retries: the chosen model may be overloaded. Try other models once each.
    if (!(e instanceof GeminiError) || !RETRYABLE.has(e.status)) throw e
    data = undefined
    for (const alt of await fallbackModels(o.apiKey, o.model)) {
      try {
        data = await call(alt, false)
        break
      } catch {
        /* try the next one */
      }
    }
    if (!data) throw e
  }
  const parts = data.candidates?.[0]?.content?.parts ?? []
  const text = parts
    .filter((p: any) => !p.thought)
    .map((p: any) => p.text ?? '')
    .join('')
    .trim()
  if (!text) throw new GeminiError('Geminiから返事がありませんでした。もう一度お試しください。')
  return text
}

const S = (description?: string) => ({ type: 'STRING', ...(description ? { description } : {}) })

const topicSchema = {
  type: 'OBJECT',
  properties: {
    title: S('Short English title of the scene'),
    titleJa: S('Japanese title'),
    situationJa: S('2–3 sentence description of the situation, in Japanese'),
    aiRole: S('Who the AI plays, in Japanese (e.g. カフェの店員)'),
    aiRoleEn: S('Who the AI plays, 1–2 English words (e.g. Barista)'),
    userRole: S('Who the learner plays, in Japanese'),
    goalJa: S('What the learner should try to accomplish, in Japanese'),
    openingLine: S('The first line the AI says, in English, in character'),
  },
  required: ['title', 'titleJa', 'situationJa', 'aiRole', 'aiRoleEn', 'userRole', 'goalJa', 'openingLine'],
}

export async function generateTopic(
  apiKey: string,
  model: string,
  level: Level,
  recentTitles: string[],
): Promise<Topic> {
  const system = `You design short English role-play scenes for a Japanese adult practising everyday conversation.
The learner is ${levelText[level]}
Pick a realistic everyday situation (shopping, restaurants, travel, small talk with neighbours or coworkers, phone calls, appointments, hobbies, making plans, asking for help, etc.).
Vary the setting; do not repeat these recent scenes: ${recentTitles.join(', ') || '(none)'}.
The AI's opening line should invite the learner to respond and match the learner's level.`
  const text = await generate({
    apiKey,
    model,
    system,
    contents: [{ role: 'user', text: 'Create one new role-play scene.' }],
    schema: topicSchema,
    temperature: 1.2,
  })
  return JSON.parse(text) as Topic
}

export async function chatReply(
  apiKey: string,
  model: string,
  level: Level,
  topic: Topic,
  turns: Turn[],
): Promise<string> {
  const system = `You are role-playing in an English conversation practice app.
Scene: ${topic.title}. ${topic.situationJa}
You play: ${topic.aiRole}. The learner plays: ${topic.userRole}. The learner's goal: ${topic.goalJa}
The learner is ${levelText[level]}
Rules:
- Stay in character and reply ONLY with what your character says, in English. No narration, no stage directions, no emoji, no markdown.
- Keep each reply to 1–3 short sentences, like real spoken conversation, and usually end in a way that lets the learner respond.
- Do not correct the learner's mistakes during the conversation (feedback comes later). If you truly cannot understand, ask naturally, e.g. "Sorry, did you mean ...?"
- The learner's lines come from speech recognition, so ignore missing punctuation and odd capitalisation.
- If the learner writes in Japanese, briefly help them in simple English and continue the scene.`
  return generate({
    apiKey,
    model,
    system,
    contents: turns.map((t) => ({ role: t.role === 'ai' ? 'model' : 'user', text: t.text })),
  })
}

const feedbackSchema = {
  type: 'OBJECT',
  properties: {
    score: { type: 'INTEGER', description: 'Overall score from 0 to 100' },
    overallJa: S('Overall comment in Japanese, 2–4 sentences, encouraging but honest'),
    goodPointsJa: { type: 'ARRAY', items: S(), description: 'What the learner did well, in Japanese' },
    corrections: {
      type: 'ARRAY',
      description: 'Grammar or word-choice errors in the learner lines',
      items: {
        type: 'OBJECT',
        properties: {
          original: S('The learner sentence as said'),
          corrected: S('Corrected English sentence'),
          explanationJa: S('Why, in Japanese'),
        },
        required: ['original', 'corrected', 'explanationJa'],
      },
    },
    naturalExpressions: {
      type: 'ARRAY',
      description: 'Sentences that were correct but could sound more natural',
      items: {
        type: 'OBJECT',
        properties: {
          original: S(),
          better: S('More natural English'),
          explanationJa: S('Why, in Japanese'),
        },
        required: ['original', 'better', 'explanationJa'],
      },
    },
    pronunciation: {
      type: 'ARRAY',
      description: 'Words that speech recognition probably misheard',
      items: {
        type: 'OBJECT',
        properties: {
          heard: S('What the recognizer wrote'),
          likelyIntended: S('What the learner most likely meant to say'),
          tipJa: S('Pronunciation tip in Japanese (e.g. L/R, TH, vowel length, stress)'),
        },
        required: ['heard', 'likelyIntended', 'tipJa'],
      },
    },
  },
  required: ['score', 'overallJa', 'goodPointsJa', 'corrections', 'naturalExpressions', 'pronunciation'],
}

export async function generateFeedback(
  apiKey: string,
  model: string,
  level: Level,
  topic: Topic,
  turns: Turn[],
): Promise<Feedback> {
  const transcript = turns
    .map((t) => {
      if (t.role === 'ai') return `AI (${topic.aiRole}): ${t.text}`
      const how = t.typed
        ? ' [typed]'
        : t.confidence !== undefined && t.confidence > 0
          ? ` [spoken, recognition confidence ${t.confidence.toFixed(2)}]`
          : ' [spoken]'
      return `LEARNER${how}: ${t.text}`
    })
    .join('\n')

  const system = `You are a kind, precise English tutor for a Japanese adult. The learner is ${levelText[level]}
Review the learner's lines in this role-play and give feedback. Write all explanations in Japanese.
- corrections: real grammar / vocabulary errors only. Ignore punctuation and capitalisation (lines come from speech recognition).
- naturalExpressions: lines that were understandable but a native speaker would say differently. Up to 5, most useful first.
- pronunciation: The learner's spoken lines were transcribed by a speech recognizer. Where a word is odd in context (e.g. "rice" vs "lice", "sink" vs "think", "walk" vs "work"), it was probably mispronounced. List those with a concrete tip for Japanese speakers. Do not invent problems for typed lines. Empty array if none.
- goodPointsJa: 1–3 specific things done well.
- score: overall communication + accuracy, 0–100.`
  const text = await generate({
    apiKey,
    model,
    system,
    contents: [{ role: 'user', text: `Scene: ${topic.title}\n\n${transcript}` }],
    schema: feedbackSchema,
    temperature: 0.4,
  })
  return JSON.parse(text) as Feedback
}
