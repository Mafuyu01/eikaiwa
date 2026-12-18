import type { Feedback, Settings } from '../types'
import Practice from './Practice'

export default function FeedbackView({ feedback, settings }: { feedback: Feedback; settings: Settings }) {
  const { voiceURI, speechRate } = settings
  const practice = (target: string) => <Practice target={target} voiceURI={voiceURI} rate={speechRate} />

  return (
    <div className="feedback">
      <div className="eyebrow">Overall</div>
      <div className="score">
        <span className="score-num">{feedback.score}</span>
        <span className="score-of">/ 100</span>
      </div>
      <p className="comment">{feedback.overallJa}</p>

      {feedback.goodPointsJa.length > 0 && (
        <section>
          <div className="section-head">
            <span className="eyebrow">Strengths</span>
            <h3>よかったところ</h3>
          </div>
          <ul className="points">
            {feedback.goodPointsJa.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="section-head">
          <span className="eyebrow">Corrections</span>
          <h3>英文の添削</h3>
        </div>
        {feedback.corrections.length === 0 && <p className="hint">文法の誤りはありませんでした。</p>}
        {feedback.corrections.map((c, i) => (
          <div key={i} className="fix">
            <div className="fix-before">{c.original}</div>
            <div className="fix-after">{c.corrected}</div>
            <p className="fix-why">{c.explanationJa}</p>
            {practice(c.corrected)}
          </div>
        ))}
      </section>

      <section>
        <div className="section-head">
          <span className="eyebrow">Phrasing</span>
          <h3>より自然な言い方</h3>
        </div>
        {feedback.naturalExpressions.length === 0 && <p className="hint">特にありません。</p>}
        {feedback.naturalExpressions.map((n, i) => (
          <div key={i} className="fix">
            <div className="fix-before soft">{n.original}</div>
            <div className="fix-after">{n.better}</div>
            <p className="fix-why">{n.explanationJa}</p>
            {practice(n.better)}
          </div>
        ))}
      </section>

      <section>
        <div className="section-head">
          <span className="eyebrow">Pronunciation</span>
          <h3>発音チェック</h3>
        </div>
        <p className="hint">音声認識が聞き違えた語から、伝わりにくかった発音を推定しています。</p>
        {feedback.pronunciation.length === 0 && <p className="hint">気になる箇所はありませんでした。</p>}
        {feedback.pronunciation.map((n, i) => (
          <div key={i} className="fix">
            <div className="fix-label">Heard</div>
            <div className="fix-before soft">{n.heard}</div>
            <div className="fix-label">Intended</div>
            <div className="fix-after">{n.likelyIntended}</div>
            <p className="fix-why">{n.tipJa}</p>
            {practice(n.likelyIntended)}
          </div>
        ))}
      </section>
    </div>
  )
}
