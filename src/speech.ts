// Free, built-in browser speech: Web Speech API for recognition, speechSynthesis for TTS.

const RecognitionCtor: any =
  (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition

export const recognitionSupported = !!RecognitionCtor
export const synthesisSupported = 'speechSynthesis' in window

export interface RecognitionResult {
  text: string
  /** Average confidence of final results; 0 when the browser does not report it. */
  confidence: number
}

/**
 * Push-to-talk recognition. Call start(), then stop() when the user taps again.
 * `done` resolves when recognition has fully ended (by stop() or by the browser).
 */
export class Listener {
  private rec: any
  private finals: { text: string; confidence: number }[] = []
  private interim = ''
  readonly done: Promise<RecognitionResult>

  constructor(onText: (text: string) => void, onError: (message: string) => void) {
    this.rec = new RecognitionCtor()
    this.rec.lang = 'en-US'
    this.rec.continuous = true
    this.rec.interimResults = true
    this.rec.maxAlternatives = 1

    this.rec.onresult = (e: any) => {
      this.interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) this.finals.push({ text: r[0].transcript, confidence: r[0].confidence ?? 0 })
        else this.interim += r[0].transcript
      }
      onText(this.current())
    }
    this.rec.onerror = (e: any) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed')
        onError('マイクが使えません。ブラウザの設定でマイクと音声認識を許可してください。')
      else onError(`音声認識エラー: ${e.error}`)
    }
    this.done = new Promise((resolve) => {
      this.rec.onend = () => {
        const text = this.current()
        const confs = this.finals.map((f) => f.confidence).filter((c) => c > 0)
        const confidence = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : 0
        resolve({ text, confidence })
      }
    })
    this.rec.start()
  }

  private current(): string {
    return (this.finals.map((f) => f.text).join(' ') + ' ' + this.interim).replace(/\s+/g, ' ').trim()
  }

  stop() {
    this.rec.stop()
  }
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!synthesisSupported) return []
  return speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'))
}

/** Voices load asynchronously in some browsers. */
export function onVoicesChanged(cb: () => void): () => void {
  if (!synthesisSupported) return () => {}
  speechSynthesis.addEventListener('voiceschanged', cb)
  return () => speechSynthesis.removeEventListener('voiceschanged', cb)
}

function pickVoice(voiceURI: string): SpeechSynthesisVoice | undefined {
  const voices = getEnglishVoices()
  return (
    voices.find((v) => v.voiceURI === voiceURI) ??
    voices.find((v) => v.lang === 'en-US' && /samantha|google us english/i.test(v.name)) ??
    voices.find((v) => v.lang === 'en-US') ??
    voices[0]
  )
}

/** iOS only allows speech after a user gesture: call this inside a tap handler once. */
export function unlockSpeech() {
  if (!synthesisSupported) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  speechSynthesis.speak(u)
}

export function speak(text: string, voiceURI: string, rate: number): Promise<void> {
  if (!synthesisSupported) return Promise.resolve()
  speechSynthesis.cancel()
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text)
    const voice = pickVoice(voiceURI)
    if (voice) u.voice = voice
    u.lang = voice?.lang ?? 'en-US'
    u.rate = rate
    u.onend = () => resolve()
    u.onerror = () => resolve()
    speechSynthesis.speak(u)
  })
}

export function stopSpeaking() {
  if (synthesisSupported) speechSynthesis.cancel()
}

/** Word-level comparison for pronunciation practice: which target words were not recognized. */
export function compareWords(target: string, heard: string): { word: string; ok: boolean }[] {
  const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '')
  const heardWords = new Set(heard.split(/\s+/).map(norm).filter(Boolean))
  return target
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({ word, ok: !norm(word) || heardWords.has(norm(word)) }))
}
