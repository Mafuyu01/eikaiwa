import { useEffect, useState } from 'react'
import { listModels, type ModelInfo } from '../gemini'
import { getEnglishVoices, onVoicesChanged, speak } from '../speech'
import { levelLabel } from '../labels'
import type { Level, Settings } from '../types'
import { TopBar } from '../components/ui'

interface Props {
  settings: Settings
  onChange: (s: Settings) => void
  onBack: () => void
}

export default function SettingsScreen({ settings, onChange, onBack }: Props) {
  const [key, setKey] = useState(settings.apiKey)
  const [models, setModels] = useState<ModelInfo[]>([])
  const [status, setStatus] = useState('')
  const [checking, setChecking] = useState(false)
  const [voices, setVoices] = useState(getEnglishVoices)

  useEffect(() => onVoicesChanged(() => setVoices(getEnglishVoices())), [])

  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch })

  const connect = async () => {
    const apiKey = key.trim()
    if (!apiKey) return
    setChecking(true)
    setStatus('')
    try {
      const list = await listModels(apiKey)
      if (!list.length) throw new Error('使えるモデルが見つかりませんでした。')
      setModels(list)
      const model = list.some((m) => m.id === settings.model) ? settings.model : list[0].id
      onChange({ ...settings, apiKey, model })
      setStatus(`接続できました — ${model}`)
    } catch (e: any) {
      setStatus(e.message)
    } finally {
      setChecking(false)
    }
  }

  const clearAll = () => {
    if (!confirm('APIキーと学習記録をすべて削除します。元に戻せません。よろしいですか？')) return
    localStorage.clear()
    location.reload()
  }

  return (
    <div className="screen settings">
      <TopBar left="Home" onLeft={onBack} title="設定" />

      <section className="panel">
        <div className="eyebrow">API Key</div>
        <h3>Gemini API キー</h3>
        <ol className="steps">
          <li>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
              Google AI Studio
            </a>
            を開き、Google アカウントでログイン
          </li>
          <li>「API キーを作成」でキーを作ってコピー</li>
          <li>下に貼り付けて「接続」</li>
        </ol>
        <p className="notice">
          無料のまま使うため、AI Studio や Google Cloud で<b>支払い情報（請求先アカウント）は設定しないでください</b>。
          設定しなければ料金は発生せず、上限に達したら一時的に使えなくなるだけです。
        </p>
        <div className="type-row">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="API キーを貼り付け"
            autoComplete="off"
          />
          <button className="btn-primary small" onClick={connect} disabled={checking || !key.trim()}>
            {checking ? '確認中…' : '接続'}
          </button>
        </div>
        {status && <p className="hint">{status}</p>}
        <p className="hint">キーはこの端末のブラウザの中だけに保存されます。</p>

        {(models.length > 0 || settings.model) && (
          <label>
            モデル
            <select value={settings.model} onChange={(e) => set({ model: e.target.value })}>
              {models.length === 0 && <option value={settings.model}>{settings.model}</option>}
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}（{m.id}）
                </option>
              ))}
            </select>
          </label>
        )}
      </section>

      <section className="panel">
        <div className="eyebrow">Level</div>
        <h3>レベル</h3>
        {(Object.keys(levelLabel) as Level[]).map((l) => (
          <label key={l} className="radio">
            <input type="radio" checked={settings.level === l} onChange={() => set({ level: l })} />
            {levelLabel[l]}
          </label>
        ))}
      </section>

      <section className="panel">
        <div className="eyebrow">Voice</div>
        <h3>AI の声</h3>
        <label>
          声
          <select value={settings.voiceURI} onChange={(e) => set({ voiceURI: e.target.value })}>
            <option value="">おまかせ</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}（{v.lang}）
              </option>
            ))}
          </select>
        </label>
        <label>
          話す速さ: {settings.speechRate.toFixed(1)}
          <input
            type="range"
            min={0.6}
            max={1.3}
            step={0.1}
            value={settings.speechRate}
            onChange={(e) => set({ speechRate: Number(e.target.value) })}
          />
        </label>
        <button
          className="btn-quiet"
          onClick={() => speak("Hi! Nice to meet you. How's your day going?", settings.voiceURI, settings.speechRate)}
        >
          試しに聞く
        </button>
      </section>

      <button className="text-link danger" onClick={clearAll}>
        すべてのデータを削除
      </button>
    </div>
  )
}
