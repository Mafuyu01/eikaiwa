import { useState } from 'react'
import { loadSessions } from '../storage'
import { formatDate } from '../labels'
import type { SessionRecord } from '../types'
import { TopBar } from '../components/ui'

interface Props {
  onBack: () => void
  onOpen: (record: SessionRecord) => void
}

export default function History({ onBack, onOpen }: Props) {
  const [sessions] = useState(loadSessions)

  return (
    <div className="screen">
      <TopBar left="Home" onLeft={onBack} title="学習記録" />
      <div className="eyebrow">Records · {sessions.length}</div>
      {sessions.length === 0 && <p className="hint">まだ記録がありません。</p>}
      <ul className="history">
        {sessions.map((s) => (
          <li key={s.id}>
            <button onClick={() => onOpen(s)}>
              <div className="h-main">
                <div className="h-date">{formatDate(s.date)}</div>
                <div className="h-title">{s.topic.titleJa}</div>
                <div className="h-en">{s.topic.title}</div>
              </div>
              <div className={`h-score ${s.feedback ? '' : 'none'}`}>{s.feedback ? s.feedback.score : '未添削'}</div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
