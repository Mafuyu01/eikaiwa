import { useState } from 'react'
import { generateFeedback } from '../gemini'
import { deleteSession, saveSession } from '../storage'
import { speak } from '../speech'
import { formatDate } from '../labels'
import type { SessionRecord, Settings } from '../types'
import FeedbackView from '../components/FeedbackView'
import TopicCard from '../components/TopicCard'
import { ErrorBox, SpeakerIcon, TopBar } from '../components/ui'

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
  const partner = record.topic.aiRoleEn || 'Partner'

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
      <TopBar left="Records" onLeft={onBack} title={formatDate(record.date)} right="Home" onRight={onHome} />

      <TopicCard topic={record.topic} compact />

      <div className="tabs">
        <button className={tab === 'feedback' ? 'active' : ''} onClick={() => setTab('feedback')}>
          Review
        </button>
        <button className={tab === 'transcript' ? 'active' : ''} onClick={() => setTab('transcript')}>
          Transcript
        </button>
      </div>

      {tab === 'feedback' &&
        (record.feedback ? (
          <FeedbackView feedback={record.feedback} settings={settings} />
        ) : (
          <div>
            <p className="hint">この会話はまだ添削されていません。</p>
            <button
              className="btn-primary"
              onClick={review}
              disabled={busy || !record.turns.some((t) => t.role === 'user')}
            >
              {busy ? 'Reviewing…' : 'Review This Conversation'}
            </button>
          </div>
        ))}
      {error && <ErrorBox message={error} />}

      {tab === 'transcript' && (
        <div className="messages static">
          {record.turns.map((t, i) => (
            <div key={i} className={`msg ${t.role}`}>
              <div className="who">{t.role === 'ai' ? partner : 'You'}</div>
              <div className="text">{t.text}</div>
              {t.role === 'ai' && (
                <button className="listen" onClick={() => speak(t.text, settings.voiceURI, settings.speechRate)}>
                  <SpeakerIcon /> Listen
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <button className="text-link danger" onClick={remove}>
        この記録を削除
      </button>
    </div>
  )
}
