import type { ReactNode } from 'react'

// Thin line icons (1.5px stroke) in place of emoji.
const svg = (d: ReactNode) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
)

export const MicIcon = () =>
  svg(
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>,
  )
export const StopIcon = () => svg(<rect x="7" y="7" width="10" height="10" rx="1" />)
export const SpeakerIcon = () =>
  svg(
    <>
      <path d="M4 9h4l5-4v14l-5-4H4z" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" />
    </>,
  )

export function TopBar({
  left,
  onLeft,
  title,
  right,
  onRight,
}: {
  left: string
  onLeft: () => void
  title: string
  right?: string
  onRight?: () => void
}) {
  return (
    <div className="topbar">
      <button className="topbar-side" onClick={onLeft}>
        ← {left}
      </button>
      <span className="topbar-title">{title}</span>
      {right && onRight ? (
        <button className="topbar-side right" onClick={onRight}>
          {right}
        </button>
      ) : (
        <span className="topbar-side right">{right}</span>
      )}
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const [main, ...details] = message.split('\n')
  return (
    <div className="notice error">
      {main}
      {details.map((d, i) => (
        <div key={i} className="error-detail">
          {d}
        </div>
      ))}
      {onRetry && (
        <button className="text-link" onClick={onRetry}>
          もう一度試す
        </button>
      )}
    </div>
  )
}

export function Loading({ en, ja }: { en: string; ja: string }) {
  return (
    <div className="loading">
      <div className="loading-en">{en}</div>
      <div className="loading-ja">{ja}</div>
    </div>
  )
}
