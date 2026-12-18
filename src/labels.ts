import type { Level } from './types'

export const levelLabel: Record<Level, string> = {
  beginner: '初級（やさしい英語）',
  intermediate: '中級（ふつうの日常会話）',
  advanced: '上級（ネイティブに近い速さ・表現）',
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
}
