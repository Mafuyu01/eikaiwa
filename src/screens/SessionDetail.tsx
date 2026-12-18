import { useState } from 'react'
import { generateFeedback } from '../gemini'
import { deleteSession, saveSession } from '../storage'
import { speak } from '../speech'
import { formatDate } from '../labels'
import type { SessionRecord, Settings } from '../types'
import FeedbackView from '../components/FeedbackView'
import TopicCard from '../components/TopicCard'

interface Props {
  record: SessionRecord
  settings: Settings
  onBack: () => void
  onHome: () => void
}

export default function SessionDetail({ record: initial, settings, onBack, onHome }: Props) {
  const [record, setRecord] = useState(initial)
  const [tab, setTab] = useState<'feedback' | 'transcript'>(initial.feedback ? 'feedback' : 'transcript')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const review = async () => {
    setBusy(true)
    setError('')
    try {
      const feedback = await generateFeedback(settings.apiKey, settings.model, record.level, record.topic, record.turns)
      const next = { ...record, feedback }
      saveSession(next)
      setRecord(next)
      setTab('feedback')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = () => {
    if (!confirm('この記録を削除しますか？元に戻せません。')) return
    deleteSession(record.id)
    onBack()
  }

  return (
    <div className="screen">
      <div className="topbar">
        <button className="link" onClick={onBack}>
          ← 記録一覧
        </button>
        <span className="topbar-title">{formatDate(record.date)}</span>
        <button className="link" onClick={onHome}>
          🏠
        </button>
      </div>

      <TopicCard topic={record.topic} compact />

      <div className="tabs">
        <button className={tab === 'feedback' ? 'active' : ''} onClick={() => setTab('feedback')}>
          添削
        </button>
        <button className={tab === 'transcript' ? 'active' : ''} onClick={() => setTab('transcript')}>
          会話の全文
        </button>
      </div>

      {tab === 'feedback' &&
        (record.feedback ? (
          <FeedbackView feedback={record.feedback} settings={settings} />
        ) : (
          <div className="center">
            <p className="hint">この会話はまだ添削されていません。</p>
            <button className="primary" onClick={review} disabled={busy || !record.turns.some((t) => t.role === 'user')}>
              {busy ? '添削しています…' : '添削する'}
            </button>
          </div>
        ))}
      {error && <div className="notice error">{error}</div>}

      {tab === 'transcript' && (
        <div className="messages static">
          {record.turns.map((t, i) => (
            <div key={i} className={`bubble ${t.role}`}>
              {t.text}
              {t.role === 'ai' && (
                <button className="replay" onClick={() => speak(t.text, settings.voiceURI, settings.speechRate)}>
                  🔊
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <button className="link danger" onClick={remove}>
        この記録を削除
      </button>
    </div>
  )
}
