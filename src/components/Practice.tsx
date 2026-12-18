import { useRef, useState } from 'react'
import { Listener, compareWords, recognitionSupported, speak, stopSpeaking } from '../speech'

interface Props {
  target: string
  voiceURI: string
  rate: number
}

/** Listen to a sentence, then read it aloud and see which words were recognized. */
export default function Practice({ target, voiceURI, rate }: Props) {
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState<string | null>(null)
  const [error, setError] = useState('')
  const ref = useRef<Listener | null>(null)

  const toggle = () => {
    if (listening) {
      ref.current?.stop()
      return
    }
    stopSpeaking()
    setError('')
    setHeard('')
    try {
      const l = new Listener(setHeard, setError)
      ref.current = l
      setListening(true)
      l.done.then(({ text }) => {
        setListening(false)
        setHeard(text)
      })
    } catch {
      setError('音声認識を開始できませんでした。')
    }
  }

  const result = heard ? compareWords(target, heard) : null
  const allOk = result?.every((w) => w.ok)

  return (
    <div className="practice">
      <div className="chips">
        <button className="chip" onClick={() => speak(target, voiceURI, rate)}>
          Listen
        </button>
        <button className="chip" onClick={() => speak(target, voiceURI, rate * 0.7)}>
          Slow
        </button>
        {recognitionSupported && (
          <button className={`chip ${listening ? 'on' : ''}`} onClick={toggle}>
            {listening ? 'Done' : 'Try it'}
          </button>
        )}
      </div>
      {result && !listening && (
        <div className="practice-result">
          {result.map((w, i) => (
            <span key={i} className={w.ok ? 'ok' : 'ng'}>
              {w.word}{' '}
            </span>
          ))}
          <div className="hint">
            {allOk ? 'すべて聞き取れました。' : '下線の語がうまく聞き取られませんでした。'}　Heard: “{heard}”
          </div>
        </div>
      )}
      {listening && <div className="hint">{heard || 'Listening…'}</div>}
      {error && <div className="hint error-text">{error}</div>}
    </div>
  )
}
