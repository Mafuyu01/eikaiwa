import { useState } from 'react'
import { loadSettings, saveSettings } from './storage'
import type { SessionRecord, Settings } from './types'
import Home from './screens/Home'
import Conversation from './screens/Conversation'
import History from './screens/History'
import SessionDetail from './screens/SessionDetail'
import SettingsScreen from './screens/SettingsScreen'

type View =
  | { name: 'home' }
  | { name: 'conversation' }
  | { name: 'history' }
  | { name: 'detail'; record: SessionRecord }
  | { name: 'settings' }

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [view, setView] = useState<View>({ name: 'home' })

  const updateSettings = (s: Settings) => {
    saveSettings(s)
    setSettings(s)
  }
  const home = () => setView({ name: 'home' })

  switch (view.name) {
    case 'home':
      return (
        <Home
          settings={settings}
          onStart={() => setView({ name: 'conversation' })}
          onHistory={() => setView({ name: 'history' })}
          onSettings={() => setView({ name: 'settings' })}
        />
      )
    case 'conversation':
      return (
        <Conversation
          settings={settings}
          onExit={home}
          onFinished={(record) => setView({ name: 'detail', record })}
        />
      )
    case 'history':
      return <History onBack={home} onOpen={(record) => setView({ name: 'detail', record })} />
    case 'detail':
      return (
        <SessionDetail
          record={view.record}
          settings={settings}
          onBack={() => setView({ name: 'history' })}
          onHome={home}
        />
      )
    case 'settings':
      return <SettingsScreen settings={settings} onChange={updateSettings} onBack={home} />
  }
}
