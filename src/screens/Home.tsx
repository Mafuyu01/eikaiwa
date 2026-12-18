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
  const avg = scored.length
    ? Math.round(scored.slice(0, 5).reduce((a, s) => a + (s.feedback?.score ?? 0), 0) / Math.min(5, scored.length))
    : null
  const ready = !!settings.apiKey && !!settings.model

  return (
    <div className="screen home">
      <header className="home-header">
        <h1>Eikaiwa</h1>
        <p className="sub">毎回ちがう場面で、英語で話してみよう</p>
      </header>

      {!ready && (
        <div className="notice">
          最初に設定画面で Gemini の API キーを登録してください。
          <button className="link" onClick={onSettings}>
            設定を開く →
          </button>
        </div>
      )}
      {!recognitionSupported && (
        <div className="notice warn">
          このブラウザは音声認識に対応していません。iPhone なら Safari、Mac なら Chrome で開いてください。（キーボード入力では使えます）
        </div>
      )}

      <button className="primary big" disabled={!ready} onClick={onStart}>
        🎙️ 会話を始める
      </button>
      <p className="hint center">レベル: {levelLabel[settings.level]}</p>

      <div className="stats">
        <div>
          <div className="stat-num">{sessions.length}</div>
          <div className="stat-label">練習した回数</div>
        </div>
        <div>
          <div className="stat-num">{avg ?? '–'}</div>
          <div className="stat-label">最近5回の平均点</div>
        </div>
      </div>

      <div className="row">
        <button className="secondary" onClick={onHistory}>
          📚 学習記録
        </button>
        <button className="secondary" onClick={onSettings}>
          ⚙️ 設定
        </button>
      </div>
    </div>
  )
}
