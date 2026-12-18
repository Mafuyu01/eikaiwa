import type { Topic } from '../types'

export default function TopicCard({ topic, compact }: { topic: Topic; compact?: boolean }) {
  return (
    <div className={`scene ${compact ? 'compact' : ''}`}>
      {!compact && <div className="eyebrow">Today’s Scene</div>}
      <div className="scene-ja">{topic.titleJa}</div>
      <div className="scene-en">{topic.title}</div>
      <p className="scene-desc">{topic.situationJa}</p>
      <dl>
        <dt>You</dt>
        <dd>{topic.userRole}</dd>
        <dt>Partner</dt>
        <dd>{topic.aiRole}</dd>
        <dt>Goal</dt>
        <dd>{topic.goalJa}</dd>
      </dl>
    </div>
  )
}
