export type Level = 'beginner' | 'intermediate' | 'advanced'

export interface Settings {
  apiKey: string
  model: string
  level: Level
  voiceURI: string
  speechRate: number
}

export interface Topic {
  title: string
  titleJa: string
  situationJa: string
  aiRole: string
  /** Short English name of the AI's role, e.g. "Barista" (older records may lack it). */
  aiRoleEn?: string
  userRole: string
  goalJa: string
  openingLine: string
}

export interface Turn {
  role: 'user' | 'ai'
  text: string
  /** Speech-recognition confidence (0–1) for spoken user turns; undefined when typed. */
  confidence?: number
  typed?: boolean
}

export interface Correction {
  original: string
  corrected: string
  explanationJa: string
}

export interface NaturalExpression {
  original: string
  better: string
  explanationJa: string
}

export interface PronunciationNote {
  heard: string
  likelyIntended: string
  tipJa: string
}

export interface Feedback {
  score: number
  overallJa: string
  goodPointsJa: string[]
  corrections: Correction[]
  naturalExpressions: NaturalExpression[]
  pronunciation: PronunciationNote[]
}

export interface SessionRecord {
  id: string
  date: string
  level: Level
  topic: Topic
  turns: Turn[]
  feedback?: Feedback
}
