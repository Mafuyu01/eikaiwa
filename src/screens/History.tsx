import { useState } from 'react'
import { loadSessions } from '../storage'
import { formatDate } from '../labels'
import type { SessionRecord } from '../types'

interface Props {
  onBack: () => void
  onOpen: (record: SessionRecord) => void
}

export default function History({ onBack, onOpen }: Props) {
  const [sessions] = useState(loadSessions)

  return (
    <div className="screen">
      <div className="topbar">
        <button className="link" onClick={onBack}>
          ← 戻る
        </button>
        <span className="topbar-title">学習記録</span>
        <span />
      </div>
      {sessions.length === 0 && <p className="hint center">まだ記録がありません。</p>}
      <ul className="history">
        {sessions.map((s) => (
          <li key={s.id}>
            <button onClick={() => onOpen(s)}>
              <div className="h-main">
                <div className="h-title">{s.topic.titleJa}</div>
                <div className="hint">
                  {formatDate(s.date)}・{s.turns.filter((t) => t.role === 'user').length}回発言
                </div>
              </div>
              <div className="h-score">{s.feedback ? `${s.feedback.score}点` : '未添削'}</div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
