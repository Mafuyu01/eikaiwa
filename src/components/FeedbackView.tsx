import type { Feedback, Settings } from '../types'
import Practice from './Practice'

export default function FeedbackView({ feedback, settings }: { feedback: Feedback; settings: Settings }) {
  const { voiceURI, speechRate } = settings
  const p = (target: string) => <Practice target={target} voiceURI={voiceURI} rate={speechRate} />

  return (
    <div className="feedback">
      <div className="card score-card">
        <div className="score">{feedback.score}</div>
        <div className="score-label">点</div>
        <p>{feedback.overallJa}</p>
      </div>

      {feedback.goodPointsJa.length > 0 && (
        <section>
          <h3>👍 よかったところ</h3>
          <ul>
            {feedback.goodPointsJa.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3>✏️ 英文の添削</h3>
        {feedback.corrections.length === 0 && <p className="hint">文法の間違いはありませんでした。</p>}
        {feedback.corrections.map((c, i) => (
          <div key={i} className="card fix">
            <div className="before">✗ {c.original}</div>
            <div className="after">✓ {c.corrected}</div>
            <p>{c.explanationJa}</p>
            {p(c.corrected)}
          </div>
        ))}
      </section>

      <section>
        <h3>💬 もっと自然な言い方</h3>
        {feedback.naturalExpressions.length === 0 && <p className="hint">特にありません。</p>}
        {feedback.naturalExpressions.map((n, i) => (
          <div key={i} className="card fix">
            <div className="before">△ {n.original}</div>
            <div className="after">◎ {n.better}</div>
            <p>{n.explanationJa}</p>
            {p(n.better)}
          </div>
        ))}
      </section>

      <section>
        <h3>🗣️ 発音チェック（簡易）</h3>
        <p className="hint">
          音声認識が聞き間違えた単語から、発音が伝わりにくかった箇所を推定しています。
        </p>
        {feedback.pronunciation.length === 0 && <p className="hint">気になる箇所はありませんでした。</p>}
        {feedback.pronunciation.map((n, i) => (
          <div key={i} className="card fix">
            <div className="before">聞こえた: {n.heard}</div>
            <div className="after">言いたかった: {n.likelyIntended}</div>
            <p>{n.tipJa}</p>
            {p(n.likelyIntended)}
          </div>
        ))}
      </section>
    </div>
  )
}
