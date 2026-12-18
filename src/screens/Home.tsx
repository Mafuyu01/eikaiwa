import { loadSessions } from '../storage'
import { recognitionSupported } from '../speech'
import type { Settings } from '../types'
import { levelLabel } from '../labels'

interface Props {
  settings: Settings
  onStart: () => void
  onHistory: () => void
  onSettings: () => void
}

export default function Home({ settings, onStart, onHistory, onSettings }: Props) {
  const sessions = loadSessions()
  const scored = sessions.filter((s) => s.feedback)
  const recent = scored.slice(0, 5)
  const avg = recent.length
    ? Math.round(recent.reduce((a, s) => a + (s.feedback?.score ?? 0), 0) / recent.length)
    : null
  const ready = !!settings.apiKey && !!settings.model

  return (
    <div className="screen home">
      <div className="eyebrow">English Conversation · Practice</div>
      <h1 className="wordmark">Eikaiwa</h1>
      <p className="lede">毎日ひとつの場面で、英語で話す。</p>
      <div className="rule" />

      {!ready && (
        <div className="notice">
          はじめに、設定で Gemini の API キーを登録してください。
          <button className="text-link" onClick={onSettings}>
            設定を開く →
          </button>
        </div>
      )}
      {!recognitionSupported && (
        <div className="notice">
          このブラウザは音声認識に対応していません。iPhone なら Safari、Mac なら Chrome で開いてください（キーボード入力は使えます）。
        </div>
      )}

      <div className="eyebrow">Level</div>
      <p className="level">{levelLabel[settings.level]}</p>

      <button className="btn-primary" disabled={!ready} onClick={onStart}>
        Begin Conversation
      </button>

      <div className="home-foot">
        <div className="stats">
          <div>
            <div className="stat-num">{sessions.length}</div>
            <div className="stat-label">練習回数</div>
          </div>
          <div>
            <div className="stat-num">{avg ?? '—'}</div>
            <div className="stat-label">最近の平均点</div>
          </div>
        </div>
        <nav className="home-nav">
          <button onClick={onHistory}>Records</button>
          <button onClick={onSettings}>Settings</button>
        </nav>
      </div>
    </div>
  )
}
