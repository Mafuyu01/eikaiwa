import { useEffect, useRef, useState } from 'react'
import { chatReply, generateFeedback, generateTopic } from '../gemini'
import { loadSessions, saveSession } from '../storage'
import { Listener, recognitionSupported, speak, stopSpeaking, unlockSpeech } from '../speech'
import type { SessionRecord, Settings, Topic, Turn } from '../types'
import TopicCard from '../components/TopicCard'
import { ErrorBox, Loading, MicIcon, SpeakerIcon, StopIcon, TopBar } from '../components/ui'

interface Props {
  settings: Settings
  onExit: () => void
  onFinished: (record: SessionRecord) => void
}

type Phase = 'loading-topic' | 'topic' | 'chat' | 'reviewing'

export default function Conversation({ settings, onExit, onFinished }: Props) {
  const { apiKey, model, level, voiceURI, speechRate } = settings
  const [phase, setPhase] = useState<Phase>('loading-topic')
  const [topic, setTopic] = useState<Topic | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [thinking, setThinking] = useState(false)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const [typing, setTyping] = useState(!recognitionSupported)
  const [draft, setDraft] = useState('')
  const [showTopic, setShowTopic] = useState(false)

  const listenerRef = useRef<Listener | null>(null)
  const recordRef = useRef<SessionRecord | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const turnsRef = useRef<Turn[]>([])
  turnsRef.current = turns

  const loadTopic = async () => {
    setPhase('loading-topic')
    setError('')
    try {
      const recent = loadSessions()
        .slice(0, 15)
        .map((s) => s.topic.title)
      setTopic(await generateTopic(apiKey, model, level, recent))
      setPhase('topic')
    } catch (e: any) {
      setError(e.message)
    }
  }

  const startedRef = useRef(false)
  useEffect(() => {
    // Guard against StrictMode's double effect run: each call spends free-tier quota.
    if (!startedRef.current) {
      startedRef.current = true
      loadTopic()
    }
    return () => {
      listenerRef.current?.stop()
      stopSpeaking()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns, interim, thinking])

  const persist = (next: Turn[]) => {
    if (!topic) return
    if (!recordRef.current)
      recordRef.current = { id: crypto.randomUUID(), date: new Date().toISOString(), level, topic, turns: next }
    recordRef.current = { ...recordRef.current, turns: next }
    saveSession(recordRef.current)
  }

  const begin = () => {
    if (!topic) return
    unlockSpeech() // must happen inside the tap for iOS
    const first: Turn[] = [{ role: 'ai', text: topic.openingLine }]
    setTurns(first)
    setPhase('chat')
    speak(topic.openingLine, voiceURI, speechRate)
  }

  const askAI = async (history: Turn[]) => {
    if (!topic) return
    setThinking(true)
    setError('')
    try {
      const reply = await chatReply(apiKey, model, level, topic, history)
      const next: Turn[] = [...history, { role: 'ai', text: reply }]
      setTurns(next)
      persist(next)
      speak(reply, voiceURI, speechRate)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setThinking(false)
    }
  }

  const sendUser = (text: string, confidence?: number, typed?: boolean) => {
    const clean = text.trim()
    if (!clean) return
    // Read the latest turns via ref: this runs from the recognizer's async callback.
    const next: Turn[] = [...turnsRef.current, { role: 'user', text: clean, confidence, typed }]
    setTurns(next)
    persist(next)
    askAI(next)
  }

  const toggleMic = () => {
    if (listening) {
      listenerRef.current?.stop()
      return
    }
    stopSpeaking()
    setError('')
    setInterim('')
    try {
      const l = new Listener(setInterim, setError)
      listenerRef.current = l
      setListening(true)
      l.done.then(({ text, confidence }) => {
        setListening(false)
        setInterim('')
        listenerRef.current = null
        if (text) sendUser(text, confidence)
      })
    } catch {
      setError('音声認識を開始できませんでした。もう一度タップしてください。')
    }
  }

  const sendTyped = () => {
    sendUser(draft, undefined, true)
    setDraft('')
  }

  const finish = async () => {
    if (!topic) return
    listenerRef.current?.stop()
    stopSpeaking()
    setPhase('reviewing')
    setError('')
    try {
      const feedback = await generateFeedback(apiKey, model, level, topic, turns)
      const record = { ...recordRef.current!, turns, feedback }
      saveSession(record)
      onFinished(record)
    } catch (e: any) {
      setError(e.message)
      setPhase('chat')
    }
  }

  const exit = () => {
    if (turns.some((t) => t.role === 'user') && !confirm('添削せずに終了しますか？（会話は学習記録に保存されます）')) return
    onExit()
  }

  const lastIsUser = turns.length > 0 && turns[turns.length - 1].role === 'user'
  const userTurns = turns.filter((t) => t.role === 'user').length

  const partner = topic?.aiRoleEn || 'Partner'

  if (phase === 'loading-topic' || phase === 'topic') {
    return (
      <div className="screen">
        <TopBar left="Back" onLeft={onExit} title="今日のお題" />
        {phase === 'loading-topic' && !error && <Loading en="Composing a scene" ja="お題を考えています" />}
        {error && <ErrorBox message={error} onRetry={loadTopic} />}
        {phase === 'topic' && topic && (
          <>
            <TopicCard topic={topic} />
            <button className="btn-primary" onClick={begin}>
              Begin Conversation
            </button>
            <button className="btn-quiet" onClick={loadTopic}>
              別のお題にする
            </button>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="screen chat-screen">
      <TopBar left="Back" onLeft={exit} title={topic?.titleJa ?? ''} right="Scene" onRight={() => setShowTopic((v) => !v)} />
      {showTopic && topic && <TopicCard topic={topic} compact />}

      <div className="messages">
        {turns.map((t, i) => (
          <div key={i} className={`msg ${t.role}`}>
            <div className="who">{t.role === 'ai' ? partner : 'You'}</div>
            <div className="text">{t.text}</div>
            {t.role === 'ai' && (
              <button className="listen" aria-label="もう一度聞く" onClick={() => speak(t.text, voiceURI, speechRate)}>
                <SpeakerIcon /> Listen
              </button>
            )}
          </div>
        ))}
        {listening && (
          <div className="msg user interim">
            <div className="who">You</div>
            <div className="text">{interim || 'Listening…'}</div>
          </div>
        )}
        {thinking && (
          <div className="msg ai">
            <div className="who">{partner}</div>
            <div className="text typing">…</div>
          </div>
        )}
        {phase === 'reviewing' && <Loading en="Reviewing your English" ja="会話を添削しています" />}
        <div ref={bottomRef} />
      </div>

      {error && <ErrorBox message={error} onRetry={lastIsUser && !thinking ? () => askAI(turns) : undefined} />}

      {phase === 'chat' && (
        <div className="controls">
          {typing ? (
            <div className="type-row">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && sendTyped()}
                placeholder="Type in English…"
                disabled={thinking}
              />
              <button className="btn-primary small" onClick={sendTyped} disabled={thinking || !draft.trim()}>
                Send
              </button>
            </div>
          ) : (
            <div className="mic-wrap">
              <button
                className={`mic ${listening ? 'on' : ''}`}
                onClick={toggleMic}
                disabled={thinking}
                aria-label={listening ? '話し終わったらタップ' : 'タップして話す'}
              >
                {listening ? <StopIcon /> : <MicIcon />}
              </button>
              <div className="mic-cap">{listening ? 'Tap when finished' : thinking ? 'Thinking…' : 'Tap to speak'}</div>
            </div>
          )}
          <div className="control-row">
            {recognitionSupported ? (
              <button className="text-link" onClick={() => setTyping((v) => !v)} disabled={listening}>
                {typing ? 'Voice' : 'Keyboard'}
              </button>
            ) : (
              <span />
            )}
            <button className="text-link accent" onClick={finish} disabled={userTurns === 0 || thinking || listening}>
              Finish &amp; Review →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
